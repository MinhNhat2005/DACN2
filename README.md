# AI Smart Attendance — Web Admin + Student Mobile

Nâng cấp từ dự án Face Attendance hiện có. Mục tiêu là dùng **một backend Flask và một database MySQL** cho website quản trị React và ứng dụng sinh viên Flutter.

## Thành phần

- `frontend/`: website quản trị React + Vite hiện có (quản lý sinh viên, lớp, điểm danh, lịch sử, thống kê, huấn luyện/nhận diện).
- `backend/`: Flask API và các module AI cũ. Bổ sung Student Portal API có JWT tại `/api/student-portal/*`.
- `mobile/`: ứng dụng Flutter cho sinh viên: đăng ký tài khoản, đăng nhập, trang tổng quan, thời khóa biểu, lớp học, lịch sử điểm danh và hồ sơ.
- `backend/migrations/002_student_portal.sql`: bảng tài khoản sinh viên, thời khóa biểu, yêu cầu đối soát và nhật ký.
- `docs/`: hướng dẫn chạy và kế hoạch kiểm thử.

## 1. Yêu cầu môi trường

- Python 3.10+ (khuyến nghị dùng môi trường Conda/venv riêng).
- Node.js 20 LTS và npm.
- Flutter SDK stable, Android Studio/Android SDK.
- MySQL/MariaDB. Dự án cũ đang mặc định database `dacn1`; nếu database của bạn tên khác, chỉnh `DB_NAME`.
- Cấu hình Firebase Web hợp lệ cho đăng nhập quản trị hiện tại.

## 2. Cài database

1. Sao lưu database cũ trước khi thay đổi.
2. Tạo/import schema cũ của dự án (cần có tối thiểu các bảng `students`, `classes`, `enrollments`, `attendance`).
3. Mở `backend/migrations/002_student_portal.sql`, kiểm tra kiểu dữ liệu khóa `students.id` và `classes.id` có tương thích với `VARCHAR(64)`; điều chỉnh nếu schema hiện tại dùng kiểu khác.
4. Chạy migration bằng HeidiSQL hoặc MySQL:

   ```sql
   SOURCE /đường/dẫn/Face-Attendance-System/backend/migrations/002_student_portal.sql;
   ```

5. Thêm thời khóa biểu vào `class_schedules`. Chưa có dữ liệu lịch học thì màn hình sẽ báo trống.
6. Tài khoản sinh viên mới được đặt `pending`. Quản trị viên cần xác minh danh tính rồi kích hoạt:

   ```sql
   UPDATE student_accounts SET status='active' WHERE student_id='MA_SINH_VIEN';
   ```

Không kích hoạt tài khoản chỉ dựa vào việc người đăng ký biết mã sinh viên/email.

## 3. Chạy backend

Mở PowerShell tại `backend`:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env
```

Sửa `backend/.env` theo MySQL của bạn, đặc biệt `DB_NAME`, `DB_USER`, `DB_PASSWORD` và đặt `JWT_SECRET` thành chuỗi ngẫu nhiên dài. Sau đó chạy:

```powershell
python app.py
```

API mặc định `http://127.0.0.1:5001`; kiểm tra `http://127.0.0.1:5001/api/health`.

Nếu các thư viện AI của dự án cũ cần phiên bản riêng hoặc model không tương thích, hãy giữ môi trường Python hiện tại đang chạy ổn và cài bổ sung các package trong `requirements.txt` theo lỗi thực tế. Không chạy debug server công khai trên Internet.

## 4. Chạy website quản trị

```powershell
cd frontend
npm install
Copy-Item .env.example .env.local
```

Điền thông tin Firebase Web của chính bạn vào `frontend/.env.local`, sau đó:

```powershell
npm run dev
```

Mở URL Vite hiển thị trên terminal, thường là `http://localhost:5173`. Cấu hình Firebase cũ đã được chuyển khỏi source để tránh đóng gói thông tin cấu hình của dự án. Website hiện tại vẫn dùng Firebase Authentication cho đăng nhập quản trị; cần bật Email/Password trong Firebase Console.

## 5. Chạy ứng dụng Flutter

Cài Flutter SDK và Android Studio trước. Mở terminal tại thư mục gốc:

```powershell
cd mobile
flutter pub get
flutter run
```

Mặc định ứng dụng Android Emulator kết nối backend qua `http://10.0.2.2:5001`. Nếu chạy trên điện thoại thật, máy tính và điện thoại cần cùng mạng Wi-Fi; chạy backend lắng nghe trên địa chỉ LAN của máy tính (đặt `HOST=0.0.0.0` khi phát triển trong mạng tin cậy), rồi chạy:

```powershell
flutter run --dart-define=API_BASE_URL=http://DIA_CHI_LAN_MAY_TINH:5001
```

Chỉ dùng HTTP cho môi trường phát triển nội bộ. Khi triển khai thật, bắt buộc dùng HTTPS và cấu hình CORS theo domain được phép.

## 6. Luồng sinh viên

1. Quản trị viên thêm hồ sơ sinh viên vào `students` trước.
2. Sinh viên đăng ký bằng mã sinh viên, email và mật khẩu.
3. Backend kiểm tra mã sinh viên đã tồn tại, tạo tài khoản với trạng thái `pending`.
4. Quản trị viên xác minh rồi đổi trạng thái sang `active`.
5. Sinh viên đăng nhập để xem hồ sơ, lớp đã đăng ký, thời khóa biểu và điểm danh.

API mới:

- `POST /api/student-portal/register`
- `POST /api/student-portal/login`
- `GET /api/student-portal/me`
- `GET /api/student-portal/classes`
- `GET /api/student-portal/schedule`
- `GET /api/student-portal/attendance`

Các endpoint GET yêu cầu `Authorization: Bearer <token>`.

## 7. Phạm vi và các điểm cần kiểm thử

Đây là bản nâng cấp nền tảng từ source cũ, không phải hệ thống đã được kiểm thử triển khai ở quy mô trường học. Cần chạy thử trên đúng database/máy của bạn trước khi dùng.

- Kiểm tra schema thật của `attendance`; API đọc điểm danh dò các tên cột phổ biến và sẽ báo lỗi nếu không xác định được mã sinh viên.
- Migration có thể cần điều chỉnh kiểu khóa ngoại cho khớp schema cũ.
- Tài khoản `pending` cần được kích hoạt qua quy trình quản trị an toàn; bản này chưa có màn hình phê duyệt tài khoản sinh viên.
- Chưa triển khai push notification, đăng ký/huấn luyện khuôn mặt trên mobile hoặc liveness detection hoàn chỉnh.
- AI prediction chỉ nên được thêm sau khi có dữ liệu đủ chất lượng và thực nghiệm đúng cách; không dùng số liệu minh họa như kết quả thật.
- Không đưa ảnh khuôn mặt, model riêng, mật khẩu, Firebase config hoặc dữ liệu sinh viên thật lên repository công khai.

## 8. Hướng phát triển cho hai môn

**Lập trình đa nền tảng:** Flutter UI, điều hướng, API client, lưu token an toàn, trạng thái tải/lỗi, Android/iOS.

**Đồ án Chuyên ngành 2:** so sánh phương pháp trích xuất đặc trưng/nhận diện khuôn mặt, đánh giá chất lượng ảnh, thử nghiệm liveness, đo FAR/FRR và độ trễ; sau đó nghiên cứu mô hình cảnh báo nguy cơ vắng học bằng dữ liệu chuyên cần.


## Mobile đa vai trò (bản cập nhật)

Ứng dụng Flutter hỗ trợ ba role `admin`, `lecturer`, `student` trong cùng một app. Đăng nhập dùng chung `POST /api/auth/login`; Backend trả role theo tài khoản đã lưu trong MySQL, không nhận role do client tự khai báo. Admin/giảng viên dùng `app_users`; sinh viên dùng `student_accounts` gắn với hồ sơ `students`. Các bảng đều thuộc cùng database `dacn1`, không tạo database riêng cho Mobile. Xem `mobile/README_MOBILE_VI.md` để chạy ứng dụng.

## AI Learning Assistant 2.0
Xem hướng dẫn cấu hình, bảo mật API key và kiểm thử tại `docs/AI_ASSISTANT_UPGRADE_V2_VI.md`.
