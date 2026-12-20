"""Phân quyền tệp video và kết quả được phục vụ từ /storage."""
import re
from typing import Optional

from fastapi import HTTPException
from sqlalchemy import or_
from sqlalchemy.orm import Session

from ..models.entities import Exercise, PostImage, SocialPost, Submission, User, UserRole
from .relationship_service import CourseService


def check_storage_access(db: Session, file_path: str, viewer: Optional[User]) -> None:
    if file_path.startswith("avatars/"):
        return

    courses = CourseService(db).accessible_ids(viewer)
    result = re.fullmatch(r"outputs/sub_(\d+)/.+", file_path)
    if result:
        submission = db.get(Submission, int(result.group(1)))
        if submission and viewer:
            exercise = submission.exercise
            if (viewer.role == UserRole.ADMIN or
                viewer.id == exercise.created_by or
                (viewer.id == submission.student_id and (exercise.course_id is None or exercise.course_id in courses))):
                return
        raise HTTPException(403, "Bạn không có quyền xem kết quả bài nộp này.")

    urls = [f"/storage/{file_path}", f"storage/{file_path}"]
    exercises = db.query(Exercise).filter(or_(
        Exercise.coach_video_url.in_(urls), Exercise.coach_video_right_url.in_(urls),
    )).all()
    submissions = db.query(Submission).filter(or_(
        Submission.student_video_url.in_(urls), Submission.student_video_right_url.in_(urls),
        Submission.fused_video_url.in_(urls),
    )).all()
    posts = db.query(SocialPost).filter(or_(
        SocialPost.video_left_url.in_(urls), SocialPost.video_right_url.in_(urls),
        SocialPost.video_fused_url.in_(urls), SocialPost.thumbnail_url.in_(urls),
        SocialPost.images.any(PostImage.url.in_(urls)),
    )).all()
    if not (exercises or submissions or posts):
        raise HTTPException(404, "Không tìm thấy tệp.")

    private_courses = {e.course_id for e in exercises} | {p.course_id for p in posts}
    private_courses.update(s.exercise.course_id for s in submissions)
    private_courses.discard(None)
    if not private_courses.issubset(courses):
        raise HTTPException(403, "Tệp này chỉ dành cho thành viên của lớp.")
    shared_submission_ids = {post.submission_id for post in posts if post.course_id in courses}
    for submission in submissions:
        if submission.id in shared_submission_ids or (
            viewer and (viewer.role == UserRole.ADMIN or viewer.id in (
                submission.student_id, submission.exercise.created_by,
            ))
        ):
            continue
        raise HTTPException(403, "Bạn không có quyền xem video bài nộp riêng tư.")
    if not private_courses and (exercises or submissions) and not posts:
        allowed = viewer and (
            viewer.role == UserRole.ADMIN or
            any(e.created_by == viewer.id for e in exercises) or
            any(viewer.id in (s.student_id, s.exercise.created_by) for s in submissions)
        )
        if not allowed:
            raise HTTPException(403, "Bạn không có quyền xem tệp này.")
