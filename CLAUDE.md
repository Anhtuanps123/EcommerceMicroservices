# Quy tắc phản hồi

- Luôn trả lời bằng tiếng Việt.
- Khi được hỏi, trả lời ngắn gọn, đi thẳng vào vấn đề.
- Khi viết code, giữ code ngắn gọn, tối giản, không giải thích dài dòng.

# Ngữ cảnh project

- Đọc @docs/ECOMMERCE_MICROSERVICES_AGENT_CONTEXT.md trước khi làm việc; cập nhật file này khi kiến trúc/API/port/DB thay đổi.
- Theo dõi tiến độ ở @docs/PROGRESS.md:
  - Trước khi làm: chia task (nếu chưa có), đánh dấu 🔄 task đang làm.
  - Việc phát sinh, hoặc việc chưa có task: phải thêm task mới vào đúng Phase trước khi làm (kể cả việc nhỏ, fix bug, sửa docs).
  - Sau khi làm: đánh dấu ✅, cập nhật bảng tổng quan, "Đang làm/Task kế tiếp", vấn đề còn treo, và ghi nhật ký theo ngày.

# Git

- Xong mỗi task (đã test PASS, đã cập nhật docs): tự `git commit` + `git push origin main` (người dùng cho phép từ 2026-10-26).
- Trước khi commit kiểm tra không có `.env` / secret. Không force push, không rewrite history.
