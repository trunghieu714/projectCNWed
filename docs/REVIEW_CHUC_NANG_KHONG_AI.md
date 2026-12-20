# Review chức năng ngoài AI — MotionAI Coach

Phiên bản kiểm tra: `main`, commit `7eed986` (đã merge `feat/auth-ui-redesign`). Phạm vi gồm frontend Next.js, API FastAPI, dữ liệu và nghiệp vụ từ slide 4–7, 24–31, 33–37, 39, 42, 44–45. Các luồng chọn/tải video, tạo bài mẫu và quản lý bài nộp được xem dưới góc độ giao diện, dữ liệu và quyền truy cập. Phần thuật toán pose, chấm điểm và chất lượng mô hình nằm ngoài phạm vi lượt này.

## 1. Kết quả kiểm tra

- Backend: **31 test pass**, 4 test có luồng xử lý AI được deselect trong các file test đã chọn (53,87 giây). Dùng DB SQLite và storage test riêng trên ổ D.
- Frontend: **`npm run build` thành công** sau khi merge giao diện login/signup mới, gồm compile, kiểm tra kiểu và build route. JS tải lần đầu dùng chung 84,4 kB.
- Kiểm tra bổ sung trên DB tạm: 50 điều kiện nghiệp vụ/edge case, 26 đạt, 24 khác kỳ vọng. Trong đó có các lệch đặc tả đã được code chủ ý thiết kế (lớp riêng tư, feed công khai tách riêng), các lỗi phân quyền và các trường hợp cần xác định quy tắc sản phẩm. Một lượt kiểm tra riêng sau đó xác nhận lỗi tự tạo lớp lúc GV xem danh sách yêu cầu.
- Đối chiếu với [review tổng thể](REVIEW_DOI_CHIEU_DE_TAI_20261.md): 40/40 API chính thức có endpoint. Lượt review trước đã có HTTP 2xx và kiểm tra thành công 40 API khi kết hợp suite và smoke test. Backend không thay đổi từ commit `e456e56`, bản merge mới chủ yếu đổi layout AuthForm/login.
- Chưa có frontend browser E2E trong repo, chưa xác minh Firebase thật, mạng điện thoại, PostgreSQL đồng thời hay hiệu năng tải. Các nhận định FE ngoài kết quả build là rà luồng source, cần kiểm chứng trong trình duyệt.

## 2. Bảng chức năng chi tiết

| Nhóm | Yêu cầu đề tài | Hiện trạng FE/BE | Đánh giá |
|---|---|---|---|
| Đăng ký | SĐT, chọn GV/HV, mật khẩu không ký tự đặc biệt/không trùng SĐT | Form có hai chế độ email/tên và SĐT, API phone signup có mã verify. BE REST cho phép tự đăng ký admin. | Một phần, P0 |
| Xác thực | Mã xác thực, gửi lại mã, thông tin sau đăng ký | OTP demo trên màn hình, cooldown get_verify_code. OTP 3 ngày vẫn được xác thực. Sau verify FE chuyển vào feed với username ngẫu nhiên, chưa có bước hoàn thiện tên/avatar/chiều cao riêng. | Một phần |
| Đăng nhập | Nhập thông tin hợp lệ, session duy nhất | Login hỗ trợ tên/email/SĐT; session token cũ bị vô hiệu khi login mới. FE chưa gửi UUID thiết bị. Login sai SĐT chưa chung thông báo với signup. | Một phần |
| Đăng xuất | Hủy phiên, xóa dữ liệu client kể cả offline | AuthContext logout xóa token, user, sessionStorage cache; API logout revoke phiên nếu gửi đến server. Network offline vẫn xóa client. | Có, test race/offline |
| Hồ sơ cá nhân | Xem/sửa tên, avatar, chiều cao, giới thiệu | FE có form chỉnh sửa, backend spec kiểm tra một phần. REST `PUT /me` bỏ validation. Không xóa được description về rỗng. | Một phần |
| Quyền riêng tư | Bảo vệ thông tin cá nhân, token, media | `get_user_info` ẩn email/phone người khác; REST list khóa học lại trả email/phone GV. Block lọt media direct URL. | P0 |
| Tạo khóa học | Một GV một lớp | Unique teacher_id và API create có. Có tác vụ tự tạo khóa học trong thao tác tra cứu qua `ensure_course`. | Một phần, cần thống nhất luồng tạo lớp |
| Gửi yêu cầu | HV chọn lớp; chờ GV duyệt | FE `/courses`, BE enroll REST/spec. Đã kiểm tra PENDING, duplicate, reject, gửi lại. | Đạt |
| Duyệt lớp | GV chấp nhận/từ chối, có thông báo | Đã kiểm tra duyệt/từ chối, thông báo kết quả và quyền vào lớp. | Đạt |
| Nhiều lớp, sĩ số | HV học nhiều lớp, tối đa 500 HV/lớp | Đã test hai lớp và giới hạn bằng lớp có capacity 1. Không có lock/unique enrollment khi duyệt song song, REST nhận max_students=0. | Một phần |
| Danh sách học viên/khóa đã tham gia | API `get_list_students`, `get_list_courses_of_student` | BE có API, FE hiển thị trạng thái từng khóa và số trên profile; chưa có màn danh sách HV riêng hay danh sách lớp đã tham gia với phân trang đầy đủ. | Một phần |
| Bảng tin chung | Public, mọi người xem trừ block | HLV thấy bài cá nhân của HV ngoài lớp trên `/feed`, đúng yêu cầu. Bài thuộc lớp bị loại khỏi bảng tin chung vì code chia feed private. | Một phần |
| Bảng tin lớp | Ưu tiên bài của lớp đã học trên trang chủ | FE có bảng tin lớp riêng, lọc đúng bài của lớp. HV đã duyệt vẫn không thấy bài khóa học ở home. Đây là lệch slide 27, có thể là thiết kế được nhóm chọn. | Lệch đặc tả |
| Đăng bài | Public, 500 từ, video tối đa 2, tối thiểu 10s | BE giới hạn 500 từ. FE composer chính cho ảnh, 1 video và text; API add_post hỗ trợ 2. REST cho post rỗng, URL media tùy ý và video dưới 10s. | Một phần |
| Bài mẫu GV | Video 1–2 góc; hashtag bắt buộc | Flow tạo bài mẫu chỉ 1 video ở UI; bài mẫu từ API add_post có thể 2. Video đăng từ composer chung GV trở thành post thường; chưa tự tạo bài mẫu khi đó. | Một phần |
| Sửa bài | Sửa nội dung, thêm góc trống, thay L/R/LR | API spec/REST và VideoPostModal hỗ trợ. Chỗ mô tả bài rỗng khó xóa do Params.raw bỏ giá trị rỗng. Cần test ảnh của bài đăng media, thay 2 file và lỗi nửa chừng. | Một phần |
| Xóa bài | HV xóa bài của mình, GV bị giới hạn | API delete_post kiểm tra owner/role. UI detail/search thiếu callback onRemoved nên bài vẫn nằm trên màn sau khi xóa hay block. GV được xóa exercise chưa có bài nộp qua API riêng. | Một phần |
| Like | Một cảm xúc, đếm số like | Like/unlike đã test; unique(PostLike) tại DB. Chưa khóa nút like khi request đang gửi, cần xử lý toggle cạnh tranh. | Đạt luồng thường |
| Comment | Text/link/emoticon ≤ 500 từ, chỉ hiện số lượng like/comment | FE có validate 500 từ, BE cũng kiểm tra. Test 500/501 từ đạt. Comment HTML được bỏ tag. FE chỉ tải tối đa 100 comment, chưa có load more; count BE vẫn tính cả comment bị ẩn. | Một phần |
| Report | Báo cáo bài đăng | Gửi và chống báo cáo trùng đã test. Block vẫn report được; BE cũng cho phép tự report bài của mình. | Một phần |
| Block/unblock | Hai chiều không xem trang/bài, không chat, rời lớp; giữ like/comment | Đã test mất membership, không vào feed lớp, không gửi chat, comment bị ẩn. Media trực tiếp, report, khóa học/danh sách HV còn lọt. | Một phần, P0 |
| Chat 1-1 | Nhắn tin từng người, text/emoticon, unread | API, ChatDock, polling 5s, đọc/xóa tin đã có. FE giới hạn lấy 100 tin mới nhất. Hội thoại xóa vẫn get trực tiếp được và cũ xuất hiện lại khi có tin mới. | Một phần |
| Tìm kiếm | Từ khóa đảo thứ tự, bỏ dấu, lưu/xóa lịch sử | API search và FE trang search có; test từ khóa “Nga thiên hồ múa”. Kết quả chỉ lấy 50 mục; không guard response tìm kiếm cũ, search không bao gồm bài lớp. | Một phần |
| Thông báo | Like, comment, bài mới, tin nhắn, enroll, đăng nhập thiết bị khác | Backend lưu Notification, UI chuông/poll 15s, đánh dấu đọc. Chưa có FCM web client, service worker, đăng ký devtoken; sự kiện bài thường và login REST còn thiếu. | Một phần |
| Cài đặt | Tắt push, âm mặc định/giọng nói, đổi MK, bỏ chặn | UI và API có. Audio chỉ preview oscillator/speechSynthesis; chưa có tệp thu âm/FCM phát thật. Flag sai giá trị vẫn được lưu. | Một phần |
| Không tag, không nhóm, không tự xóa account | Hạn chế đúng đề | Không có API tag thành viên, group chat, self-delete account; emojify ở post/comment/chat. | Đạt |
| Admin | Thêm/sửa/xóa dữ liệu, xử lý báo cáo | FE khóa/mở, đổi role, thêm user, quản lý course và report. BE có xóa bài/comment; thiếu UI quản lý tổng quát, các rule validate/role chưa thống nhất. | Một phần, P0 |
| Mã response | 21 mã slide 44–45 | 13 có hành vi nghiệp vụ; thiếu 9993, 9997, 9999, 1001, 1005, 1008, 1011, 1012. 1011/1012 liên quan moderation/quốc gia tùy phạm vi triển khai. | Một phần |

## 3. Các lỗi thực tế và hướng sửa

### P0 — Ưu tiên phân quyền, privacy

| Vấn đề | Kết quả kiểm tra | Vị trí |
|---|---|---|
| Tự đăng ký admin | Public register REST trả token admin, gọi admin/stats thành công. Chỉ cho phép GV/HV ở đăng ký công khai. | `backend/app/services/auth_service.py:58`, `backend/app/schemas/user.py:13` |
| Lộ thông tin liên hệ GV | Học viên ngoài lớp nhận email và SĐT GV trong GET courses thông qua nested UserResponse. Profile spec ẩn đúng hai trường này. Dùng schema UserBrief cho course. | `backend/app/schemas/course.py:16`, `backend/app/api/v1/endpoints/courses.py:43` |
| Block vẫn xem được video trực tiếp | Sau block get_post trả 403 nhưng GET media vẫn 200. Kiểm tra cùng quy tắc block tại storage. | `backend/app/services/storage_access.py:13` |
| OTP thiếu hạn sử dụng và giới hạn thử | OTP 3 ngày vẫn dùng được, giao diện hiện mã demo. Cần TTL, cooldown toàn bộ luồng, giới hạn lần thử, mã chỉ xuất trong chế độ demo được kiểm soát. | `backend/app/services/auth_service.py:35,128`; `frontend/src/components/auth/AuthForm.tsx:179` |
| Block chưa đồng bộ các API | Người đã block vẫn report bài, lấy danh sách khóa của GV bị chặn qua REST và lấy roster của lớp. Xác định quyền truy cập theo slide và áp dụng đồng nhất. | `post_service.py:429`, `v1/endpoints/courses.py:43`, `spec/users.py:173` |

### P1 — Luồng nghiệp vụ và dữ liệu

| Vấn đề | Yêu cầu sửa cụ thể |
|---|---|
| Tạo lớp ngầm | **Đã tái hiện:** GV mới có 0 lớp; gọi get_requested_enrollment trả 1000 và số lớp tăng thành 1; bấm tạo lớp trả HTTP 400, code 1010. FE loadRequests ngay khi GV mở `/courses` (`courses/page.tsx:30`); `list_requests` gọi `ensure_course` (`relationship_service.py:156`). Cần nhất quán với nút Tạo khóa học: nếu GV phải tạo chủ động, truy vấn yêu cầu phải chỉ đọc và trả rỗng; không tạo lớp khi HV tra cứu id GV. Nếu GV được tạo lớp tự động, UI phải hiển thị lớp có sẵn với thao tác sửa thông tin. |
| UI duyệt và trạng thái lớp stale | `loadMyStatus`/`loadRequests` chỉ chạy khi mount hoặc đổi auth. HV có thể còn thấy “Chờ giáo viên duyệt” khi GV đã chấp nhận; GV có thể chưa thấy yêu cầu mới. Làm mới khi focus/notification, xử lý những request đang gửi, cho phép retry. |
| Sĩ số, membership và role | REST nhận max_students=0. Duyệt kiểm tra count rồi commit; CourseMember không có unique(course_id, student_id). Admin đổi HV thành GV thì HV vẫn nằm trong roster/lớp cũ. Chuẩn hóa 1–500, thêm unique và khóa transaction, xử lý membership khi đổi role. |
| Bảng tin công khai và lớp | Đã xác minh HLV xem bài cá nhân người ngoài lớp ở bảng tin chung, và bài đó không lọt vào riêng lớp. Hai điều kiện slide hiện sai: người ngoài không xem được post lớp, HV thành viên không thấy post lớp ưu tiên ở home. Nếu nhóm chọn giữ private class, ghi rõ phạm vi thay đổi với giảng viên. |
| Kiểm tra video | Video 0,5s accepted; multipart lặp key cho file thứ 3 được xác nhận trong review trước. Thống nhất quy tắc video tối thiểu 10s và tối đa 2, một file/tổng dung lượng, loại MIME/codec. Áp dụng cho cả add/edit/REST media và các form. |
| REST tạo bài rỗng và URL tùy ý | HTTP 201 khi gửi content rỗng và không có file; chấp nhận trực tiếp đường dẫn external URL không qua validation. Kiểm tra media sở hữu/định dạng, nội dung tối thiểu, hashtag và giới hạn file. |
| Profile/admin validation | PUT /me chấp nhận username `@@@@` và height 999. Admin create nhận phone `1`; admin update nhận mật khẩu `@@@`. Spec set_user_info không xóa được description về rỗng. Tái sử dụng quy tắc chung cho mọi entry point, thêm test duplicate/empty/range. |
| Xóa hội thoại không triệt để | Sau delete_conversation, list ẩn phía người xóa nhưng get_conversation vẫn trả dữ liệu. Tin nhắn mới làm cờ deleted của cả 2 reset, history cũ lại hiện. Cần xác định cutoff ID/timestamp riêng mỗi người và filter lịch sử đúng semantics xóa về phía người dùng. |
| Xóa/block ở trang detail/search | `PostCard.handleDelete` và `handleBlock` chỉ gọi `onRemoved?.`; `PostDetails` và `SearchInner` truyền PostCard không có onRemoved. Khi API thành công, bài vẫn còn trên màn. Điều hướng hoặc refresh/state filter, test xóa/block ở mọi entry point. |
| API error format và tham số | OTP sai 1004 thay 9993, GET /api/login 405 không code 9997, boolean garbage vẫn 1000. Bắt các lỗi HTTP/validation/DB theo chuẩn response, kiểm tra kiểu dữ liệu, FE xử lý thống nhất. |
| Thiếu push thực tế | Web chỉ polling, toggle push tác động server FCM nếu có devtoken. Tích hợp đăng ký client, service worker, âm thanh tùy chọn, các sự kiện theo slide. Nếu IT4409 dùng thông báo in-app là yêu cầu demo đã thống nhất, ghi rõ điều đó. |

### P2 — Trải nghiệm và kiểm thử biên

- Đăng ký/giao diện mới: thêm thử màn nhỏ, bàn phím ảo, chuyển email/SĐT, submit hai lần, OTP sai/gửi lại, khi mạng mất trong lúc getMe, load phiên cũ và đổi thiết bị.
- Feed: đang có `IntersectionObserver`, nút tải thêm và pull refresh. Offset pagination có thể trùng hoặc bỏ sót khi bài mới được chèn; `check_new_item` không chạy khi lastId=0. Cần test feed rỗng sau đó có bài mới, block nhiều post cùng tác giả, post sau khi bị xóa.
- Video: thử upload rỗng/hỏng, MIME sai, 9,99/10/10,01 giây, 2 video không đồng bộ, file vượt từng giới hạn, lỗi giữa hai upload, cancel/timeout/retry. Dọn file tồn dư khi xóa/sửa và lỗi lưu.
- Like/comment: thêm test cạnh tranh, thông báo trùng, 500/501 từ, HTML-only, emoji/link, tổng số comment bị block, tải nhiều hơn 100 comment. Đã có validate comment 500 từ ở FE.
- Search/chat/notification: test phân trang trên 50 kết quả search, 100 tin chat, 50 thông báo, query nhanh và response về sai thứ tự, xóa lịch sử khi offline, click badge; thống nhất unread và mark read all.
- Admin: code login_admin chưa kiểm tra is_active trước khi cấp token; kiểm tra khóa/mở tài khoản, tự khóa/đổi role admin cuối cùng, max_students dưới sĩ số đang học, role đổi khi đang trong lớp, phân quyền xóa dữ liệu và validate mọi form quản trị.

## 4. Phi chức năng (không AI)

| Yêu cầu | Trạng thái |
|---|---|
| Validate trên client trước khi gửi | Một phần: form auth, comment, VideoPostModal có kiểm tra; thiếu thời lượng video, giới hạn mô tả CreatePostModal/VideoUploadModal, admin input. REST API client chưa kiểm tra network như spec client. |
| Cache chỉ trang chủ | Có cơ chế sessionStorage theo user, TTL 5 phút, dọn cache khi reset/logout (`AuthContext.tsx:39`). Cache có thể hiện bài cũ trong lúc refresh; cần kiểm thử block từ máy khác và phiên bị revoke. |
| Pull down to refresh / pull up to load more | Có tại Feed; FE danh sách khóa, chat, thông báo, comment/search còn giới hạn số mục. |
| Animation, loading, dữ liệu sai format | Có modal/skeleton/spinner, lỗi chung; còn catch bỏ lỗi, timeout spec 15 phút và REST không có timeout rõ ràng. Chưa verify browser actual/UI responsive. |
| Mất mạng, kiểm tra input trước network | NetworkBanner và `call` kiểm tra online; REST khác. Cần test request đang chạy rồi ngắt mạng. |
| Thông báo nhất quán | Có `MESSAGES`, nhưng REST login sai SĐT khác signup, cùng nghiệp vụ trả code/detail khác nhau. |
| Privacy mã hóa | bcrypt/JWT, storage auth, cookie HttpOnly. Còn lộ tài khoản admin tự cấp, private email/phone trong course, block bypass, SĐT/email/chat chưa mã hóa at rest. |
| Quản lý màu | Có colors.json, vẫn sử dụng một số mã lớp Tailwind ngoài bảng màu. |
| Độ ổn định/performance | Build thành công; chưa load test, test nhiều tài khoản đồng thời, PostgreSQL, mạng thực. |
| Nút tắt hoàn toàn app và file cài nhỏ | Yêu cầu dành cho app IT4788. Đối với web IT4409, kiểm thử giao diện di động và kích thước tải trang. |

## 5. Gợi ý thứ tự hoàn thiện và kiểm thử hồi quy

1. Sửa P0 admin tự đăng ký, email/phone GV lộ, OTP, media/permission sau block; thêm test negative cho cả spec, REST và alias.
2. Xác định dứt khoát đăng ký lớp chủ động hay lớp được tạo tự động; sửa lỗi UI trạng thái và ràng buộc course membership, role, sĩ số. Khi test, tạo 2 GV + 3 HV từ form thật và thử cả approve/reject/block.
3. Thống nhất phạm vi public/riêng tư theo slide 24–27, luồng upload 1–2 video, độ dài 10 giây, giới hạn 500 từ, cửa sổ edit/delete và code response.
4. Sửa chat delete, thông báo, search/cache, phân trang, validate trên client trước network. Thêm test browser E2E (đăng ký/login/khóa học/block/chat/admin), kiểm thử độc lập từ hai trình duyệt.
5. Đưa các probe bổ sung vào suite test của repo, test 499/500/501 HV và concurrent PostgreSQL, thử upload lỗi, phản hồi malformed, offline/reconnect, session expired, thao tác trên mobile.

Các kiểm tra trong tài liệu này là kết quả review. Không sửa mã nguồn nghiệp vụ để giữ nguyên phạm vi đánh giá hiện trạng.
