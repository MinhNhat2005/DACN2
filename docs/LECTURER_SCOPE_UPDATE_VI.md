# Cập nhật phân quyền chức năng giảng viên

## Phạm vi giao diện giảng viên

Menu giảng viên gồm 6 chức năng chính:
1. Tài khoản và hồ sơ sinh viên (xem hồ sơ, email và trạng thái tài khoản của sinh viên thuộc lớp được phân công).
2. Quản lý lớp (không gian lớp phụ trách, danh sách sinh viên, phiên điểm danh và xuất Excel).
3. Quản lý lịch học.
4. Điểm danh khuôn mặt.
5. Lịch sử điểm danh.
6. Thống kê và báo cáo chuyên cần.

Giảng viên vẫn có thể sử dụng thêm quản lý điểm, yêu cầu điều chỉnh và trợ lý AI theo các API đã có.

## Quy tắc phân quyền phía backend

- Danh sách lớp của giảng viên lấy từ `teaching_assignments`.
- API hồ sơ sinh viên chỉ trả về sinh viên đã đăng ký vào các lớp được phân công.
- API lịch học chỉ trả về lịch của các lớp được phân công.
- API tạo lịch, nhận diện khuôn mặt, lưu điểm danh và điểm danh thủ công kiểm tra lớp được phân công.
- Điểm danh thủ công và điểm danh khuôn mặt kiểm tra sinh viên có thuộc đúng lớp hay không; với giảng viên, phiên điểm danh phải đang mở và thuộc đúng lớp/giảng viên.
- Lịch sử và thống kê chỉ lấy dữ liệu thuộc lớp được phân công.
- Các API cũ dùng để quản trị toàn hệ thống (`/students`, `/classes`, `/attendance/history`, `/attendance/stats`, ...) đã được giới hạn cho admin. Giao diện admin đã được bổ sung Bearer token khi gọi các API này.

## Quyền quản lý tài khoản

Trang giảng viên hiển thị email và trạng thái tài khoản sinh viên. Tạo, kích hoạt, khóa hoặc xóa tài khoản sinh viên vẫn do admin thực hiện. Đây là lựa chọn an toàn để tránh giảng viên của một lớp thay đổi thông tin đăng nhập của sinh viên ngoài phạm vi quản lý.

## Cơ sở dữ liệu

Không thêm bảng mới. Các chức năng dùng các bảng hiện có:
- `teaching_assignments`
- `enrollments`
- `students`
- `student_accounts`
- `student_images`
- `class_schedules`
- `attendance`
- `attendance_sessions`
- `session_attendance`

Dự án vẫn cần các migration hiện có `002_student_portal.sql`, `003_admin_lecturer_academic.sql`, `004_complete_roles_ai.sql` đã được áp dụng trên database `dacn1`.

## Kiểm tra đã thực hiện

- Các file Python đã qua kiểm tra cú pháp `py_compile`.
- Các file JSX thay đổi đã qua kiểm tra chuyển đổi cú pháp JSX bằng TypeScript transpile.
- Chưa kết nối tới MySQL thực tế, chưa chạy Flask/React trên máy Windows và chưa thử camera/điểm danh với thiết bị thật. Cần chạy kiểm thử tích hợp theo `docs/TEST_PLAN.md` sau khi chép bản cập nhật vào môi trường của bạn.
