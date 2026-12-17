# AI Smart Attendance – cập nhật giao diện quản trị web

## Những thay đổi trong bản cập nhật
- Làm mới khung quản trị: sidebar xanh đậm, menu có trạng thái đang chọn, hỗ trợ thu gọn trên desktop và mở/đóng trên màn hình nhỏ.
- Header hiển thị tiêu đề theo trang, ngày giờ hiện tại và trạng thái kết nối API `/api/health`.
- Dashboard mới lấy số liệu trực tiếp từ `/attendance/stats`, danh sách điểm danh gần đây từ `/attendance/history`, có biểu đồ và lối tắt nghiệp vụ.
- Chuẩn hóa `API` dùng `VITE_API_BASE_URL` để các phần giao diện có một địa chỉ backend mặc định.
- Giữ lại các trang nghiệp vụ hiện có: sinh viên, lớp học, điểm danh camera, lịch sử/xuất Excel, huấn luyện AI và thống kê.

## Chạy giao diện
1. Mở thư mục `Face-Attendance-System/frontend`.
2. Tạo `.env.local` từ `.env.example` và điền cấu hình Firebase thật nếu tiếp tục dùng Firebase Auth.
3. Chạy `npm install`.
4. Chạy `npm run dev`.

Backend Flask vẫn chạy riêng tại cổng `5001`. Dashboard lấy dữ liệu thật từ API; nếu API chưa hoạt động, trang sẽ hiện cảnh báo thay vì tự tạo số liệu mẫu.

## Lưu ý quan trọng
- Bản cập nhật này không thay đổi schema MySQL.
- Các trang nghiệp vụ vẫn phụ thuộc những endpoint đang có trong backend. Cần chạy backend và MySQL để thao tác dữ liệu thật.
- Firebase Auth vẫn được giữ nguyên; cần cấu hình Firebase Web API hợp lệ trong `.env.local` để đăng nhập. Không dùng các giá trị `your-...` trong `.env.example`.


## Bản mở rộng vai trò (Admin / Giảng viên)
Xem `IMPLEMENTATION_GUIDE_VI.md` để chạy migration 003, tạo tài khoản Admin và khởi động phiên bản mới. Login nhân sự chuyển sang Flask JWT. Tài khoản sinh viên portal vẫn giữ API riêng.

## Student portal and role requirements update (2026-11-04)
- Added a dedicated student login/registration page at `/student-login` and student workspace at `/student`.
- Student workspace consumes existing student portal endpoints for profile, classes, timetable, attendance, and the added grade/correction/assistant endpoints.
- Added admin student-account review page at `/student-accounts` with activate/lock controls.
- Added admin correction-request review page at `/corrections`.
- Added backend endpoints for admin student-account management and correction review, plus student grade lookup, correction submission/history, and a limited database-backed learning assistant.
- The student registration flow remains pending until an administrator activates the account.
- The learning assistant currently answers limited data lookups (grades, timetable, attendance); it is not an LLM, does not create quizzes, and does not perform document RAG.
- The screenshots' other functions such as subject/course-section management, student-facing learning-document upload/RAG, live attendance result streaming, Excel export, notifications, and full lecturer-scoped attendance operations still require additional schema/API integration and are not represented as completed by this update.

## Bản cập nhật đầy đủ theo 4 bảng chức năng (04/11/2026)
- Bổ sung migration 004: danh mục khoa/ngành/môn học/lớp học phần, đăng ký sinh viên vào lớp học phần, phiên điểm danh, trạng thái điểm danh theo phiên, thông báo, kho học liệu, lịch sử trợ lý và tài liệu cá nhân sinh viên.
- Bổ sung giao diện quản trị danh mục học vụ và thông báo; không thay thế trang quản lý sinh viên/lớp cũ.
- Bổ sung không gian giảng viên: dashboard, danh sách lớp/sinh viên, phiên điểm danh, điểm danh thủ công, sửa trạng thái theo phiên, kết quả cập nhật định kỳ, xuất Excel, upload tài liệu và gửi thông báo lớp.
- Bổ sung điểm danh khuôn mặt từ cổng sinh viên; backend so khớp kết quả nhận diện với mã sinh viên đăng nhập và lớp đã đăng ký.
- Bổ sung môn học, thông báo, tài liệu, đổi mật khẩu, tỷ lệ chuyên cần và công cụ AI ở cổng sinh viên.
- Trợ lý AI có upload PDF/DOCX/TXT/MD/CSV, trích xuất nội dung, truy xuất từ khóa theo quyền, lưu lịch sử, giải thích/tóm tắt và tạo câu hỏi ôn tập. Cần `OPENAI_API_KEY` ở backend để có LLM; không có key thì chế độ chỉ trích xuất/tìm kiếm tài liệu.
- Xem `docs/FEATURE_AUDIT_VI.md` và `IMPLEMENTATION_GUIDE_VI.md` để biết chức năng đã có và các giới hạn cần kiểm thử.
