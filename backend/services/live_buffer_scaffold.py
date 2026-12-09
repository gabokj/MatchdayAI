"""
Live Mode Architecture Scaffold — Casa TV / Matchday AI

This module defines the non-simulated contracts and rolling buffer interfaces
prepared for future integration with Casa TV live broadcast feeds.
No live stream simulation runs here; recorded video pipelines reuse the same
transcription_service and moment_detector primitives.
"""

from dataclasses import dataclass, field
from typing import Callable, Optional


@dataclass
class LiveStreamConfig:
    stream_source: str
    buffer_seconds: int = 120
    chunk_seconds: int = 10
    margin_before: float = 10.0
    margin_after: float = 15.0
    categories: list[str] = field(default_factory=list)
    custom_keywords: list[str] = field(default_factory=list)
    model_size: str = "small"


class LiveBufferCoordinator:
    """
    Future Live Mode coordinator contract:
    1. Ingests authorized RTMP/SRT/HLS stream into a rolling disk/FFmpeg segment ring buffer.
    2. Dispatches rolling audio chunks to faster-whisper (`transcribe_audio_segmented`).
    3. Evaluates `identify_candidate_moments` continuously across recent segment windows.
    4. Invokes `on_moment_detected` callback to notify the operator and cut [t - before, t + after].
    """

    def __init__(
        self,
        config: LiveStreamConfig,
        on_moment_detected: Optional[Callable[[dict], None]] = None,
    ) -> None:
        self.config = config
        self.on_moment_detected = on_moment_detected
        self.active = False

    def get_capabilities(self) -> dict:
        return {
            "live_mode_enabled": False,
            "architecture_ready": True,
            "supported_protocols": ["RTMP", "SRT", "HLS (autorizado)"],
            "buffer_seconds": self.config.buffer_seconds,
            "chunk_seconds": self.config.chunk_seconds,
        }
