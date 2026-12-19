from pathlib import Path
import logging

from ..core.config import settings
from ..core.video_transcoder import ffmpeg_binary

logger = logging.getLogger(__name__)


def pose_preview_path(submission_id: int, angle: int) -> Path:
    return Path(settings.POSE_PREVIEW_DIR) / str(submission_id) / f"video-{angle}.mp4"


def available_pose_previews(submission_id: int) -> list[int]:
    return [angle for angle in (1, 2) if pose_preview_path(submission_id, angle).is_file()]


def create_pose_previews(submission_id: int, video_paths: list[str]) -> None:
    model = Path(settings.POSE_PREVIEW_MODEL)
    if not model.is_file():
        logger.warning("Thiếu mô hình phân tích ba khung: %s", model)
        return

    from ai_engine.visualizers.pose_preview import render_pose_preview

    for angle, video_path in enumerate(video_paths, start=1):
        output = pose_preview_path(submission_id, angle)
        if output.is_file():
            continue
        try:
            ffmpeg = ffmpeg_binary()
            if not ffmpeg:
                from imageio_ffmpeg import get_ffmpeg_exe

                ffmpeg = get_ffmpeg_exe()
            render_pose_preview(video_path, output, model, ffmpeg, max_fps=10 if settings.AI_FAST_DEMO else 30)
        except Exception:
            logger.exception("Không tạo được video phân tích cho bài %s, video %s", submission_id, angle)
