# Triển khai MotionAI Coach trên Netlify

Netlify chạy frontend. Backend demo chạy trên máy có Docker, nhận tác vụ qua Redis và dùng Celery gọi GVHMR trên máy GPU hoặc Colab. Backend và worker dùng chung kho video. Dữ liệu demo nằm trong các volume Docker của project `motionai-demo`.

## 1. Chuẩn bị backend demo

Tại thư mục gốc, tạo `.env.demo` nếu chưa có. Điền URL và khóa từ pose server còn hoạt động. Tạo hai giá trị bí mật khác nhau bằng `python -c "import secrets; print(secrets.token_hex(32))"`.

```dotenv
DEMO_WEB_ORIGIN=https://app.example.com
DEMO_DB_PASSWORD=<chuỗi hex dành cho PostgreSQL>
DEMO_JWT_SECRET=<chuỗi hex khác dành cho JWT>
AI_REMOTE_URL=https://<máy-chủ-pose>
AI_REMOTE_API_KEY=<khóa-của-pose-server>
```

```powershell
docker compose --env-file .env.demo -f compose.demo.yml up -d --build --wait
curl.exe --fail http://127.0.0.1:8100/
```

Khi tunnel Colab đổi, cập nhật hai biến `AI_REMOTE_*` trong `.env.demo` rồi chạy lại lệnh `up` để cả backend và worker nhận giá trị mới. Tạo tài khoản HLV và học viên dành riêng cho buổi demo. Dùng video được phép đưa lên dịch vụ GPU.

## 2. Đưa API lên HTTPS

### Dùng địa chỉ netlify.app cho buổi demo

Chạy tunnel tạm cho API. Docker chỉ chuyển tiếp dịch vụ backend demo.

```powershell
docker compose --env-file .env.demo -f compose.demo.yml --profile quick up -d quick_tunnel
docker compose --env-file .env.demo -f compose.demo.yml --profile quick logs quick_tunnel
```

Tìm URL `https://….trycloudflare.com` trong log. Đặt `DEMO_WEB_ORIGIN` bằng địa chỉ `https://<tên-project>.netlify.app` trong `.env.demo`, rồi chạy lại lệnh `up` ở bước 1. Đặt `NEXT_PUBLIC_API_URL` trên Netlify thành `https://….trycloudflare.com/api/v1`.

Khi chạy trên Netlify, web chuyển các yêu cầu tạo phiên xem video và đọc `/storage` qua cùng địa chỉ `netlify.app`. Backend vẫn kiểm tra quyền truy cập từng tệp. Các request tải video lên và nộp bài gọi thẳng FastAPI qua HTTPS. Dùng clip demo ngắn để giảm thời gian gửi qua tunnel.

Khi tunnel API cấp URL mới, sửa `NEXT_PUBLIC_API_URL` và deploy lại frontend. Tunnel API và tunnel của máy GVHMR là hai địa chỉ riêng. Khi URL GVHMR đổi, cập nhật `AI_REMOTE_URL` trên backend và worker theo bước 1.

### Khi có tên miền riêng

- Tạo một Cloudflare Tunnel có tên. Trong dashboard Cloudflare, gắn `api.example.com` với dịch vụ `http://backend:8000`. Thêm `DEMO_TUNNEL_TOKEN` vào `.env.demo` từ trang cấu hình tunnel rồi chạy `docker compose --env-file .env.demo -f compose.demo.yml --profile tunnel up -d cloudflared`. Kiểm tra `https://api.example.com/` trả trạng thái `online`.
- Đặt `app.example.com` làm custom domain của project Netlify. Đặt `DEMO_WEB_ORIGIN` đúng địa chỉ HTTPS mà người dùng sẽ mở. Hai địa chỉ cùng tên miền giúp trình duyệt gửi cookie xem video `SameSite=Lax` đúng cách.
- Giữ Docker Desktop, tunnel API và runtime GPU hoạt động trong buổi demo. Colab có thể hết phiên. Cấu hình này dành cho buổi demo với dữ liệu kiểm thử.

## 3. Tạo project Netlify từ GitHub

Trong Netlify chọn **Import an existing project → GitHub → trunghieu714/projectCNWed**. Chọn nhánh chứa `netlify.toml`. Tệp này đặt Base directory là `frontend`, lệnh build là `npm run build` và Publish directory là `.next`. Đặt biến build `NEXT_PUBLIC_API_URL=https://api.example.com/api/v1` trước khi deploy. Ứng dụng dùng App Router, nên để Netlify tự nhận Next.js thay vì chọn static export.

## 4. Kiểm tra từ đường dẫn demo

1. Mở địa chỉ web qua HTTPS. Đăng nhập bằng HLV và học viên trong hai hồ sơ trình duyệt khác nhau.
2. HLV đăng mẫu và duyệt học viên. Học viên vào lớp, phát mẫu và chọn **Nộp riêng**.
3. Khi có thông báo điểm, bấm mở đúng bài nộp rồi phát video gốc và video đối chiếu. Mở báo cáo và kiểm tra nguồn của cả hai video có tiền tố `remote:gvhmr`.
4. Dùng một học viên khác cùng lớp để xác nhận bài nộp riêng không xuất hiện trên Bảng tin lớp và đường dẫn video riêng không mở được.

Để dừng backend demo và tunnel tạm sau buổi trình bày, chạy `docker compose --env-file .env.demo -f compose.demo.yml --profile quick stop`. Với tunnel có tên, dùng `--profile tunnel`.
