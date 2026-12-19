# Kế hoạch hoàn thiện MotionAI Coach

Mỗi lần chỉ thay đổi một nhóm chức năng. Chạy kiểm thử liên quan trước, sau đó chạy bộ kiểm thử chung. Khi kiểm thử thất bại, sửa ngay trong giai đoạn đó. Dùng SQLite và kho tệp tạm cho các bài thử có ghi dữ liệu. Tách commit theo chức năng, tránh gộp thay đổi cũ của lớp học và bài đăng đa phương tiện vào cùng đợt.

## 1. Tài khoản

- Giữ đăng ký bằng email. Cho phép chọn số điện thoại, vai trò và mật khẩu trong hộp đăng ký.
- Kiểm tra số sai định dạng, mật khẩu trùng số, mã sai, mã đúng, đăng nhập trước và sau xác thực. Kiểm tra lại phiên khi tải lại trang.
- Mã hiện trực tiếp trên giao diện để demo ở localhost. Trước khi mở đăng ký công khai, cần nhà cung cấp SMS, giới hạn số lần thử, thời hạn mã và ngừng trả mã trong phản hồi API.

## 2. Bảng tin công khai

- Thử với ít nhất 12 bài. Trang đầu có 10 bài, cuộn cuối trang để tải tiếp. Thử thêm bài mới, làm mới, xóa và đổi tài khoản.
- Kiểm tra mất mạng và kết nối lại. Chỉ lưu trang đầu của Bảng tin chung trong phiên của từng tab, tách theo tài khoản và dùng trong 5 phút. Bài riêng của lớp phải vắng mặt trên trang chung, trang cá nhân và tìm kiếm.
- Kiểm tra lại ảnh, video, bình luận và thao tác chặn sau khi thay đổi luồng tải bài.

## 3. Chấm điểm

- Kiểm tra cả nguồn tư thế của huấn luyện viên và học viên trong báo cáo. Chỉ một góc dùng mock cũng phải báo điểm mô phỏng. Không dùng điểm này để đánh giá học viên.
- YOLO chạy được với video đơn và cho dữ liệu 2D. Dùng cùng một video làm mẫu và bài nộp để kiểm tra đường xử lý. Điểm trên các clip khác động tác không đo độ chính xác của mô hình.
- Kiểm thử dựng 3D bằng hai camera giả lập có tọa độ biết trước. Để nghiệm thu thực tế, chuẩn bị hai video đồng bộ cùng người, tệp hiệu chỉnh đúng cặp camera và đặt AI_CAMERA_CALIB_PATH cho cả backend và worker. Kiểm tra nguồn two-view fusion trong báo cáo.
- Kiểm tra riêng GVHMR với máy chủ hoạt động. Xác nhận nguồn mô hình cho cả hai video, bình luận, báo cáo HTML và tệp ZIP.

## 4. Thông báo

- Tách thông báo trong ứng dụng và Firebase. Kiểm tra quyền trình duyệt, đăng ký thiết bị, nhận nền, tắt từng loại và đăng xuất. Chỉ thử gửi tới thiết bị thử nghiệm đã đồng ý.
- Cần cấu hình Firebase của nhóm và bản thu âm được phép sử dụng để nghiệm thu push và âm báo giọng thật.

## 5. Nghiệm thu

- Chạy bộ test backend, TypeScript và bản build production. Dùng tài khoản khách, học viên chờ duyệt, học viên đã duyệt, HLV và quản trị viên để kiểm tra chéo quyền.
- Ghi lại nguồn mô hình và hạn chế còn tồn tại. Kiểm tra hướng dẫn chạy từ máy mới trước khi đưa bản demo cho nhóm.
- Đưa tính năng mở rộng như theo dõi, lưu bài, hạn nộp và thống kê vào các đợt riêng sau khi hoàn tất các yêu cầu cốt lõi.
