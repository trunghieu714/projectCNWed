from tests.helpers import make_video_bytes
import os
import io
import pytest
from fastapi.testclient import TestClient
from PIL import Image
from main import app
from app.core.database import Base, SessionLocal, engine, init_db
from app.core.security import create_access_token
from app.core.text_rules import PASSWORD_INVALID_MSG
from app.models.entities import Course, CourseMember, EnrollmentStatus, Exercise, Notification, SocialPost, Submission, UserRole
from app.repositories.user_repository import UserRepository

client = TestClient(app)

@pytest.fixture(scope="module", autouse=True)
def setup_test_db():
    init_db()
    yield

@pytest.mark.parametrize("password", ["Ab123", "a" * 31, "Ab123!", "Abc 123", "Đ12345", "Abc123\n"])
def test_register_rejects_invalid_password_format(password):
    response = client.post("/api/v1/auth/register", json={
        "username": "password_format_test",
        "email": "password_format_test@example.com",
        "password": password,
    })
    assert response.status_code == 400
    assert response.json()["detail"] == PASSWORD_INVALID_MSG

def test_public_registration_rejects_admin_role():
    response = client.post("/api/v1/auth/register", json={
        "username": "public_role_test",
        "password": "Abc123",
        "role": UserRole.ADMIN.value,
    })
    assert response.status_code == 403


def test_register_accepts_valid_password_format():
    response = client.post("/api/v1/auth/register", json={
        "username": "valid_password_format_test",
        "email": "valid_password_format_test@example.com",
        "password": "Abc123",
    })
    assert response.status_code == 201

def test_login_accepts_existing_password_with_symbol():
    with SessionLocal() as db:
        UserRepository(db).create(
            username="legacy_password_format_test",
            email="legacy_password_format_test@example.com",
            password="Legacy123!",
            role=UserRole.STUDENT,
        )
    response = client.post("/api/v1/auth/login", data={
        "username": "legacy_password_format_test",
        "password": "Legacy123!",
    })
    assert response.status_code == 200

def test_rest_comment_uses_post_id_from_url():
    with SessionLocal() as db:
        user = UserRepository(db).create(username="rest_comment_author", password="Abc123")
        post = SocialPost(user_id=user.id, content="Bài kiểm thử bình luận")
        db.add(post)
        db.commit()
        post_id = post.id
        headers = {"Authorization": f"Bearer {create_access_token(user.id, user.role.value)}"}

    url = f"/api/v1/posts/{post_id}/comments"
    created = client.post(url, headers=headers, json={"content": "Bình luận từ web"})
    assert created.status_code == 201
    comment = created.json()["data"]
    assert (comment["post_id"], comment["content"]) == (post_id, "Bình luận từ web")

    legacy = client.post(url, headers=headers, json={"post_id": post_id, "content": "Bình luận từ client cũ"})
    assert legacy.status_code == 201
    stored = client.get(url, headers=headers).json()["data"]
    assert [item["id"] for item in stored] == [comment["id"], legacy.json()["data"]["id"]]

def test_private_class_board_is_separate_from_public_feed():
    with SessionLocal() as db:
        repo = UserRepository(db)
        teacher = repo.create(username="private_board_teacher", role=UserRole.COACH, password="Abc123")
        approved = repo.create(username="private_board_member", password="Abc123")
        pending = repo.create(username="private_board_pending", password="Abc123")
        course = Course(title="Lớp kiểm thử riêng tư", teacher_id=teacher.id)
        db.add(course)
        db.flush()
        course_id = course.id
        db.add_all([
            CourseMember(course_id=course_id, student_id=approved.id, status=EnrollmentStatus.APPROVED),
            CourseMember(course_id=course_id, student_id=pending.id, status=EnrollmentStatus.PENDING),
        ])
        db.commit()
        headers = {
            user.username: {"Authorization": f"Bearer {create_access_token(user.id, user.role.value)}"}
            for user in (teacher, approved, pending)
        }
    member = headers["private_board_member"]
    waiting = headers["private_board_pending"]
    board = f"/api/v1/courses/{course_id}/feed"
    assert client.get(board).status_code == 401
    assert client.get(board, headers=waiting).status_code == 403
    payload = {"content": "Tin lớp riêng", "course_id": course_id}
    assert client.post("/api/v1/posts/", headers=waiting, json=payload).status_code == 403
    created = client.post("/api/v1/posts/", headers=member, json=payload)
    assert created.status_code == 201
    post_id = created.json()["id"]
    assert any(post["id"] == post_id for post in client.get(board, headers=member).json())
    assert all(post["id"] != post_id for post in client.get("/api/v1/posts/", headers=member).json())
    assert client.post("/api/get_post", data={"id": post_id}).status_code == 401
    assert client.post(f"/api/v1/posts/{post_id}/like", headers=waiting).status_code == 403

    photo = io.BytesIO()
    Image.new("RGB", (16, 16), "teal").save(photo, format="PNG")
    media = client.post("/api/v1/posts/media", headers=member, data={"course_id": course_id},
                        files={"images": ("class.png", photo.getvalue(), "image/png")})
    assert media.status_code == 201
    private_url, = media.json()["image_urls"]
    assert client.get(private_url, headers=member).content == photo.getvalue()
    assert client.get(private_url, headers=waiting).status_code == 403
    assert client.get(private_url).status_code == 401

def test_guests_cannot_read_app_content():
    guest = TestClient(app)
    for path in ("posts/", "posts/1/comments", "exercises/", "exercises/1", "courses/", "courses/1"):
        assert guest.get(f"/api/v1/{path}").status_code == 401
    for name in ("get_post", "get_list_posts", "get_comment", "search", "get_user_info",
                 "get_list_courses", "get_list_students", "check_new_item"):
        for prefix in ("api", "it4788"):
            assert guest.post(f"/{prefix}/{name}", data={"id": 1, "user_id": 1, "keyword": "abc"}).status_code == 401


def test_my_history_filters_exercise_before_applying_limit():
    with SessionLocal() as db:
        repo = UserRepository(db)
        teacher = repo.create(username="history_filter_teacher", role=UserRole.COACH, password="Abc123")
        student = repo.create(username="history_filter_student", password="Abc123")
        other = repo.create(username="history_filter_other", password="Abc123")
        first = Exercise(title="Bài tập 1", category="general", coach_video_url="/storage/coach.mp4", created_by=teacher.id)
        second = Exercise(title="Bài tập 2", category="general", coach_video_url="/storage/coach.mp4", created_by=teacher.id)
        db.add_all([first, second])
        db.flush()
        old = [Submission(exercise_id=first.id, student_id=student.id, student_video_url="/storage/old.mp4") for _ in range(21)]
        db.add_all(old)
        db.flush()
        old_ids = {submission.id for submission in old}
        db.add_all(Submission(exercise_id=second.id, student_id=student.id, student_video_url="/storage/new.mp4") for _ in range(20))
        db.add(Submission(exercise_id=first.id, student_id=other.id, student_video_url="/storage/other.mp4"))
        db.commit()
        exercise_id = first.id
        headers = {"Authorization": f"Bearer {create_access_token(student.id, student.role.value)}"}

    url = "/api/v1/submissions/my-history"
    recent = client.get(url, headers=headers)
    assert recent.status_code == 200
    assert len(recent.json()) == 20 and all(item["exercise_id"] != exercise_id for item in recent.json())

    history = client.get(url, params={"exercise_id": exercise_id}, headers=headers)
    assert history.status_code == 200
    assert {item["id"] for item in history.json()} == old_ids


def test_feed_post_accepts_images_and_video_without_caption():
    with SessionLocal() as db:
        user = UserRepository(db).create(username="media_post_coach", role=UserRole.COACH, password="Abc123")
        headers = {"Authorization": f"Bearer {create_access_token(user.id, user.role.value)}"}
    photo = io.BytesIO()
    Image.new("RGB", (16, 16), "teal").save(photo, format="PNG")
    response = client.post("/api/v1/posts/media", headers=headers, files=[
        ("images", ("first.png", photo.getvalue(), "image/png")),
        ("images", ("second.png", photo.getvalue(), "image/png")),
        ("video", ("clip.mp4", make_video_bytes(seed=3), "video/mp4")),
    ])
    assert response.status_code == 201, response.text
    post = response.json()
    assert post["content"] == "" and not post["is_exercise"]
    assert post["internal_course_id"] is None and len(post["image_urls"]) == 2
    assert client.get(post["video_left_url"], headers={**headers, "Range": "bytes=0-31"}).status_code == 206
    assert client.get(post["image_urls"][0]).status_code == 401
    assert client.get(post["video_left_url"]).status_code == 401
    assert client.get(post["image_urls"][0], headers=headers).content == photo.getvalue()
    assert any(item["id"] == post["id"] and item["image_urls"] == post["image_urls"]
               for item in client.get("/api/v1/posts/", headers=headers).json())

def test_rest_submission_access_is_limited_to_owner_teacher_and_admin(tmp_path, monkeypatch):
    with SessionLocal() as db:
        repo = UserRepository(db)
        roles = {
            "owner": UserRole.STUDENT,
            "teacher": UserRole.COACH,
            "admin": UserRole.ADMIN,
            "other_student": UserRole.STUDENT,
            "other_coach": UserRole.COACH,
        }
        users = {name: repo.create(username=f"rest_submission_{name}", role=role, password="Abc123")
                 for name, role in roles.items()}
        exercise = Exercise(title="Bài kiểm thử phân quyền", category="general",
                            coach_video_url="/storage/coach.mp4", created_by=users["teacher"].id)
        submission = Submission(exercise=exercise, student_id=users["owner"].id,
                                student_video_url="/storage/student.mp4")
        db.add(submission)
        db.commit()
        exercise_id, submission_id = exercise.id, submission.id
        headers = {name: {"Authorization": f"Bearer {create_access_token(user.id, user.role.value)}"}
                   for name, user in users.items()}

    from app.core.config import settings
    monkeypatch.setattr(settings, "POSE_PREVIEW_DIR", str(tmp_path))
    preview = tmp_path / str(submission_id) / "video-1.mp4"
    preview.parent.mkdir()
    preview.write_bytes(b"preview fixture")

    detail_url = f"/api/v1/submissions/{submission_id}"
    preview_url = f"{detail_url}/pose-preview/1"
    exercise_url = f"/api/v1/submissions/exercise/{exercise_id}"
    history_url = "/api/v1/submissions/my-history"
    for user in ("owner", "teacher", "admin"):
        assert client.get(detail_url, headers=headers[user]).json()["id"] == submission_id
        assert client.get(preview_url, headers=headers[user]).content == b"preview fixture"
    for user in ("teacher", "admin"):
        assert [row["id"] for row in client.get(exercise_url, headers=headers[user]).json()] == [submission_id]
    assert [row["id"] for row in client.get(history_url, headers=headers["owner"]).json()] == [submission_id]
    assert client.get(history_url, headers=headers["other_student"]).json() == []
    for user in ("other_student", "other_coach"):
        assert client.get(detail_url, headers=headers[user]).status_code == 403
        assert client.get(preview_url, headers=headers[user]).status_code == 403
    for user in ("owner", "other_student", "other_coach"):
        assert client.get(exercise_url, headers=headers[user]).status_code == 403
    for url in (detail_url, preview_url, exercise_url):
        assert client.get(url).status_code == 401
    assert client.get("/api/v1/submissions/-1", headers=headers["owner"]).status_code == 404

@pytest.mark.parametrize("share", [False, True])
def test_submission_visibility_and_score_notification(share):
    with SessionLocal() as db:
        repo = UserRepository(db)
        users = {name: repo.create(username=f"visibility_{share}_{name}", role=role, password="Abc123")
                 for name, role in (("teacher", UserRole.COACH), ("owner", UserRole.STUDENT),
                                    ("peer", UserRole.STUDENT), ("outsider", UserRole.STUDENT))}
        course = Course(title="Lớp kiểm thử quyền riêng tư", teacher_id=users["teacher"].id)
        db.add(course)
        db.flush()
        course_id = course.id
        db.add_all(CourseMember(course_id=course_id, student_id=users[name].id) for name in ("owner", "peer"))
        coach_path = f"storage/coach_samples/visibility_{share}.mp4"
        os.makedirs(os.path.dirname(coach_path), exist_ok=True)
        video = make_video_bytes(seconds=2)
        with open(coach_path, "wb") as f:
            f.write(video)
        exercise = Exercise(title="Bài tập riêng tư", category="general", course_id=course_id,
                            coach_video_url=f"/{coach_path}", created_by=users["teacher"].id)
        db.add(exercise)
        db.commit()
        exercise_id = exercise.id
        owner_id = users["owner"].id
        tokens = {name: create_access_token(user.id, user.role.value) for name, user in users.items()}
        headers = {name: {"Authorization": f"Bearer {token}"} for name, token in tokens.items()}

    response = client.post("/api/v1/submissions/submit", headers=headers["owner"],
                           data={"exercise_id": exercise_id, "share_to_class_feed": str(share).lower()},
                           files={"left_video": ("left.mp4", video, "video/mp4"),
                                  "right_video": ("right.mp4", video, "video/mp4")})
    assert response.status_code == 202, response.text
    submitted = response.json()
    submission_id = submitted["id"]
    assert submitted["status"] == "COMPLETED"
    assert submitted["feedback_text"]
    assert submitted["score"] is not None
    result_url = f"/api/v1/submissions/{submission_id}"
    course_url = f"/api/v1/courses/{course_id}/feed"
    assert client.get(result_url, headers=headers["teacher"]).status_code == 200
    assert client.get(result_url, headers=headers["peer"]).status_code == 403
    for url in (submitted["student_video_url"], submitted["student_video_right_url"]):
        assert client.get(url, headers=headers["teacher"]).status_code == 200
        assert client.get(url, headers=headers["peer"]).status_code == (200 if share else 403)
        assert client.get(url, headers=headers["outsider"]).status_code == 403
    assert client.get(submitted["report_html_url"], headers=headers["peer"]).status_code == 403
    with TestClient(app, base_url="https://testserver") as media_client:
        media_path = submitted["student_video_url"]
        assert media_client.get(media_path).status_code == 401
        session = media_client.get("/api/v1/auth/me", headers=headers["owner"])
        assert session.status_code == 200
        assert session.headers["cache-control"] == "private, no-store"
        assert "Secure" in session.headers["set-cookie"]
        assert media_client.get(media_path, headers={"Range": "bytes=0-31"}).status_code == 206
        report = media_client.get(submitted["report_html_url"])
        assert report.status_code == 200
        assert report.headers["content-security-policy"] == "sandbox allow-scripts"
        assert media_client.delete("/api/v1/auth/media-session").status_code == 204
        assert media_client.get(media_path).status_code == 401
    assert client.get(course_url, headers=headers["outsider"]).status_code != 200
    feed_posts = client.get(course_url, headers=headers["peer"]).json()
    assert any(p["submission_id"] == submission_id for p in feed_posts) == share
    assert all(p["submission_id"] != submission_id for p in client.get("/api/v1/posts/", headers=headers["owner"]).json())
    with SessionLocal() as db:
        post = db.query(SocialPost).filter_by(submission_id=submission_id).one_or_none()
        assert (post is not None) == share
        if post:
            db.add(Notification(user_id=owner_id, type="score", object_id=post.id, title="Điểm cũ"))
            db.commit()

    notifications = client.post("/api/get_notification", data={"token": tokens["owner"]}).json()["data"]["notifications"]
    assert any(n["type"] == "score_result" and n["submission_id"] == submission_id for n in notifications)
    if share:
        assert any(n["type"] == "score" and n["submission_id"] == submission_id for n in notifications)


def test_full_api_workflow():
    # 1. Test Root Endpoint
    res_root = client.get("/")
    assert res_root.status_code == 200
    assert res_root.json()["status"] == "online"

    # 2. Đăng ký tài khoản Huấn luyện viên (Coach)
    coach_payload = {
        "username": "coach_hoang",
        "email": "coach_hoang@example.com",
        "password": "Password123",
        "full_name": "Hoàng Minh",
        "role": "coach"
    }
    res_reg_coach = client.post("/api/v1/auth/register", json=coach_payload)
    assert res_reg_coach.status_code in [201, 400]  # 400 nếu đã tồn tại từ lần chạy trước

    # 3. Đăng nhập HLV để lấy JWT Token
    res_login_coach = client.post(
        "/api/v1/auth/login",
        data={"username": "coach_hoang", "password": "Password123"}
    )
    assert res_login_coach.status_code == 200
    coach_token = res_login_coach.json()["access_token"]
    coach_headers = {"Authorization": f"Bearer {coach_token}"}

    # 4. Kiểm tra Endpoint /auth/me
    res_me = client.get("/api/v1/auth/me", headers=coach_headers)
    assert res_me.status_code == 200
    assert res_me.json()["username"] == "coach_hoang"
    assert res_me.json()["role"] == "coach"

    # 5. Huấn luyện viên tạo bài tập mới
    fake_video_content = make_video_bytes(seed=1)
    video_file = ("sample_coach.mp4", io.BytesIO(fake_video_content), "video/mp4")
    res_create_ex = client.post(
        "/api/v1/exercises/",
        headers=coach_headers,
        data={
            "title": "Động tác Chào Điều lệnh Chuẩn",
            "category": "military",
            "description": "Hướng dẫn thực hiện động tác đứng nghiêm và đưa tay chào đúng góc độ."
        },
        files={"file": video_file}
    )
    assert res_create_ex.status_code == 201
    exercise_id = res_create_ex.json()["id"]
    course_id = res_create_ex.json()["course_id"]

    # 6. Bài tập của lớp không xuất hiện với khách.
    res_ex_list = client.get("/api/v1/exercises/")
    assert res_ex_list.status_code == 401

    # 7. Đăng ký & Đăng nhập tài khoản Học viên (Student)
    student_payload = {
        "username": "student_nam",
        "email": "student_nam@example.com",
        "password": "Password123",
        "full_name": "Lê Văn Nam",
        "role": "student"
    }
    client.post("/api/v1/auth/register", json=student_payload)
    res_login_student = client.post(
        "/api/v1/auth/login",
        data={"username": "student_nam", "password": "Password123"}
    )
    assert res_login_student.status_code == 200
    student_token = res_login_student.json()["access_token"]
    student_headers = {"Authorization": f"Bearer {student_token}"}
    assert client.get(f"/api/v1/exercises/{exercise_id}", headers=student_headers).status_code == 403
    assert client.post(f"/api/v1/courses/{course_id}/enroll", headers=student_headers).status_code == 200
    assert client.get(f"/api/v1/courses/{course_id}/feed", headers=student_headers).status_code == 403
    assert client.get(f"/api/v1/exercises/{exercise_id}", headers=student_headers).status_code == 403
    assert client.get("/api/v1/auth/me", headers=student_headers).status_code == 200
    student_id = res_login_student.json()["user_id"]
    assert client.post("/api/set_approve_enrollment", data={
        "token": coach_token, "user_id": str(student_id), "is_accept": "1",
    }).json()["code"] == "1000"
    assert client.get(f"/api/v1/exercises/{exercise_id}", headers=student_headers).status_code == 200

    media_url = res_create_ex.json()["coach_video_url"]
    client.cookies.clear()
    assert client.get(media_url).status_code == 401
    assert client.get("/api/v1/auth/me", headers=student_headers).status_code == 200
    assert client.get(media_url, headers={"Range": "bytes=0-31"}).status_code == 206
    client.cookies.clear()

    # 8. Học viên nộp video bài tập để chấm điểm
    student_video_content = make_video_bytes(seed=2)
    student_file = ("student_submission.mp4", io.BytesIO(student_video_content), "video/mp4")
    res_submit = client.post(
        "/api/v1/submissions/submit",
        headers=student_headers,
        data={"exercise_id": exercise_id},
        files={"file": student_file}
    )
    assert res_submit.status_code == 202
    sub_data = res_submit.json()
    submission_id = sub_data["id"]
    assert sub_data["status"] in ["PENDING", "PROCESSING", "COMPLETED"]

    # 9. Lấy chi tiết bài nộp
    res_sub_detail = client.get(f"/api/v1/submissions/{submission_id}", headers=student_headers)
    assert res_sub_detail.status_code == 200
    assert res_sub_detail.json()["id"] == submission_id

    # 10. Tạo bài viết chia sẻ trên Mạng Xã Hội Luyện Tập
    res_post = client.post(
        "/api/v1/posts/",
        headers=student_headers,
        json={
            "content": "Mình vừa hoàn thành bài tập Điều lệnh chào chuẩn! Cảm ơn HLV đã hướng dẫn.",
            "submission_id": submission_id
        }
    )
    assert res_post.status_code == 201
    post_id = res_post.json()["id"]

    # 11. Xem Bản Tin Cộng Đồng
    res_feed = client.get("/api/v1/posts/", headers=student_headers)
    assert res_feed.status_code == 200
    assert all(p["id"] != post_id for p in res_feed.json())
    class_feed = client.get(f"/api/v1/courses/{course_id}/feed", headers=student_headers)
    assert any(p["id"] == post_id for p in class_feed.json())
    assert client.get(f"/api/v1/posts/{post_id}/comments").status_code == 401

    # 12. Thả tim bài viết
    res_like = client.post(f"/api/v1/posts/{post_id}/like", headers=coach_headers)
    assert res_like.status_code == 200
    assert res_like.json()["likes_count"] >= 1
