import os
import pytest
from ai_engine.factory import AIEngineFactory
from ai_engine.pipeline import SkillAssessmentPipeline

def test_demo_uses_local_model_and_separate_cache():
    from types import SimpleNamespace
    from ai_engine.models.yolo_estimator import YoloPoseEstimator

    config = SimpleNamespace(AI_FAST_DEMO=True, AI_ESTIMATOR_TYPE="remote,mock",
                             YOLO_POSE_WEIGHTS="yolo11n-pose.pt")
    demo = AIEngineFactory.create_pipeline_from_settings(config).estimator
    assert isinstance(demo, YoloPoseEstimator)
    assert demo.fast_demo and demo.sample_fps == 5
    assert demo.model_name != YoloPoseEstimator().model_name
    config.AI_FAST_DEMO = False
    assert not isinstance(AIEngineFactory.create_pipeline_from_settings(config).estimator, YoloPoseEstimator)

def test_pipeline_with_mock():
    """Kiểm tra Pipeline thực thi trơn tru với Mock Pose Estimator và Fused Video Renderer."""
    estimator = AIEngineFactory.create_estimator("mock")
    scorer = AIEngineFactory.create_scorer("dtw")
    visualizer = AIEngineFactory.create_visualizer("fused_video")
    
    pipeline = SkillAssessmentPipeline(
        estimator=estimator,
        scorer=scorer,
        visualizer=visualizer
    )
    
    output_dir = "storage/test_outputs"
    os.makedirs(output_dir, exist_ok=True)
    
    result = pipeline.run_assessment(
        coach_video_path="mock_coach.mp4",
        student_video_path="mock_student.mp4",
        output_dir=output_dir
    )
    
    assert "score" in result
    assert "summary" in result
    assert "fused_video_url" in result
    assert result["score"] >= 0.0
    assert result["is_simulated"] is True
    assert "Điểm mô phỏng" in result["summary"]
    assert result["sides"]["left"]["coach_pose_source"] == "mock"


def test_two_view_reconstruction_with_known_cameras():
    import numpy as np
    from ai_engine.fusion.two_view import fuse_two_views

    p1 = np.array([[800., 0, 320, 0], [0, 800, 240, 0], [0, 0, 1, 0]])
    p2 = p1.copy()
    p2[0, 3] = -400.
    xyz = np.random.default_rng(42).uniform(-0.5, 0.5, (17, 3))
    xyz[:, 2] += 4
    frames = np.stack([xyz + [dx, 0, 0] for dx in (0, 0.1, 0.25, 0.3)])

    def camera(p):
        homogeneous = np.concatenate([frames, np.ones((len(frames), 17, 1))], axis=2)
        uvw = homogeneous @ p.T
        return {"keypoints_2d": uvw[:, :, :2] / uvw[:, :, 2:], "frame_indices": list(range(len(frames)))}

    result = fuse_two_views(camera(p1), camera(p2), p1, p2)
    np.testing.assert_allclose(result["joints_3d"], frames, atol=1e-6)
