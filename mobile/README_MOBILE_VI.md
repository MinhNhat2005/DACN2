# Ứng dụng AI Smart Attendance trên điện thoại (Flutter)

Ứng dụng Flutter này hỗ trợ **Admin, Giảng viên và Sinh viên**. Cả Web React và Mobile Flutter dùng chung Backend Flask và database MySQL `dacn1`; mỗi vai trò có màn hình và quyền thao tác riêng.

## Chức năng trên điện thoại

- Đăng ký, đăng nhập, lưu JWT an toàn và đăng xuất.
- Dashboard cá nhân, thông tin sinh viên, tỷ lệ chuyên cần và lịch học sắp tới.
- Xem thời khóa biểu, lớp/môn học, điểm học tập.
- Xem lịch sử điểm danh, gửi yêu cầu điều chỉnh và theo dõi yêu cầu.
- Chụp ảnh bằng camera điện thoại để điểm danh khuôn mặt trong phiên đang mở.
- Nhận thông báo từ giảng viên và nhà trường.
- Chat trợ lý AI, giải thích, tóm tắt, tạo câu hỏi trắc nghiệm và tải tài liệu TXT/MD/CSV/PDF/DOCX.
- Đổi mật khẩu.
- Admin: duyệt/khóa tài khoản sinh viên, quản lý giảng viên, phân công lớp, danh mục học vụ, lịch học, điểm, yêu cầu điều chỉnh và thông báo.
- Giảng viên: xem lớp phụ trách, tạo thời khóa biểu, mở/đóng phiên điểm danh, điểm danh thủ công, theo dõi kết quả, nhập điểm, thống kê và gửi thông báo lớp.

## 1. Chuẩn bị Backend

Trong `backend/.env`, cấu hình database như website. Để điện thoại thật truy cập được Backend, đặt:

```env
HOST=0.0.0.0
PORT=5001
```

Khởi động MySQL/XAMPP và Backend:

```powershell
conda activate face
cd <duong_dan_du_an>\backend
python app.py
```

Trên máy tính, kiểm tra `http://127.0.0.1:5001/api/health` trả về trạng thái `ok`.

## 2. Tạo cấu trúc Android lần đầu

Thư mục `mobile` chứa mã nguồn Flutter (`lib` và `pubspec.yaml`). Nếu chưa có thư mục `android`, mở PowerShell tại `mobile` và chạy:

```powershell
flutter create --platforms=android .
```

Mở `mobile/android/app/src/main/AndroidManifest.xml`, thêm hai quyền ngay bên trong thẻ `<manifest>` và trước `<application>`:

```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.CAMERA" />
```

Đảm bảo thuộc tính `android:usesCleartextTraffic="true"` được thêm vào thẻ `<application>` khi đang dùng HTTP nội bộ trong mạng LAN, ví dụ:

```xml
<application
    android:label="AI Smart Attendance"
    android:usesCleartextTraffic="true"
    ...>
```

Đây là cấu hình phục vụ kiểm thử trong mạng nội bộ. Khi triển khai thật, nên dùng HTTPS và tắt cleartext traffic.

## 3. Cài thư viện Flutter

```powershell
cd <duong_dan_du_an>\mobile
flutter pub get
flutter doctor
flutter devices
```

## 4. Chạy trên Android Emulator

Backend chạy trên máy tính; Android Emulator truy cập máy host qua `10.0.2.2`:

```powershell
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:5001
```

## 5. Chạy trên điện thoại Android thật (ví dụ RMX3760)

1. Điện thoại và máy tính phải kết nối cùng một Wi-Fi.
2. Trên máy tính chạy `ipconfig`, tìm IPv4 của card Wi-Fi, ví dụ `192.168.1.15`.
3. Kiểm tra Windows Firewall cho phép kết nối TCP đến cổng `5001` trên mạng Private.
4. Backend phải chạy với `HOST=0.0.0.0`.
5. Từ thư mục `mobile`, chạy (thay IP ví dụ bằng IPv4 thực tế của máy tính):

```powershell
flutter run --dart-define=API_BASE_URL=http://192.168.1.15:5001
flutter run -d RMX3760 --dart-define=API_BASE_URL=http://192.168.1.10:5001
```

Không dùng `127.0.0.1` hoặc `localhost` làm địa chỉ API trên điện thoại thật vì các địa chỉ đó trỏ về chính điện thoại.

## 6. Đóng gói APK

```powershell
flutter build apk --release --dart-define=API_BASE_URL=http://192.168.1.15:5001
```

APK thường được tạo tại:

```text
build\app\outputs\flutter-apk\app-release.apk
```

Nếu muốn cài APK sang điện thoại khác hoặc dùng ngoài Wi-Fi nhà/trường, cần triển khai Backend ở máy chủ có địa chỉ truy cập được và HTTPS; không nên đóng cứng IP LAN trong bản phát hành rộng rãi.

## 7. Tài khoản sinh viên

- Sinh viên phải có hồ sơ trong bảng `students`.
- Email đăng ký phải khớp email trong hồ sơ nếu hồ sơ đã có email.
- Tài khoản đăng ký mới ở trạng thái `pending`; Admin cần kích hoạt tài khoản trong website trước khi sinh viên đăng nhập được.
- Điểm danh khuôn mặt chỉ thành công khi giảng viên đã mở phiên điểm danh cho đúng lớp và khuôn mặt đã có dữ liệu nhận diện.

## Lưu ý kiểm thử

Ứng dụng gọi các endpoint `/api/student-portal/...` và `/api/student-portal/face-attendance` có sẵn trong Backend của dự án. APK cần được chạy thử trên đúng máy, đúng IP, đúng database và đúng dữ liệu khuôn mặt trước khi nghiệm thu. Mã nguồn ZIP không kèm `android/` được sinh tự động; hãy chạy `flutter create --platforms=android .` theo bước 2 trước lần build đầu tiên.


## Đăng nhập 3 vai trò trên cùng ứng dụng

Mobile dùng endpoint chung `POST /api/auth/login`. Backend xác thực Admin/Giảng viên trong `app_users`, Sinh viên trong `student_accounts` (liên kết hồ sơ `students`); cả hai nhóm đều nằm trong database `dacn1`. Token được lưu trong `flutter_secure_storage` bằng khóa `access_token`, role do Backend trả về và không cho người dùng tự chọn role.

Sau khi cập nhật mã nguồn, chạy migration 003 và 004 nếu database chưa có các bảng học vụ/phiên điểm danh. Sinh viên vẫn đăng ký qua `POST /api/student-portal/register` và cần Admin kích hoạt. Các API nghiệp vụ tiếp tục kiểm tra role ở Backend.
