# MotionAI Coach

MotionAI Coach là mạng xã hội luyện tập kết hợp chấm điểm động tác qua video, phát triển cho bài tập lớn Công nghệ Web IT4409, kỳ 20261. Khi chưa đăng nhập, ứng dụng mở trang **Đăng nhập**. Sau khi xác thực thành công, người dùng vào **Bảng tin**. Đăng xuất sẽ đưa các tab đang mở về trang đăng nhập. Người dùng có thể đăng bài, bình luận, thích bài viết, tìm kiếm, nhắn tin và xem thông báo. Học viên nộp video cho một bài tập để nhận kết quả đối sánh với video mẫu của huấn luyện viên.

| Vai trò | Làm được gì |
| --- | --- |
| Khách | Đăng nhập hoặc đăng ký tài khoản. Cần đăng nhập để xem bài viết, hồ sơ, lớp học và tệp đính kèm. |
| Học viên | Xin tham gia khóa học, nộp một hoặc hai góc quay, xem điểm và nhận xét, chia sẻ kết quả lên Bảng tin. |
| Huấn luyện viên (HLV) | Tạo lớp và duyệt học viên, đăng video mẫu, theo dõi bài nộp và kết quả của học viên. |
| Quản trị viên | Dùng trang `/admin` để quản lý người dùng và xử lý báo cáo. |

- [Chạy nhanh bằng Docker](#chay-docker)
- [Thử luồng nộp bài và chấm điểm](#demo)
- [Triển khai demo trên Netlify và giữ chấm 3D](docs/DEPLOY_NETLIFY.md)
- [Chạy trực tiếp để phát triển](#chay-truc-tiep)
- [Chọn chế độ AI và kết nối Colab](#cau-hinh-ai)
- [Kiến trúc, API và kiểm thử](#kien-truc)
- [Xử lý lỗi thường gặp](#xu-ly-loi)

<a id="chay-docker"></a>

## 1. Chạy nhanh bằng Docker

Cần **Git** và **Docker Compose v2**. Trên Windows, mở Docker Desktop và chờ Docker Engine chạy. Lần build đầu cần Internet để tải image, thư viện JavaScript, Python và mô hình MediaPipe. Mở PowerShell hoặc terminal rồi chạy:

```bash
git clone https://github.com/trunghieu714/projectCNWed.git
cd projectCNWed
docker compose version
```

Để chạy thử lần đầu mà không phải cấu hình GPU, đặt dòng sau trong tệp `.env` ở thư mục gốc. Tạo tệp nếu chưa có. Nếu tệp đã có cấu hình của nhóm, chỉ sửa dòng cần dùng.

```dotenv
AI_ESTIMATOR_TYPE=mock
```

`mock` tạo pose giả lập để kiểm thử quy trình nộp bài và hiển thị kết quả. Chỉ chọn chế độ này khi cần kiểm thử bằng dữ liệu mô phỏng. Docker Compose mặc định dùng `remote`. Để chấm bằng GVHMR 3D, cấu hình URL và khóa của máy chủ GPU theo mục dưới đây.

Từ thư mục chứa [docker-compose.yml](docker-compose.yml), chạy:

```bash
docker compose up -d --build
docker compose ps
```

| Địa chỉ hoặc cổng | Dịch vụ |
| --- | --- |
| [localhost:3000](http://localhost:3000) | Giao diện Next.js |
| [localhost:8000](http://localhost:8000) | FastAPI. Phản hồi JSON có `"status": "online"` khi đã sẵn sàng |
| [localhost:8000/docs](http://localhost:8000/docs) | Swagger UI để xem và thử API |
| `5432` | PostgreSQL |
| `6379` | Redis nhận hàng đợi chấm cho Celery worker |

Khi FastAPI đã trả `online`, chạy lệnh sau để thêm tài khoản, khóa học và bài tập mẫu vào cơ sở dữ liệu Docker:

```bash
docker compose exec backend python seed_data.py
```

| Tài khoản đăng nhập trên web | Vai trò |
| --- | --- |
| `coach_hoang` | HLV, có sẵn một khóa học và bài mẫu |
| `student_nam` | Học viên, đã được duyệt vào khóa học mẫu |
| `admin` | Quản trị viên |

Cả ba tài khoản mẫu có mật khẩu **`Password123`** khi mới được tạo. Tài khoản đã tồn tại giữ mật khẩu đang dùng. Các tài khoản mẫu chỉ dùng trong môi trường phát triển hoặc demo. Đăng ký trên web bằng email hoặc số điện thoại. Có thể đăng nhập bằng tên tài khoản, email hoặc số điện thoại. Mật khẩu mới dài **6–30 ký tự**, chỉ dùng chữ cái không dấu `A–Z`, `a–z` hoặc chữ số `0–9`.

### Cập nhật và dừng

- Sau khi kéo thay đổi, chạy `docker compose up -d --build` từ thư mục gốc. Nếu chỉ sửa mã frontend, dùng `docker compose up -d --build frontend`.
- Khi chỉ sửa tệp Python đang được mount từ máy, chạy `docker compose restart backend celery_worker` để nạp lại. Nếu sửa thư viện Python hoặc Dockerfile, build lại.
- Xem log với `docker compose logs -f backend celery_worker`. Nhấn Ctrl+C để thoát xem log.
- Dừng bằng `docker compose down`. PostgreSQL lưu dữ liệu trong volume `postgres_data`; video và kết quả nằm trong các thư mục bind mount của backend. Tùy chọn `-v` xóa volume của Compose và làm mất cơ sở dữ liệu Docker.

<a id="demo"></a>

## 2. Thử luồng nộp bài và chấm điểm

1. Đăng nhập bằng `coach_hoang`, mở [Lớp giảng dạy](http://localhost:3000/courses), bấm **Vào lớp** rồi chọn **Đăng bài mẫu cho lớp** nếu muốn dùng video thật. Có thể dùng bài mẫu của script seed để thử giao diện và luồng chấm ở chế độ `mock`. Video seed là hình người que. Để thử nhận diện pose, hãy dùng video có người thật, thấy rõ toàn thân và động tác.
2. Đăng xuất, đăng nhập bằng `student_nam`. Mở **Khóa học**, chọn lớp đã được HLV duyệt rồi bấm **Vào lớp**. Trong **Bài mẫu của lớp**, chọn **Xem mẫu** hoặc **Nộp bài** ở bài tập tương ứng.
3. Chọn **Nộp riêng** hoặc **Đăng lên Bảng tin lớp**, rồi tải một hoặc hai video cùng động tác. Không yêu cầu thời lượng tối thiểu. Nên dùng MP4 có đủ một lần thực hiện động tác. Có thể thử lại bằng chính video mẫu để kiểm tra hai video đối sánh được.
4. Mở kết quả ngay sau khi nộp hoặc bấm thông báo khi AI chấm xong. Trang kết quả có điểm, nhận xét, video đối sánh và báo cáo HTML nếu có. Bài đã chia sẻ lên Bảng tin lớp có thể nhận bình luận điểm tự động.
5. Nếu tạo được tệp phân tích, mục **Ba khung** hiển thị video gốc, điểm khớp 2D và khung xương 3D ước lượng cho từng video. Tính năng này dùng MediaPipe riêng với pipeline chấm điểm. Khi kiểm tra độ chính xác, xem **Nguồn pose** trong báo cáo để biết mô hình thực sự được dùng.

<a id="chay-truc-tiep"></a>

## 3. Chạy trực tiếp để phát triển

Dùng **Python 3.11**, **Node.js 18+** và **FFmpeg**. Kiểm tra `ffmpeg -version`. Các lệnh dưới đây dành cho **Windows PowerShell**, chạy từ thư mục gốc của repo trong hai terminal riêng. Nếu bộ Docker còn chiếm cổng 3000 hoặc 8000, dừng bộ đó trước.

**Terminal 1 – Backend**

```powershell
Set-Location backend
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
if (-not (Test-Path .env)) { Copy-Item .env.example .env }

$env:AI_ESTIMATOR_TYPE = "mock"
$env:DATABASE_URL = "sqlite:///./app.db"
$env:CELERY_BROKER_URL = "redis://127.0.0.1:1/0"
.\.venv\Scripts\python.exe seed_data.py
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
```

Với cấu hình trên backend chạy bằng SQLite và xử lý trực tiếp trong request khi Redis không khả dụng. Dữ liệu này tách với PostgreSQL của Docker. Các biến PowerShell ở trên áp dụng trong terminal hiện tại và được ưu tiên hơn tệp `.env`.

**Terminal 2 – Frontend**

```powershell
Set-Location frontend
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
npm ci
npm run dev
```

Mở [localhost:3000](http://localhost:3000). Nếu dùng macOS/Linux, có thể tạo môi trường với `python3.11 -m venv .venv`, dùng `.venv/bin/python`, `cp` và `export` thay cho các lệnh PowerShell tương ứng.

Để kích hoạt **Ba khung** khi chạy backend trực tiếp, lấy mô hình Pose Landmarker Full từ URL được ghim trong [backend/Dockerfile](backend/Dockerfile). Đặt tệp vào `backend/storage/models/pose_landmarker_full.task` hoặc đặt `POSE_PREVIEW_MODEL` trỏ tới tệp. Bản Docker đã tải mô hình này lúc build.

<a id="cau-hinh-ai"></a>

## 4. Chọn chế độ AI và kết nối Colab

`AI_ESTIMATOR_TYPE` nhận một tên hoặc danh sách phân tách bằng dấu phẩy. Engine thử lần lượt và dùng bộ ước lượng đầu tiên trả được kết quả.

| Giá trị | Nguồn pose dùng để chấm |
| --- | --- |
| `mock` | Pose giả lập, phù hợp để thử quy trình |
| `yolo` | Nhận diện khớp 2D từ video bằng YOLO. Compose mặc định dùng `yolo11n-pose.pt` |
| `precomputed` | Đọc pose đã xuất sẵn, ví dụ `abc.pkl`, `abc.pt` hoặc `abc.npz` đặt cạnh `abc.mp4` |
| `remote` | Gửi video sang máy có GPU đang chạy pose server, ví dụ GVHMR trên Colab |

Pipeline mặc định căn chỉnh chuỗi chuyển động bằng DTW và tính sai lệch khớp bằng PA-MPJPE. Có thể nộp hai góc quay để chấm theo từng góc. Hợp nhất hai góc thành pose 3D cần dữ liệu hiệu chỉnh camera và bộ ước lượng tương thích.

### Chấm nhanh khi demo trên máy

Đặt `AI_FAST_DEMO=true` và `YOLO_POSE_WEIGHTS=yolo11n-pose.pt` trong `.env` ở gốc. Cần có tệp trọng số tương ứng trong `backend/`. Khi hàng đợi trống, chạy `docker compose up -d --no-deps backend celery_worker`. Chế độ này dùng YOLO 2D tại máy, lấy khoảng 5 khung hình mỗi giây ở kích thước suy luận 416, bỏ qua Colab và mock. Báo cáo ghi nguồn `(demo 2D)`. Chuyển động rất nhanh có thể bị bỏ sót. Để trở về cấu hình AI ban đầu, đặt `AI_FAST_DEMO=false` rồi chạy lại lệnh trên.

### Chạy GVHMR từ Colab

1. Mở [notebook MotionAI Colab GPU Server](colab/MotionAI_Colab_GPU_Server.ipynb) và chọn runtime GPU. Làm theo các bước trong notebook.
2. Tải mô hình cơ thể theo hướng dẫn cấp phép trong notebook. Cấu trúc Drive được notebook đọc là `MyDrive/GVHMR_checkpoints/body_models/smplx/SMPLX_NEUTRAL.npz` và `MyDrive/GVHMR_checkpoints/body_models/smpl/SMPL_NEUTRAL.pkl`.
3. Dùng URL tunnel và khóa mà notebook in ra. Với Docker, nhập vào `.env` ở thư mục gốc. Nếu chạy trực tiếp, cấu hình trong `backend/.env` và cập nhật hoặc bỏ giá trị `AI_ESTIMATOR_TYPE=mock` trong terminal nếu đã đặt.

```dotenv
AI_FAST_DEMO=false
AI_ESTIMATOR_TYPE=remote
AI_REMOTE_URL=https://duong-dan-tunnel-cua-ban
AI_REMOTE_API_KEY=khoa-duoc-notebook-in-ra
```

4. Với Docker, chạy `docker compose up -d backend celery_worker` để áp dụng biến mới cho cả API và worker. Với backend trực tiếp, chạy lại Uvicorn. Nộp một video mới rồi đối chiếu **Nguồn pose** trong báo cáo. Chế độ `remote` báo lỗi nếu GVHMR gặp sự cố. Báo cáo chấm 3D GVHMR ghi nguồn `remote:gvhmr…` cho cả HLV và học viên.
5. Khi notebook tạo tunnel hoặc khóa mới, cập nhật lại hai biến `AI_REMOTE_*`. Giữ bí mật khóa API và các tệp cấu hình thật. Các tệp `.env` cục bộ đã được Git bỏ qua.

### Vị trí cấu hình

| Tệp | Phạm vi |
| --- | --- |
| `.env` ở gốc | Docker Compose đọc các biến được tham chiếu trong [docker-compose.yml](docker-compose.yml), gồm cấu hình estimator, URL và khóa Colab, trọng số YOLO |
| `backend/.env` | Cấu hình FastAPI và worker, ví dụ giới hạn upload, `JWT_SECRET_KEY`, `AI_CAMERA_CALIB_PATH`, Firebase tùy chọn. Trong Docker các biến được Compose truyền vào service có độ ưu tiên cao hơn |
| `frontend/.env.local` | Cấu hình Next.js khi chạy trực tiếp. `NEXT_PUBLIC_API_URL` mặc định là `http://localhost:8000/api/v1`. Nếu thay địa chỉ API cho bản phân phối, dùng địa chỉ truy cập được từ trình duyệt, cấu hình CORS tương ứng và build lại frontend |

<a id="kien-truc"></a>

## 5. Kiến trúc, API và kiểm thử

```text
Trình duyệt → Next.js → FastAPI → PostgreSQL (Docker) hoặc SQLite (chạy trực tiếp)
                            ↓
                          Redis → Celery worker → AI engine
                                      ↓
                   Điểm, video đối sánh, báo cáo và bình luận kết quả
```

| Thư mục | Khi cần tìm |
| --- | --- |
| [frontend/src/app](frontend/src/app) | Trang Bảng tin, khóa học, luyện tập, kết quả, tin nhắn, thông báo và quản trị |
| [frontend/src/components](frontend/src/components) | Biểu mẫu đăng nhập/đăng ký, bài đăng, hộp nộp video và trình phát |
| [frontend/src/services](frontend/src/services) | `apiClient.ts` cho REST v1, `api.ts` cho API theo đặc tả |
| [backend/app/api](backend/app/api) | Router của hai bộ API |
| [backend/app/services](backend/app/services), [backend/app/repositories](backend/app/repositories) | Nghiệp vụ đăng nhập, khóa học, bài tập, bài đăng, bài nộp và truy vấn dữ liệu |
| [backend/app/workers](backend/app/workers), [backend/ai_engine](backend/ai_engine) | Hàng đợi chấm, trích pose, đối sánh, dựng video và báo cáo |
| [backend/tests](backend/tests), [colab](colab) | Kiểm thử backend và notebook GPU |

### Tìm endpoint

- **REST v1** dùng tiền tố `/api/v1`. Ví dụ `POST /api/v1/auth/register` nhận JSON, `POST /api/v1/auth/login` nhận form và các endpoint cần đăng nhập dùng header `Authorization: Bearer <token>`.
- **API theo đặc tả** dùng `POST /api/<tên_api>`, nhận tham số trong form và trường `token` khi cần. Phản hồi theo dạng `{code, message, data}`, mã `1000` là thành công. Có tiền tố tương thích `/it4788/<tên_api>` cho client cũ.
- **Chấm điểm và bài nộp** có `GET /api/v1/submissions/{id}`, `GET /api/v1/submissions/{id}/pose-preview/{angle}` và các API theo đặc tả `get_submission`, `get_grading_result`, `set_grading_result`.
- **Đăng ký bằng số điện thoại theo đặc tả** dùng `signup`, `check_verify_code` và `change_info_after_signup`. Môi trường demo tạo mã xác thực nội bộ. Thông báo đẩy ra thiết bị cần cấu hình Firebase.

### Kiểm thử khi sửa mã

Trong `frontend`, chạy:

```bash
npm run build
```

Trong `backend`, dùng môi trường Python kiểm thử riêng. Bộ kiểm thử tự khởi tạo SQLite và thư mục lưu trữ tạm.

```bash
python -m pytest
```

Nếu gặp lỗi `Client.__init__() got an unexpected keyword argument 'app'` lúc nạp test, cài phiên bản HTTPX tương thích với Starlette trong môi trường kiểm thử rồi chạy lại:

```bash
python -m pip install "httpx>=0.27,<0.28"
python -m pytest
```

Khi làm việc nhóm, cập nhật từ `main` trước khi tạo nhánh tính năng, kiểm tra lại luồng vừa sửa và mở pull request. Trong mô tả PR, ghi trang hoặc API đã thay đổi, cách thử và chế độ AI đã dùng. Giữ dữ liệu mẫu riêng trên máy từng người. Git hiện bỏ qua tệp môi trường thật, cơ sở dữ liệu, video và kết quả phân tích.

<a id="xu-ly-loi"></a>

## 6. Xử lý lỗi thường gặp

| Hiện tượng | Kiểm tra |
| --- | --- |
| Không vào được trang web | Xem `docker compose ps`. Nếu cổng 3000 hoặc 8000 đã được dùng, dừng dịch vụ đang chiếm cổng rồi thử lại |
| Web mở được nhưng không tải dữ liệu | Mở [FastAPI](http://localhost:8000) để kiểm tra kết nối. Kiểm tra `NEXT_PUBLIC_API_URL` và địa chỉ frontend trong CORS |
| Bảng tin hoặc lớp học trống sau khi clone | Chạy `docker compose exec backend python seed_data.py` sau khi API sẵn sàng. Script seed tạo dữ liệu lần đầu và giữ dữ liệu đã có |
| Bài nộp chờ lâu | Dùng `docker compose logs -f celery_worker backend`. Nếu Redis hoạt động nhưng worker đã dừng, bật worker bằng `docker compose up -d celery_worker` |
| Nộp video lỗi hoặc không thấy Ba khung | Dùng video MP4 đọc được, thấy rõ người tập. Xem log về FFmpeg, mô hình Pose Landmarker và quá trình dựng video |
| Điểm hiển thị nhưng chưa dùng GVHMR | Xem **Nguồn pose** trong báo cáo. Kiểm tra URL và khóa Colab, theo dõi log worker và áp dụng lại cấu hình cho cả hai service |
| Máy báo hết đĩa lúc build | Kiểm tra dung lượng dành cho Docker Desktop. Image backend có PyTorch CPU, OpenCV và mô hình MediaPipe |
