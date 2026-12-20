from pathlib import Path
from typing import List, Literal, Optional
from fastapi import APIRouter, Depends, File, UploadFile, Form, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from ....core.database import get_db
from ....services.video_service import save_video_upload, to_fs
from ....services.submission_service import SubmissionService
from ....services.relationship_service import CourseService
from ....services.notification_service import NotificationService
from ....services.post_service import PostService
from ....services.pose_preview import pose_preview_path
from ....schemas.submission import SubmissionResponse
from ....models.entities import Exercise, Submission, User, UserRole
from ...deps import get_current_user, validate_video_file

router = APIRouter()


def _get_viewable_submission(db: Session, submission_id: int, user: User) -> Submission:
    submission = SubmissionService(db).get_submission_detail(submission_id)
    if submission is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy bài nộp.")
    teacher_id = submission.exercise.created_by if submission.exercise else None
    if user.role != UserRole.ADMIN and user.id not in (submission.student_id, teacher_id):
        raise HTTPException(status_code=403, detail="Bạn không có quyền xem bài nộp này.")
    if (submission.exercise and submission.exercise.course_id is not None
            and submission.exercise.course_id not in CourseService(db).accessible_ids(user)):
        raise HTTPException(status_code=403, detail="Bài nộp này thuộc lớp mà bạn không còn quyền truy cập.")
    return submission


@router.post("/submit", response_model=SubmissionResponse, status_code=status.HTTP_202_ACCEPTED)
async def submit_video(
    exercise_id: int = Form(...),
    file: UploadFile | None = File(None),
    left_video: UploadFile | None = File(None),
    right_video: UploadFile | None = File(None),
    share_to_class_feed: bool = Form(False),
    described: str = Form(""),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Endpoint nhận video bài tập:
    1. Xác thực người dùng qua JWT Bearer token
    2. Xác thực định dạng và dung lượng video
    3. Đẩy sang Celery Worker xử lý bất đồng bộ
    """
    exercise = db.get(Exercise, exercise_id)
    if exercise is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy bài tập.")
    if exercise.course_id is None or exercise.course_id not in CourseService(db).accessible_ids(current_user):
        raise HTTPException(status_code=403, detail="Bạn cần được duyệt vào lớp để nộp bài.")
    if file and left_video:
        raise HTTPException(status_code=422, detail="Chỉ gửi một video cho góc quay chính.")
    left_video = left_video or file
    if not (left_video or right_video):
        raise HTTPException(status_code=422, detail="Bài nộp cần ít nhất một video.")
    if current_user.role == UserRole.COACH and current_user.id != exercise.created_by:
        raise HTTPException(status_code=403, detail="Bạn không thể nộp bài tập của huấn luyện viên khác.")
    for video in (left_video, right_video):
        if video:
            await validate_video_file(video)

    service = SubmissionService(db)
    if share_to_class_feed:
        post = PostService(db).add_post(
            current_user, described.strip() or f"Bài nộp thực hành: {exercise.title}",
            left_video, right_video, course_id=exercise.course_id, exercise_id=exercise.id,
            legacy_ids=True,
        )
        return service.get_submission_detail(post.submission_id)

    prefix = f"user_{current_user.id}_ex_{exercise_id}"
    primary_path = save_video_upload(left_video or right_video, prefix)
    try:
        right_path = save_video_upload(right_video, f"{prefix}_right") if left_video and right_video else None
    except Exception:
        Path(to_fs(primary_path)).unlink(missing_ok=True)
        raise
    submission = service.submit_exercise(exercise_id, current_user.id, primary_path, right_video_path=right_path)
    if exercise.created_by != current_user.id:
        NotificationService(db).notify(
            exercise.created_by, "submission_private", "Học viên nộp bài",
            f"{current_user.full_name or current_user.username} vừa nộp bài tập của bạn.",
            submission.id, current_user.id,
        )
    return submission

@router.get("/my-history", response_model=List[SubmissionResponse])
def get_my_submissions(
    exercise_id: Optional[int] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    service = SubmissionService(db)
    return service.get_student_submissions(current_user.id, exercise_id)

@router.get("/{submission_id}", response_model=SubmissionResponse)
def get_submission(
    submission_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return _get_viewable_submission(db, submission_id, current_user)

@router.get("/exercise/{exercise_id}", response_model=List[SubmissionResponse])
def get_exercise_submissions(
    exercise_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Lấy danh sách các bài nộp của học viên cho bài tập cụ thể (phục vụ HLV theo dõi)."""
    exercise = db.get(Exercise, exercise_id)
    if exercise is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy bài tập.")
    if current_user.role != UserRole.ADMIN and current_user.id != exercise.created_by:
        raise HTTPException(status_code=403, detail="Bạn không có quyền xem danh sách bài nộp của bài tập này.")
    return SubmissionService(db).get_exercise_submissions(exercise_id)


@router.get("/{submission_id}/pose-preview/{angle}")
def get_pose_preview(
    submission_id: int,
    angle: Literal["1", "2"],
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sub = _get_viewable_submission(db, submission_id, current_user)
    path = pose_preview_path(sub.id, int(angle))
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Chưa có video phân tích.")
    return FileResponse(path, media_type="video/mp4", headers={"Cache-Control": "private, no-store"})
