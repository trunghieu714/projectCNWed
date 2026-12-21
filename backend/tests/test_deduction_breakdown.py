import numpy as np
from ai_engine.scorers.pa_mpjpe_dtw_scorer import PAMPJPEDTWScorer


def test_deduction_breakdown_sums_to_final_score():
    rng = np.random.default_rng(42)
    t = np.linspace(0, 2 * np.pi, 40)
    base = np.zeros((40, 17, 3), dtype=np.float64)
    base[:, :, 0] = np.sin(t)[:, None]
    base[:, :, 1] = np.cos(t)[:, None]
    base[:, 12, 1] += 0.5  # Khuỷu tay trái

    # Tạo bài nộp có sai lệch rõ ở đoạn giữa (frame 15..28)
    stu = base.copy()
    stu[15:28, 12, 0] += 0.65
    stu[15:28, 13, 1] -= 0.45
    stu += rng.normal(0, 0.02, size=stu.shape)

    scorer = PAMPJPEDTWScorer(window_ratio=0.1, tolerance=0.12, max_error=0.45)
    res = scorer.evaluate({"joints_3d": base, "fps": 25.0}, {"joints_3d": stu, "fps": 25.0})

    deductions = res["deductions"]
    assert len(deductions) >= 1
    assert deductions[0]["score_before"] == 100.0
    assert deductions[-1]["score_after"] == res["final_score"]
    total_deducted = round(sum(d["deduction"] for d in deductions), 1)
    assert total_deducted == round(100.0 - res["final_score"], 1)
    for d in deductions:
        assert d["reason"]
        assert d["deduction"] > 0
