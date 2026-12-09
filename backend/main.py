from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Optional
import re
import shutil
import uuid

from fastapi import FastAPI, File, HTTPException, Query, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from config import (
    AUDIO_DIR,
    CLIPS_DIR,
    EXPORTS_DIR,
    STORAGE_DIR,
    THUMBNAILS_DIR,
    UPLOADS_DIR,
    detect_compute_capabilities,
    ensure_storage_dirs,
    get_youtube_oauth_config,
)
from database import (
    create_job,
    delete_clip_record,
    delete_video_record,
    get_clip,
    get_job,
    get_latest_job_for_video,
    get_transcript_segments,
    get_video,
    init_db,
    insert_clip,
    insert_export,
    insert_moments,
    insert_video,
    is_job_cancelled,
    list_clips,
    list_exports_for_clip,
    list_videos,
    list_youtube_poll_history,
    mark_orphaned_jobs_on_startup,
    replace_transcript_segments,
    update_clip,
    update_job,
    utc_now,
)
from services.clip_service import (
    build_srt_from_segments,
    cut_video_precise,
    export_social_clip,
)
from services.live_buffer_scaffold import LiveBufferCoordinator, LiveStreamConfig
from services.media_service import (
    CancelledError,
    MediaProcessingError,
    download_youtube_video,
    extract_audio_wav,
    extract_thumbnail,
    inspect_youtube_video,
    probe_video,
    validate_upload_extension,
)
from services.moment_detector import identify_candidate_moments
from services.transcription_service import transcribe_audio_segmented
from services.youtube_live_service import (
    YouTubeIntegrationError,
    build_oauth_authorization_url,
    complete_oauth_callback,
    disconnect_youtube,
    end_youtube_poll,
    get_public_youtube_status,
    publish_poll_to_youtube,
    refresh_active_broadcasts,
    select_authorized_channel,
    select_broadcast,
    update_match_association,
    validate_and_adapt_poll,
)

ensure_storage_dirs()
init_db()
mark_orphaned_jobs_on_startup()

app = FastAPI(title="Matchday AI — Clip Studio API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/media", StaticFiles(directory=str(STORAGE_DIR)), name="media")

_EXECUTOR = ThreadPoolExecutor(max_workers=2)


def _to_media_url(path: Optional[str | Path]) -> Optional[str]:
    if not path:
        return None
    p = Path(path)
    try:
        rel = p.resolve().relative_to(STORAGE_DIR.resolve())
        return "/media/" + rel.as_posix()
    except Exception:
        return None


def _enrich_video(video: dict) -> dict:
    v = dict(video)
    v["media_url"] = _to_media_url(v.get("file_path"))
    v["thumbnail_url"] = _to_media_url(v.get("thumbnail_path"))
    latest_job = get_latest_job_for_video(v["id"])
    v["latest_job_id"] = latest_job["id"] if latest_job else None
    v["latest_job_status"] = latest_job["status"] if latest_job else None
    return v


def _enrich_clip(clip: dict) -> dict:
    c = dict(clip)
    c["media_url"] = _to_media_url(c.get("file_path"))
    c["thumbnail_url"] = _to_media_url(c.get("thumbnail_path"))
    return c


class YouTubeInspectRequest(BaseModel):
    url: str


class StartJobRequest(BaseModel):
    video_id: str
    categories: list[str] = Field(default_factory=lambda: ["Gols", "Pênaltis", "Defesas"])
    custom_keywords: list[str] = Field(default_factory=list)
    clip_duration: Optional[float] = 30.0
    margin_before: float = 10.0
    margin_after: float = 20.0
    model_size: str = "base"
    device: str = "auto"


class ManualClipRequest(BaseModel):
    video_id: str
    job_id: Optional[str] = None
    title: str = "Corte manual"
    category: str = "Frases marcantes"
    start_time: float
    end_time: float
    transcript_excerpt: str = ""


class UpdateClipRequest(BaseModel):
    title: Optional[str] = None
    category: Optional[str] = None
    start_time: Optional[float] = None
    end_time: Optional[float] = None


class ExportClipRequest(BaseModel):
    aspect_ratio: str = "16:9"
    resolution: str = "1080p"
    crop_x: float = 0.5
    crop_y: float = 0.5
    keep_audio: bool = True
    with_subtitles: bool = False
    subtitles_text: str = ""


def _run_processing_pipeline(job_id: str) -> None:
    job = get_job(job_id)
    if not job:
        return

    video = get_video(job["video_id"])
    if not video:
        update_job(
            job_id,
            status="error",
            step_label="Erro",
            progress=None,
            progress_indeterminate=True,
            error_message="Vídeo não encontrado para processamento.",
        )
        return

    video_path = Path(video["file_path"])
    audio_path = AUDIO_DIR / f"{job_id}.wav"
    config = job["config"]

    def cancelled() -> bool:
        return is_job_cancelled(job_id)

    try:
        # 2. Validando arquivo
        if cancelled():
            raise CancelledError("Processamento cancelado.")
        update_job(
            job_id,
            status="validating",
            step_label="Validando arquivo",
            progress=None,
            progress_indeterminate=True,
        )
        meta = probe_video(video_path)

        # 3. Extraindo áudio
        if cancelled():
            raise CancelledError("Processamento cancelado.")
        update_job(
            job_id,
            status="extracting_audio",
            step_label="Extraindo áudio",
            progress=None,
            progress_indeterminate=True,
        )
        extract_audio_wav(video_path, audio_path, is_cancelled=cancelled)

        # 4. Transcrevendo
        if cancelled():
            raise CancelledError("Processamento cancelado.")
        update_job(
            job_id,
            status="transcribing",
            step_label="Transcrevendo",
            progress=0.0,
            progress_indeterminate=False,
        )

        def on_transcribe_progress(pct: Optional[float]) -> None:
            if pct is None:
                update_job(job_id, progress=None, progress_indeterminate=True)
            else:
                update_job(job_id, progress=pct, progress_indeterminate=False)

        segments, actual_device = transcribe_audio_segmented(
            audio_path,
            model_size=job["model_size"],
            device_preference=job["device"],
            on_progress=on_transcribe_progress,
            is_cancelled=cancelled,
        )
        replace_transcript_segments(job_id, video["id"], segments)

        # 5. Analisando palavras-chave
        if cancelled():
            raise CancelledError("Processamento cancelado.")
        update_job(
            job_id,
            status="analyzing_keywords",
            step_label="Analisando palavras-chave",
            progress=None,
            progress_indeterminate=True,
        )

        # 6. Identificando momentos
        update_job(
            job_id,
            status="identifying_moments",
            step_label="Identificando momentos",
            progress=None,
            progress_indeterminate=True,
        )
        moments = identify_candidate_moments(
            segments,
            selected_categories=config.get("categories") or [],
            custom_keywords=config.get("custom_keywords") or [],
            video_duration=meta["duration"],
            margin_before=float(config.get("margin_before") or 10.0),
            margin_after=float(config.get("margin_after") or 15.0),
            target_duration=config.get("clip_duration"),
        )

        now = utc_now()
        enriched_moments = []
        for idx, m in enumerate(moments, start=1):
            thumb_file = THUMBNAILS_DIR / f"{m['id']}.jpg"
            thumb_ok = extract_thumbnail(video_path, m["original_timestamp"], thumb_file)
            enriched_moments.append(
                {
                    **m,
                    "job_id": job_id,
                    "video_id": video["id"],
                    "thumbnail_path": str(thumb_ok) if thumb_ok else video.get("thumbnail_path"),
                    "created_at": now,
                }
            )
        insert_moments(enriched_moments)

        # 7. Gerando cortes
        total_moments = len(enriched_moments)
        if total_moments > 0:
            update_job(
                job_id,
                status="generating_clips",
                step_label="Gerando cortes",
                progress=0.0,
                progress_indeterminate=False,
            )
        else:
            update_job(
                job_id,
                status="generating_clips",
                step_label="Gerando cortes",
                progress=100.0,
                progress_indeterminate=False,
            )

        for idx, m in enumerate(enriched_moments, start=1):
            if cancelled():
                raise CancelledError("Processamento cancelado durante a geração de cortes.")

            clip_id = f"clip-{uuid.uuid4().hex[:12]}"
            clip_file = CLIPS_DIR / f"{clip_id}.mp4"
            cut_video_precise(
                video_path,
                clip_file,
                m["start_time"],
                m["end_time"],
                is_cancelled=cancelled,
            )

            insert_clip(
                {
                    "id": clip_id,
                    "moment_id": m["id"],
                    "job_id": job_id,
                    "video_id": video["id"],
                    "title": m["title"],
                    "category": m["category"],
                    "start_time": m["start_time"],
                    "end_time": m["end_time"],
                    "duration": round(m["end_time"] - m["start_time"], 2),
                    "file_path": str(clip_file),
                    "thumbnail_path": m.get("thumbnail_path"),
                    "transcript_excerpt": m["transcript_excerpt"],
                    "keywords": m["keywords"],
                    "relevance_score": m["relevance_score"],
                    "created_at": utc_now(),
                }
            )

            pct = round((idx / total_moments) * 100.0, 1)
            update_job(job_id, progress=pct, progress_indeterminate=False)

        # 8. Finalizado
        update_job(
            job_id,
            status="completed",
            step_label="Finalizado",
            progress=100.0,
            progress_indeterminate=False,
        )
    except CancelledError as exc:
        update_job(
            job_id,
            status="cancelled",
            step_label="Cancelado",
            progress=None,
            progress_indeterminate=True,
            error_message=str(exc),
        )
    except Exception as exc:
        update_job(
            job_id,
            status="error",
            step_label="Erro",
            progress=None,
            progress_indeterminate=True,
            error_message=str(exc),
        )
    finally:
        if audio_path.exists():
            try:
                audio_path.unlink()
            except Exception:
                pass


@app.get("/")
def root_health():
    return {"ok": True, "service": "Matchday AI — Clip Studio & YouTube Live Backend"}


@app.get("/api/clip-studio/health")
def health_check():
    caps = detect_compute_capabilities()
    live_scaffold = LiveBufferCoordinator(LiveStreamConfig(stream_source=""))
    return {
        "ok": True,
        "service": "Matchday AI Clip Studio Local Engine",
        "capabilities": caps,
        "live_mode": live_scaffold.get_capabilities(),
    }


@app.get("/api/clip-studio/videos")
def api_list_videos():
    return {"videos": [_enrich_video(v) for v in list_videos()]}


@app.post("/api/clip-studio/videos/upload")
async def api_upload_video(file: UploadFile = File(...)):
    ensure_storage_dirs()
    try:
        ext = validate_upload_extension(file.filename or "")
    except MediaProcessingError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    video_id = f"vid-{uuid.uuid4().hex[:12]}"
    clean_stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", Path(file.filename or "video").stem)[:48] or "video"
    dest_path = UPLOADS_DIR / f"{video_id}_{clean_stem}{ext}"

    try:
        with dest_path.open("wb") as out_f:
            while chunk := await file.read(1024 * 1024):
                out_f.write(chunk)

        meta = probe_video(dest_path)
    except MediaProcessingError as exc:
        if dest_path.exists():
            dest_path.unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        if dest_path.exists():
            dest_path.unlink(missing_ok=True)
        raise HTTPException(status_code=500, detail=f"Erro ao salvar arquivo: {exc}")

    thumb_path = THUMBNAILS_DIR / f"{video_id}.jpg"
    thumb_ts = min(max(1.0, meta["duration"] * 0.15), max(0.5, meta["duration"] - 0.5))
    thumb_ok = extract_thumbnail(dest_path, thumb_ts, thumb_path)

    video = insert_video(
        {
            "id": video_id,
            "source_type": "upload",
            "source_url": None,
            "title": Path(file.filename or "Vídeo enviado").stem,
            "filename": file.filename or dest_path.name,
            "file_path": str(dest_path),
            "thumbnail_path": str(thumb_ok) if thumb_ok else None,
            "duration": meta["duration"],
            "width": meta["width"],
            "height": meta["height"],
            "fps": meta["fps"],
            "size_bytes": meta["size_bytes"],
            "created_at": utc_now(),
        }
    )
    return {"video": _enrich_video(video)}


@app.post("/api/clip-studio/videos/youtube/inspect")
def api_inspect_youtube(req: YouTubeInspectRequest):
    try:
        info = inspect_youtube_video(req.url)
        return info
    except MediaProcessingError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/api/clip-studio/videos/youtube/import")
def api_import_youtube(req: YouTubeInspectRequest):
    ensure_storage_dirs()
    video_id = f"vid-{uuid.uuid4().hex[:12]}"
    downloaded_path = None
    try:
        downloaded_path, yt_meta = download_youtube_video(req.url, video_id)
        meta = probe_video(downloaded_path)
    except MediaProcessingError as exc:
        if downloaded_path and downloaded_path.exists():
            downloaded_path.unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        if downloaded_path and downloaded_path.exists():
            downloaded_path.unlink(missing_ok=True)
        raise HTTPException(status_code=500, detail=f"Erro ao importar vídeo: {exc}")

    thumb_path = THUMBNAILS_DIR / f"{video_id}.jpg"
    thumb_ts = min(max(1.0, meta["duration"] * 0.15), max(0.5, meta["duration"] - 0.5))
    thumb_ok = extract_thumbnail(downloaded_path, thumb_ts, thumb_path)

    video = insert_video(
        {
            "id": video_id,
            "source_type": "youtube",
            "source_url": yt_meta.get("webpage_url") or req.url,
            "title": yt_meta.get("title") or downloaded_path.stem,
            "filename": downloaded_path.name,
            "file_path": str(downloaded_path),
            "thumbnail_path": str(thumb_ok) if thumb_ok else None,
            "duration": meta["duration"],
            "width": meta["width"],
            "height": meta["height"],
            "fps": meta["fps"],
            "size_bytes": meta["size_bytes"],
            "created_at": utc_now(),
        }
    )
    return {"video": _enrich_video(video)}


@app.delete("/api/clip-studio/videos/{video_id}")
def api_delete_video(video_id: str):
    video = get_video(video_id)
    if not video:
        raise HTTPException(status_code=404, detail="Vídeo não encontrado.")

    clips = list_clips(sort="newest")
    for c in clips:
        if c["video_id"] == video_id:
            Path(c["file_path"]).unlink(missing_ok=True)
            if c.get("thumbnail_path"):
                Path(c["thumbnail_path"]).unlink(missing_ok=True)

    Path(video["file_path"]).unlink(missing_ok=True)
    if video.get("thumbnail_path"):
        Path(video["thumbnail_path"]).unlink(missing_ok=True)

    delete_video_record(video_id)
    return {"ok": True}


@app.post("/api/clip-studio/jobs")
def api_start_job(req: StartJobRequest):
    video = get_video(req.video_id)
    if not video:
        raise HTTPException(status_code=404, detail="Vídeo não encontrado.")

    caps = detect_compute_capabilities()
    if not caps["ffmpeg_available"] or not caps["faster_whisper_available"]:
        raise HTTPException(
            status_code=503,
            detail="FFmpeg ou faster-whisper não estão disponíveis no ambiente local.",
        )

    device = req.device
    if device == "auto":
        device = caps["default_device"]

    job_id = f"job-{uuid.uuid4().hex[:12]}"
    now = utc_now()
    job = create_job(
        {
            "id": job_id,
            "video_id": video["id"],
            "status": "validating",
            "step_label": "Validando arquivo",
            "progress": None,
            "progress_indeterminate": True,
            "model_size": req.model_size if req.model_size in ("tiny", "base", "small", "medium") else "base",
            "device": device,
            "config": {
                "categories": req.categories,
                "custom_keywords": req.custom_keywords,
                "clip_duration": req.clip_duration,
                "margin_before": req.margin_before,
                "margin_after": req.margin_after,
            },
            "created_at": now,
            "updated_at": now,
        }
    )

    _EXECUTOR.submit(_run_processing_pipeline, job_id)
    return {"job": job}


@app.get("/api/clip-studio/jobs/{job_id}")
def api_get_job(job_id: str):
    job = get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Processamento não encontrado.")

    transcript = get_transcript_segments(job_id)
    clips = [_enrich_clip(c) for c in list_clips(job_id=job_id, sort="oldest")]
    return {
        "job": job,
        "transcript": transcript,
        "clips": clips,
    }


@app.post("/api/clip-studio/jobs/{job_id}/cancel")
def api_cancel_job(job_id: str):
    job = get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Processamento não encontrado.")
    if job["status"] in ("completed", "error", "cancelled"):
        return {"job": job}

    update_job(
        job_id,
        cancel_requested=True,
        step_label="Cancelando processamento...",
    )
    return {"job": get_job(job_id)}


@app.post("/api/clip-studio/clips/manual")
def api_create_manual_clip(req: ManualClipRequest):
    video = get_video(req.video_id)
    if not video:
        raise HTTPException(status_code=404, detail="Vídeo não encontrado.")

    start_t = max(0.0, float(req.start_time))
    end_t = min(float(video["duration"]), float(req.end_time))
    if end_t - start_t < 0.5:
        raise HTTPException(
            status_code=400,
            detail="O intervalo do corte deve ter pelo menos 0,5 segundo.",
        )

    clip_id = f"clip-{uuid.uuid4().hex[:12]}"
    clip_file = CLIPS_DIR / f"{clip_id}.mp4"
    thumb_file = THUMBNAILS_DIR / f"{clip_id}.jpg"
    video_path = Path(video["file_path"])

    try:
        cut_video_precise(video_path, clip_file, start_t, end_t)
        thumb_ok = extract_thumbnail(video_path, (start_t + end_t) / 2.0, thumb_file)
    except MediaProcessingError as exc:
        raise HTTPException(status_code=500, detail=str(exc))

    clip = insert_clip(
        {
            "id": clip_id,
            "moment_id": None,
            "job_id": req.job_id,
            "video_id": video["id"],
            "title": req.title.strip() or "Corte manual",
            "category": req.category,
            "start_time": round(start_t, 2),
            "end_time": round(end_t, 2),
            "duration": round(end_t - start_t, 2),
            "file_path": str(clip_file),
            "thumbnail_path": str(thumb_ok) if thumb_ok else video.get("thumbnail_path"),
            "transcript_excerpt": req.transcript_excerpt.strip(),
            "keywords": ["Corte manual"],
            "relevance_score": 10.0,
            "created_at": utc_now(),
        }
    )
    return {"clip": _enrich_clip(get_clip(clip["id"]))}


@app.get("/api/clip-studio/clips")
def api_list_clips(
    category: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort: str = Query(default="newest"),
    job_id: Optional[str] = Query(default=None),
):
    clips = list_clips(category=category, search=search, sort=sort, job_id=job_id)
    return {"clips": [_enrich_clip(c) for c in clips]}


@app.patch("/api/clip-studio/clips/{clip_id}")
def api_update_clip(clip_id: str, req: UpdateClipRequest):
    clip = get_clip(clip_id)
    if not clip:
        raise HTTPException(status_code=404, detail="Corte não encontrado.")

    video = get_video(clip["video_id"])
    new_start = clip["start_time"] if req.start_time is None else max(0.0, float(req.start_time))
    new_end = clip["end_time"] if req.end_time is None else float(req.end_time)

    if video:
        new_end = min(float(video["duration"]), new_end)

    if new_end - new_start < 0.5:
        raise HTTPException(
            status_code=400,
            detail="O intervalo final precisa ser pelo menos 0,5 segundo maior que o início.",
        )

    times_changed = (
        abs(new_start - clip["start_time"]) > 0.05
        or abs(new_end - clip["end_time"]) > 0.05
    )

    updated_fields: dict = {}
    if req.title is not None:
        updated_fields["title"] = req.title.strip() or clip["title"]
    if req.category is not None:
        updated_fields["category"] = req.category

    if times_changed:
        if not video:
            raise HTTPException(
                status_code=400,
                detail="Vídeo original não encontrado para refazer o corte.",
            )
        clip_file = Path(clip["file_path"])
        thumb_file = THUMBNAILS_DIR / f"{clip_id}.jpg"
        try:
            cut_video_precise(Path(video["file_path"]), clip_file, new_start, new_end)
            thumb_ok = extract_thumbnail(
                Path(video["file_path"]), (new_start + new_end) / 2.0, thumb_file
            )
        except MediaProcessingError as exc:
            raise HTTPException(status_code=500, detail=str(exc))

        updated_fields["start_time"] = round(new_start, 2)
        updated_fields["end_time"] = round(new_end, 2)
        updated_fields["duration"] = round(new_end - new_start, 2)
        if thumb_ok:
            updated_fields["thumbnail_path"] = str(thumb_ok)

    updated = update_clip(clip_id, **updated_fields)
    return {"clip": _enrich_clip(updated)}


@app.delete("/api/clip-studio/clips/{clip_id}")
def api_delete_clip(clip_id: str):
    clip = delete_clip_record(clip_id)
    if not clip:
        raise HTTPException(status_code=404, detail="Corte não encontrado.")

    Path(clip["file_path"]).unlink(missing_ok=True)
    if clip.get("thumbnail_path") and THUMBNAILS_DIR in Path(clip["thumbnail_path"]).parents:
        Path(clip["thumbnail_path"]).unlink(missing_ok=True)

    return {"ok": True}


@app.post("/api/clip-studio/clips/{clip_id}/export")
def api_export_clip(clip_id: str, req: ExportClipRequest):
    clip = get_clip(clip_id)
    if not clip:
        raise HTTPException(status_code=404, detail="Corte não encontrado.")

    clip_file = Path(clip["file_path"])
    if not clip_file.exists():
        raise HTTPException(status_code=404, detail="Arquivo de vídeo do corte não encontrado.")

    aspect = "9:16" if req.aspect_ratio == "9:16" else "16:9"
    resolution = "720p" if req.resolution == "720p" else "1080p"

    export_id = f"exp-{uuid.uuid4().hex[:12]}"
    ratio_tag = "vertical_9x16" if aspect == "9:16" else "horizontal_16x9"
    out_file = EXPORTS_DIR / f"{clip_id}_{ratio_tag}_{export_id}.mp4"
    srt_file: Optional[Path] = None

    if req.with_subtitles:
        segments = get_transcript_segments(clip["job_id"]) if clip.get("job_id") else []
        srt_content = build_srt_from_segments(
            segments,
            float(clip["start_time"]),
            float(clip["end_time"]),
            custom_lines=req.subtitles_text or clip.get("transcript_excerpt") or "",
        )
        if srt_content.strip():
            srt_file = EXPORTS_DIR / f"{clip_id}_{export_id}.srt"
            srt_file.write_text(srt_content, encoding="utf-8")

    try:
        export_social_clip(
            clip_file,
            out_file,
            aspect_ratio=aspect,
            resolution=resolution,
            crop_x=req.crop_x,
            crop_y=req.crop_y,
            keep_audio=req.keep_audio,
            srt_file=srt_file,
        )
    except MediaProcessingError as exc:
        raise HTTPException(status_code=500, detail=str(exc))

    exp = insert_export(
        {
            "id": export_id,
            "clip_id": clip_id,
            "aspect_ratio": aspect,
            "resolution": resolution,
            "crop_x": req.crop_x,
            "crop_y": req.crop_y,
            "with_subtitles": req.with_subtitles,
            "subtitles_text": req.subtitles_text,
            "file_path": str(out_file),
            "srt_path": str(srt_file) if srt_file else None,
            "created_at": utc_now(),
        }
    )
    return {
        "export": {
            **exp,
            "media_url": _to_media_url(out_file),
            "srt_url": _to_media_url(srt_file) if srt_file else None,
        }
    }


@app.get("/api/clip-studio/clips/{clip_id}/exports")
def api_list_clip_exports(clip_id: str):
    exports = list_exports_for_clip(clip_id)
    return {
        "exports": [
            {
                **e,
                "media_url": _to_media_url(e.get("file_path")),
                "srt_url": _to_media_url(e.get("srt_path")),
            }
            for e in exports
        ]
    }


@app.get("/api/clip-studio/clips/{clip_id}/download")
def api_download_clip(clip_id: str):
    clip = get_clip(clip_id)
    if not clip or not Path(clip["file_path"]).exists():
        raise HTTPException(status_code=404, detail="Arquivo de corte não encontrado.")
    safe_name = re.sub(r"[^a-zA-Z0-9_-]+", "_", clip["title"])[:50] or "corte"
    return FileResponse(
        path=clip["file_path"],
        media_type="video/mp4",
        filename=f"{safe_name}.mp4",
    )


# =========================================================
# YouTube Live Polls Integration (OAuth 2.0 + Data API v3)
# =========================================================

class SelectChannelRequest(BaseModel):
    channel_id: str


class SelectBroadcastRequest(BaseModel):
    broadcast_id: str
    broadcast_title: str
    live_chat_id: str
    match_label: Optional[str] = None


class MatchLabelRequest(BaseModel):
    match_label: str = ""


class ValidatePollRequest(BaseModel):
    question_text: str
    options: list[str]


class PublishPollRequest(BaseModel):
    poll_id: str
    question_text: str
    options: list[str]
    operator_name: str = "Operador Matchday"
    broadcast_id: Optional[str] = None
    live_chat_id: Optional[str] = None
    close_active_first: bool = False


class TransitionPollRequest(BaseModel):
    youtube_message_id: str
    record_id: Optional[str] = None


def _yt_error_response(exc: YouTubeIntegrationError) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "detail": exc.message,
            "code": exc.code,
            **exc.details,
        },
    )


@app.get("/api/youtube/status")
def api_youtube_status():
    return {
        "status": get_public_youtube_status(),
        "history": list_youtube_poll_history(),
    }


@app.get("/api/youtube/oauth/start")
def api_youtube_oauth_start(
    request: Request,
    operator_name: str = Query(default="Operador Matchday"),
    frontend_url: Optional[str] = Query(default=None),
):
    try:
        origin = frontend_url or request.headers.get("origin") or None
        cfg = get_youtube_oauth_config()
        # If YOUTUBE_REDIRECT_URI isn't explicitly overridden from default localhost while backend is accessed remotely,
        # derive callback URL from request host (honoring reverse proxy X-Forwarded-Proto if present).
        redirect_uri = cfg["redirect_uri"]
        if redirect_uri.startswith("http://127.0.0.1:8000") and request.url.hostname not in ("127.0.0.1", "localhost"):
            proto = request.headers.get("x-forwarded-proto") or request.url.scheme
            host = request.headers.get("x-forwarded-host") or request.headers.get("host") or request.url.netloc
            redirect_uri = f"{proto}://{host}/api/youtube/oauth/callback"

        auth_url = build_oauth_authorization_url(
            operator_name=operator_name,
            frontend_url=origin,
            redirect_uri=redirect_uri,
        )
        return {"auth_url": auth_url}
    except YouTubeIntegrationError as exc:
        return _yt_error_response(exc)


@app.get("/api/youtube/oauth/callback")
def api_youtube_oauth_callback(
    code: Optional[str] = Query(default=None),
    state: Optional[str] = Query(default=None),
    error: Optional[str] = Query(default=None),
):
    cfg = get_youtube_oauth_config()
    frontend_url = cfg["frontend_url"]

    if error:
        html = f"""<!doctype html><html lang="pt-BR"><body style="font-family:sans-serif;padding:32px;text-align:center;">
        <h2>Autorização cancelada</h2><p>O Google retornou: {error}</p>
        <script>
          if (window.opener) {{ window.opener.postMessage({{ type: 'MATCHDAY_YT_OAUTH', success: false, error: '{error}' }}, '*'); window.close(); }}
        </script>
        <a href="{frontend_url}">Voltar ao Matchday AI</a></body></html>"""
        return HTMLResponse(content=html, status_code=400)

    if not code or not state:
        return HTMLResponse(
            content="<h2>Parâmetros OAuth ausentes.</h2>",
            status_code=400,
        )

    try:
        status = complete_oauth_callback(code=code, state=state)
        return_url = status.get("frontend_url") or frontend_url
        channel_title = (status.get("selected_channel_title") or "Canal conectado").replace("'", "\\'")
        html = f"""<!doctype html><html lang="pt-BR"><body style="font-family:Inter,sans-serif;padding:40px;text-align:center;color:#111315;">
        <h2 style="color:#16A34A;">YouTube conectado com sucesso!</h2>
        <p>Canal autorizado: <strong>{channel_title}</strong></p>
        <p>Você já pode fechar esta janela e retornar ao Matchday AI.</p>
        <script>
          if (window.opener) {{
            window.opener.postMessage({{ type: 'MATCHDAY_YT_OAUTH', success: true }}, '*');
            setTimeout(() => window.close(), 600);
          }}
        </script>
        <a href="{return_url}" style="display:inline-block;margin-top:16px;padding:10px 18px;background:#16A34A;color:#fff;border-radius:10px;text-decoration:none;">Voltar ao Matchday AI</a>
        </body></html>"""
        return HTMLResponse(content=html, status_code=200)
    except YouTubeIntegrationError as exc:
        safe_msg = exc.message.replace("'", "\\'")
        html = f"""<!doctype html><html lang="pt-BR"><body style="font-family:Inter,sans-serif;padding:40px;text-align:center;color:#111315;">
        <h2 style="color:#EF4444;">Não foi possível concluir a conexão</h2>
        <p>{exc.message}</p>
        <script>
          if (window.opener) {{
            window.opener.postMessage({{ type: 'MATCHDAY_YT_OAUTH', success: false, error: '{safe_msg}' }}, '*');
          }}
        </script>
        <a href="{frontend_url}">Voltar ao Matchday AI</a></body></html>"""
        return HTMLResponse(content=html, status_code=exc.status_code)


@app.post("/api/youtube/disconnect")
def api_youtube_disconnect():
    return {"status": disconnect_youtube()}


@app.post("/api/youtube/channels/select")
def api_youtube_select_channel(req: SelectChannelRequest):
    try:
        return select_authorized_channel(req.channel_id)
    except YouTubeIntegrationError as exc:
        return _yt_error_response(exc)


@app.post("/api/youtube/broadcasts/refresh")
def api_youtube_refresh_broadcasts(req: Optional[MatchLabelRequest] = None):
    try:
        return refresh_active_broadcasts(match_label=req.match_label if req else None)
    except YouTubeIntegrationError as exc:
        return _yt_error_response(exc)


@app.post("/api/youtube/broadcasts/select")
def api_youtube_select_broadcast(req: SelectBroadcastRequest):
    try:
        status = select_broadcast(
            broadcast_id=req.broadcast_id,
            broadcast_title=req.broadcast_title,
            live_chat_id=req.live_chat_id,
            match_label=req.match_label,
        )
        return {"status": status}
    except YouTubeIntegrationError as exc:
        return _yt_error_response(exc)


@app.post("/api/youtube/match")
def api_youtube_update_match(req: MatchLabelRequest):
    try:
        return {"status": update_match_association(req.match_label)}
    except YouTubeIntegrationError as exc:
        return _yt_error_response(exc)


@app.post("/api/youtube/polls/validate")
def api_youtube_validate_poll(req: ValidatePollRequest):
    try:
        return {"validated": validate_and_adapt_poll(req.question_text, req.options)}
    except YouTubeIntegrationError as exc:
        return _yt_error_response(exc)


@app.post("/api/youtube/polls/publish")
def api_youtube_publish_poll(req: PublishPollRequest):
    try:
        res = publish_poll_to_youtube(
            poll_id=req.poll_id,
            question_text=req.question_text,
            options=req.options,
            operator_name=req.operator_name,
            broadcast_id=req.broadcast_id,
            live_chat_id=req.live_chat_id,
            close_active_first=req.close_active_first,
        )
        return {
            **res,
            "status": get_public_youtube_status(),
            "history": list_youtube_poll_history(),
        }
    except YouTubeIntegrationError as exc:
        return _yt_error_response(exc)


@app.post("/api/youtube/polls/transition")
def api_youtube_transition_poll(req: TransitionPollRequest):
    try:
        res = end_youtube_poll(
            youtube_message_id=req.youtube_message_id,
            record_id=req.record_id,
        )
        return {
            **res,
            "status": get_public_youtube_status(),
            "history": list_youtube_poll_history(),
        }
    except YouTubeIntegrationError as exc:
        return _yt_error_response(exc)


@app.get("/api/youtube/polls/history")
def api_youtube_poll_history():
    return {"history": list_youtube_poll_history()}
