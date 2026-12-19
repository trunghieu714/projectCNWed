"""Render video, image landmarks and an independent view of the 3D landmarks."""

import math
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

import cv2
import numpy as np


POSE_EDGES = (
    (7, 3), (3, 0), (0, 6), (6, 8),
    (11, 12), (11, 13), (13, 15), (12, 14), (14, 16),
    (11, 23), (12, 24), (23, 24),
    (23, 25), (25, 27), (27, 29), (29, 31), (31, 27),
    (24, 26), (26, 28), (28, 30), (30, 32), (32, 28),
)
TORSO = [11, 12, 23, 24]
MIN_VISIBILITY = 0.22


def _draw_pose(panel, points, visibility):
    for a, b in POSE_EDGES:
        if min(visibility[a], visibility[b]) < MIN_VISIBILITY:
            continue
        color = (235, 217, 103) if a % 2 else (110, 200, 255)
        cv2.line(panel, tuple(points[a]), tuple(points[b]), (23, 27, 36), 5, cv2.LINE_AA)
        cv2.line(panel, tuple(points[a]), tuple(points[b]), color, 2, cv2.LINE_AA)
        cv2.circle(panel, tuple(points[b]), 3, (240, 246, 250), -1, cv2.LINE_AA)


def _pose_arrays(landmarks):
    return np.asarray([(p.x, p.y, p.z, p.visibility or 0.0) for p in landmarks], dtype=np.float32)


def _subject_index(candidates, previous_center):
    def score(pose):
        center = pose[TORSO, :2].mean(axis=0)
        lower_body = pose[pose[:, 3] >= MIN_VISIBILITY, 1]
        foreground = float(np.percentile(lower_body, 90)) if lower_body.size else 0.0
        continuity = float(np.linalg.norm(center - previous_center)) if previous_center is not None else 0.0
        return 2.1 * foreground - 0.8 * continuity

    return max(range(len(candidates)), key=lambda index: score(candidates[index]))


def _project_3d(points, visibility, width, height):
    x, y, z = (points - points[[23, 24]].mean(axis=0)).T
    angle = math.radians(37)
    rotated = x * math.cos(angle) - z * math.sin(angle)
    visible = visibility >= MIN_VISIBILITY
    x_extent = max(float(np.max(np.abs(rotated[visible]), initial=0)), 0.05)
    y_extent = max(float(np.max(np.abs(y[visible]), initial=0)), 0.05)
    scale = min((width / 2 - 15) / x_extent, (height / 2 - 15) / y_extent, height * 0.45)
    return np.rint(np.column_stack((width / 2 + rotated * scale, height / 2 + y * scale))).astype(int)


def _render_frames(source, output, model, max_fps=30):
    import mediapipe as mp

    capture = cv2.VideoCapture(source)
    writer = None
    count = 0
    try:
        ok, frame = capture.read()
        if not ok:
            raise ValueError("Không đọc được video để phân tích.")
        source_height, source_width = frame.shape[:2]
        source_fps = capture.get(cv2.CAP_PROP_FPS)
        if not math.isfinite(source_fps) or source_fps <= 0:
            source_fps = 30.0
        step = max(1, math.ceil(source_fps / max_fps))
        output_fps = source_fps / step
        scale = min(480 / source_width, 720 / source_height)
        width = max(120, round(source_width * scale / 2) * 2)
        height = max(48, round(source_height * scale / 2) * 2)
        writer = cv2.VideoWriter(str(output), cv2.VideoWriter_fourcc(*"mp4v"), output_fps, (width * 3, height + 42))
        if not writer.isOpened():
            raise RuntimeError("Không mở được bộ ghi video phân tích.")
        options = mp.tasks.vision.PoseLandmarkerOptions(
            base_options=mp.tasks.BaseOptions(model_asset_path=str(model)),
            running_mode=mp.tasks.vision.RunningMode.VIDEO,
            num_poses=2,
            min_pose_detection_confidence=0.36,
            min_pose_presence_confidence=0.36,
            min_tracking_confidence=0.46,
        )
        previous_center = None
        previous_world = None
        with mp.tasks.vision.PoseLandmarker.create_from_options(options) as detector:
            while ok:
                video = cv2.resize(frame, (width, height), interpolation=cv2.INTER_AREA)
                rgb = cv2.cvtColor(video, cv2.COLOR_BGR2RGB)
                image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
                result = detector.detect_for_video(image, round(count * 1000 / output_fps))
                overlay = video.copy()
                skeleton = np.full_like(video, (23, 27, 37))
                if result.pose_landmarks and result.pose_world_landmarks:
                    candidates = [_pose_arrays(pose) for pose in result.pose_landmarks]
                    selected = _subject_index(candidates, previous_center)
                    pose = candidates[selected]
                    world = _pose_arrays(result.pose_world_landmarks[selected])[:, :3]
                    center = pose[TORSO, :2].mean(axis=0)
                    if previous_world is not None and np.linalg.norm(center - previous_center) < 0.14:
                        world = 0.66 * world + 0.34 * previous_world
                    previous_center, previous_world = center, world
                    _draw_pose(overlay, np.rint(pose[:, :2] * (width, height)).astype(int), pose[:, 3])
                    _draw_pose(skeleton, _project_3d(world, pose[:, 3], width, height), pose[:, 3])
                else:
                    for panel in (overlay, skeleton):
                        cv2.putText(panel, "Khong thay pose", (10, height // 2),
                                    cv2.FONT_HERSHEY_SIMPLEX, 0.4, (185, 194, 209), 1, cv2.LINE_AA)
                header = np.full((42, width * 3, 3), (31, 36, 48), dtype=np.uint8)
                for i, label in enumerate(("Video goc", "Pose 2D", "Xuong 3D")):
                    cv2.putText(header, label, (i * width + 12, 27),
                                cv2.FONT_HERSHEY_SIMPLEX, 0.52, (235, 240, 249), 1, cv2.LINE_AA)
                writer.write(np.vstack((header, np.hstack((video, overlay, skeleton)))))
                count += 1
                for _ in range(step):
                    ok, frame = capture.read()
                    if not ok:
                        break
        return count / output_fps
    finally:
        capture.release()
        if writer is not None:
            writer.release()


def render_pose_preview(source: str, output: Path, model: Path, ffmpeg: str, *, max_fps: int = 30) -> None:
    """Publish a playable H.264 file only after all frames have been encoded."""
    output.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=output.parent) as directory:
        raw = Path(directory) / "frames.mp4"
        encoded = Path(directory) / "preview.mp4"
        duration = _render_frames(source, raw, model, max_fps)
        subprocess.run(
            [ffmpeg, "-nostdin", "-v", "error", "-i", str(raw), "-i", source,
             "-map", "0:v:0", "-map", "1:a:0?", "-t", str(duration),
             "-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-pix_fmt", "yuv420p",
             "-c:a", "aac", "-movflags", "+faststart", str(encoded)],
            check=True, capture_output=True, timeout=300,
        )
        os.replace(encoded, output)
