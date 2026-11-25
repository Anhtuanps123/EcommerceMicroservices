# Quy tắc phản hồi

- Luôn trả lời bằng tiếng Việt.
- Khi được hỏi, trả lời ngắn gọn, đi thẳng vào vấn đề.
- Khi viết code, giữ code ngắn gọn, tối giản, không giải thích dài dòng.

# Trước khi làm

- Trước khi làm bất cứ việc gì (code, sửa file, chạy lệnh thay đổi hệ thống): liệt kê các task sẽ làm + mục đích từng task, chờ người dùng đồng ý rồi mới làm.

# Ngữ cảnh project

- Đọc @docs/ECOMMERCE_MICROSERVICES_AGENT_CONTEXT.md trước khi làm việc; cập nhật file này khi kiến trúc/API/port/DB thay đổi.
- Theo dõi tiến độ ở @docs/PROGRESS.md:
  - Trước khi làm: chia task (nếu chưa có), đánh dấu 🔄 task đang làm.
  - Việc phát sinh, hoặc việc chưa có task: phải thêm task mới vào đúng Phase trước khi làm (kể cả việc nhỏ, fix bug, sửa docs).
  - Sau khi làm: đánh dấu ✅, cập nhật bảng tổng quan, "Đang làm/Task kế tiếp", vấn đề còn treo, và ghi nhật ký theo ngày.

# Git

- Không tự `git push` (người dùng thu hồi quyền từ 2026-10-28). Chỉ push khi người dùng yêu cầu trong tin nhắn.
- Trước khi commit kiểm tra không có `.env` / secret. Không force push, không rewrite history.
