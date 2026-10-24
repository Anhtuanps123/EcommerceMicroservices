# PROGRESS - Theo dõi tiến độ dự án

> File này ghi **đang làm gì, làm tới đâu, còn gì phải làm**.
> Agent phải cập nhật file này **trước khi bắt đầu** (đánh dấu 🔄) và **sau khi xong** (✅ + ghi nhật ký) mỗi task.
> Ngữ cảnh kỹ thuật (kiến trúc, port, DB, API) xem `docs/ECOMMERCE_MICROSERVICES_AGENT_CONTEXT.md`.
> Việc phát sinh, hoặc việc chưa có trong danh sách: **thêm task mới vào đúng Phase trước khi làm**, rồi theo dõi như các task khác.
> ⚠️ **Agent KHÔNG tự commit/push.** Người dùng tự tay push. Agent chỉ làm khi được cho phép rõ ràng.

Ký hiệu: ✅ xong · 🔄 đang làm · ⬜ chưa làm · ⏸️ tạm hoãn

---

## 1. Tổng quan tiến độ

| Phase | Nội dung | Trạng thái |
|---|---|---|
| 0 | Hạ tầng Docker (Postgres/Redis/RabbitMQ) | ✅ |
| 1 | Auth Service | ✅ chức năng chính (còn việc phụ 1.10–1.13) |
| 2 | API Gateway | 🔄 (mới proxy /auth) |
| 3 | Product Service | 🔄 |
| 4 | Order Service + RabbitMQ | ⬜ |
| 5 | Realtime Service | ⬜ |
| 6 | packages/shared | ⬜ |
| 7 | Frontend Next.js | ⬜ |
| 8 | Docker hoá toàn bộ app | ⬜ |
| 9 | CI, load test, deploy, báo cáo | ⬜ |

**Đang làm:** —
**Task kế tiếp:** 3.3 CRUD Category (ADMIN)

---

## 2. Chi tiết task

### Phase 0 – Hạ tầng ✅
- ✅ 0.1 docker-compose: Postgres (5433), Redis (6379), RabbitMQ (5672/15672)
- ✅ 0.2 `postgres-init.sql` tạo `auth_db`, `product_db`, `order_db`
- ✅ 0.3 pnpm workspace (`apps/*`, `packages/*`)
- ✅ 0.4 Commit đầu tiên + push lên GitHub (`Anhtuanps123/EcommerceMicroservices`, private)

### Phase 1 – Auth Service (:3001, auth_db) 🔄
- ✅ 1.1 Setup Prisma 7 + adapter-pg
- ✅ 1.2 Model User + Role
- ✅ 1.3 `POST /auth/register`
- ✅ 1.4 `POST /auth/login` → JWT
- ✅ 1.5 Guard JWT + `GET /auth/me`
- ✅ 1.6 Postman collection (9 request PASS)
- ✅ 1.7 `POST /auth/forgot-password` (token log ra console)
- ✅ 1.8 `POST /auth/reset-password`
- ✅ 1.9 Login with Google (OAuth 2.0)
  - ✅ a. Người dùng tạo OAuth Client trên Google Cloud Console (redirect `http://localhost:3000/auth/google/callback`), điền `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` vào `apps/auth-service/.env`
  - ✅ b. Thêm biến `GOOGLE_*` vào `.env` (đang để trống)
  - ✅ c. Schema: `password` optional, thêm `googleId String? @unique` + migration `google_oauth`
  - ✅ d. `GET /auth/google` → 302 sang Google (state = JWT ký bằng client secret, 10 phút)
  - ✅ e. `GET /auth/google/callback` → đổi code lấy profile → upsert user theo email → trả `{ accessToken }`
  - ✅ f. Login thường chặn user không có password (401)
  - ✅ g. Gateway: `redirect: 'manual'`, forward header `Location` + content-type
  - ✅ h. Test (redirect, state sai, thiếu code, code giả, regression newman 9/9) + cập nhật docs
  - ✅ i. Test đăng nhập Google thật trên trình duyệt PASS (user tạo mới, role BUYER, không password)
- ⬜ 1.10 Gửi email thật cho forgot password (thay log)
- ⬜ 1.11 Refresh token (tuỳ chọn)
- ⬜ 1.12 Đổi `JWT_SECRET` thật
- ⬜ 1.13 Xử lý `ObserveModule` placeholder `YOUR_APP_KEY` (auth + gateway)

### Phase 2 – API Gateway (:3000) 🔄
- ✅ 2.1 Proxy `/auth/*` → Auth Service, upstream chết → 503
- ⬜ 2.2 Proxy `/products/*`, `/categories/*` → Product Service
- ⬜ 2.3 Proxy `/cart/*`, `/orders/*` → Order Service
- ⬜ 2.4 Verify JWT tại Gateway, truyền user (id/role) xuống service
- ⬜ 2.5 Rate limit
- ⬜ 2.6 Logging request
- ⬜ 2.7 CORS cho frontend

### Phase 3 – Product Service (:3002, product_db) 🔄
- ✅ 3.1 Scaffold NestJS + Prisma (copy khung auth-service, port 3002, `product_db`, `JWT_SECRET` trùng auth để verify token)
- ✅ 3.2 Model Category, Product (sellerId, price Decimal(12,2), stock) + migration `init`
- ⬜ 3.3 CRUD Category (ADMIN)
- ⬜ 3.4 CRUD Product (SELLER chỉ sửa sản phẩm của mình)
- ⬜ 3.5 List: phân trang, lọc category, search theo tên
- ⬜ 3.6 Product detail
- ⬜ 3.7 Redis cache list/detail + xoá cache khi sửa
- ⬜ 3.8 API nội bộ kiểm tra/trừ stock (cho Order Service)
- ⬜ 3.9 Postman collection

### Phase 4 – Order Service (:3003, order_db) ⬜
- ⬜ 4.1 Scaffold NestJS + Prisma
- ⬜ 4.2 Model Cart, CartItem, Order, OrderItem, OrderStatus
- ⬜ 4.3 Cart API (thêm/sửa/xoá item)
- ⬜ 4.4 Create order (gọi Product Service lấy giá + kiểm tra stock qua HTTP)
- ⬜ 4.5 Cập nhật trạng thái đơn (SELLER/ADMIN)
- ⬜ 4.6 Lịch sử đơn của buyer / đơn của seller
- ⬜ 4.7 Publish `OrderCreated`, `OrderStatusChanged` lên RabbitMQ
- ⬜ 4.8 Postman collection

### Phase 5 – Realtime Service (:3004) ⬜
- ⬜ 5.1 Scaffold NestJS + Socket.IO
- ⬜ 5.2 Xác thực JWT khi connect socket
- ⬜ 5.3 Consume event từ RabbitMQ
- ⬜ 5.4 Push thông báo đơn hàng tới đúng buyer/seller

### Phase 6 – packages/shared ⬜
- ⬜ 6.1 Type chung: JWT payload, Role, tên event RabbitMQ

### Phase 7 – Frontend Next.js ⬜
- ⬜ 7.1 Setup Next.js + Tailwind
- ⬜ 7.2 Auth: login/register/Google/quên mật khẩu
- ⬜ 7.3 Danh sách + chi tiết sản phẩm
- ⬜ 7.4 Giỏ hàng + đặt hàng
- ⬜ 7.5 Trang seller: quản lý sản phẩm, đơn hàng
- ⬜ 7.6 Thông báo realtime

### Phase 8 – Docker hoá ⬜
- ⬜ 8.1 Dockerfile cho từng service
- ⬜ 8.2 docker-compose chạy toàn bộ hệ thống

### Phase 9 – CI / Hiệu năng / Deploy ⬜
- ⬜ 9.1 GitHub Actions: build + test
- ⬜ 9.2 Load test k6 (có/không Redis cache)
- ⬜ 9.3 Deploy Cloud / VPS
- ⬜ 9.4 Báo cáo đánh giá hiệu năng & khả năng mở rộng

---

## 3. Vấn đề còn treo

- Forgot password chưa gửi email thật (đang log token ra console)
- `JWT_SECRET` còn giá trị mẫu
- `ObserveModule` còn placeholder `YOUR_APP_KEY` (auth-service, api-gateway)
- Google OAuth: callback đang trả JSON; khi có frontend cần redirect về frontend kèm token
- Google OAuth: state chưa gắn cookie trình duyệt (chống login-CSRF chưa đầy đủ)

---

## 4. Nhật ký (mới nhất ở trên)

### 2026-10-24
- ✅ 3.2 Model Category + Product, migration `init` apply vào `product_db`
- ✅ 3.1 Scaffold product-service: build PASS, chạy :3002 PASS, Prisma kết nối `product_db` OK
- Thêm rule: việc phát sinh phải thêm task vào PROGRESS trước khi làm
- Thêm rule: agent không tự commit/push (CLAUDE.md + PROGRESS.md)
- ✅ 0.4 Push code lên GitHub (commit `d286624`)
- ✅ 1.9 Google OAuth: test thật trên trình duyệt PASS
- 1.9 Google OAuth: code xong `GET /auth/google` + callback, migration `google_oauth`, Gateway hỗ trợ redirect; test lỗi PASS, chờ Client ID để test thật
- Tạo file PROGRESS.md, chia task toàn dự án
- ✅ 1.7–1.8 Forgot/reset password: bảng `PasswordResetToken`, test qua Gateway PASS, newman 9/9
- Chép context vào `docs/`, thêm rule đọc context vào `CLAUDE.md`

### Trước 2026-10-24
- ✅ Phase 0, Auth 1.1–1.6, Gateway 2.1
