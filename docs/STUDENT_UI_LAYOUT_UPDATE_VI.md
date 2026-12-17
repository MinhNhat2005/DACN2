# Cập nhật bố cục giao diện sinh viên

## Thay đổi
- Chuyển sidebar sinh viên thành thanh điều hướng cố định bên trái, đồng bộ chiều rộng và màu sắc với giao diện Admin/Giảng viên.
- Bổ sung nút thu gọn/mở rộng sidebar trên desktop.
- Bổ sung menu trượt và lớp phủ đóng menu trên màn hình nhỏ.
- Chuẩn hóa header sticky, thông tin tài khoản và nút đăng xuất theo bố cục MainLayout.
- Vùng nội dung sử dụng chiều rộng linh hoạt, `min-w-0`, giới hạn chiều rộng lớn và padding responsive; bảng dữ liệu giữ cuộn ngang bên trong thay vì làm tràn toàn trang.
- Giữ nguyên các tab, API, state và xử lý nghiệp vụ của cổng sinh viên.

## File chỉnh sửa
`frontend/src/pages/StudentPortal.jsx`

## Kiểm thử
Đã rà soát thay đổi cấu trúc JSX bằng kiểm tra mã nguồn. Chưa xác nhận được `npm run build` trong môi trường đóng gói do `npm ci` không hoàn tất trước thời hạn môi trường. Sau khi giải nén trên máy Windows, chạy `npm install` (nếu cần) và `npm run build` để kiểm tra trong môi trường dự án.
