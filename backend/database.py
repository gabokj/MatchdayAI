import json
import sqlite3
import threading
from datetime import datetime, timezone
from typing import Any, Optional

from config import DB_PATH, ensure_storage_dirs

_LOCK = threading.Lock()


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_connection() -> sqlite3.Connection:
    ensure_storage_dirs()
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA foreign_keys=ON;")
    return conn


def init_db() -> None:
    with _LOCK:
        conn = get_connection()
        try:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS videos (
                    id TEXT PRIMARY KEY,
                    source_type TEXT NOT NULL,
                    source_url TEXT,
                    title TEXT NOT NULL,
                    filename TEXT NOT NULL,
                    file_path TEXT NOT NULL,
                    thumbnail_path TEXT,
                    duration REAL NOT NULL DEFAULT 0,
                    width INTEGER NOT NULL DEFAULT 0,
                    height INTEGER NOT NULL DEFAULT 0,
                    fps REAL NOT NULL DEFAULT 30,
                    size_bytes INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS jobs (
                    id TEXT PRIMARY KEY,
                    video_id TEXT NOT NULL,
                    status TEXT NOT NULL,
                    step_label TEXT NOT NULL,
                    progress REAL,
                    progress_indeterminate INTEGER NOT NULL DEFAULT 1,
                    model_size TEXT NOT NULL,
                    device TEXT NOT NULL,
                    config_json TEXT NOT NULL,
                    error_message TEXT,
                    cancel_requested INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL,
                    FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS transcript_segments (
                    id TEXT PRIMARY KEY,
                    job_id TEXT NOT NULL,
                    video_id TEXT NOT NULL,
                    segment_index INTEGER NOT NULL,
                    start_time REAL NOT NULL,
                    end_time REAL NOT NULL,
                    text TEXT NOT NULL,
                    confidence REAL NOT NULL DEFAULT 0,
                    FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
                    FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS moments (
                    id TEXT PRIMARY KEY,
                    job_id TEXT NOT NULL,
                    video_id TEXT NOT NULL,
                    title TEXT NOT NULL,
                    category TEXT NOT NULL,
                    original_timestamp REAL NOT NULL,
                    start_time REAL NOT NULL,
                    end_time REAL NOT NULL,
                    duration REAL NOT NULL,
                    transcript_excerpt TEXT NOT NULL,
                    keywords_json TEXT NOT NULL,
                    relevance_score REAL NOT NULL,
                    relevance_label TEXT NOT NULL,
                    thumbnail_path TEXT,
                    segment_id TEXT,
                    created_at TEXT NOT NULL,
                    FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
                    FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS clips (
                    id TEXT PRIMARY KEY,
                    moment_id TEXT,
                    job_id TEXT,
                    video_id TEXT NOT NULL,
                    title TEXT NOT NULL,
                    category TEXT NOT NULL,
                    start_time REAL NOT NULL,
                    end_time REAL NOT NULL,
                    duration REAL NOT NULL,
                    file_path TEXT NOT NULL,
                    thumbnail_path TEXT,
                    transcript_excerpt TEXT NOT NULL DEFAULT '',
                    keywords_json TEXT NOT NULL DEFAULT '[]',
                    relevance_score REAL NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL,
                    FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS exports (
                    id TEXT PRIMARY KEY,
                    clip_id TEXT NOT NULL,
                    aspect_ratio TEXT NOT NULL,
                    resolution TEXT NOT NULL,
                    crop_x REAL NOT NULL DEFAULT 0.5,
                    crop_y REAL NOT NULL DEFAULT 0.5,
                    with_subtitles INTEGER NOT NULL DEFAULT 0,
                    subtitles_text TEXT NOT NULL DEFAULT '',
                    file_path TEXT NOT NULL,
                    srt_path TEXT,
                    created_at TEXT NOT NULL,
                    FOREIGN KEY (clip_id) REFERENCES clips(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS youtube_connections (
                    id TEXT PRIMARY KEY,
                    google_user_email TEXT,
                    google_user_name TEXT,
                    access_token TEXT NOT NULL,
                    refresh_token TEXT,
                    token_type TEXT NOT NULL DEFAULT 'Bearer',
                    scopes TEXT NOT NULL DEFAULT '',
                    expires_at TEXT NOT NULL,
                    channels_json TEXT NOT NULL DEFAULT '[]',
                    selected_channel_id TEXT,
                    selected_channel_title TEXT,
                    selected_broadcast_id TEXT,
                    selected_broadcast_title TEXT,
                    selected_live_chat_id TEXT,
                    match_label TEXT,
                    status TEXT NOT NULL DEFAULT 'connected',
                    last_error TEXT,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS youtube_poll_history (
                    id TEXT PRIMARY KEY,
                    poll_id TEXT NOT NULL,
                    youtube_message_id TEXT,
                    channel_id TEXT,
                    channel_title TEXT,
                    broadcast_id TEXT,
                    broadcast_title TEXT,
                    live_chat_id TEXT,
                    question_text TEXT NOT NULL,
                    options_json TEXT NOT NULL,
                    operator_name TEXT NOT NULL DEFAULT 'Operador Matchday',
                    status TEXT NOT NULL,
                    error_message TEXT,
                    published_at TEXT,
                    closed_at TEXT,
                    created_at TEXT NOT NULL
                );
                """
            )
            conn.commit()
        finally:
            conn.close()


def mark_orphaned_jobs_on_startup() -> None:
    """Marks any in-progress jobs left over from a prior server shutdown as error."""
    with _LOCK:
        conn = get_connection()
        try:
            conn.execute(
                """
                UPDATE jobs
                SET status = 'error',
                    step_label = 'Erro',
                    progress = NULL,
                    progress_indeterminate = 1,
                    error_message = 'Processamento interrompido pelo reinício do serviço local.',
                    updated_at = ?
                WHERE status IN (
                    'validating',
                    'extracting_audio',
                    'transcribing',
                    'analyzing_keywords',
                    'identifying_moments',
                    'generating_clips'
                )
                """,
                (utc_now(),),
            )
            conn.commit()
        finally:
            conn.close()


def _row_to_dict(row: Optional[sqlite3.Row]) -> Optional[dict[str, Any]]:
    if row is None:
        return None
    return dict(row)


def insert_video(video: dict[str, Any]) -> dict[str, Any]:
    with _LOCK:
        conn = get_connection()
        try:
            conn.execute(
                """
                INSERT INTO videos (
                    id, source_type, source_url, title, filename, file_path,
                    thumbnail_path, duration, width, height, fps, size_bytes, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    video["id"],
                    video["source_type"],
                    video.get("source_url"),
                    video["title"],
                    video["filename"],
                    video["file_path"],
                    video.get("thumbnail_path"),
                    video["duration"],
                    video["width"],
                    video["height"],
                    video["fps"],
                    video["size_bytes"],
                    video["created_at"],
                ),
            )
            conn.commit()
            return video
        finally:
            conn.close()


def list_videos() -> list[dict[str, Any]]:
    with _LOCK:
        conn = get_connection()
        try:
            rows = conn.execute(
                "SELECT * FROM videos ORDER BY created_at DESC"
            ).fetchall()
            return [dict(r) for r in rows]
        finally:
            conn.close()


def get_video(video_id: str) -> Optional[dict[str, Any]]:
    with _LOCK:
        conn = get_connection()
        try:
            row = conn.execute(
                "SELECT * FROM videos WHERE id = ?", (video_id,)
            ).fetchone()
            return _row_to_dict(row)
        finally:
            conn.close()


def delete_video_record(video_id: str) -> None:
    with _LOCK:
        conn = get_connection()
        try:
            conn.execute("DELETE FROM videos WHERE id = ?", (video_id,))
            conn.commit()
        finally:
            conn.close()


def create_job(job: dict[str, Any]) -> dict[str, Any]:
    with _LOCK:
        conn = get_connection()
        try:
            conn.execute(
                """
                INSERT INTO jobs (
                    id, video_id, status, step_label, progress, progress_indeterminate,
                    model_size, device, config_json, error_message, cancel_requested,
                    created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    job["id"],
                    job["video_id"],
                    job["status"],
                    job["step_label"],
                    job.get("progress"),
                    1 if job.get("progress_indeterminate", True) else 0,
                    job["model_size"],
                    job["device"],
                    json.dumps(job["config"], ensure_ascii=False),
                    job.get("error_message"),
                    0,
                    job["created_at"],
                    job["updated_at"],
                ),
            )
            conn.commit()
            return job
        finally:
            conn.close()


def update_job(
    job_id: str,
    *,
    status: Optional[str] = None,
    step_label: Optional[str] = None,
    progress: Optional[float] = None,
    progress_indeterminate: Optional[bool] = None,
    error_message: Optional[str] = None,
    cancel_requested: Optional[bool] = None,
) -> None:
    fields = ["updated_at = ?"]
    values: list[Any] = [utc_now()]

    if status is not None:
        fields.append("status = ?")
        values.append(status)
    if step_label is not None:
        fields.append("step_label = ?")
        values.append(step_label)
    if progress is not None or progress_indeterminate is not None:
        fields.append("progress = ?")
        values.append(progress)
    if progress_indeterminate is not None:
        fields.append("progress_indeterminate = ?")
        values.append(1 if progress_indeterminate else 0)
    if error_message is not None:
        fields.append("error_message = ?")
        values.append(error_message)
    if cancel_requested is not None:
        fields.append("cancel_requested = ?")
        values.append(1 if cancel_requested else 0)

    values.append(job_id)

    with _LOCK:
        conn = get_connection()
        try:
            conn.execute(
                f"UPDATE jobs SET {', '.join(fields)} WHERE id = ?", values
            )
            conn.commit()
        finally:
            conn.close()


def get_job(job_id: str) -> Optional[dict[str, Any]]:
    with _LOCK:
        conn = get_connection()
        try:
            row = conn.execute("SELECT * FROM jobs WHERE id = ?", (job_id,)).fetchone()
            data = _row_to_dict(row)
            if data:
                data["config"] = json.loads(data.pop("config_json", "{}"))
                data["progress_indeterminate"] = bool(data["progress_indeterminate"])
                data["cancel_requested"] = bool(data["cancel_requested"])
            return data
        finally:
            conn.close()


def is_job_cancelled(job_id: str) -> bool:
    with _LOCK:
        conn = get_connection()
        try:
            row = conn.execute(
                "SELECT cancel_requested FROM jobs WHERE id = ?", (job_id,)
            ).fetchone()
            return bool(row and row["cancel_requested"])
        finally:
            conn.close()


def get_latest_job_for_video(video_id: str) -> Optional[dict[str, Any]]:
    with _LOCK:
        conn = get_connection()
        try:
            row = conn.execute(
                "SELECT * FROM jobs WHERE video_id = ? ORDER BY created_at DESC LIMIT 1",
                (video_id,),
            ).fetchone()
            data = _row_to_dict(row)
            if data:
                data["config"] = json.loads(data.pop("config_json", "{}"))
                data["progress_indeterminate"] = bool(data["progress_indeterminate"])
                data["cancel_requested"] = bool(data["cancel_requested"])
            return data
        finally:
            conn.close()


def replace_transcript_segments(
    job_id: str, video_id: str, segments: list[dict[str, Any]]
) -> None:
    with _LOCK:
        conn = get_connection()
        try:
            conn.execute("DELETE FROM transcript_segments WHERE job_id = ?", (job_id,))
            conn.executemany(
                """
                INSERT INTO transcript_segments (
                    id, job_id, video_id, segment_index, start_time, end_time, text, confidence
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                [
                    (
                        seg["id"],
                        job_id,
                        video_id,
                        seg["segment_index"],
                        seg["start_time"],
                        seg["end_time"],
                        seg["text"],
                        seg["confidence"],
                    )
                    for seg in segments
                ],
            )
            conn.commit()
        finally:
            conn.close()


def get_transcript_segments(job_id: str) -> list[dict[str, Any]]:
    with _LOCK:
        conn = get_connection()
        try:
            rows = conn.execute(
                "SELECT * FROM transcript_segments WHERE job_id = ? ORDER BY segment_index ASC",
                (job_id,),
            ).fetchall()
            return [dict(r) for r in rows]
        finally:
            conn.close()


def insert_moments(moments: list[dict[str, Any]]) -> None:
    if not moments:
        return
    with _LOCK:
        conn = get_connection()
        try:
            conn.executemany(
                """
                INSERT INTO moments (
                    id, job_id, video_id, title, category, original_timestamp,
                    start_time, end_time, duration, transcript_excerpt,
                    keywords_json, relevance_score, relevance_label,
                    thumbnail_path, segment_id, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                [
                    (
                        m["id"],
                        m["job_id"],
                        m["video_id"],
                        m["title"],
                        m["category"],
                        m["original_timestamp"],
                        m["start_time"],
                        m["end_time"],
                        m["duration"],
                        m["transcript_excerpt"],
                        json.dumps(m["keywords"], ensure_ascii=False),
                        m["relevance_score"],
                        m["relevance_label"],
                        m.get("thumbnail_path"),
                        m.get("segment_id"),
                        m["created_at"],
                    )
                    for m in moments
                ],
            )
            conn.commit()
        finally:
            conn.close()


def get_moments_for_job(job_id: str) -> list[dict[str, Any]]:
    with _LOCK:
        conn = get_connection()
        try:
            rows = conn.execute(
                "SELECT * FROM moments WHERE job_id = ? ORDER BY original_timestamp ASC",
                (job_id,),
            ).fetchall()
            out = []
            for r in rows:
                d = dict(r)
                d["keywords"] = json.loads(d.pop("keywords_json", "[]"))
                out.append(d)
            return out
        finally:
            conn.close()


def get_moment(moment_id: str) -> Optional[dict[str, Any]]:
    with _LOCK:
        conn = get_connection()
        try:
            row = conn.execute(
                "SELECT * FROM moments WHERE id = ?", (moment_id,)
            ).fetchone()
            d = _row_to_dict(row)
            if d:
                d["keywords"] = json.loads(d.pop("keywords_json", "[]"))
            return d
        finally:
            conn.close()


def insert_clip(clip: dict[str, Any]) -> dict[str, Any]:
    with _LOCK:
        conn = get_connection()
        try:
            conn.execute(
                """
                INSERT INTO clips (
                    id, moment_id, job_id, video_id, title, category,
                    start_time, end_time, duration, file_path, thumbnail_path,
                    transcript_excerpt, keywords_json, relevance_score, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    clip["id"],
                    clip.get("moment_id"),
                    clip.get("job_id"),
                    clip["video_id"],
                    clip["title"],
                    clip["category"],
                    clip["start_time"],
                    clip["end_time"],
                    clip["duration"],
                    clip["file_path"],
                    clip.get("thumbnail_path"),
                    clip.get("transcript_excerpt", ""),
                    json.dumps(clip.get("keywords", []), ensure_ascii=False),
                    clip.get("relevance_score", 0),
                    clip["created_at"],
                ),
            )
            conn.commit()
            return clip
        finally:
            conn.close()


def update_clip(clip_id: str, **fields: Any) -> Optional[dict[str, Any]]:
    allowed = {
        "title",
        "category",
        "start_time",
        "end_time",
        "duration",
        "file_path",
        "thumbnail_path",
    }
    sets = []
    values = []
    for k, v in fields.items():
        if k in allowed and v is not None:
            sets.append(f"{k} = ?")
            values.append(v)
    if not sets:
        return get_clip(clip_id)

    values.append(clip_id)
    with _LOCK:
        conn = get_connection()
        try:
            conn.execute(f"UPDATE clips SET {', '.join(sets)} WHERE id = ?", values)
            conn.commit()
        finally:
            conn.close()
    return get_clip(clip_id)


def get_clip(clip_id: str) -> Optional[dict[str, Any]]:
    with _LOCK:
        conn = get_connection()
        try:
            row = conn.execute(
                """
                SELECT c.*, v.title AS video_title, v.filename AS video_filename,
                       v.width AS video_width, v.height AS video_height, v.duration AS video_duration
                FROM clips c
                LEFT JOIN videos v ON c.video_id = v.id
                WHERE c.id = ?
                """,
                (clip_id,),
            ).fetchone()
            d = _row_to_dict(row)
            if d:
                d["keywords"] = json.loads(d.pop("keywords_json", "[]"))
            return d
        finally:
            conn.close()


def list_clips(
    *,
    category: Optional[str] = None,
    search: Optional[str] = None,
    sort: str = "newest",
    job_id: Optional[str] = None,
) -> list[dict[str, Any]]:
    clauses = []
    params: list[Any] = []
    if category and category != "Todos":
        clauses.append("c.category = ?")
        params.append(category)
    if job_id:
        clauses.append("c.job_id = ?")
        params.append(job_id)
    if search:
        clauses.append("(LOWER(c.title) LIKE ? OR LOWER(c.transcript_excerpt) LIKE ?)")
        like = f"%{search.strip().lower()}%"
        params.extend([like, like])

    where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    order = "ASC" if sort == "oldest" else "DESC"

    with _LOCK:
        conn = get_connection()
        try:
            rows = conn.execute(
                f"""
                SELECT c.*, v.title AS video_title, v.filename AS video_filename,
                       v.width AS video_width, v.height AS video_height, v.duration AS video_duration
                FROM clips c
                LEFT JOIN videos v ON c.video_id = v.id
                {where}
                ORDER BY c.created_at {order}
                """,
                params,
            ).fetchall()
            out = []
            for r in rows:
                d = dict(r)
                d["keywords"] = json.loads(d.pop("keywords_json", "[]"))
                out.append(d)
            return out
        finally:
            conn.close()


def delete_clip_record(clip_id: str) -> Optional[dict[str, Any]]:
    clip = get_clip(clip_id)
    if not clip:
        return None
    with _LOCK:
        conn = get_connection()
        try:
            conn.execute("DELETE FROM clips WHERE id = ?", (clip_id,))
            conn.commit()
        finally:
            conn.close()
    return clip


def insert_export(exp: dict[str, Any]) -> dict[str, Any]:
    with _LOCK:
        conn = get_connection()
        try:
            conn.execute(
                """
                INSERT INTO exports (
                    id, clip_id, aspect_ratio, resolution, crop_x, crop_y,
                    with_subtitles, subtitles_text, file_path, srt_path, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    exp["id"],
                    exp["clip_id"],
                    exp["aspect_ratio"],
                    exp["resolution"],
                    exp["crop_x"],
                    exp["crop_y"],
                    1 if exp["with_subtitles"] else 0,
                    exp["subtitles_text"],
                    exp["file_path"],
                    exp.get("srt_path"),
                    exp["created_at"],
                ),
            )
            conn.commit()
            return exp
        finally:
            conn.close()


def list_exports_for_clip(clip_id: str) -> list[dict[str, Any]]:
    with _LOCK:
        conn = get_connection()
        try:
            rows = conn.execute(
                "SELECT * FROM exports WHERE clip_id = ? ORDER BY created_at DESC",
                (clip_id,),
            ).fetchall()
            out = []
            for r in rows:
                d = dict(r)
                d["with_subtitles"] = bool(d["with_subtitles"])
                out.append(d)
            return out
        finally:
            conn.close()


# =========================================================
# YouTube Live OAuth Connections & Poll History
# =========================================================

def save_youtube_connection(conn_data: dict[str, Any]) -> dict[str, Any]:
    now = utc_now()
    with _LOCK:
        conn = get_connection()
        try:
            conn.execute("DELETE FROM youtube_connections")
            conn.execute(
                """
                INSERT INTO youtube_connections (
                    id, google_user_email, google_user_name, access_token, refresh_token,
                    token_type, scopes, expires_at, channels_json,
                    selected_channel_id, selected_channel_title,
                    selected_broadcast_id, selected_broadcast_title, selected_live_chat_id,
                    match_label, status, last_error, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    conn_data["id"],
                    conn_data.get("google_user_email"),
                    conn_data.get("google_user_name"),
                    conn_data["access_token"],
                    conn_data.get("refresh_token"),
                    conn_data.get("token_type", "Bearer"),
                    conn_data.get("scopes", ""),
                    conn_data["expires_at"],
                    json.dumps(conn_data.get("channels", []), ensure_ascii=False),
                    conn_data.get("selected_channel_id"),
                    conn_data.get("selected_channel_title"),
                    conn_data.get("selected_broadcast_id"),
                    conn_data.get("selected_broadcast_title"),
                    conn_data.get("selected_live_chat_id"),
                    conn_data.get("match_label"),
                    conn_data.get("status", "connected"),
                    conn_data.get("last_error"),
                    now,
                    now,
                ),
            )
            conn.commit()
        finally:
            conn.close()
    return get_youtube_connection()  # type: ignore


def get_youtube_connection() -> Optional[dict[str, Any]]:
    with _LOCK:
        conn = get_connection()
        try:
            row = conn.execute(
                "SELECT * FROM youtube_connections ORDER BY updated_at DESC LIMIT 1"
            ).fetchone()
            d = _row_to_dict(row)
            if d:
                d["channels"] = json.loads(d.pop("channels_json", "[]"))
            return d
        finally:
            conn.close()


def update_youtube_connection(**fields: Any) -> Optional[dict[str, Any]]:
    allowed = {
        "access_token",
        "refresh_token",
        "expires_at",
        "channels_json",
        "selected_channel_id",
        "selected_channel_title",
        "selected_broadcast_id",
        "selected_broadcast_title",
        "selected_live_chat_id",
        "match_label",
        "status",
        "last_error",
    }
    sets = ["updated_at = ?"]
    values: list[Any] = [utc_now()]
    for k, v in fields.items():
        if k == "channels":
            sets.append("channels_json = ?")
            values.append(json.dumps(v, ensure_ascii=False))
        elif k in allowed:
            sets.append(f"{k} = ?")
            values.append(v)
    with _LOCK:
        conn = get_connection()
        try:
            row = conn.execute(
                "SELECT id FROM youtube_connections ORDER BY updated_at DESC LIMIT 1"
            ).fetchone()
            if not row:
                return None
            values.append(row["id"])
            conn.execute(
                f"UPDATE youtube_connections SET {', '.join(sets)} WHERE id = ?",
                values,
            )
            conn.commit()
        finally:
            conn.close()
    return get_youtube_connection()


def delete_youtube_connection() -> None:
    with _LOCK:
        conn = get_connection()
        try:
            conn.execute("DELETE FROM youtube_connections")
            conn.commit()
        finally:
            conn.close()


def insert_youtube_poll_record(rec: dict[str, Any]) -> dict[str, Any]:
    with _LOCK:
        conn = get_connection()
        try:
            conn.execute(
                """
                INSERT INTO youtube_poll_history (
                    id, poll_id, youtube_message_id, channel_id, channel_title,
                    broadcast_id, broadcast_title, live_chat_id,
                    question_text, options_json, operator_name,
                    status, error_message, published_at, closed_at, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    rec["id"],
                    rec["poll_id"],
                    rec.get("youtube_message_id"),
                    rec.get("channel_id"),
                    rec.get("channel_title"),
                    rec.get("broadcast_id"),
                    rec.get("broadcast_title"),
                    rec.get("live_chat_id"),
                    rec["question_text"],
                    json.dumps(rec.get("options", []), ensure_ascii=False),
                    rec.get("operator_name", "Operador Matchday"),
                    rec["status"],
                    rec.get("error_message"),
                    rec.get("published_at"),
                    rec.get("closed_at"),
                    rec["created_at"],
                ),
            )
            conn.commit()
        finally:
            conn.close()
    return rec


def update_youtube_poll_record(record_id: str, **fields: Any) -> Optional[dict[str, Any]]:
    allowed = {
        "youtube_message_id",
        "status",
        "error_message",
        "published_at",
        "closed_at",
    }
    sets = []
    values: list[Any] = []
    for k, v in fields.items():
        if k in allowed:
            sets.append(f"{k} = ?")
            values.append(v)
    if not sets:
        return get_youtube_poll_record(record_id)
    values.append(record_id)
    with _LOCK:
        conn = get_connection()
        try:
            conn.execute(
                f"UPDATE youtube_poll_history SET {', '.join(sets)} WHERE id = ?",
                values,
            )
            conn.commit()
        finally:
            conn.close()
    return get_youtube_poll_record(record_id)


def get_youtube_poll_record(record_id: str) -> Optional[dict[str, Any]]:
    with _LOCK:
        conn = get_connection()
        try:
            row = conn.execute(
                "SELECT * FROM youtube_poll_history WHERE id = ?", (record_id,)
            ).fetchone()
            d = _row_to_dict(row)
            if d:
                d["options"] = json.loads(d.pop("options_json", "[]"))
            return d
        finally:
            conn.close()


def get_active_poll_for_chat(live_chat_id: str) -> Optional[dict[str, Any]]:
    with _LOCK:
        conn = get_connection()
        try:
            row = conn.execute(
                """
                SELECT * FROM youtube_poll_history
                WHERE live_chat_id = ? AND status = 'published'
                ORDER BY created_at DESC LIMIT 1
                """,
                (live_chat_id,),
            ).fetchone()
            d = _row_to_dict(row)
            if d:
                d["options"] = json.loads(d.pop("options_json", "[]"))
            return d
        finally:
            conn.close()


def find_published_poll_for_broadcast(poll_id: str, broadcast_id: str) -> Optional[dict[str, Any]]:
    with _LOCK:
        conn = get_connection()
        try:
            row = conn.execute(
                """
                SELECT * FROM youtube_poll_history
                WHERE poll_id = ? AND broadcast_id = ? AND status = 'published'
                ORDER BY created_at DESC LIMIT 1
                """,
                (poll_id, broadcast_id),
            ).fetchone()
            d = _row_to_dict(row)
            if d:
                d["options"] = json.loads(d.pop("options_json", "[]"))
            return d
        finally:
            conn.close()


def list_youtube_poll_history(limit: int = 50) -> list[dict[str, Any]]:
    with _LOCK:
        conn = get_connection()
        try:
            rows = conn.execute(
                "SELECT * FROM youtube_poll_history ORDER BY created_at DESC LIMIT ?",
                (limit,),
            ).fetchall()
            out = []
            for r in rows:
                d = dict(r)
                d["options"] = json.loads(d.pop("options_json", "[]"))
                out.append(d)
            return out
        finally:
            conn.close()
