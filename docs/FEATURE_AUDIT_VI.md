# Feature audit theo yêu cầu 4 hình

| Vai trò | Chức năng | Tình trạng trong bản cập nhật |
|---|---|---|
| Admin | Đăng nhập/đăng xuất | Có |
| Admin | Dashboard tổng quan | Có API thống kê riêng; kiểm thử DB thực tế |
| Admin | Quản lý tài khoản sinh viên | Có |
| Admin | Quản lý tài khoản giảng viên | Có |
| Admin | Khoa/ngành/lớp | Có danh mục khoa/ngành; lớp hành chính dùng module cũ |
| Admin | Môn học | Có |
| Admin | Lớp học phần | Có |
| Admin | Phân công giảng viên | Có |
| Admin | Danh sách SV từng lớp | Có module lớp cũ và danh sách lớp học phần |
| Admin | Lịch học | Có |
| Admin | Lịch sử điểm danh | Có module cũ |
| Admin | Thống kê/xuất báo cáo | Thống kê có; xuất Excel lịch sử cũ cần kiểm thử |
| Admin | Thông báo | Có lưu/hiển thị trong web |
| Giảng viên | Đăng nhập/đăng xuất | Có |
| Giảng viên | Dashboard | Có |
| Giảng viên | Lớp phân công/danh sách SV | Có |
| Giảng viên | Thời khóa biểu | Có |
| Giảng viên | Tạo phiên điểm danh | Có |
| Giảng viên | Nhận diện khuôn mặt | Tái sử dụng pipeline hiện tại, endpoint mới có JWT và kiểm tra lớp |
| Giảng viên | Kết quả trực tiếp/lịch sử | Có xem bản ghi gần đây; refresh thủ công |
| Giảng viên | Điểm danh thủ công | Có |
| Giảng viên | Chỉnh sửa trạng thái điểm danh theo phiên | Có trong bảng session_attendance; cần kiểm thử sau migration 004 |
| Giảng viên | Thống kê chuyên cần | Có trang thống kê cũ, cần kiểm thử phạm vi dữ liệu |
| Giảng viên | Xuất Excel | Có endpoint theo lớp |
| Giảng viên | Upload tài liệu | Có |
| Giảng viên | Thông báo lớp | Có xem; admin gửi |
| Sinh viên | Đăng nhập/đăng xuất | Có |
| Sinh viên | Dashboard/hồ sơ | Có |
| Sinh viên | Môn học/thời khóa biểu | Thời khóa biểu và lớp; môn học qua tài liệu/lớp học phần |
| Sinh viên | Điểm danh khuôn mặt | Có luồng webcam, yêu cầu phiên đang mở và đối chiếu khuôn mặt tài khoản |
| Sinh viên | Kết quả/lịch sử/tỷ lệ chuyên cần | Có điểm và lịch sử; tỷ lệ cần đối chiếu schema thực tế |
| Sinh viên | Thông báo | Có |
| Sinh viên | Yêu cầu điều chỉnh | Có |
| Sinh viên | Chat AI/tài liệu/đổi mật khẩu | Có; upload tài liệu cá nhân, lịch sử chat, công cụ explain/summary/quiz |
| AI | Hỏi đáp/giải thích/tóm tắt/quiz | Có ở mức MVP; LLM cần API key |
| AI | Upload/RAG/lịch sử | Có ở mức trích xuất + truy xuất từ khóa; lịch sử lưu DB |

Xem `IMPLEMENTATION_GUIDE_VI.md` để biết các giới hạn và cách chạy migration 004.

## Mobile Flutter – phân quyền ba vai trò (bản cập nhật)

- Một ứng dụng Flutter duy nhất; role lấy từ phản hồi đăng nhập của Flask, không cho client tự gán role.
- Đăng nhập chung `POST /api/auth/login`: Admin/Giảng viên xác thực từ `app_users`; Sinh viên xác thực từ `student_accounts` và hồ sơ `students`.
- Các bảng tài khoản trên cùng MySQL database `dacn1`; không có database riêng cho Mobile. Hai nhóm tài khoản vẫn dùng hai bảng hiện hữu để không phá vỡ Web và quy trình duyệt tài khoản sinh viên.
- Admin Mobile: tổng quan, duyệt/khóa tài khoản sinh viên, quản lý tài khoản giảng viên, phân công lớp, danh mục khoa/ngành/môn/lớp học phần, thời khóa biểu, điểm, duyệt yêu cầu điều chỉnh và thông báo.
- Giảng viên Mobile: tổng quan, lớp được phân công, thời khóa biểu, mở/đóng phiên điểm danh, xem kết quả và điểm danh thủ công, nhập điểm, thống kê, yêu cầu điều chỉnh và thông báo lớp.
- Sinh viên giữ các chức năng hiện có: hồ sơ, lớp/lịch học, điểm, điểm danh khuôn mặt, lịch sử, yêu cầu điều chỉnh, thông báo và trợ lý học tập.
- Backend tiếp tục là nơi kiểm tra quyền trên từng API; JWT role được đối chiếu với role trong database.
- Chưa chạy được kiểm thử tích hợp với MySQL thật trong môi trường đóng gói; cần chạy theo checklist ở `mobile/README_MOBILE_VI.md` trên máy phát triển.
