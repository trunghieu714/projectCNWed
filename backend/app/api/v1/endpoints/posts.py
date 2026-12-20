from pathlib import Path
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from PIL import Image, UnidentifiedImageError
from ....core.config import settings
from ....core.database import get_db
from ....core.text_rules import exceeds_word_limit
from ....core.errors import no_access, param_invalid
from ....models.entities import Exercise, Submission, User
from ....schemas.post import PostCreate
from ....schemas.comment import CommentCreate
from ....schemas.response import ApiResponse, ErrorCodes
from ....repositories.social_repository import SocialRepository
from ....services.post_service import PostService
from ....services.video_service import save_image_upload, save_video_upload, to_fs
from ...deps import get_current_user

router = APIRouter()
MAX_POST_IMAGES = 4

@router.get("/")
def get_community_feed(
    skip: int = 0,
    limit: int = 30,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Bản tin chung chứa bài công khai và ẩn bài của người bị chặn."""
    service = PostService(db)
    data = service.list_posts(current_user, index=skip, count=limit)
    return data["posts"]

@router.post("/", status_code=status.HTTP_201_CREATED)
def create_post(
    post_in: PostCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Đăng bài văn bản hoặc chia sẻ kết quả bài nộp."""
    return _create_feed_post(post_in, current_user, db)

@router.post("/media", status_code=status.HTTP_201_CREATED)
def create_post_with_media(
    content: str = Form(""),
    course_id: Optional[int] = Form(None),
    submission_id: Optional[int] = Form(None),
    images: List[UploadFile] = File(default=[]),
    video: Optional[UploadFile] = File(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Đăng ảnh hoặc video vào Bảng tin chung hoặc Bảng tin lớp."""
    post = PostCreate(content=content.strip(), course_id=course_id, submission_id=submission_id)
    if not (post.content or images or video or submission_id):
        raise param_invalid("Hãy nhập nội dung hoặc thêm ảnh, video.")
    if images and len(images) > MAX_POST_IMAGES:
        raise param_invalid(f"Mỗi bài viết được đăng tối đa {MAX_POST_IMAGES} ảnh.")
    return _create_feed_post(post, current_user, db, images=images, video=video)

def _create_feed_post(
    post_in: PostCreate, current_user: User, db: Session, *,
    images: Optional[List[UploadFile]] = None, video: Optional[UploadFile] = None,
):
    if exceeds_word_limit(post_in.content, settings.MAX_WORDS):
        raise HTTPException(status_code=400, detail={"code": ErrorCodes.PARAMETER_VALUE_INVALID,
                                                     "message": f"Nội dung vượt quá {settings.MAX_WORDS} từ."})
    service = PostService(db)
    course_id = post_in.course_id
    exercise = db.get(Exercise, post_in.exercise_id) if post_in.exercise_id is not None else None
    if post_in.exercise_id is not None and exercise is None:
        raise param_invalid("Không tìm thấy bài tập.")
    if post_in.submission_id is not None:
        submission = db.get(Submission, post_in.submission_id)
        if not submission or submission.student_id != current_user.id:
            raise no_access("Bạn chỉ có thể chia sẻ bài nộp của mình.")
        if exercise and exercise.id != submission.exercise_id:
            raise param_invalid("Bài nộp không thuộc bài tập đã chọn.")
        exercise = submission.exercise
        if not exercise or exercise.course_id is None:
            raise param_invalid("Chỉ có thể chia sẻ bài nộp vào bảng tin của lớp.")
    if exercise:
        if course_id is not None and course_id != exercise.course_id:
            raise param_invalid("Bài tập không thuộc lớp đã chọn.")
        course_id = exercise.course_id
    if course_id is not None and course_id not in service.courses.accessible_ids(current_user):
        raise no_access("Bạn cần được duyệt vào lớp để đăng bài.")
    repo = SocialRepository(db)
    image_urls = []
    video_url = None
    try:
        for image in images or []:
            if image.size is not None and image.size > settings.MAX_AVATAR_SIZE_MB * 1024 * 1024:
                raise param_invalid(f"Mỗi ảnh tối đa {settings.MAX_AVATAR_SIZE_MB} MB.")
            try:
                with Image.open(image.file, formats=["JPEG", "PNG", "WEBP", "GIF"]) as uploaded:
                    uploaded.verify()
            except (UnidentifiedImageError, OSError, SyntaxError, Image.DecompressionBombError):
                raise param_invalid("Ảnh không hợp lệ. Chọn ảnh JPG, PNG, WebP hoặc GIF.")
            image.file.seek(0)
            image_urls.append(save_image_upload(image, f"post_u{current_user.id}_image", settings.UPLOAD_DIR))
        if video:
            video_url = save_video_upload(video, f"post_u{current_user.id}_video")
        post = repo.create(
            user_id=current_user.id,
            content=post_in.content,
            submission_id=post_in.submission_id,
            course_id=course_id,
            exercise_id=exercise.id if exercise else None,
            video_left_url=video_url or post_in.video_left_url,
            video_right_url=post_in.video_right_url,
            video_fused_url=post_in.video_fused_url,
            image_urls=image_urls,
        )
    except Exception:
        db.rollback()
        for url in image_urls + ([video_url] if video_url else []):
            Path(to_fs(url)).unlink(missing_ok=True)
        raise
    return service.serialize(post, current_user)

@router.post("/add_post", response_model=ApiResponse[Dict[str, Any]], status_code=status.HTTP_201_CREATED)
def add_post_multipart(
    background: BackgroundTasks,
    described: Optional[str] = Form(None),
    course_id: Optional[int] = Form(None),
    exercise_id: Optional[int] = Form(None),
    device_master: Optional[str] = Form(None),
    device_slave: Optional[str] = Form(None),
    left_video: Optional[UploadFile] = File(None),
    right_video: Optional[UploadFile] = File(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    API add_post (Slide 6 & Slide 40 Tuần 2) - phiên bản REST, dùng chung nghiệp vụ với POST /api/add_post.
    exercise_id ở API v1 là id bảng exercises (API theo đặc tả dùng id bài viết của GV).
    """
    post = PostService(db, background).add_post(
        current_user, described, left_video, right_video, course_id=course_id, exercise_id=exercise_id,
        device_master=device_master, device_slave=device_slave, legacy_ids=True,
    )
    return ApiResponse(
        code=ErrorCodes.OK,
        message="Đăng bài thành công.",
        data={
            "id": post.id,
            "submission_id": post.submission_id,
            "content": post.content,
            "video_left_url": post.video_left_url,
            "video_right_url": post.video_right_url,
            "video_fused_url": post.video_fused_url,
            "created_at": str(post.created_at)
        }
    )

@router.post("/{post_id}/edit_post", response_model=ApiResponse[Dict[str, Any]])
def edit_post(
    post_id: int,
    background: BackgroundTasks,
    described: Optional[str] = Form(None),
    video_indices: Optional[str] = Form(None),
    left_video: Optional[UploadFile] = File(None),
    right_video: Optional[UploadFile] = File(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """API edit_post (Slide 7 & Slide 35-41 Tuần 3): video_indices = L | R | LR chỉ rõ video bị thay."""
    post = PostService(db, background).edit_post(current_user, post_id, described, video_indices, left_video, right_video)
    return ApiResponse(
        code=ErrorCodes.OK,
        message="Chỉnh sửa bài viết thành công.",
        data={
            "id": post.id,
            "content": post.content,
            "video_left_url": post.video_left_url,
            "video_right_url": post.video_right_url,
            "video_fused_url": post.video_fused_url,
            "edited_times": post.edited_times,
            "updated_at": str(post.updated_at)
        }
    )

@router.delete("/{post_id}", response_model=ApiResponse[Dict[str, Any]])
def delete_post(post_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    PostService(db).delete_post(current_user, post_id)
    return ApiResponse(code=ErrorCodes.OK, message="Xóa bài thành công.", data={"id": post_id})

@router.post("/{post_id}/comments", response_model=ApiResponse[Dict[str, Any]], status_code=status.HTTP_201_CREATED)
def create_comment(
    post_id: int,
    comment_in: CommentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Người dùng bình luận vào bài viết (tối đa 500 từ, chỉ văn bản / link / emoticon)."""
    service = PostService(db)
    comment = service.create_comment(current_user, post_id, comment_in.content)
    return ApiResponse(code=ErrorCodes.OK, message="Bình luận thành công.", data=service.serialize_comment(comment, current_user))

@router.get("/{post_id}/comments", response_model=ApiResponse[List[Dict[str, Any]]])
def get_comments(
    post_id: int,
    skip: int = 0,
    limit: int = 50,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Danh sách bình luận (gồm bình luận chấm điểm của AI Bot)."""
    return ApiResponse(code=ErrorCodes.OK, message="OK", data=PostService(db).get_comments(current_user, post_id, skip, limit))

@router.post("/{post_id}/like")
def like_post(
    post_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Like / bỏ like (mỗi người chỉ một lượt thích cho mỗi bài)."""
    liked, count = PostService(db).toggle_like(current_user, post_id)
    return {"status": "success", "likes_count": count, "is_liked": liked}
