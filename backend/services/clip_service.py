import subprocess
from pathlib import Path
from typing import Callable, Optional

from config import get_ffmpeg_bin
from services.media_service import CancelledError, MediaProcessingError


def format_srt_timestamp(seconds: float) -> str:
    ms_total = max(0, int(round(seconds * 1000)))
    hours = ms_total // 3_600_000
    ms_total %= 3_600_000
    minutes = ms_total // 60_000
    ms_total %= 60_000
    secs = ms_total // 1000
    ms = ms_total % 1000
    return f"{hours:02d}:{minutes:02d}:{secs:02d},{ms:03d}"


def build_srt_from_segments(
    segments: list[dict],
    clip_start: float,
    clip_end: float,
    custom_lines: Optional[str] = None,
) -> str:
    """
    Generates an SRT subtitle string relative to the clip start (00:00:00,000).
    If custom_lines is provided (edited by the operator), distributes them smoothly
    or keeps user-provided SRT directly.
    """
    if custom_lines and "-->" in custom_lines:
        return custom_lines.strip() + "\n"

    clip_duration = max(1.0, clip_end - clip_start)

    if custom_lines and custom_lines.strip():
        lines = [ln.strip() for ln in custom_lines.strip().splitlines() if ln.strip()]
        if lines:
            chunk = clip_duration / len(lines)
            srt_blocks = []
            for idx, text in enumerate(lines, start=1):
                s = (idx - 1) * chunk
                e = min(clip_duration, idx * chunk)
                srt_blocks.append(
                    f"{idx}\n{format_srt_timestamp(s)} --> {format_srt_timestamp(e)}\n{text}"
                )
            return "\n\n".join(srt_blocks) + "\n"

    overlapping = [
        seg
        for seg in segments
        if float(seg["end_time"]) > clip_start and float(seg["start_time"]) < clip_end
    ]
    if not overlapping:
        return ""

    srt_blocks = []
    for idx, seg in enumerate(overlapping, start=1):
        rel_start = max(0.0, float(seg["start_time"]) - clip_start)
        rel_end = min(clip_duration, float(seg["end_time"]) - clip_start)
        if rel_end <= rel_start:
            rel_end = min(clip_duration, rel_start + 1.0)
        srt_blocks.append(
            f"{idx}\n{format_srt_timestamp(rel_start)} --> {format_srt_timestamp(rel_end)}\n{seg['text'].strip()}"
        )
    return "\n\n".join(srt_blocks) + "\n"


def cut_video_precise(
    source_video: Path,
    output_clip: Path,
    start_time: float,
    end_time: float,
    *,
    is_cancelled: Optional[Callable[[], bool]] = None,
) -> Path:
    """
    Generates a frame-accurate MP4 (H.264 + AAC) clip with re-encoding to prevent
    keyframe drift and preserve exact A/V synchronization.
    """
    ffmpeg = get_ffmpeg_bin()
    output_clip.parent.mkdir(parents=True, exist_ok=True)
    duration = max(0.5, float(end_time) - float(start_time))

    # Placing -ss before -i for fast seek and re-encoding ensures accurate frame cuts & sync
    cmd = [
        ffmpeg,
        "-y",
        "-ss",
        f"{max(0.0, float(start_time)):.3f}",
        "-i",
        str(source_video),
        "-t",
        f"{duration:.3f}",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "21",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        "-b:a",
        "128k",
        "-ar",
        "44100",
        "-af",
        "aresample=async=1",
        "-movflags",
        "+faststart",
        str(output_clip),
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
                raise CancelledError("Geração de corte cancelada pelo operador.")
            try:
                proc.wait(timeout=0.3)
            except subprocess.TimeoutExpired:
                continue
        err_f.seek(0)
        stderr_out = err_f.read()

    if proc.returncode != 0 or not output_clip.exists():
        raise MediaProcessingError(
            f"Falha ao gerar corte com FFmpeg: {stderr_out.strip()[-320:]}"
        )

    return output_clip


def _escape_ffmpeg_filter_path(path: Path) -> str:
    # Escape drive colon and backslashes for FFmpeg subtitles filter on Windows
    s = str(path.resolve()).replace("\\", "/")
    s = s.replace(":", "\\:")
    s = s.replace("'", "\\'")
    return s


def export_social_clip(
    clip_file: Path,
    output_file: Path,
    *,
    aspect_ratio: str = "16:9",
    resolution: str = "1080p",
    crop_x: float = 0.5,
    crop_y: float = 0.5,
    keep_audio: bool = True,
    srt_file: Optional[Path] = None,
) -> Path:
    """
    Exports a clip to social-ready MP4 (H.264 + AAC) in 16:9 or 9:16,
    allowing manual framing position (crop_x / crop_y in [0..1]) and optional burned-in SRT.
    """
    ffmpeg = get_ffmpeg_bin()
    output_file.parent.mkdir(parents=True, exist_ok=True)

    crop_x = max(0.0, min(1.0, float(crop_x)))
    crop_y = max(0.0, min(1.0, float(crop_y)))

    if aspect_ratio == "9:16":
        if resolution == "720p":
            target_w, target_h = 720, 1280
        else:
            target_w, target_h = 1080, 1920
    else:
        if resolution == "720p":
            target_w, target_h = 1280, 720
        else:
            target_w, target_h = 1920, 1080

    # Scale to cover target box, then crop using operator's crop_x / crop_y offset
    vf_parts = [
        f"scale={target_w}:{target_h}:force_original_aspect_ratio=increase",
        f"crop={target_w}:{target_h}:(iw-{target_w})*{crop_x:.4f}:(ih-{target_h})*{crop_y:.4f}",
        "setsar=1",
    ]

    if srt_file and srt_file.exists() and srt_file.stat().st_size > 0:
        escaped_srt = _escape_ffmpeg_filter_path(srt_file)
        style = (
            "FontName=Arial,FontSize=18,PrimaryColour=&H00FFFFFF,"
            "OutlineColour=&H00111315,BackColour=&H80111315,BorderStyle=3,Outline=1,MarginV=34"
        )
        vf_parts.append(f"subtitles='{escaped_srt}':force_style='{style}'")

    cmd = [
        ffmpeg,
        "-y",
        "-i",
        str(clip_file),
        "-vf",
        ",".join(vf_parts),
        "-c:v",
        "libx264",
        "-preset",
        "fast",
        "-crf",
        "20",
        "-pix_fmt",
        "yuv420p",
    ]

    if keep_audio:
        cmd.extend(["-c:a", "aac", "-b:a", "128k", "-ar", "44100"])
    else:
        cmd.append("-an")

    cmd.extend(["-movflags", "+faststart", str(output_file)])

    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0 or not output_file.exists():
        raise MediaProcessingError(
            f"Falha ao exportar vídeo social ({aspect_ratio}): {res.stderr.strip()[-320:]}"
        )
    return output_file
