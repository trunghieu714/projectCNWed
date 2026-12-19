from typing import List, Optional
from fastapi import APIRouter, BackgroundTasks, Depends, UploadFile, File, Form, HTTPException, Response, status
from sqlalchemy.orm import Session
from ....core.database import get_db
from ....models.entities import Course, User, UserRole, Exercise, SocialPost, Submission
from ....services.relationship_service import CourseService
from ....schemas.exercise import ExerciseResponse
from ....repositories.exercise_repository import ExerciseRepository
from ...deps import get_current_coach, get_current_user, validate_video_file

router = APIRouter()

@router.delete("/{exercise_id}", status_code=204)
def delete_exercise(exercise_id: int, db: Session = Depends(get_db),
                    user: User = Depends(get_current_coach)):
    exercise = db.query(Exercise).filter_by(id=exercise_id).with_for_update().first()
    if exercise is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy bài tập.")
    if user.role != UserRole.ADMIN and exercise.created_by != user.id:
        raise HTTPException(status_code=403, detail="Chỉ HLV tạo bài hoặc quản trị viên mới được xóa.")
    if db.query(Submission.id).filter_by(exercise_id=exercise_id).first() is not None:
        raise HTTPException(status_code=409, detail="Bài tập đã có bài nộp. Hãy giữ lại để bảo toàn điểm và lịch sử.")

    post = db.get(SocialPost, exercise.post_id) if exercise.post_id else None
    if post and post.exercise_id in (None, exercise_id) and post.submission_id is None:
        exercise.post_id = None
        db.flush()
        db.delete(post)
    db.delete(exercise)
    db.commit()
    return Response(status_code=204)

@router.get("/", response_model=List[ExerciseResponse])
def get_exercises(
    category: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
    course_id: Optional[int] = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    repo = ExerciseRepository(db)
    allowed = CourseService(db).accessible_ids(user)
    if course_id is not None and course_id not in allowed:
        raise HTTPException(status_code=403, detail="Bạn cần được duyệt vào lớp để xem bài tập.")
    return repo.get_all(category=category, skip=skip, limit=limit,
                        course_ids=allowed if course_id is None else {course_id})

@router.get("/{exercise_id}", response_model=ExerciseResponse)
def get_exercise_detail(exercise_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    repo = ExerciseRepository(db)
    exercise = repo.get_by_id(exercise_id)
    if not exercise:
        raise HTTPException(status_code=404, detail="Không tìm thấy bài tập.")
    if exercise.course_id not in CourseService(db).accessible_ids(user):
        raise HTTPException(status_code=403, detail="Bạn cần được duyệt vào lớp để xem bài tập.")
    return exercise

@router.post("/", response_model=ExerciseResponse, status_code=status.HTTP_201_CREATED)
async def create_exercise(
    background: BackgroundTasks,
    title: str = Form(...),
    category: str = Form(...),
    description: Optional[str] = Form(None),
    course_id: Optional[int] = Form(None),
    file: UploadFile = Depends(validate_video_file),
    current_coach: User = Depends(get_current_coach),
    db: Session = Depends(get_db)
):
    # Bài tập của GV chính là một bài đăng có video chuẩn (Slide 5 & add_post Slide 40):
    # tạo bài viết qua cùng nghiệp vụ với add_post để bài tập hiện trên bảng tin và HV bấm "Nộp bài" được
    from ....services.post_service import PostService
    if course_id is not None:
        course = db.get(Course, course_id)
        if not course or course.teacher_id != current_coach.id:
            raise HTTPException(status_code=403, detail="Chỉ giáo viên phụ trách mới được đăng bài mẫu cho lớp.")
    described = f"{title}\n{description}" if description else title
    post = PostService(db, background).add_post(current_coach, described, left_video=file)
    exercise = post.exercise
    if exercise is None:
        raise HTTPException(status_code=400, detail="Chỉ tài khoản giáo viên mới tạo được bài tập.")
    exercise.title = title
    exercise.category = category
    exercise.description = description
    db.commit()
    db.refresh(exercise)
    return exercise
