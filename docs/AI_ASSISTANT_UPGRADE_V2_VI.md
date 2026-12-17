# Nâng cấp AI Learning Assistant 2.0

## Những gì đã thay đổi
- Giữ nguyên các endpoint hiện có cho React và Flutter.
- Chat sử dụng tối đa 8 lượt hội thoại gần nhất của đúng tài khoản để giữ ngữ cảnh.
- Nội dung học liệu được truy xuất theo quyền hiện tại: sinh viên chỉ truy xuất tài liệu chung, tài liệu của lớp đã đăng ký và tài liệu cá nhân; giảng viên chỉ truy xuất tài liệu chung và lớp được phân công.
- Tác vụ giải thích, tóm tắt và tạo trắc nghiệm chuyển sang AI tạo sinh khi có API key.
- Nếu OpenAI lỗi, backend trả HTTP 502 với thông báo lỗi thay vì âm thầm chuyển về trích xuất từ khóa.
- API key chỉ đọc từ môi trường backend; không đưa key vào React, Flutter hoặc Git.

## Cài đặt
1. Trong `backend`, cài dependencies:
   `pip install -r requirements.txt`
2. Sao chép `.env.example` thành `.env` nếu chưa có.
3. Điền `OPENAI_API_KEY` và chọn model mà tài khoản API của bạn được phép sử dụng, ví dụ `gpt-4o-mini`.
4. Kiểm tra `.env` nằm trong `.gitignore`.
5. Khởi động lại Flask: `python app.py`.
6. React và Flutter tiếp tục gọi endpoint cũ:
   - Staff: `/api/assistant/chat`, `/api/assistant/tools`
   - Student: `/api/student-portal/assistant/chat`, `/api/student-portal/assistant/tools`

## Lưu ý vận hành
- ChatGPT subscription và OpenAI API billing là hai dịch vụ riêng; API có thể yêu cầu thiết lập thanh toán/hạn mức.
- Không gửi API key qua chat, không commit `.env`, không ghi key vào log.
- Mỗi lượt chat tạo một yêu cầu API; đặt giới hạn tần suất và theo dõi chi phí trước khi triển khai công khai.
- Nội dung câu trả lời AI cần được kiểm tra; không dùng AI làm nguồn quyết định điểm số hoặc chuyên cần.
- Truy xuất tài liệu hiện tại vẫn là RAG cơ bản theo từ khóa, chưa phải vector database/embedding. Nên nâng cấp embedding khi kho học liệu lớn.
- Chưa tự động lấy điểm số/thời khóa biểu đưa vào prompt; muốn làm tính năng phân tích cá nhân cần xác định chính xác schema và quy tắc quyền dữ liệu trước.

## Kiểm tra sau triển khai
1. Không có API key: chat trả chế độ `document-retrieval` hoặc `no-context`.
2. Có API key hợp lệ: chat trả `mode=openai-rag`.
3. Hỏi tiếp “hãy giải thích ví dụ thứ hai” để kiểm tra ngữ cảnh hội thoại.
4. Thử Explain, Summary, Quiz trên Web và Mobile.
5. Đăng nhập bằng hai tài khoản khác nhau và xác nhận lịch sử hội thoại không bị trộn.
6. Với giảng viên, thử hỏi tài liệu của lớp không được phân công; tài liệu đó không được đưa vào ngữ cảnh.
