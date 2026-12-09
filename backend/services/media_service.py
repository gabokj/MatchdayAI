import json
import re
import subprocess
from pathlib import Path
from typing import Callable, Optional
from urllib.parse import urlparse

from config import (
    ALLOWED_VIDEO_EXTENSIONS,
    AUDIO_DIR,
    THUMBNAILS_DIR,
    UPLOADS_DIR,
    get_ffmpeg_bin,
    get_ffprobe_bin,
)

YOUTUBE_HOSTS = {
    "youtube.com",
    "www.youtube.com",
    "m.youtube.com",
    "youtu.be",
    "www.youtu.be",
}

DRM_OR_RESTRICTED_MARKERS = (
    "drm",
    "widevine",
    "protected",
    "private video",
    "members-only",
    "join this channel",
    "sign in to confirm",
    "age-restricted",
    "copyright",
    "payment required",
    "rent or buy",
    "unavailable in your country",
)


class MediaProcessingError(Exception):
    pass


class CancelledError(Exception):
    pass


def validate_youtube_url(url: str) -> bool:
    if not url or not url.strip():
        return False
    try:
        parsed = urlparse(url.strip())
    except Exception:
        return False
    if parsed.scheme not in ("http", "https"):
        return False
    host = (parsed.netloc or "").lower().split(":")[0]
    if host not in YOUTUBE_HOSTS:
        return False
    if host in ("youtu.be", "www.youtu.be"):
        return len(parsed.path.strip("/")) >= 6
    if "/watch" in parsed.path:
        return "v=" in parsed.query
    if "/shorts/" in parsed.path or "/live/" in parsed.path:
        return len(parsed.path.strip("/").split("/")) >= 2
    return False


def probe_video(file_path: Path) -> dict:
    if not file_path.exists() or not file_path.is_file():
        raise MediaProcessingError("Arquivo de vídeo não encontrado.")

    ffprobe = get_ffprobe_bin()
    cmd = [
        ffprobe,
        "-v",
        "error",
        "-print_format",
        "json",
        "-show_format",
        "-show_streams",
        str(file_path),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        raise MediaProcessingError(
            "Não foi possível ler o arquivo com FFprobe. Verifique se é um vídeo válido."
        )

    try:
        info = json.loads(res.stdout)
    except Exception as exc:
        raise MediaProcessingError(f"Metadados inválidos retornados pelo FFprobe: {exc}")

    streams = info.get("streams", [])
    fmt = info.get("format", {})

    video_stream = next((s for s in streams if s.get("codec_type") == "video"), None)
    audio_stream = next((s for s in streams if s.get("codec_type") == "audio"), None)

    if not video_stream:
        raise MediaProcessingError("O arquivo não possui trilha de vídeo válida.")
    if not audio_stream:
        raise MediaProcessingError(
            "O vídeo não possui trilha de áudio. A transcrição automática requer áudio."
        )

    duration = float(fmt.get("duration") or video_stream.get("duration") or 0)
    if duration <= 0:
        raise MediaProcessingError("Duração do vídeo inválida ou igual a zero.")

    width = int(video_stream.get("width") or 0)
    height = int(video_stream.get("height") or 0)

    fps = 30.0
    rate_str = video_stream.get("avg_frame_rate") or video_stream.get("r_frame_rate") or "30/1"
    if "/" in rate_str:
        num, den = rate_str.split("/", 1)
        try:
            if float(den) > 0:
                fps = round(float(num) / float(den), 2)
        except Exception:
            fps = 30.0

    return {
        "duration": round(duration, 3),
        "width": width,
        "height": height,
        "fps": fps,
        "has_audio": True,
        "size_bytes": file_path.stat().st_size,
    }


def extract_thumbnail(video_path: Path, timestamp: float, output_path: Path) -> Optional[Path]:
    ffmpeg = get_ffmpeg_bin()
    output_path.parent.mkdir(parents=True, exist_ok=True)
    safe_ts = max(0.0, float(timestamp))
    cmd = [
        ffmpeg,
        "-y",
        "-ss",
        f"{safe_ts:.3f}",
        "-i",
        str(video_path),
        "-frames:v",
        "1",
        "-vf",
        "scale=480:-2",
        "-q:v",
        "4",
        str(output_path),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode == 0 and output_path.exists():
        return output_path
    return None


def extract_audio_wav(
    video_path: Path,
    audio_path: Path,
    *,
    is_cancelled: Optional[Callable[[], bool]] = None,
) -> Path:
    """Extracts 16kHz mono PCM WAV stream without loading the whole video into memory."""
    ffmpeg = get_ffmpeg_bin()
    audio_path.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        ffmpeg,
        "-y",
        "-i",
        str(video_path),
        "-vn",
        "-acodec",
        "pcm_s16le",
        "-ar",
        "16000",
        "-ac",
        "1",
        str(audio_path),
    ]
    import tempfile

    with tempfile.NamedTemporaryFile(mode="w+", suffix=".log", delete=True, encoding="utf-8", errors="ignore") as err_f:
        proc = subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=err_f)
        while proc.poll() is None:
            if is_cancelled and is_cancelled():
                proc.terminate()
                try:
                    proc.wait(timeout=3)
                except subprocess.TimeoutExpired:
                    proc.kill()
                raise CancelledError("Processamento cancelado durante a extração de áudio.")
            try:
                proc.wait(timeout=0.35)
            except subprocess.TimeoutExpired:
                continue
        err_f.seek(0)
        stderr_out = err_f.read()

    if proc.returncode != 0 or not audio_path.exists():
        raise MediaProcessingError(
            f"Falha ao extrair áudio com FFmpeg: {stderr_out.strip()[-300:]}"
        )
    return audio_path


def inspect_youtube_video(url: str) -> dict:
    if not validate_youtube_url(url):
        raise MediaProcessingError(
            "URL do YouTube inválida. Informe um link completo como https://www.youtube.com/watch?v=..."
        )

    try:
        import yt_dlp
    except ImportError as exc:
        raise MediaProcessingError(
            "Biblioteca yt-dlp não está instalada no ambiente Python."
        ) from exc

    ydl_opts = {
        "quiet": True,
        "no_warnings": True,
        "skip_download": True,
        "noplaylist": True,
    }

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url.strip(), download=False)
    except Exception as exc:
        msg = str(exc).lower()
        if any(marker in msg for marker in DRM_OR_RESTRICTED_MARKERS):
            return {
                "compatible": False,
                "reason": (
                    "Este vídeo possui proteção DRM, restrição de acesso ou requer autenticação. "
                    "O Matchday AI não contorna mecanismos de proteção. Utilize um arquivo local autorizado."
                ),
                "title": "Conteúdo restrito / não compatível",
                "duration": 0,
                "thumbnail": None,
            }
        raise MediaProcessingError(
            f"Não foi possível consultar os metadados deste vídeo: {exc}"
        )

    if not info:
        raise MediaProcessingError("Não foram encontrados metadados para a URL informada.")

    # Check explicit DRM or live-only restrictions
    formats = info.get("formats") or []
    has_drm = bool(info.get("drm")) or (
        formats and all(f.get("has_drm") for f in formats if f.get("vcodec") != "none")
    )
    if has_drm:
        return {
            "compatible": False,
            "reason": (
                "Vídeo protegido por DRM. O processamento não é permitido. "
                "Envie um arquivo local autorizado em MP4, MOV ou MKV."
            ),
            "title": info.get("title") or "Vídeo protegido",
            "duration": float(info.get("duration") or 0),
            "thumbnail": info.get("thumbnail"),
        }

    if info.get("is_live"):
        return {
            "compatible": False,
            "reason": (
                "Transmissões ao vivo em andamento não são importadas nesta etapa de vídeos gravados. "
                "Aguarde o encerramento ou envie um arquivo gravado autorizado."
            ),
            "title": info.get("title") or "Transmissão ao vivo",
            "duration": float(info.get("duration") or 0),
            "thumbnail": info.get("thumbnail"),
        }

    return {
        "compatible": True,
        "reason": "Fonte compatível com processamento local autorizado.",
        "title": info.get("title") or "Vídeo do YouTube",
        "duration": float(info.get("duration") or 0),
        "thumbnail": info.get("thumbnail"),
        "channel": info.get("uploader") or info.get("channel") or "",
        "webpage_url": info.get("webpage_url") or url.strip(),
    }


def download_youtube_video(url: str, video_id: str) -> tuple[Path, dict]:
    meta = inspect_youtube_video(url)
    if not meta.get("compatible"):
        raise MediaProcessingError(meta.get("reason") or "Fonte incompatível para download.")

    try:
        import yt_dlp
    except ImportError as exc:
        raise MediaProcessingError("yt-dlp não instalado.") from exc

    safe_title = re.sub(r"[^a-zA-Z0-9_-]+", "_", meta["title"])[:48].strip("_") or "youtube_video"
    out_template = str(UPLOADS_DIR / f"{video_id}_{safe_title}.%(ext)s")

    ydl_opts = {
        "quiet": True,
        "no_warnings": True,
        "noplaylist": True,
        "format": "bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best",
        "merge_output_format": "mp4",
        "outtmpl": out_template,
    }

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url.strip(), download=True)
            downloaded = Path(ydl.prepare_filename(info))
            if downloaded.suffix.lower() != ".mp4":
                mp4_candidate = downloaded.with_suffix(".mp4")
                if mp4_candidate.exists():
                    downloaded = mp4_candidate
    except Exception as exc:
        msg = str(exc).lower()
        if any(marker in msg for marker in DRM_OR_RESTRICTED_MARKERS):
            raise MediaProcessingError(
                "Download bloqueado por restrição de acesso ou proteção da plataforma. "
                "Forneça um arquivo local autorizado."
            )
        raise MediaProcessingError(f"Não foi possível baixar o vídeo autorizado: {exc}")

    if not downloaded.exists():
        matches = list(UPLOADS_DIR.glob(f"{video_id}_*"))
        if matches:
            downloaded = matches[0]
        else:
            raise MediaProcessingError("Arquivo baixado não foi localizado no disco.")

    return downloaded, meta


def validate_upload_extension(filename: str) -> str:
    ext = Path(filename or "").suffix.lower()
    if ext not in ALLOWED_VIDEO_EXTENSIONS:
        raise MediaProcessingError(
            f"Formato '{ext or 'desconhecido'}' não suportado. Envie MP4, MOV, MKV, AVI ou WEBM."
        )
    return ext
