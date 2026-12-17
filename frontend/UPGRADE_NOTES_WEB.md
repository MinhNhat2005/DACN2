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
