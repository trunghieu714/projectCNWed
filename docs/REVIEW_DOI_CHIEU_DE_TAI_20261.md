# Rà soát MotionAI Coach theo đề tài 20261

Ngày rà soát: 20/12/2026. Phiên bản mã nguồn: `e456e56` (Release latest MotionAI Coach web and GVHMR updates).

## 1. Kết luận

- Đã đọc 47 slide của `20261_Mô tả tổng quan đề tài-BTL I.pptx`, gồm bảng mã response dưới dạng ảnh ở slide 44. Đã đối chiếu thêm tài liệu tuần 2 và 3 được dẫn tại slide 6–7, trong đó slide 3 liệt kê chính xác 40 API cần phát triển.
- **Có đủ 40/40 endpoint** theo danh sách chính thức. Có thêm API quản trị, chấm điểm ZIP và bộ REST v1. Mức tương thích về tham số, nội dung response và nghiệp vụ còn thiếu ở một số trường hợp.
- **52/52 test backend pass** khi chạy lại với thư mục tạm trên ổ D:. Suite gốc gọi thực tế 34/40 API bắt buộc, trong đó 33 có response HTTP 2xx. Mình đã chạy kiểm thử bổ sung 7 API còn thiếu luồng thành công và tất cả đều đạt các assertion của lượt kiểm tra đó. Các kiểm tra bổ sung chưa được lưu thành regression test trong repo.
- `npm run build` thành công, gồm compile, kiểm tra kiểu và build các trang Next.js. Chưa có bộ test giao diện tự động.
- Luồng bài tập, nộp video, chấm DTW, bot comment, báo cáo HTML, khóa học, chat, like, block và quản trị đã hiện diện. Tuy nhiên, **chưa đáp ứng đầy đủ đặc tả chức năng, phi chức năng và mã response**.
- Lỗi nghiêm trọng nhất đã tái hiện là đăng ký REST với vai trò `admin` thành công. Cũng đã tái hiện các lỗi video dưới 10 giây, vượt số lượng video, đọc media của người bị chặn, OTP hết hạn và kiểm tra tham số thiếu chặt chẽ.

Slide 42 quy định IT4409 tập trung vào web trình duyệt, server localhost và chấm pose3D/DTW; IT4788 tập trung vào app điện thoại và phần mềm PC. Bản review ưu tiên IT4409 do repo là Next.js + FastAPI. Các yêu cầu riêng của ứng dụng di động được đánh dấu phù hợp phạm vi. Nếu nhóm có thống nhất thay đổi nghiệp vụ với giảng viên, ví dụ lớp riêng tư hoặc độ dài video, cần ghi rõ trong báo cáo bảo vệ.

Nguồn bổ sung: [Slide tuần 2, slide 3 và 40–43](https://docs.google.com/presentation/d/1p9Krjq5qYja90kfIKtM7zwL7QLLp18hn/edit), [Slide tuần 3, slide 3 và 35–41](https://docs.google.com/presentation/d/1kcQyWtGLlxr3rqjOnvyROtypFY-1SQAH/edit), [Excel đặc tả kỳ 20252](https://docs.google.com/spreadsheets/d/1YDYCWQsfbNPwrRdOat7GgFDCfnCrdf06/edit). Excel còn nhiều API của mẫu Mercari như mua bán, vận chuyển, ngân hàng. Danh sách xác định phạm vi 40 API của đề tài nằm ở slide 3 tuần 2 và tuần 3.

## 2. Đối chiếu chức năng theo slide

| Slide | Yêu cầu | Đánh giá | Bằng chứng và phần còn thiếu |
|---|---|---|---|
| 4, 42 | Web localhost, database, service server, AI | Có | Next.js, FastAPI, SQLite/PostgreSQL, Redis/Celery, AI engine. Máy PC có thể gửi pose sang GPU remote. |
| 5, 6, 24 | GV đăng video chuẩn, tạo bài tập, hashtag đầu bài | Một phần | `PostService.add_post` tạo Exercise, `#course_`, `#exercise_`. Giao diện Bảng tin dùng `CreatePostModal` và `/api/v1/posts/media`, cho GV đăng video thường, 1 video, không tạo Exercise. Giao diện `CreateExerciseModal` chỉ nhận 1 video mẫu. |
| 6, 25, 27 | HV đăng ký nhiều lớp, GV tối đa một lớp, tối đa 500 HV | Có, cần test biên | Có `Course`, `CourseMember`, duyệt/từ chối, kiểm tra số người đã duyệt và unique teacher. Cần test 499/500/501 và hai yêu cầu duyệt đồng thời. |
| 6, 7, 25, 29 | Nộp 1–2 video, chọn trái/phải, bổ sung/sửa video, ghép | Một phần | `VideoUploadModal`, `VideoPostModal` dùng 2 slot; `add_post`, `edit_post` hỗ trợ L/R/LR. Hai video được ghép; nếu ghép lỗi có thể trả thành công và URL ghép rỗng. API REST submit và tạo Exercise chỉ có 1 file. |
| 8–10, 20, 42 | Pose2D, monocular pose3D, so sánh DTW, báo cáo HTML, ZIP | Một phần | Có remote GVHMR, YOLO, pose cache, DTW/PA-MPJPE, HTML, skeleton JSON, ZIP, bot comment. Test sử dụng precomputed/mock. TCPFormer chưa hoàn chỉnh. Fusion yêu cầu calibration và keypoints 2D, cần demo thật. |
| 8 | App/PC báo cho nhau khi đăng bài xong | Một phần | Có Celery, polling; hàm `publish_event` Firebase RTDB có định nghĩa nhưng không thấy nơi gọi. Đối với IT4409 có thể chấm cùng localhost. |
| 24 | Đăng ký/đăng nhập số điện thoại, GV/HV, mật khẩu không đặc biệt/không trùng SĐT | Một phần | Có phone signup và verify; FE mặc định vẫn có đăng ký email/tên. Login REST chấp nhận cả 3. Lỗi phân quyền tự đăng ký admin, mã verify được trả thẳng và không có hạn. |
| 24–25 | Bài đăng public duy nhất, giới hạn 500 từ | Một phần | BE giới hạn 500 từ. Code mới cố ý tách bài trong lớp thành riêng tư và yêu cầu đăng nhập. Test `test_private_class_board_is_separate_from_public_feed` xác nhận sự khác biệt với slide. Bảng tin FE chưa validate 500 từ trước request. |
| 25, 29 | Mỗi bài tối đa 2 video, tối thiểu 10 giây | Chưa đạt đầy đủ | `save_video_upload` kiểm tra đọc được frame và dung lượng, không kiểm tra thời lượng. Test gốc còn yêu cầu video 0,5 giây được chấp nhận. File thứ ba trùng tên trường multipart bị ghi đè âm thầm. |
| 25–28 | Xem bài, like/unlike, bình luận 500 từ, báo cáo | Có phần lớn | Like duy nhất, có đếm, không API danh sách người like, không reaction comment; comment text/sanitize HTML; báo cáo trùng trả 1010. Block còn lọt report và media. |
| 26 | Block/unblock ngay, rời lớp, ẩn bài/profile/comment, ngừng chat | Một phần | `RelationshipService.set_block` xóa enrollment, giữ comment/like. Get post, profile, like, comment, chat kiểm tra block. Storage và report chưa dùng cùng điều kiện block. Danh sách học viên/khóa học cũng còn đường truy cập sau block. |
| 27 | Ưu tiên bài của lớp đã học trên feed, sau đó bài khác theo thời gian | Chưa theo slide | `PostService.list_posts` chỉ lấy `course_id` tương ứng (bảng tin chung có NULL). Bài lớp được hiển thị trong trang riêng, kể cả HV đã tham gia. |
| 27–28 | Không chat nhóm, chủ bài không xóa comment, chủ comment không sửa, chỉ like bài | Có | Model Conversation 2 người. Không có chức năng người dùng sửa/xóa comment, admin có thể xóa. |
| 28 | GV không làm bài tập của GV khác | Có trong luồng thường, cần củng cố | `add_post` kiểm tra quyền lớp, bỏ chấm bài GV khác. REST `/submissions/submit` chưa kiểm tra vai trò HV, chỉ kiểm tra quyền truy cập lớp. Cần test GV tự nộp bài và vai trò được thay đổi sau enrollment. |
| 28, 31 | Push Firebase các sự kiện, tắt push, chọn âm/giọng nói | Một phần | Có bảng Notification/PushSetting, API và admin SDK tùy cấu hình. Frontend polling 15s, chat 5s; có preview tiếng oscillator/speechSynthesis. Chưa có Firebase client/service worker đăng ký devtoken, âm thu thật, push background hoặc xác minh FCM thực tế. |
| 29, tuần 3 slide 36 | HV sửa/xóa bài, GV không xóa, chỉ sửa bài mẫu khi chưa có HV nộp | Một phần | `edit_post` chặn GV sửa mẫu đã có HV nộp, `delete_post` chặn GV. REST `DELETE /exercises/{id}` cho GV xóa mẫu chưa có bài nộp, khác câu chữ slide tổng quan. Cần thống nhất theo phạm vi bảo vệ. |
| 29 | Xem video kiểu MXH, sau khi đăng/sửa/xóa quay về trang phù hợp | Có phần lớn | VideoPlayer, range streaming, modal, reload feed, redirect kết quả. Cần thử trên trình duyệt điện thoại và thao tác mạng chập chờn. |
| 29 | Nút đóng tắt app | Riêng mobile | Website không có quyền đóng tùy ý tab trình duyệt. Không áp dụng trực tiếp cho IT4409. |
| 30 | Chọn video trong máy, không tag, emoticon, một tài khoản, Xem thêm một chiều | Có phần lớn | Input file, `emojify` trên bài/comment/chat, một session, `expanded` trong PostCard. Không có liên kết tag người dùng. Cần test xem thêm, văn bản dài và emoticon trên giao diện thực. |
| 31 | Tìm kiếm từ khóa đảo thứ tự, không tự xóa tài khoản | Có | `search_tokens`, `matches_all_tokens` bỏ dấu, không phân biệt thứ tự từ. Test “Nga thiên hồ múa”. Không có API tự xóa tài khoản. Search chỉ tìm bài công khai. |
| 31 | Admin thêm, sửa, xóa dữ liệu cần thiết | Một phần | UI quản lý tài khoản (thêm, khóa, vai trò), báo cáo, khóa học; API có xóa bài/comment. Chưa đầy đủ giao diện CRUD trực tiếp cho dữ liệu, thiếu kiểm tra input ở admin. Lỗ hổng tự đăng ký admin là P0. |
| 39 | CSDL quan hệ về user, bài, media, comment, chat, push | Có | `entities.py` tái hiện đầy đủ các bảng, liên kết Exercise/Submission/Course, PostImage/PostLike/PostReport, Verification, Notification. Cần kiểm tra toàn vẹn và đồng thời ở PostgreSQL. |

## 3. Yêu cầu phi chức năng (slide 33–37)

| Yêu cầu | Trạng thái | Nhận xét |
|---|---|---|
| Validate dữ liệu trên client trước request | Một phần | Có `lib/validation.ts`, form auth, upload video, một số form. Thiếu 10 giây ở mọi luồng, giới hạn từ ở CreatePostModal/VideoUploadModal/comment/chat, form GV tạo mẫu thiếu kiểm tra file. REST sửa profile không validate như API spec. |
| Chỉ cache trang chủ sau lần đầu đăng nhập | Một phần | `Feed.tsx` dùng sessionStorage riêng theo user, TTL 5 phút và generation tránh request cũ, chỉ `cacheHome` ở `/feed`. Đóng tab mất cache; đăng xuất không xóa key feed, nên có thể hiện nội dung cũ/đã chặn trong lúc refresh. |
| Pull down refresh, pull up load more | Có | Touch events và IntersectionObserver, nút làm mới/tải thêm. Chưa có kiểm thử thiết bị thật; trang feed phụ sử dụng offset pagination có khả năng bỏ sót/trùng khi có bài mới chen vào. |
| Animation tương ứng Facebook | Một phần | Có skeleton, modal, fade/slide, like-pop trong Tailwind; chưa kiểm tra tương tác trên thiết bị. |
| Hoạt động trơn tru, tránh crash | Chưa xác minh | Build pass, backend test pass. Chưa load test, browser E2E, kiểm tra CPU/RAM và thời gian chấm video thật. `validate_video_file` đọc toàn bộ file vào RAM; fallback không có Redis chạy AI đồng bộ trong request. |
| Loading và lỗi khi request thất bại/response sai định dạng | Một phần | Có Spinner/LoadingCard/ErrorBox và client `call` kiểm tra code. Client REST thiếu kiểm tra cấu trúc và timeout rõ ràng. Spec kiểm tra `code` nhưng không validate `data` theo endpoint, timeout 15 phút áp dụng cả request nhẹ. Một số `.catch(() => {})` bỏ lỗi. |
| Privacy được mã hóa | Một phần | bcrypt băm mật khẩu; JWT ký và có hạn; bảo vệ storage bằng token/cookie, CORS. SĐT, email, chat và media chưa có mã hóa ở DB/storage; mặc định HTTP localhost và JWT secret mặc định cần cấu hình riêng. Token lưu localStorage; cần xử lý lỗ hổng phân quyền/thực thi nội dung. |
| Offline kiểm tra input trước rồi mạng | Một phần | `call` kiểm tra navigator.onLine, NetworkBanner lắng nghe online/offline. Các form chưa validate đủ, client REST không dùng chung logic network. Test offline khi đang upload chưa có. |
| Thông báo thống nhất giữa login/signup | Một phần | Spec dùng `PHONE_INVALID_MSG`, `MESSAGES.phone`. FE signup phone validate nhưng login chỉ kiểm tra định danh rỗng rồi dùng REST, sai số điện thoại có thể báo sai thông tin đăng nhập. |
| Phát hiện mất mạng và đăng nhập thiết bị khác sớm | Một phần | NetworkBanner, session ID, token cũ bị vô hiệu khi đăng nhập mới, polling thông báo 15s. FE login REST không gửi UUID, `_new_session_token` chỉ phát sự kiện khi có UUID cũ/mới khác nhau. Khi offline hoặc tab nền không phát hiện ngay. |
| Màu tập trung một file, mã cụ thể | Một phần | Có `frontend/src/theme/colors.json`, Tailwind `ui` dùng mã HEX/RGB. Vẫn có nhiều màu Tailwind trực tiếp (`bg-black`, `rose-50`, `emerald-500`, `text-white`,...) ngoài bảng màu. |
| File cài app nhỏ (IT4788) | Riêng mobile | Không có APK/IPA. Build web ghi nhận JS tải lần đầu dùng chung 84,4 kB; từng route khoảng 84–140 kB. Chưa có đo tải thực tế hoặc kích thước APK. |

## 4. Danh sách chính thức 40 API và mức kiểm thử

Tất cả là `POST /api/<name>`. Trong bảng, **Gốc** nghĩa là suite pytest trong repo đã chạy endpoint với HTTP 2xx, **Bổ sung** nghĩa là mình chạy trực tiếp trên DB test và xác minh dữ liệu phản hồi trong phiên rà soát, cần đưa vào suite tự động. Các API trong cả hai nhóm vẫn cần kiểm thử đầy đủ các nhánh lỗi và tham số.

| # | API | File router | Kiểm thử luồng thành công | Ghi chú |
|---:|---|---|---|---|
| 1 | login | auth.py | Gốc | Phone, sai token/phiên; FE dùng REST login. |
| 2 | logout | auth.py | Gốc | Hủy session; thêm offline và race logout/login. |
| 3 | signup | auth.py | Gốc | Phone/password/role; thêm duplicate đồng thời. |
| 4 | get_verify_code | auth.py | Bổ sung | Cooldown 30s, lấy mã mới sau thời gian chờ. |
| 5 | check_verify_code | auth.py | Gốc | Mã sai trả 1004 thay 9993, thiếu expiry. |
| 6 | change_info_after_signup | auth.py | Gốc | Username/height; avatar file sai định dạng. |
| 7 | get_list_posts | posts.py | Gốc | Feed riêng tư khác yêu cầu ưu tiên lớp; hết trang. |
| 8 | get_post | posts.py | Gốc | Bài thiếu, khi block, tham số sai kiểu. |
| 9 | add_post | posts.py | Gốc | Một/hai video, enrollment, hashtag; lỗi duration và số lượng. |
| 10 | edit_post | posts.py | Gốc | Replace/add L/R, sai indices, chủ bài; cần test sửa cả hai, video lỗi giữa chừng. |
| 11 | delete_post | posts.py | Gốc | HV xóa/GV bị từ chối; dữ liệu media tồn dư. |
| 12 | get_comment | posts.py | Gốc | Comment bot, phân quyền; ẩn comment bị block. |
| 13 | set_comment | posts.py | Gốc | 501 từ, HTML, score unauthorized. |
| 14 | report_post | posts.py | Gốc | Trùng báo cáo; block vẫn báo cáo được. |
| 15 | like | posts.py | Gốc | Toggle, count, token sai; cần concurrent. |
| 16 | search | posts.py | Gốc | Từ khóa đảo thứ tự; query rỗng, phân trang, hiệu năng. |
| 17 | get_saved_search | posts.py | Gốc | Lưu lịch sử khi search; cần test nhiều page. |
| 18 | del_saved_search | posts.py | Gốc | Xóa tất cả; cần test xóa một, người khác. |
| 19 | get_list_students | users.py | Gốc | Danh sách thành viên, thiếu kiểm tra quyền truy cập lớp. |
| 20 | get_user_info | users.py | Gốc | Block hai chiều, thông tin cá nhân. |
| 21 | set_user_info | users.py | Bổ sung | Đổi tên, chiều cao; cần ảnh thật, sai input. |
| 22 | get_list_courses_of_student | users.py | Bổ sung | Rỗng, pending, approved; cần test block/privacy. |
| 23 | get_list_blocks | users.py | Gốc | Có danh sách sau block. |
| 24 | set_block | users.py | Gốc | Block/unblock, trùng; kiểm tra media/cached feed. |
| 25 | set_approve_enrollment | users.py | Gốc | Duyệt; test từ chối/re-request/full/concurrent. |
| 26 | get_requested_enrollment | users.py | Gốc | GV thấy pending. |
| 27 | set_request_course | users.py | Gốc | Chờ duyệt, trùng, quyền. |
| 28 | get_push_settings | social.py | Gốc | Giá trị mặc định, cần FCM thật. |
| 29 | set_push_settings | social.py | Gốc | Sound mode, flag; giá trị bool sai chưa từ chối. |
| 30 | change_password | auth.py | Gốc | Mật khẩu cũ/mới giống nhau; revoke token sau đổi. |
| 31 | check_new_version | auth.py | Gốc | Version tối thiểu; test token lỗi/format. |
| 32 | set_devtoken | auth.py | Gốc | Lưu token; test chuyển thiết bị. |
| 33 | get_conversation | social.py | Gốc | Tin nhắn hai chiều; thiếu test pagination. |
| 34 | delete_message | social.py | Bổ sung | Xóa tin của mình, xóa tin người khác bị 1009. |
| 35 | get_list_conversation | social.py | Gốc | Unread, partner; nhiều trang. |
| 36 | delete_conversation | social.py | Bổ sung | Ẩn phía người xóa, phía còn lại vẫn thấy. |
| 37 | check_new_item | posts.py | Bổ sung | Suite gốc chỉ test 401, lượt bổ sung xác nhận có bài mới. |
| 38 | get_notification | social.py | Gốc | Like/chat/enrollment/score/login other device. |
| 39 | set_read_message | social.py | Gốc | Badge unread giảm. |
| 40 | set_read_notification | social.py | Bổ sung | Đọc tất cả, badge về 0; cần test đọc một và ID người khác. |

### API bổ sung của repo

Đếm theo cặp HTTP method + path được FastAPI đăng ký, không tính Swagger/OpenAPI.

| Bộ API | Tổng endpoint | Suite gốc có gọi | Suite gốc có HTTP 2xx |
|---|---:|---:|---:|
| `/api/` (40 chính thức, admin, API mở rộng và alias) | 64 | 44 | 42 |
| `/api/v1/` | 32 | 26 | 24 |
| `/it4788/` (router tương thích dùng lại `/api/`) | 64 | 10 | 3 |
| `/` và `/storage/{file_path:path}` | 2 | 2 | 2 |
| **Tổng** | **162** | **82** | **71** |

Lượt smoke bổ sung đã gọi các path chưa có phản hồi 2xx của `/api` và `/api/v1`, gồm admin CRUD, alias, profile, media session, list/detail course và exercises, xóa exercise, sửa/xóa REST post. `admin/update_course` ban đầu trả 404 khi thử `internal_id`; kiểm tra lại với đúng ID GV từ admin/courses đã pass và xác minh title, max_students. Như vậy các route chính của backend đã có lượt gọi thành công khi kết hợp suite gốc và lượt smoke, trong khi độ phủ các trường hợp lỗi và prefix `/it4788` vẫn thiếu. Server pose độc lập còn `GET /`, `POST /jobs`, `GET /jobs/{job_id}`, `POST /extract`; test mock giao thức remote có sẵn, chưa kiểm thử server GPU thật trong phiên này.

## 5. Danh sách mã response (slide 44–45)

Đặc tả dùng mã nghiệp vụ dạng chuỗi trong JSON `{code, message, data}`. HTTP status là lớp mã phản hồi riêng. Repo có hai kiểu API, vì vậy HTTP 2xx chưa đủ để kết luận mã nghiệp vụ 1000.

| Code | Ý nghĩa theo slide | Hiện trạng |
|---|---|---|
| 1000 | OK | Có (HTTP 200, một số REST 201/202). |
| 9992 | Bài viết không tồn tại | Có, 404; còn dùng cho bài tập thiếu. |
| 9993 | Mã xác thực không đúng | Thiếu, đang trả 1004. |
| 9994 | Không có dữ liệu hoặc hết danh sách | Có, HTTP 200/400/404 tùy trường hợp; chưa dùng đều cho mọi list. |
| 9995 | User không tồn tại/chưa xác thực | Có, HTTP 401/403/404. |
| 9996 | User đã tồn tại | Có, HTTP 400. |
| 9997 | Phương thức không đúng | Có hằng số; GET /api/login thực tế 405 với `detail`, thiếu `code`. |
| 9998 | Token không hợp lệ | Có, 401, phiên cũ; thiếu token trả 1002/401. |
| 9999 | Lỗi exception | Có hằng số; chưa có handler chung cho lỗi bất ngờ. |
| 1001 | Không kết nối DB/lỗi SQL | Có hằng số; chưa có handler DB chuẩn. |
| 1002 | Số tham số không đủ | Có, 400/401. |
| 1003 | Kiểu tham số không đúng | Có cho số/JSON lỗi; `Params.str` ép object và `flag` chấp nhận sai kiểu. |
| 1004 | Giá trị tham số không hợp lệ | Có, 400, một số REST 404. |
| 1005 | Lỗi không xác định | Có hằng số, chưa có nhánh xử lý chuẩn. |
| 1006 | File quá lớn | Có ở spec; REST có thể trả HTTP 413 dạng `detail`. |
| 1007 | Upload file thất bại | Có cho định dạng/không đọc được; thiếu map lỗi I/O/ghép file. |
| 1008 | Vượt số lượng hình ảnh | Có hằng số, API media > 4 ảnh trả 1004; video trùng key bị bỏ qua. |
| 1009 | Không có quyền | Có, 403; còn thiếu kiểm tra ở một số entry point. |
| 1010 | Hành động đã thực hiện trước đó | Có, 400 (trùng report, enrollment, block, cooldown). |
| 1011 | Không thể đăng bài, vi phạm tiêu chuẩn | Có hằng số; chưa có content moderation. |
| 1012 | Hạn chế truy cập theo quốc gia | Có hằng số; chưa có chính sách địa lý. |

13/21 mã có nhánh trả response nghiệp vụ thực tế, 8 mã còn thiếu hành vi tương ứng. `ErrorCodes` cũng chưa khai báo 9992–9994, dù 9992 và 9994 được dùng dạng literal. `main.py` chỉ đăng ký handler cho `ApiError`. Cần thống nhất JSON cho các lỗi 405, 422, exception và DB, giữ tương thích cho frontend REST đang đọc `detail`.

HTTP status xuất hiện trong code service: 200 OK, 201 Created, 202 Accepted, 204 No Content, 206 Partial Content, 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 409 Conflict, 413 Payload Too Large, 416 Range Not Satisfiable; 405, 422, 500 có thể do FastAPI/Starlette hoặc exception sinh ra. Code 9994 có thể mang HTTP 200 khi hết list. Remote pose có bộ status riêng.

## 6. Bug và edge case cần xử lý

### P0 – Phân quyền và an toàn dữ liệu

| Vấn đề | Bằng chứng | Cách xử lý và test cần thêm |
|---|---|---|
| Tự nâng quyền admin khi đăng ký | **Đã tái hiện:** POST `/api/v1/auth/register` với role=admin trả 201, token gọi `/api/admin/stats` trả 1000. `schemas/user.py:13`, `auth_service.py:58–71`. | Chỉ chấp nhận student/coach ở public register, kiểm tra ở service; admin chỉ được tạo theo luồng quản trị. Test cả register REST/spec và role giả. |
| Block không khóa media trực tiếp | **Đã tái hiện:** get_post trả 403 sau block, GET URL video cũ trả 200. `storage_access.py:13–57`. Report cũng trả 1000 sau block (`post_service.py:429`). | Kiểm tra block ở storage đối với bài công khai/lớp, report và các đường truy vấn liên quan. Test A chặn B và ngược lại, URL đã lưu, Range. |
| OTP lộ và không hết hạn | **Đã tái hiện:** mã được trả trong signup; đặt thời điểm tạo OTP 3 ngày trước vẫn xác thực thành công. `auth_service.py:35,74–150`. | Giới hạn TTL/lượt sai, cooldown cả signup lại, rate limit, kích hoạt nguyên tử. Giữ trả OTP chỉ khi cấu hình demo nếu yêu cầu sản phẩm thật. |
| Sửa profile REST bỏ validation | **Đã tái hiện:** PUT `/api/v1/auth/me` username `@@@@`, height 999 trả 1000. `v1/endpoints/auth.py:48`. | Tái sử dụng cùng quy tắc kiểm tra username/height/avatar như spec; duplicate username xử lý có mã. |
| Đọc media của bài nộp trong lớp và phân quyền danh sách | Rà code: `storage_access.py:45–57` cho phép file gắn khóa nếu là thành viên lớp; `get_list_students` và `get_list_courses_of_student` không kiểm tra block/quyền lớp ở mọi trường hợp. `my-history` không lọc lớp đã mất quyền. | Xác định chính xác quyền xem video học viên theo đặc tả, đồng bộ spec/REST/media; test private class, người bị block, tài khoản bị khóa. |
| Nội dung HTML do người dùng cung cấp | Rà code: `read_result_zip` nhận report.html tùy ý; backend phục vụ HTML trực tiếp cùng origin. FE có iframe sandbox. | Kiểm tra truy cập link trực tiếp, an toàn khi render báo cáo, header CSP/Content-Disposition và xử lý loại file. Test báo cáo độc hại, zip hỏng, CRC lỗi. |

### P1 – Sai nghiệp vụ hoặc dễ làm hỏng kết quả demo

| Vấn đề | Bằng chứng | Hướng xử lý |
|---|---|---|
| Video 10 giây | **Đã tái hiện** upload 0,5 giây trả 1000. `video_service.py:51`, `validation.ts:49`; `test_upload_and_text_limits` hiện khẳng định 0,5 giây hợp lệ. | Áp lại min duration FE/BE nếu theo đề, test 9,99/10/10,01 giây. Đổi assert test đang lệch slide. |
| Tối đa 2 video và giới hạn tổng dung lượng | **Đã tái hiện** gửi 3 file (trùng left_video) trả 1000 do `params.py:105` ghi đè. Dung lượng FE dùng 100 MB ở VideoUploadModal và 150 MB ở validation. | Từ chối multipart thừa/trùng; thống nhất quy định từng file/tổng file; test đúng biên dung lượng, file rỗng, định dạng MIME/extension sai. |
| Tạo mẫu GV bằng FE chỉ 1 góc | `CreateExerciseModal` và POST `/exercises/` nhận 1 file; `CreatePostModal` đăng video thường không tạo Exercise. | Dùng chung luồng cho video chuẩn có 1–2 góc, bảo đảm hashtag, bài tập và pose cache được tạo đúng. |
| Feed public và ưu tiên khóa học | Code/test chủ ý tách feed private class. Slide 24–27 yêu cầu bài công khai và ưu tiên khóa đã đăng ký. | Chốt nghiệp vụ với giảng viên; nếu giữ lớp riêng tư cần ghi thay đổi phạm vi. Test viewer đã duyệt, chưa duyệt, bị chặn, ưu tiên theo thời gian. |
| Hai kiểu ID course/exercise | `get_by_spec_id` ưu tiên teacher_id rồi mới internal_id, `resolve_exercise` ưu tiên khác tùy API. Hashtag REST dùng ID nội bộ, spec dùng ID GV/bài viết. | Quy định rõ contract từng endpoint, tránh collision chéo; test teacher.id khác course.id, exercise.id khác post.id, cặp course/exercise mâu thuẫn. |
| Video đã sửa và điểm cũ | `post_service.py:270` giữ điểm cũ và không cập nhật Submission video khi sửa bài nộp. Có thể làm nội dung hiển thị khác video được chấm. | Nếu đúng FAQ giữ điểm, phải hiển thị phiên bản video đã chấm riêng; test sửa khi processing/completed. |
| Khôi phục khi AI/file/DB thất bại | `add_post` commit nhiều bước, lưu video trái trước video phải, merge lỗi trả None. `SubmissionService` fallback sync; worker có thể tạo comment trùng khi chạy lại hoặc ghi đè kết quả ZIP nhập ngoài. | Rollback/dọn file khi phần 2 lỗi, trạng thái rõ, job idempotent, xử lý race kết quả, retry có giới hạn. Test lỗi ffmpeg, mất Redis, GPU timeout, disk full, gửi lại job. |
| API nhận sai kiểu nhưng thành công | **Đã tái hiện** described JSON object và flag `nonsense` trả 1000; post REST rỗng trả 201. `params.py:29,68`, `v1/posts.py:61`. | Strict validation, chặn post rỗng, flag ngoài 0/1, int/float NaN, số âm, mảng JSON; test chuẩn lỗi 1002/1003/1004. |
| Giới hạn 500 HV và thao tác đồng thời | `CourseService.approve` count rồi commit, chưa khóa course trong transaction. Admin có thể giảm max_students dưới số đang học. | Test 500/501 và 2 request đồng thời PostgreSQL, transaction/lock đảm bảo giới hạn. |
| Notification và phiên thiết bị | FE không đăng ký Firebase token, REST login thiếu UUID, push mode chỉ preview. Bài đăng thường và một số bài lớp không phát new_post. | Phát sự kiện đầy đủ, test hai browser/thiết bị thật, devtoken, settings và background, không gửi push khi off. |
| Response sai đặc tả | 9993 thiếu, 405/500/DB không có envelope. HTTP 400 trả code 1006 khác REST 413; 1008 chưa được dùng. | Thêm exception handler và code mapping theo bảng; kiểm thử lần lượt 21 mã, hàm parse FE cho cả hai bộ API. |

### P2 – Những trường hợp còn thiếu kiểm thử và khả năng sử dụng

- Kiểm tra FE offline với form hợp lệ và không hợp lệ, tắt mạng giữa upload, retry sau reconnect, JSON trả thiếu data, timeout, click gửi hai lần và mở/đóng modal khi đang gửi.
- Cache: logout/login lại, đổi vai trò, block, bài bị admin xóa, tab mới, TTL, offline sau thay đổi quyền. `Feed` dùng offset và `posts.length` sau dedupe, có rủi ro trùng/bỏ sót khi feed biến động.
- Video: Range suffix, Range end vượt file, multi-range, zero-byte, codec điện thoại, 2 video khác FPS/độ dài/góc quay, chỉ video phải, người ngoài khung hình, nhiều người. `main.py` hiện trả 416 khi end vượt size và không xử lý suffix range.
- Giao diện: giới hạn đúng 500/501 từ có tiếng Việt, hashtag sau khi nhập khoảng trắng và sửa bài, xem thêm, chuyển like nhanh, badge thông báo, chat với danh sách dài; thử trên mobile có 3G/4G.
- Quản trị: khóa/mở khóa tài khoản, role change, login của admin bị khóa, không tự hạ quyền admin cuối cùng, xóa comment bot, tên trùng, khóa đã đầy, tìm kiếm và phân trang. Chưa có FE test tự động.
- Tải đông thời: query feed và search lấy toàn bộ ID/bài trước khi cắt trang, serialize có nhiều query trên mỗi bài; cần benchmark và phân trang ở DB thay vì chỉ xử lý Python. Upload lớn và AI sync cần đo RAM/thời gian phản hồi.

## 7. Kết quả chạy và giới hạn xác minh

1. Chạy `backend/.venv/Scripts/python.exe -m pytest tests -q --tb=short`: 41 pass, 11 lỗi setup do thư mục `pytest-of-ADMIN` trên ổ C không có quyền truy cập. Chạy lại với basetemp mới trên C bị hết dung lượng (48 pass, 4 lỗi I/O/DB). Sau khi chuyển cả TEMP/TMP và basetemp vào thư mục audit riêng trên ổ D, **52 pass, 209 warnings, 127,75 giây**. Các warning chủ yếu từ thư viện phụ thuộc. Cần chuẩn hóa script test/cleanup thư mục tạm.
2. Lượt chạy cuối dùng instrument `APIRoute.handle` để ghi method, path, HTTP status thực tế, từ đó tính độ phủ ở mục 4. Test dùng SQLite tạm, `AI_ESTIMATOR_TYPE=precomputed,mock`, Firebase tắt, Redis unavailable. Không sử dụng dữ liệu vận hành của người dùng.
3. Lượt smoke riêng trên DB test xác nhận 7 API thiếu luồng thành công và các endpoint REST/admin/alias chưa gọi. Kiểm tra riêng tái hiện các bug P0/P1. Các API bổ sung hiện cần được đưa thành test tự động để chạy lại trong CI.
4. `npm run build` ở `frontend` thành công (compile/type validity/static page generation). First load JS chung 84,4 kB. Chưa chạy giao diện thực trên thiết bị điện thoại, chưa đo performance, chưa kiểm chứng AI GPU GVHMR thật, Firebase thật, PostgreSQL và Redis worker thật.

## 8. Thứ tự giải quyết

1. P0: sửa tự đăng ký admin, quyền truy cập media sau block, OTP và profile validation. Thêm regression test ngay.
2. P1: thống nhất public/private và quy tắc video 10 giây, luồng 2 video mẫu cho GV, ID và hashtag, response code, FE validation, notification.
3. Bổ sung test cho 7 API còn thiếu trong repo, các endpoint mở rộng, alias và tất cả nhánh lỗi. Chạy lại suite SQLite/PostgreSQL, test Redis worker, browser E2E với 2 tài khoản/thiết bị.
4. Demo GPU thật (video GV và HV thật), kiểm tra pose source, điểm, HTML/ZIP/bot comment, một góc/hai góc và fallback. Kiểm tra mạng mất giữa thao tác, cache, hiệu năng và âm thanh thông báo.

Mã nguồn nghiệp vụ chưa được sửa trong phiên rà soát. Báo cáo này là kết quả đánh giá hiện trạng và kế hoạch sửa lỗi dựa trên slide, mã nguồn và kiểm thử.
