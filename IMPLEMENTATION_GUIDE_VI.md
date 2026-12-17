# AI Smart Attendance – bản hoàn thiện quy trình 3 vai trò và trợ lý học tập

## Đối chiếu theo 4 hình yêu cầu

### Admin
- Đăng nhập/đăng xuất nhân sự qua JWT.
- Dashboard: thống kê sinh viên, giảng viên, lớp, môn học, lượt điểm danh, tài khoản chờ duyệt và yêu cầu điều chỉnh.
- Quản lý hồ sơ sinh viên/lớp và dữ liệu khuôn mặt: giữ lại module cũ.
- Quản lý tài khoản giảng viên: tạo, khóa/mở; phân công lớp.
- Quản lý tài khoản sinh viên: duyệt kích hoạt, khóa/mở.
- Danh mục học vụ: khoa, ngành/bộ môn, môn học, lớp học phần; gán sinh viên vào lớp học phần.
- Thời khóa biểu, điểm, lịch sử, thống kê và yêu cầu điều chỉnh: giữ module cũ, bổ sung quyền API mới ở các endpoint mở rộng.
- Thông báo toàn hệ thống/đối tượng sinh viên/giảng viên/lớp.
- Trợ lý AI, kho tài liệu và công cụ giải thích/tóm tắt/tạo câu hỏi.

### Giảng viên
- Đăng nhập/đăng xuất, dashboard.
- Chỉ xem lớp được phân công; xem danh sách sinh viên của lớp.
- Xem/tạo thời khóa biểu và nhập điểm ở các API học vụ hiện có.
- Tạo/đóng phiên điểm danh; dùng trang nhận diện khuôn mặt đã có với endpoint role-recognize có kiểm tra lớp được phân công.
- Xem kết quả điểm danh gần đây, ghi nhận thủ công và xuất Excel.
- Xem yêu cầu điều chỉnh theo phạm vi lớp (quy trình phê duyệt hiện vẫn để Admin xử lý).
- Tải tài liệu môn học theo lớp, xem thông báo và dùng trợ lý AI.

### Sinh viên
- Đăng ký/đăng nhập, chờ Admin kích hoạt.
- Dashboard, hồ sơ, thời khóa biểu, kết quả điểm, lịch sử điểm danh, tỷ lệ chuyên cần suy ra từ lịch sử, yêu cầu điều chỉnh.
- Xem thông báo và tài liệu được chia sẻ cho lớp đã đăng ký.
- Đổi mật khẩu và chat với trợ lý AI.

### Trợ lý AI
- Chat hỏi đáp; lịch sử trò chuyện được lưu theo tài khoản.
- Sinh viên có thể tải tài liệu cá nhân lên, dùng giải thích/tóm tắt/tạo câu hỏi; tài liệu cá nhân tách quyền theo MSSV.
- Sinh viên có thể dùng webcam để điểm danh trong phiên do giảng viên đang mở; backend đối chiếu khuôn mặt nhận diện với tài khoản sinh viên và lớp đã đăng ký.
- Giảng viên có thể xem kết quả theo phiên và sửa trạng thái có mặt/đi trễ/vắng/có phép; gửi thông báo tới lớp được phân công.
- Upload TXT/MD/CSV/PDF/DOCX; trích xuất nội dung.
- Truy xuất tài liệu theo từ khóa (RAG mức MVP), lọc tài liệu theo quyền lớp.
- Công cụ giải thích, tóm tắt và tạo câu hỏi ôn tập cơ bản.
- Có thể bật mô hình OpenAI qua API key ở Backend; nếu không có key, hệ thống dùng trích xuất tài liệu và ghi rõ chế độ.

## Cài đặt / cập nhật
1. Sao lưu database `dacn1`.
2. Giữ `.env` hiện tại ở `backend`. Tạo từ `.env.example` nếu chưa có.
3. Chạy migration mới `backend/migrations/004_complete_roles_ai.sql` trong HeidiSQL trên database `dacn1`. Không cần chạy lại 002/003 nếu đã chạy.
4. Cấu hình `JWT_SECRET` ngẫu nhiên đủ dài. Cấu hình DB như hiện tại.
5. Cài Python: `pip install -r requirements.txt`.
6. (Tuỳ chọn để trợ lý AI sinh nội dung) thêm `OPENAI_API_KEY=...` và `OPENAI_MODEL=gpt-4o-mini` vào `backend/.env`. Tuyệt đối không đưa key lên frontend/Git.
7. Backend: `python app.py`.
8. Frontend: `cd frontend`, `npm install`, `npm run dev`.

## API mới trong migration 004
- `/api/admin/dashboard`
- `/api/admin/catalog/<faculties|departments|subjects|sections>` CRUD cơ bản.
- `/api/admin/sections/<id>/students`
- `/api/lecturer/dashboard`, `/api/lecturer/classes/<class_id>/students`
- `/api/lecturer/attendance`, `/api/lecturer/attendance/manual`, `/api/lecturer/attendance/export`
- `/api/lecturer/sessions` GET/POST/PATCH, `/api/lecturer/sessions/<id>/attendance` GET/PATCH
- `/api/lecturer/notifications` POST, `/api/lecturer/statistics`
- `/api/role-recognize` (JWT; giảng viên chỉ nhận diện lớp được phân công)
- `/api/admin/notifications`, `/api/notifications`, `/api/student-portal/notifications`
- `/api/learning/documents` GET/POST
- `/api/assistant/chat`, `/api/assistant/history`, `/api/assistant/tools`
- `/api/student-portal/assistant/chat`, `/api/student-portal/assistant/history`
- `/api/student-portal/documents`, `/api/student-portal/profile`, `/api/student-portal/password`, `/api/student-portal/face-attendance`, `/api/student-portal/assistant/tools`

## Những điểm chưa được coi là hoàn tất / cần kiểm thử với database thật
- Migration 004 cần chạy sau 002 và 003. Chưa chạy được migration trên database máy của bạn từ đây.
- Chưa kiểm thử end-to-end bằng dữ liệu `dacn1` thực tế; cần kiểm tra kiểu ID trong `classes`, `students`, `enrollments` và cột `attendance`.
- Các endpoint legacy cũ (`/classes`, `/students`, `/attendance/history`, `/attendance/export`, `/attendance`, `/api/recognize`, training endpoints) được giữ để tương thích ứng dụng cũ; một số chưa được chuyển toàn bộ sang JWT và phân quyền lớp. Web nhận diện khuôn mặt dùng endpoint `/api/role-recognize`, nhưng không nên public server trước khi khóa/di chuyển hết endpoint legacy và rà soát bảo mật.
- Điểm tổng kết vẫn đang theo trọng số mặc định 10% chuyên cần + 30% giữa kỳ + 60% cuối kỳ.
- Phiên điểm danh được quản lý trong `attendance_sessions`; dữ liệu nhận diện khuôn mặt cũ tiếp tục ghi vào bảng `attendance`. Việc liên kết session_code với trường `session` của schema cũ chưa tự động đồng bộ.
- AI không có API key: RAG dùng so khớp từ khóa và trích xuất đoạn văn, không phải mô hình ngôn ngữ tạo sinh. Tạo câu hỏi trắc nghiệm là trích xuất nội dung mức cơ bản, cần người dạy rà soát.
- Trang giảng viên cho phép xem kết quả, ghi thủ công và xuất Excel; thao tác đổi trạng thái trên bản ghi attendance cũ chưa được triển khai do schema gốc cần được xác nhận.
- Chức năng gửi thông báo hiện là lưu và hiển thị trong cổng web; chưa có push notification/email.
- Dashboard thống kê sử dụng API thống kê hiện có; kiểm thử số liệu với dữ liệu thật trước khi nghiệm thu.

## Bảo mật
- Không dùng mật khẩu mẫu trong triển khai thật.
- Không commit `.env` hay `OPENAI_API_KEY`.
- Không đưa hệ thống lên Internet trước khi bảo vệ toàn bộ API legacy, bật HTTPS, giới hạn upload, kiểm soát truy cập file và bổ sung audit log cho các thao tác học vụ.
