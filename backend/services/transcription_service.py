import math
import threading
import uuid
from pathlib import Path
from typing import Callable, Optional

from services.media_service import CancelledError, MediaProcessingError

_MODEL_CACHE: dict[tuple[str, str, str], object] = {}
_MODEL_LOCK = threading.Lock()


def _resolve_device_and_compute(requested_device: str) -> tuple[str, str]:
    cuda_count = 0
    try:
        import ctranslate2

        cuda_count = ctranslate2.get_cuda_device_count()
    except Exception:
        cuda_count = 0

    if requested_device == "cuda" and cuda_count > 0:
        return "cuda", "float16"
    if requested_device == "auto" and cuda_count > 0:
        return "cuda", "float16"
    return "cpu", "int8"


def _get_whisper_model(model_size: str, device: str, compute_type: str):
    try:
        from faster_whisper import WhisperModel
    except ImportError as exc:
        raise MediaProcessingError(
            "faster-whisper não está instalado no ambiente Python."
        ) from exc

    key = (model_size, device, compute_type)
    with _MODEL_LOCK:
        if key not in _MODEL_CACHE:
            _MODEL_CACHE[key] = WhisperModel(
                model_size,
                device=device,
                compute_type=compute_type,
            )
        return _MODEL_CACHE[key]


def transcribe_audio_segmented(
    audio_path: Path,
    *,
    model_size: str = "base",
    device_preference: str = "auto",
    on_progress: Optional[Callable[[Optional[float]], None]] = None,
    is_cancelled: Optional[Callable[[], bool]] = None,
) -> tuple[list[dict], str]:
    """
    Transcribes audio in Portuguese (pt) using faster-whisper segment generator
    without buffering the entire audio in high-level Python objects.
    Returns (segments_list, actual_device_used).
    """
    if model_size not in ("tiny", "base", "small", "medium"):
        model_size = "base"

    device, compute_type = _resolve_device_and_compute(device_preference)
    model = _get_whisper_model(model_size, device, compute_type)

    segments_iter, info = model.transcribe(
        str(audio_path),
        language="pt",
        vad_filter=True,
        vad_parameters={"min_silence_duration_ms": 400},
        beam_size=3,
        condition_on_previous_text=True,
    )

    total_duration = float(getattr(info, "duration", 0) or 0)
    results: list[dict] = []

    for idx, seg in enumerate(segments_iter):
        if is_cancelled and is_cancelled():
            raise CancelledError("Transcrição cancelada pelo operador.")

        text = (seg.text or "").strip()
        if not text:
            continue

        avg_logprob = getattr(seg, "avg_logprob", None)
        if avg_logprob is not None:
            # Convert log probability (-inf..0] into a 0..1 confidence estimate
            confidence = round(min(0.99, max(0.05, math.exp(float(avg_logprob)))), 3)
        else:
            confidence = 0.75

        start_t = round(float(seg.start), 3)
        end_t = round(float(seg.end), 3)

        results.append(
            {
                "id": f"seg-{uuid.uuid4().hex[:12]}",
                "segment_index": len(results),
                "start_time": start_t,
                "end_time": end_t,
                "text": text,
                "confidence": confidence,
            }
        )

        if on_progress and total_duration > 0:
            real_pct = min(99.0, max(0.0, round((end_t / total_duration) * 100.0, 1)))
            on_progress(real_pct)

    if on_progress and total_duration > 0:
        on_progress(100.0)

    return results, device
