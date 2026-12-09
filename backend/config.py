from pathlib import Path
import os
import shutil

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")
load_dotenv(BASE_DIR.parent / ".env")
STORAGE_DIR = Path(os.getenv("CLIP_STUDIO_STORAGE_DIR", str(BASE_DIR / "storage"))).resolve()
UPLOADS_DIR = STORAGE_DIR / "uploads"
AUDIO_DIR = STORAGE_DIR / "audio"
CLIPS_DIR = STORAGE_DIR / "clips"
THUMBNAILS_DIR = STORAGE_DIR / "thumbnails"
EXPORTS_DIR = STORAGE_DIR / "exports"
DB_PATH = STORAGE_DIR / "clip_studio.db"

ALLOWED_VIDEO_EXTENSIONS = {
    ".mp4",
    ".mov",
    ".mkv",
    ".avi",
    ".webm",
    ".m4v",
    ".ts",
    ".flv",
}

WHISPER_MODELS = ("tiny", "base", "small", "medium")

YOUTUBE_OAUTH_SCOPES = [
    "https://www.googleapis.com/auth/youtube",
    "https://www.googleapis.com/auth/youtube.force-ssl",
    "https://www.googleapis.com/auth/userinfo.email",
    "https://www.googleapis.com/auth/userinfo.profile",
]


def get_youtube_oauth_config() -> dict:
    client_id = os.getenv("YOUTUBE_CLIENT_ID", "").strip()
    client_secret = os.getenv("YOUTUBE_CLIENT_SECRET", "").strip()
    redirect_uri = os.getenv(
        "YOUTUBE_REDIRECT_URI", "http://127.0.0.1:8000/api/youtube/oauth/callback"
    ).strip()
    frontend_url = os.getenv("FRONTEND_URL", "http://localhost:5173").strip()
    return {
        "client_id": client_id,
        "client_secret": client_secret,
        "redirect_uri": redirect_uri,
        "frontend_url": frontend_url,
        "configured": bool(client_id and client_secret),
    }


def ensure_storage_dirs() -> None:
    for directory in (
        STORAGE_DIR,
        UPLOADS_DIR,
        AUDIO_DIR,
        CLIPS_DIR,
        THUMBNAILS_DIR,
        EXPORTS_DIR,
    ):
        directory.mkdir(parents=True, exist_ok=True)


def get_ffmpeg_bin() -> str:
    return shutil.which("ffmpeg") or "ffmpeg"


def get_ffprobe_bin() -> str:
    return shutil.which("ffprobe") or "ffprobe"


def detect_compute_capabilities() -> dict:
    cuda_count = 0
    try:
        import ctranslate2

        cuda_count = ctranslate2.get_cuda_device_count()
    except Exception:
        cuda_count = 0

    ffmpeg_available = shutil.which("ffmpeg") is not None
    ffprobe_available = shutil.which("ffprobe") is not None

    faster_whisper_available = False
    try:
        import faster_whisper  # noqa: F401

        faster_whisper_available = True
    except Exception:
        faster_whisper_available = False

    yt_dlp_available = False
    try:
        import yt_dlp  # noqa: F401

        yt_dlp_available = True
    except Exception:
        yt_dlp_available = False

    return {
        "cuda_available": cuda_count > 0,
        "cuda_device_count": cuda_count,
        "default_device": "cuda" if cuda_count > 0 else "cpu",
        "ffmpeg_available": ffmpeg_available,
        "ffprobe_available": ffprobe_available,
        "faster_whisper_available": faster_whisper_available,
        "yt_dlp_available": yt_dlp_available,
        "supported_models": list(WHISPER_MODELS),
    }
