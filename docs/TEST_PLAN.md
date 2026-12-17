# Kế hoạch kiểm thử tích hợp

## Tài khoản và phân quyền
- [ ] Mã sinh viên không tồn tại: đăng ký bị từ chối.
- [ ] Email/mã sinh viên trùng: đăng ký bị từ chối.
- [ ] Mật khẩu ngắn hơn 8 ký tự: đăng ký bị từ chối.
- [ ] Tài khoản `pending` hoặc `locked`: không đăng nhập được.
- [ ] Token thiếu/sai/hết hạn: endpoint riêng tư trả 401.
- [ ] Sinh viên A không thể đọc dữ liệu sinh viên B bằng cách sửa URL.

## Lớp học và thời khóa biểu
- [ ] Sinh viên chỉ xem lớp có trong `enrollments`.
- [ ] Chỉ lịch có lớp được đăng ký xuất hiện.
- [ ] Thứ, giờ, phòng và ngày áp dụng khớp dữ liệu quản trị.
- [ ] Lịch trống và lỗi mạng hiển thị trạng thái thân thiện.

## Điểm danh
- [ ] Kiểm tra schema thật của bảng `attendance`.
- [ ] Đối chiếu bản ghi API với web History/Attendance.
- [ ] Kiểm tra dữ liệu vắng/đi trễ/có mặt và múi giờ.
- [ ] Không cho sinh viên sửa trực tiếp kết quả điểm danh.

## AI
- [ ] Chia tập train/test theo danh tính, không rò rỉ người giữa các tập.
- [ ] Đo FAR/FRR theo threshold.
- [ ] Đánh giá ánh sáng, góc mặt, khoảng cách và ảnh mờ.
- [ ] Nếu có liveness: kiểm tra người thật, ảnh in, màn hình và video replay.
- [ ] Ghi lại phiên bản model, cấu hình, tập dữ liệu và kết quả thực nghiệm.
