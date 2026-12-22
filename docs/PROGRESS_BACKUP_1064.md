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
| 1 | Auth Service | ✅ chức năng chính (còn 1.10, 1.18; 1.12 khi deploy; tuỳ chọn 1.11, 1.17) |
| 2 | API Gateway | ✅ |
| 3 | Product Service | ✅ |
| 4 | Order Service + RabbitMQ | ✅ |
| 5 | Realtime Service | ✅ |
| 6 | packages/shared | ✅ |
| 7 | Frontend Next.js | ✅ |
| 8 | Docker hoá toàn bộ app | ✅ |
| 9 | CI, load test, deploy, báo cáo | 🔄 (9.1, 9.2, 9.7–9.9, 9.11 xong; 9.10 đang test web; 9.3 deploy Azure: đã tạo VM 2026-12-05; 9.5c đổi secret khi deploy) |
| 10 | Các luồng Figma mở rộng (sau bộ MVP Phase 7) | 🔄 (10.1–10.12, 10.15, 10.17–10.20 xong) |

**Đang làm:** 9.48 VPS OCI Coolify + Hermes + n8n (chờ tên miền Cloudflare cho 9.48f–g). 9.6 thanh toán online VNPay Sandbox + MoMo Test (🔄 code xong, MoMo chạy; chờ VNPay sandbox key + test tay thẻ test + IPN trên VM). 10.14 QA responsive ⏸️ (b xong, c–e để sau). 10.13 Mua lại + hoá đơn (code + newman + test tay xong, fix ♥ đã kiểm lại 10.19; còn thử hộp thoại in). 9.3 deploy (tạm hoãn): Azure (VM `markethub-vm` East Asia, `52.175.126.50`, đã chạy tại **https://52-175-126-50.sslip.io**, API `https://api.52-175-126-50.sslip.io`; còn test tay 9.3j, Google login/SMTP, commit file deploy); 9.13 đã sửa và kiểm thử trên Docker.
**Hoàn tất bổ sung:** 9.18 vẽ luồng checkout chi tiết, xử lý nhiều request và trường hợp Product cache miss (2026-11-29).
**Task kế tiếp:** 9.3j test tay trên domain → 9.3a/d SMTP + Google login production → 10.13 Mua lại + hoá đơn (🔄, còn thử hộp thoại in) → 10.14 QA responsive → 1.18 Google login (compose) → 1.10 gửi email thật (chờ Gmail App Password) → 9.3 Deploy Cloud / VPS (kèm 9.5c đổi secret thật) → 9.4 Báo cáo hiệu năng

### 📝 Việc người dùng tự làm (ghi 2026-12-13)

1. **Commit** (agent không tự commit/push): `git add -A && git commit -m "feat: 9.6 thanh toan online VNPay sandbox + MoMo test"` (gồm cả thay đổi 10.9 chat chưa commit; kiểm không có `.env`)
2. **9.6 VNPay:** đăng ký sandbox.vnpayment.vn → lấy `vnp_TmnCode`, `vnp_HashSecret` → điền `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET` vào `infrastructure/.env` (+ `apps/order-service/.env` nếu chạy local) → báo agent build lại + test
3. **9.6 MoMo:** thử thanh toán bằng thẻ / ví test ngay trên trang cổng MoMo (checkout chọn MoMo)
4. **9.6 IPN thật trên VM:** `git pull` → `~/bin/build-all.sh` → `CREATE DATABASE chat_db;` (volume cũ) → `dc up -d`; thêm vào `.env` VM: `PUBLIC_API_URL=https://api.52-175-126-50.sslip.io`, `FRONTEND_URL`, key VNPay/MoMo; khai IPN URL trên portal VNPay = `https://api.52-175-126-50.sslip.io/payments/vnpay/ipn`
5. **10.13:** thử hộp thoại in ở `/orders/[id]/invoice`
6. **9.3j:** test tay trên trình duyệt ở domain VM (đăng ký, mua hàng, realtime, chat)
7. **9.3a/d, 1.10:** tạo Gmail App Password (SMTP) + cấu hình Google login production (redirect URI, Branding, Publish app)
8. **Để sau:** 10.14 c–e QA responsive (⏸️), 9.4c các mục báo cáo cần thông tin tay

### ▶ Phiên sau bắt đầu từ đây (ghi 2026-11-04)

**Trạng thái (2026-11-08):** 7.1–7.6 FE xong + đã commit (`e84e943`). 7.0a-v.1 Homepage responsive đã duyệt.

**Chạy để xem / test FE:**
1. Docker: `docker compose -f infrastructure/docker-compose.yml up -d`
2. Từng service (trong thư mục của nó): `auth-service`, `product-service`, `order-service`, `realtime-service`, `api-gateway` → `pnpm start:dev`
3. `cd apps/web && pnpm dev` → http://localhost:3005 (VS Code: "Browser: Open Integrated Browser")
4. Tài khoản: `seller@test.com` / `admin@test.com` / `*@demo.com` (pass `123456`); BUYER lên SELLER bằng nút "Trở thành người bán" ở `/account`

**Việc tiếp theo — 7.0a-v responsive (Figma, figma-ui-mcp, plugin bridge phải đang mở trong Figma):**
- ✅ Vẽ xong Homepage — Mobile 375 (`40:2700`, x 0 y 2000) + Tablet 768 (`40:3029`, x 475 y 2000) trên page `01 Buyer`; spec `FIGMA_UI.md` mục 4.11
- ✅ Người dùng duyệt (2026-11-08): giữ "Kho" (Product Card variant `Compact`, Kho xuống dòng), chấp nhận ảnh 166/171 × 190, footer mobile bỏ 3 cột link
- Tiếp: các màn còn lại theo thứ tự ở mục 2 (7.0a-v.2 → 8), mỗi màn chờ duyệt; cuối cùng code responsive vào `apps/web` (7.0a-v.9)
- Kinh nghiệm plugin: `modify` không đổi được `layoutWrap` (wrap → tách hàng bằng frame riêng / cắt bằng `clipsContent`), không resize được layer con của instance, không đổi layout/font/textAutoResize trên instance (cần đổi → tạo variant + `instantiate` mới, `swapComponent` + `modify content` làm hỏng sizing text), không bind được component property cho variant mới, `modify fontSize` lỗi font "Semi Bold", `strokes` gắn variable không xoá được (tạo frame mới, viền trên dùng INNER_SHADOW y 3); `figma_read get_design` frame lớn vượt token → dùng `depth` 1–2 + `detail: minimal`

**Sau 7.0a-v:** 9.1 CI → 9.2 k6.

**Lưu ý kỹ thuật FE:**
- Đọc `apps/web/node_modules/next/dist/docs/` trước khi code (Next 16 khác bản cũ); component đọc cookie phải nằm trong `<Suspense>`
- Không chạy `next build` khi `next dev` đang chạy (dev dùng code cũ → restart `pnpm dev`)
- Test Playwright: Next giữ trang cũ trong DOM ẩn → dùng `.locator('visible=true')`
- Script test E2E 7.4/7.5/7.6 (`test-7.6.mjs`: 2 context buyer + seller, tự tạo user qua API) (playwright-core + Chrome headless) nằm ở scratchpad phiên cũ, có thể đã bị xoá → viết lại theo mẫu nếu cần

**Hướng đi (người dùng chốt 2026-10-26):** làm xong toàn bộ backend trước (Phase 5, 2.4–2.7, 6, 8); việc phụ / lỗi cần UI (1.10–1.13, OAuth redirect về frontend...) để sau khi có UI mới fix.

Ghi chú chạy test:
- Bật Docker (`docker compose -f infrastructure/docker-compose.yml up -d`), rồi `cd apps/<service> && pnpm start:dev` (hoặc `pnpm build && node "$PWD/dist/main.js"`).
- Tắt service: `pkill -f "EcommerceMicroservices/.*@nestjs\+cli"` (`pkill -f "nest start"` KHÔNG khớp); service chạy bằng `node dist/main.js` (đường dẫn tương đối) → tắt theo port: `kill $(lsof -ti tcp:3000 -sTCP:LISTEN)`.
- User test: `admin@test.com` / `seller@test.com` (pass `123456`, register luôn BUYER; ADMIN seed từ `ADMIN_EMAIL`/`ADMIN_PASSWORD`, SELLER qua `POST /auth/become-seller`).
- Postman: `pnpm dlx newman run postman/<file>` (chạy ngoài repo nếu `EBADDEVENGINES`); cả 3 collection chạy qua Gateway :3000.

---

## 2. Chi tiết task

### Phase 0 – Hạ tầng ✅
- ✅ 0.1 docker-compose: Postgres (5433), Redis (6379), RabbitMQ (5672/15672)
- ✅ 0.2 `postgres-init.sql` tạo `auth_db`, `product_db`, `order_db`
- ✅ 0.3 pnpm workspace (`apps/*`, `packages/*`)
- ✅ 0.4 Commit đầu tiên + push lên GitHub (`Anhtuanps123/EcommerceMicroservices`, private)
- ✅ 0.5 Sửa docs: đồng bộ PROGRESS.md với code (2.4–2.7, 6.1, 8.1 đã có trong commit `1eb0f46`)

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
- 🔄 1.10 Gửi email thật cho forgot password: `nodemailer` SMTP qua env `SMTP_HOST/PORT/USER/PASS`, `MAIL_FROM` (Gmail: App Password, `smtp.gmail.com:465`); thiếu SMTP → vẫn log link như cũ; compose truyền biến SMTP
- ⬜ 1.11 Refresh token (tuỳ chọn, chưa có); phần thu hồi JWT cũ khi đổi role / mật khẩu đã xong ở 9.5j bằng `sessionVersion` và kiểm tra role hiện tại
- ⬜ 1.12 Đổi `JWT_SECRET`, `INTERNAL_API_KEY` thật (làm khi deploy 9.3, đặt trong `.env` server)
- ✅ 1.13 Xử lý `ObserveModule` placeholder `YOUR_APP_KEY` (cả 5 service) → đọc `OBSERVE_APP_KEY`/`OBSERVE_APP_SECRET` từ env, không có thì không bật
- ✅ 1.14 🐞 Google callback trả JSON `{ accessToken }` tại Gateway → trình duyệt kẹt ở trang JSON, frontend không lấy được token; sửa: redirect về `FRONTEND_URL/auth/callback#token=...` (phát hiện khi rà UI 2026-10-28)
- ✅ 1.15 Cách trở thành SELLER: register luôn BUYER, role chỉ set tay trong DB → API đăng ký bán hàng / ADMIN đổi role + seed ADMIN (UI Kênh người bán cần)
- ✅ 1.16 API public thông tin user (`fullName`) theo id → UI hiện tên shop / tên người mua thay cho `#<6 ký tự id>`
- ✅ 1.17 Google OAuth: cookie httpOnly `google_oauth_state` chứa nonce, callback so với state JWT rồi xoá cookie; Gateway chuyển tiếp cookie / set-cookie (9.9 đã kiểm thử qua Gateway)
- 🔄 1.18 Google login trên máy Windows / compose: tạo `infrastructure/.env` (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ADMIN_EMAIL`/`ADMIN_PASSWORD`, `AUTH_RATE_LIMIT=100`) → restart auth-service, test đăng nhập Google (người dùng điền key)
- ✅ 1.19 🐞 Thiếu `GOOGLE_CLIENT_ID` → `GET /auth/google` vẫn 302 sang Google → trang lỗi Google "Missing required parameter: client_id"; sửa: chưa cấu hình → redirect `FRONTEND_URL/login?error=google`
- ✅ 1.20 🐞 UI: tài khoản chỉ đăng nhập Google (`password = null`) không có mục mật khẩu phù hợp → `/auth/me` trả thêm `hasPassword`, trang Tài khoản hiện "Đặt mật khẩu" (qua email) thay cho "Đổi mật khẩu"
- Ghi việc cần làm khi deploy vào 9.3a–c (SMTP / dịch vụ gửi mail, domain thật cho `FRONTEND_URL` / Google callback / CORS, secret chỉ ở `.env` server)
- ✅ 1.21 Đổi mật khẩu khi đã đăng nhập: `PATCH /auth/password` (JWT) `{ currentPassword, newPassword }`, sai mật khẩu cũ → 400/401; trang Tài khoản form mật khẩu cũ → mới (không gửi email; email chỉ dùng cho Quên mật khẩu 1.10)

### Phase 2 – API Gateway (:3000) ✅
- ✅ 2.1 Proxy `/auth/*` → Auth Service, upstream chết → 503
- ✅ 2.2 Proxy `/products/*`, `/categories/*` → Product Service
- ✅ 2.3 Proxy `/cart/*`, `/orders/*` → Order Service
- ✅ 2.4 Verify JWT tại Gateway, truyền `x-user-id/email/role` xuống service (token sai → 401)
- ✅ 2.5 Rate limit (Redis, fixed window 60s theo IP, auth riêng, vượt → 429)
- ✅ 2.6 Logging request + `x-request-id`
- ✅ 2.7 CORS cho frontend (`CORS_ORIGINS`)

### Phase 3 – Product Service (:3002, product_db) ✅
- ✅ 3.1 Scaffold NestJS + Prisma (copy khung auth-service, port 3002, `product_db`, `JWT_SECRET` trùng auth để verify token)
- ✅ 3.2 Model Category, Product (sellerId, price Decimal(12,2), stock) + migration `init`
- ✅ 3.3 CRUD Category (ADMIN)
- ✅ 3.3a Sửa context: register không nhận `role` (phát hiện khi test 3.3)
- ✅ 3.4 CRUD Product (SELLER chỉ sửa sản phẩm của mình)
- ✅ 3.5 List: phân trang, lọc category/seller, search theo tên
- ✅ 3.6 Product detail
- ✅ 3.7 Redis cache list/detail + xoá cache khi sửa
- ✅ 3.8 API nội bộ kiểm tra/trừ stock (cho Order Service)
- ✅ 3.9 Postman collection
- ✅ 3.10 Upload ảnh sản phẩm: `POST /media/images` nhận tối đa 9 file JPG/PNG/WebP ≤ 5MB, phục vụ qua `/uploads`; form seller tải ảnh file hoặc nhập URL (còn hardening ở 9.13f)
- ⬜ 3.11 Search dùng `pg_trgm` (GIN index) thay ILIKE quét toàn bảng (tuỳ chọn)

### Phase 4 – Order Service (:3003, order_db) ✅
- ✅ 4.1 Scaffold NestJS + Prisma (copy khung product-service, port 3003, `order_db`)
- ✅ 4.2 Model Cart, CartItem, Order, OrderItem, OrderStatus
- ✅ 4.3 Cart API (thêm/sửa/xoá item)
- ✅ 4.4 Create order (gọi Product Service lấy giá + kiểm tra stock qua HTTP)
- ✅ 4.5 Cập nhật trạng thái đơn (SELLER/ADMIN, buyer huỷ đơn PENDING)
- ✅ 4.6 Lịch sử đơn của buyer / đơn của seller
- ✅ 4.7 Publish `OrderCreated`, `OrderStatusChanged` lên RabbitMQ
- ✅ 4.8 Postman collection
- ✅ 4.9 "Mua ngay": `POST /orders` nhận `buyNow { productId, variantId?, quantity }` để đặt 1 sản phẩm không đụng giỏ; chọn một phần giỏ bằng `CartItem.selected` / `PATCH /cart/selection` (10.3)
- ✅ 4.10 Outbox pattern cho event RabbitMQ: `OutboxEvent` cùng transaction Order/Return + worker phát lại (làm trong 9.22, test tắt RabbitMQ + restart Order PASS); còn dọn bản ghi cũ / chỉ số

### Phase 5 – Realtime Service (:3004) ✅
- ✅ 5.1 Scaffold NestJS + Socket.IO
- ✅ 5.2 Xác thực JWT khi connect socket
- ✅ 5.3 Consume event từ RabbitMQ
- ✅ 5.4 Push thông báo đơn hàng tới đúng buyer/seller
- ✅ 5.5 Gateway proxy WebSocket `/socket.io` → Realtime (proxy hiện tại dùng fetch, không hỗ trợ upgrade)
- ✅ 5.6 Test end-to-end: tạo/đổi trạng thái đơn → buyer/seller nhận event qua socket

### Phase 6 – packages/shared ✅
- ✅ 6.1 Type chung: JWT payload, Role, tên event RabbitMQ

### Phase 7 – Frontend Next.js ✅
- ✅ 7.0 Tạo `docs/FIGMA_UI.md` (khung trống thiết kế UI Figma) + hướng dẫn kết nối Figma MCP
- ✅ 7.0a Thiết kế UI trên Figma theo workflow trong `docs/FIGMA_UI.md` (mục 7), từng giai đoạn chờ duyệt
  - ✅ a. Lưu workflow + ràng buộc backend vào `docs/FIGMA_UI.md`, design system + Homepage desktop (người dùng duyệt 2026-10-28)
  - ✅ b. Search / category listing + empty (duyệt 2026-10-28)
  - ✅ c. Product detail (duyệt 2026-10-28)
  - ✅ d. Seller storefront (duyệt 2026-10-28)
  - ✅ e. Cart nhiều seller + giỏ trống (duyệt 2026-10-28)
  - ✅ f. Checkout + lỗi + xác nhận đơn (duyệt 2026-10-28)
  - ✅ g. Lịch sử đơn (+ rỗng) + chi tiết (+ huỷ, toast realtime) (duyệt 2026-10-28)
  - ✅ h. Seller: quản lý sản phẩm (+ form, modal xoá) + đơn (chờ duyệt)
  - ✅ i. Auth: đăng ký, quên mật khẩu (+ đã gửi), đặt lại mật khẩu (+ hết hạn / thành công) (chờ duyệt)
  - ✅ k. Prototype luồng buyer: đăng nhập → mua hàng → hoàn thành đơn (vẽ màn Login + Order Detail Delivered trên `01 Buyer`)
  - ✅ l. Prototype seller + auth phụ trên `02 Seller & Auth`
  - ✅ m. Fix prototype nút Google: thêm màn `Google OAuth — Redirect` (2 page)
  - ✅ n. Rà soát UI Figma ↔ backend: ghi task UI vào `FIGMA_UI.md` (checklist F), bug/thiếu backend vào 1.14–1.16, 3.10, 4.9
  - ✅ o. Seller: trạng thái rỗng (chưa có sản phẩm / chưa có đơn)
  - ✅ p. Seller: chi tiết đơn (`GET /orders/:id`)
  - ✅ q. Header menu user (link Kênh người bán khi SELLER) + màn Tài khoản (`GET /auth/me`)
  - ✅ r. Admin: quản lý danh mục (`/categories`)
  - ✅ s. Product Detail: sửa nút "Mua ngay" (= thêm vào giỏ + mở giỏ)
  - ✅ t. Design system: Toast master hug content, Empty State đổi icon
  - ✅ u. Prototype: search, giỏ trống, nối các màn mới
  - ✅ w. Prototype buyer thiếu Quên mật khẩu / Đăng ký (màn auth ở page `02`, không nối xuyên page) → sao chép màn auth sang `01 Buyer` và nối lại
  - ✅ v. Responsive tablet / mobile
    - ✅ 1. Homepage tablet 768 + mobile 375 (duyệt; Product Card variant `Compact` giữ "Kho")
    - ✅ 2. Search / danh mục (Mobile + Tablet + Empty, duyệt)
    - ✅ 3. Product Detail (Mobile + Tablet, sticky bar mobile, duyệt)
    - ✅ 4. Cart (Mobile + Tablet + Empty + Viewport sticky, duyệt)
    - ✅ 5. Checkout + Order Success (Mobile + Tablet + Error + Viewport, duyệt)
    - ✅ 6. Order History + Order Detail (Mobile + Tablet + Empty + Cancelled, duyệt)
    - ✅ 7. Auth (Login / Register / Forgot / Reset) (Mobile + Tablet + trạng thái phụ, duyệt)
    - ✅ 8. Seller (sản phẩm, form, đơn) + Account (duyệt)
    - ✅ 8a. Account: thêm nút "Trở thành người bán" / "Kênh người bán" (desktop + mobile + tablet, theo code `/account`) — duyệt
    - ✅ 8b. Admin Categories responsive (Mobile + Tablet + Form/Delete Modal mobile; mobile ẩn cột Ngày tạo) — duyệt
    - ✅ 9. Code responsive vào `apps/web` theo Figma (spec `FIGMA_UI.md` 4.11; mobile-first, `md:` ≥768, `lg:` ≥1024; test 375 / 768 / 1440)
      - ✅ 9.1 Khung chung: Header (mobile 2 hàng / tablet 1 hàng), Footer (mobile gọn, ẩn ở Cart/Checkout/Success), Main padding, Product Card Compact, component Sticky Bar
      - ✅ 9.2 Homepage + Search + Shop
      - ✅ 9.3 Product Detail (+ sticky bar)
      - ✅ 9.4 Cart + Checkout + Order Success (+ sticky bar)
      - ✅ 9.5 Orders + Order Detail
      - ✅ 9.6 Auth + Account
      - ✅ 9.7 Seller (Nav ngang, sản phẩm, form, đơn, chi tiết) + modal xoá — Admin chưa có code → tách task 7.7
  - ✅ j. Checklist task Figma (tick việc đã làm) trong `docs/FIGMA_UI.md`
- ✅ 7.0b Phân tích luồng web Shopee bằng REA (giỏ nhiều shop → checkout, search, chi tiết, giỏ, trạng thái đơn), kế hoạch + kết quả ở `docs/SHOPEE_FLOW_ANALYSIS.md`
- ✅ 7.1 Setup Next.js + Tailwind (`apps/web` :3005, design token từ Figma, API client qua Gateway :3000)
- ✅ 7.2 Auth: login/register/Google/quên mật khẩu (+ Header đăng nhập, menu user, trang Tài khoản)
- ✅ 7.3 Danh sách + chi tiết sản phẩm (trang chủ, tìm kiếm, chi tiết + thêm vào giỏ, gian hàng seller)
- ✅ 7.4 Giỏ hàng + đặt hàng
  - ✅ a. Giỏ hàng `/cart` (nhóm theo seller, đổi SL, xoá, xoá tất cả, giỏ trống, sp không còn bán) + số lượng giỏ trên Header
  - ✅ b. Checkout `/checkout` (xác nhận → `POST /orders`, banner lỗi 409/404/400) + màn đặt hàng thành công
  - ✅ c. Lịch sử đơn `/orders` (tab trạng thái, phân trang, huỷ đơn PENDING) + chi tiết `/orders/[id]` (Status Step)
- ✅ 7.5 Trang seller: quản lý sản phẩm, đơn hàng
  - ✅ a. Khung `/seller` (sidebar Kênh người bán, chỉ SELLER/ADMIN) + Sản phẩm của tôi (tìm, chip danh mục, phân trang, rỗng)
  - ✅ b. Form thêm / sửa sản phẩm + modal xoá
  - ✅ c. Đơn hàng seller (tab, đổi trạng thái theo luồng) + chi tiết đơn
  - ✅ d. Nút "Trở thành người bán" ở `/account` (`POST /auth/become-seller` → thay cookie token)
- ✅ 7.6 Thông báo realtime (toast góc phải trên + chấm Bell, nhận event → `router.refresh()`)
- ✅ 7.7 Trang Admin quản lý danh mục `/admin/categories` (bảng Tên · Ngày tạo · Sửa/Xoá, modal thêm/sửa (409), modal xoá; responsive theo Figma 8b) — phát sinh 2026-11-08: Figma đã vẽ nhưng FE chưa code
- ⬜ 7.8 Cấu hình lint cho `apps/web` (tuỳ chọn)
- ✅ 7.9 Rà soát các màn/luồng mới trong Figma qua MCP, đối chiếu backend + frontend hiện có và bổ sung task Phase 10 (2026-11-25)
- ✅ 7.12 Đánh giá UI/UX web hiện tại bằng skill `ui-ux-pro-max`: Playwright kiểm tra trang chủ, tìm kiếm, chi tiết sản phẩm và đăng nhập trên mobile 375 px / desktop; đối chiếu code, báo cáo vấn đề theo mức độ ưu tiên. Giỏ hàng/checkout cần đăng nhập nên chỉ rà code, chưa kiểm thử luồng mua hàng đầy đủ; không sửa giao diện.
- ✅ 7.13 Sửa các vấn đề UI/UX của 7.12 theo Figma: sắp xếp Mới nhất/Giá tăng/Giá giảm qua API và URL, nhãn hết hàng, tên sản phẩm hai dòng, gallery có tên/trạng thái truy cập được, bỏ hai link footer chưa có đích. TypeScript + Docker build web/product PASS; Playwright 375/1440 PASS.
- ✅ 9.1 CI GitHub Actions `.github/workflows/ci.yml` (push main / PR): pnpm (theo `packageManager`) + Node 24 + cache → `install --frozen-lockfile` → `prisma generate` (auth/product/order, `DATABASE_URL` giả) → `pnpm build` (shared → 5 service + web) → `pnpm -r test`. Verify local: generate, build 6 package, test 5/5 PASS; `next build` (bản sao, API không truy cập được) PASS. Chưa chạy lint (oxlint đang lỗi realtime)

### Phase 8 – Docker hoá ✅
- ✅ 8.4 Sửa Dockerfile web: bỏ COPY thư mục `apps/web/public` không tồn tại; `docker compose --profile app build web` PASS (Next.js compile, TypeScript, 34 trang tĩnh).
- ✅ 8.1 Dockerfile dùng chung cho 5 service (`--build-arg APP`, stage `migrate`)
- ✅ 8.2 docker-compose chạy toàn bộ hệ thống (`--profile app`, job migrate, chỉ Gateway public :3000)
- ✅ 8.3 Web Next.js vào Docker (phát sinh 2026-11-25): `apps/web/Dockerfile` (output standalone), service `web` :3005 trong compose profile `app`, SSR gọi Gateway qua `API_INTERNAL_URL=http://api-gateway:3000`, trình duyệt gọi `NEXT_PUBLIC_API_URL` (build arg, mặc định localhost:3000); build xong, http://localhost:3005 trả 200

### Phase 9 – CI / Hiệu năng / Deploy 🔄

<<<<<<< HEAD
- ⬜ 9.63 Thanh toán chuyển khoản VietQR qua SePay (tiền về tài khoản ngân hàng cá nhân; chốt 2026-12-22, chưa làm). Kết quả mong muốn: checkout chọn "Chuyển khoản QR" → trang QR (số tiền + nội dung `MH<mã>`) → khách quét bằng app ngân hàng bất kỳ → SePay webhook → Payment/đơn PAID + `order.paid` → web tự báo thành công; quá 15 phút tự huỷ; thiếu tiền / sai nội dung → log xử lý tay; tiền đến sau khi huỷ → `REFUND_REQUIRED`, hoàn tiền tay.
  - ⬜ a. (Người dùng) Đăng ký my.sepay.vn, liên kết ngân hàng, tạo API Token, webhook `https://api.markethub.tuandev.me/payments/sepay/webhook` xác thực API Key, tiền tố mã thanh toán `MH`
  - ⬜ b. `PaymentMethod` thêm `BANK_TRANSFER` (shared + Prisma enum) + migration
  - ⬜ c. `POST /payments` method `BANK_TRANSFER` trả `qrUrl` (qr.sepay.vn), ngân hàng, số TK, tên chủ TK, số tiền, nội dung, hạn thanh toán (không redirect cổng)
  - ⬜ d. Webhook `POST /payments/sepay/webhook`: kiểm API Key, chỉ tiền vào, khớp mã `MH…` + số tiền, idempotent theo id giao dịch SePay, gọi `apply`
  - ⬜ e. Worker dự phòng: Payment chuyển khoản PENDING → đối soát bằng SePay API `transactions/list`
  - ⬜ f. Gateway: xác nhận `/payments/sepay/webhook` public
  - ⬜ g. Web: lựa chọn "Chuyển khoản QR" ở checkout, trang `/checkout/bank-transfer/[id]` (QR, copy STK/nội dung, đếm ngược, tự kiểm tra trạng thái), nút Thanh toán lại
  - ⬜ h. Env `SEPAY_WEBHOOK_KEY`, `SEPAY_API_TOKEN`, `SEPAY_BANK`, `SEPAY_ACCOUNT_NUMBER`, `SEPAY_ACCOUNT_NAME` (compose, `.env.prod.example`, không commit secret)
  - ⬜ i. Test: unit (khớp mã, sai key, lệch tiền, webhook lặp), webhook giả lập local, tiền thật số nhỏ trên VM (phí ship 30.000₫ → dùng voucher FREESHIP)
  - ⬜ j. Cập nhật PROGRESS + AGENT_CONTEXT
- ✅ 9.49 Domain thật `tuandev.me` (Namecheap, Student Pack) → DNS Cloudflare (NS `lilith`/`nero.ns.cloudflare.com`), A `markethub` + `api.markethub` → `52.175.126.50` (DNS only); VM `.env` đổi sang `markethub.tuandev.me`, build lại web, Caddy cấp Let's Encrypt. Web https://markethub.tuandev.me, API https://api.markethub.tuandev.me
=======
- ✅ 9.62 Đổi thứ tự fallback Hermes trên Coolify: OpenRouter trước Gemini.

- ✅ 9.61 Đối chiếu fallback provider của Hermes Agent và cách kiểm tra trên Coolify.

- ✅ 9.60 Workflow bản tin vàng: nến cuối mỗi khung = nến đang chạy tính đến giờ chốt; bỏ nến cuối tuần (XAU giao ngay nghỉ) cho cả hình và nhận định; dòng Giá dùng % nến hiện tại. Gửi mail thật PASS, đã Publish lại.

- ✅ 9.59 Workflow bản tin vàng: thêm 3 hình nến 1h/4h/1D (QuickChart, Chart.js v3 candlestick, giờ VN) vào mail HTML + đính kèm PNG; QuickChart lỗi vẫn gửi mail chữ. Gửi mail thật PASS, đã Publish lại.

- ✅ 9.58 Workflow bản tin vàng: thêm lịch ForexFactory (USD High, 24h sau giờ chốt) vào cuối mail; prompt Hermes ngắn gọn, nhận định rõ TĂNG/GIẢM/ĐI NGANG; node Ghép bản tin chặn gửi mail khi Hermes lỗi; gửi mail thật PASS, đã Publish (07:00 Asia/Ho_Chi_Minh).

- ✅ 9.57 Workflow bản tin vàng: đổi nguồn nến sang Binance Futures XAUUSDT, tải riêng 3 khung 1h (24 nến) / 4h (30) / 1D (30) trước giờ chốt, prompt phân tích theo từng khung. Chạy thử dữ liệu PASS.

- ✅ 9.56 Workflow bản tin vàng: tính biến động giá từ nến 1h Binance PAXGUSDT (như provider của Vela) chỉ lấy nến đóng trước giờ chạy lịch; lọc RSS 24h trước giờ chốt; prompt + tiêu đề mail ghi giờ chốt. Chạy thử dữ liệu PASS; Hermes đang hết lượt model (429).

- ✅ 9.55 Sửa workflow bản tin vàng: bỏ đọc `$env` (Gold API dùng endpoint miễn phí, Hermes dùng Header Auth credential), gửi mail qua SMTP Gmail App Password; chạy thử gửi mail thật PASS. Chưa Publish (lịch 05:00 chưa tự chạy).

- ✅ 9.54 Chẩn đoán lỗi workflow bản tin vàng: node lấy OHLC bị chặn đọc biến môi trường; workflow hiện chưa có node email.

- ✅ 9.53 Kết nối n8n Assistant với API Server nội bộ của Hermes, hỏi thử thành công.

- 🔄 9.52 Đã triển khai và kết nối n8n Sandbox 1.8.1 trên Coolify. Assistant đã bật; câu hỏi thử bị OpenRouter từ chối 402 vì giới hạn token vượt credit.

- 🔄 9.51 Kiểm tra cấu hình và lịch sử thực thi workflow báo cáo giá vàng trong n8n. Đã xem sơ đồ; chờ đăng nhập lại để xem lịch và execution.

- ✅ 9.50 Kiểm tra nơi lưu thông tin tài khoản Coolify: tài liệu thiếu email và chưa tìm thấy mục đăng nhập trong các hồ sơ Chrome đọc được.

- 🔄 9.49 Kiểm tra và bật lại VM OCI Singapore chạy Coolify, Hermes và n8n.

>>>>>>> df91558f035447b58c4ddb569ef351494070563e
- 🔄 9.48 VPS OCI (Singapore, ngoài repo) chạy Coolify + Hermes Agent + n8n; mục tiêu: luồng n8n báo cáo giá vàng 6h sáng qua Telegram + Gmail, AI viết báo cáo qua Hermes, có lớp bảo mật Cloudflare.
  - ✅ a. Tạo lại máy OCI với SSH key mới, cùng cấu hình máy cũ; SSH thành công
  - ✅ b. Cài Coolify (`:8000`), tạo tài khoản root, server localhost Ready
  - ✅ c. Deploy Hermes Agent (`nousresearch/hermes-agent`) trên Coolify; NVIDIA không nhận OTP SMS → chuyển Gemini (`GOOGLE_API_KEY`, `gemini-2.5-flash`), chat chạy được
  - ✅ d. Deploy n8n (Postgres + Worker): lần đầu Exited (thiếu Database Name) → tạo lại với DB `n8n`, domain HTTPS (sslip.io, Let's Encrypt qua Traefik) để hết lỗi secure cookie
  - ✅ e. Bật API Server của Hermes (`0.0.0.0:8642`, OpenAI-compatible), Hermes nối mạng Coolify. Thử nối n8n vào mạng Coolify → trùng tên `redis` với Redis của Coolify (`NOAUTH`) → trả n8n về stack network
  - ⬜ f. Cloudflare Tunnel + Access (Service Token) trước API Hermes, cần tên miền trên Cloudflare
  - ⬜ g. Credential n8n (CF Access header, Bearer Hermes, Telegram bot, Gmail App Password; người dùng tự dán) + workflow `0 6 * * *` Asia/Ho_Chi_Minh: gold-api.com XAU → Hermes → Telegram + Gmail, chạy thử
  - ✅ h. Lập checklist kiểm tra fallback Hermes qua terminal (dịch vụ, API, model dự phòng, n8n); chưa chạy trên VPS vì repo không có host SSH OCI và sandbox không cho đọc `~/.ssh`.
  - 🔄 i. Chat Trợ lý Market cho người dùng đã đăng nhập: code UI/API, migration, tra cứu sản phẩm và gọi Hermes trực tiếp đã xong; chờ URL/khóa Hermes cùng đường mạng Market → Hermes để kiểm thử tích hợp và triển khai.
- ✅ 9.47 Tạm tắt VM Azure sau lượt thử VNPay Sandbox.

- ✅ 9.46 VNPay Sandbox trên Azure: thanh toán thẻ test NCB trên `markethub.tuandev.me` thành công, Payment PAID qua Return URL (2026-12-22). VNPay không gọi IPN (IPN URL khai lúc đăng ký sandbox không phải domain mới) → muốn có IPN thì đăng ký lại form sandbox với `https://api.markethub.tuandev.me/payments/vnpay/ipn` và thay key.

- 🔄 9.45 Đã sao lưu, migrate và triển khai bản thanh toán trên Azure. HTTPS hoạt động; MoMo Sandbox trả 403 cho yêu cầu từ VPS.

- ✅ 9.44 Build tuần tự toàn bộ 10 image MarketHub trên VPS từ worktree `08cf1ac`.

- 🔄 9.43 Khởi động VM Azure, khôi phục dịch vụ và thử MoMo Sandbox qua HTTPS công khai. VM và HTTPS đã hoạt động; chờ triển khai bản có thanh toán và cấu hình Sandbox trên VM.

- ✅ 9.42 Đối chiếu trạng thái QR MoMo Sandbox và làm rõ phương thức thử trên checkout.

- ✅ 9.41 Thử QR MoMo Sandbox bằng captureWallet: cổng hiện QR còn hạn, app người dùng báo giao dịch hết hạn hoặc không tồn tại.

- ✅ 9.40 Đối chiếu repo mẫu Class-Payment-MOMO với tích hợp MarketHub để tìm cách kiểm thử Sandbox.

- 🔄 9.39 Kiểm thử MoMo Sandbox local: đã tạo đơn và mở cổng, chờ xác nhận thanh toán test.

- ✅ 9.38 Chạy hồi quy thanh toán trên image Order Service vừa build và mở giao dịch VNPay Sandbox mới. Chờ xác nhận giao dịch ở 9.36.

- ✅ 9.37 Build lại Docker Order Service và kiểm tra cấu hình VNPay local.

- 🔄 9.36 Kiểm thử checkout VNPay Sandbox trên Docker local với thông tin merchant vừa cấp. Đã mở cổng test, chờ hoàn tất giao dịch và kiểm tra kết quả.

- ✅ 9.35 Đăng ký và xác nhận kích hoạt VNPay Sandbox cho MarketHub.

- ✅ 9.34 Kiểm tra credit và chi phí Azure của subscription dùng cho MarketHub.

- ✅ 9.33 Kiểm tra VM Azure cho VNPay Sandbox: `markethub-vm` đang Stopped (deallocated), IP công khai `52.175.126.50`.

- ✅ 9.32 Rà soát tiến độ và dọn hồ sơ Chrome, ảnh chụp kiểm thử cùng các tệp tạm trong workspace.

- ✅ 9.4h Tài liệu báo cáo MarketHub (cập nhật 07/12/2026)
  - [Báo cáo tiến độ 10 trang](https://docs.google.com/document/d/1498nIT89CWgnB0GpEquLv3Zv67JgLVxElCzqAoL0SaM/edit) là bản dùng để trình bày. [Báo cáo đồ án gốc](https://docs.google.com/document/d/18EAFRJT5A8EBBlbMWuSTi5iOE5sMA9eJ4RzqmUdvnmU/edit) dùng để tra cứu mô tả hệ thống và danh sách màn hình.
  - **Kịch bản demo.** Khách chọn hàng từ hai cửa hàng và đặt COD một lần. MarketHub tạo hai đơn riêng, mỗi cửa hàng xử lý đơn của mình và khách theo dõi từng đơn. [Sơ đồ hoạt động](./DEMO_ACTIVITY.html)
  - **Minh chứng trong báo cáo.** Bản 10 trang có 9 hình gồm sơ đồ hoạt động, sơ đồ kiến trúc, bốn luồng API (tra cứu sản phẩm, chọn hàng trong giỏ, đặt COD, xử lý đơn) và ba ảnh Figma (chi tiết sản phẩm, thanh toán COD, quản lý sản phẩm). [Kiến trúc dịch vụ](./SERVICE_FLOW.html) · [Bốn luồng API](./API_FLOWS.html)
  - **Đã kiểm thử.** Trên Docker, bộ kiểm thử đơn hàng đạt 55/55 và cả 7 ca gửi lại yêu cầu đặt hàng đều đạt. Trên Azure, nhóm đã xác minh HTTPS, đăng nhập và kết nối Socket.IO ngày 05/12/2026.
  - **Còn chờ nghiệm thu.** Trên tên miền demo, cần đặt một giỏ hàng của hai cửa hàng, đối chiếu hai mã đơn ở tài khoản khách và kiểm tra từng cửa hàng chỉ thấy đúng đơn của mình. Khi A cập nhật trạng thái, khách phải thấy đơn A thay đổi và đơn B giữ nguyên. Các việc còn mở gồm cấu hình email khôi phục mật khẩu, đăng nhập Google và tích hợp VNPay/MoMo trên sandbox.
- ✅ 9.4g Viết lại tổng quan demo và bổ sung sơ đồ hoạt động đặt hàng đa cửa hàng vào báo cáo.
- ✅ 9.4f Bổ sung luồng API, minh chứng và kết quả kiểm tra bố cục vào báo cáo tiến độ MarketHub.
- ✅ 9.29 Gộp sơ đồ kiến trúc và 3 ERD Archify vào một HTML tương tác tự chứa tại `.archify/ecommerce-diagrams.html`, có điều hướng giữa 4 sơ đồ; Chrome headless xác nhận cả 4 tải PASS.
- ✅ 9.28 Tạo 3 ERD Archify tương tác tại `.archify/erd-ecommerce-20261130-173000/` cho auth_db (3 bảng, 2 FK), product_db (6 bảng, 3 FK), order_db (13 bảng, 10 FK); đầy đủ cột vật lý, phân biệt FK thật với ID tham chiếu giữa service, kiểm tra nguồn/HTML/Chrome PASS.
- ✅ 9.27 Dùng Archify phân tích repository và tạo sơ đồ kiến trúc HTML tương tác tại `.archify/architecture-ecommerce-20261130-171334/ecommerce-architecture.html` (frontend, backend, API, database, authentication, external services); nguồn tham chiếu được xác minh, kiểm tra HTML/Chrome PASS.
- ✅ 9.26 Cài Archify (`archify`, `archify-pr`) cho Codex trong project; danh sách đúng 2 skill, không có xung đột thư mục đích, `doctor` PASS.
- ✅ 9.25 Hoàn thiện deadline/lỗi (mục D, phát sinh 2026-11-29): Realtime phân biệt Auth lỗi (Service unavailable) với token sai; retry 1 lần cho lời gọi đọc (Gateway kiểm phiên, Order đọc địa chỉ / sản phẩm); log dependency lỗi/chậm (service, path, status, ms)
  - ✅ a. Code: helper `callService` trong `@ecommerce/shared` (deadline, retry khi lỗi kết nối / 5xx, không retry khi timeout, log `dependency=...`); dùng ở Gateway kiểm phiên, Realtime, Order (địa chỉ, ProductClient: đọc / confirm / release retry 1, reserve 0), Product worker đối soát; Realtime trả "Service unavailable" khi Auth lỗi, web tự kết nối lại sau 5s. Build 4 service + unit + tsc web PASS; test helper 5 ca PASS
  - ✅ b. Compose: Auth chết → socket `connect_error: Service unavailable`, token sai `Unauthorized`, Auth bật lại connect OK; HTTP 503 / 401 / public 200; log `dependency=auth ... attempt=1/2` ở Gateway + Realtime, `dependency=product reserve timeout 5010ms` ở Order. Chưa test tay web tự kết nối lại sau 5s trên trình duyệt
- ✅ 9.24 Hoàn thiện outbox (mục C, phát sinh 2026-11-29): xoá `OutboxEvent` đã gửi > 7 ngày; log định kỳ pending / thử lại nhiều lần / tuổi event cũ nhất
  - ✅ a. Code: worker báo cáo 60s (xoá đã gửi > 7 ngày, log pending / failing ≥ 5 lần / oldestAge, warn khi failing hoặc > 5 phút); publish timeout 5s để `attempts` + backoff hoạt động khi RabbitMQ chết, lỗi 1 dòng thì dừng lượt. Build + unit PASS
  - ✅ b. Compose: tắt RabbitMQ → attempts 2 sau 25s, log warn từng event + `Outbox pending=2 failing=2 oldestAge=85s`; bật lại → pending 0. Message timeout bị xoá khỏi hàng đợi RAM (không gửi trùng từ RAM; vẫn at-least-once, có `eventId`)
- ✅ 9.23 Tách checkout use case/port (mục F `DESIGN_SYSTEM_BUG.md`, P2): `CheckoutUseCase` thuần TypeScript điều phối attempt, cart, inventory, commit, bù trừ; `OrderService` nối adapter HTTP/Prisma/Outbox. Test in-memory và hồi quy API qua Docker PASS.
- ✅ 9.22 Triển khai + nghiệm thu backlog A–E từ `DESIGN_SYSTEM_BUG.md` (mốc 1–4): reservation/checkout idempotency, outbox, deadline/lỗi, worker trả hàng. F tách sang 9.23.
  - ✅ a. Code A–E (chưa commit): CheckoutAttempt + StockReservation + worker đối soát, Idempotency-Key, OutboxEvent, timeout + 401/503 Gateway, worker tự duyệt trả hàng; build 4 service + unit PASS
  - ✅ b. Rebuild compose (order, product, gateway, realtime, web) + apply migration `20261129090000_outbox` / `_stock_reservation`
  - ✅ c. Newman qua Gateway: auth 17/17, order 55/55, product 26/30 (4 request `/internal` gọi thẳng :3002, đúng thiết kế)
  - ✅ d. Nghiệm thu mốc 1–4: idempotency cùng key PASS, reservation kẹt (Order chết / commit chưa confirm / không có attempt) đối soát đúng, outbox qua RabbitMQ tắt + Order restart PASS, Auth treo/chết → 503 PASS, worker trả hàng 2 instance PASS
  - ✅ g. Sửa phát sinh từ nghiệm thu: Product worker gặp 404 → hoàn kho; Order không chờ release khi reserve lỗi (Product treo làm tổng thời gian 10s = timeout Gateway); release đến trước reserve → ghi RELEASED chặn reserve muộn. Test lại: Order trả 503 "Product service unavailable" sau 5,3s (PASS). Release và reserve chạy song song → bản ghi RELEASED đụng khoá chính, reservation vẫn HELD (worker hoàn sau 15 phút) → thêm retry release 1 lần khi P2002; build + unit PASS, rebuild test lại 3/3: 503 sau ~5,1s, reservation RELEASED, stock giữ nguyên, 0 lỗi; hồi quy idempotency + reservation + Newman order 55/55 PASS
  - ✅ e. Cập nhật DESIGN_SYSTEM_BUG (bảng trạng thái), AGENT_CONTEXT, PROGRESS
- ✅ 9.21 Sửa `docs/SERVICE_FLOW.html` sau khi đối chiếu code: sơ đồ 1 bỏ mũi tên lơ lửng, thêm Gateway → Realtime/Redis, Auth/Order → DB, trình duyệt → Gateway (Socket.IO); sơ đồ 2 sửa bước kiểm phiên, thêm đọc giỏ + release khi rollback; sơ đồ 4 thêm nhánh Redis lỗi trả thẳng, gộp đường trả kết quả.
- ✅ 9.20 Lập kế hoạch triển khai và tiêu chí nghiệm thu cho các rủi ro kiến trúc trong `docs/DESIGN_SYSTEM_BUG.md`; liên kết task 4.10, 9.13a/e, không sửa code.
- ✅ 9.19 Mở rộng `docs/SERVICE_FLOW.html`: sơ đồ nghiệp vụ/giao tiếp giữa Gateway, Auth, Product, Order, Realtime và sơ đồ đọc Product qua Redis/DB; đối chiếu code, self-check PASS, geometry 0 finding, Playwright xem hai sơ đồ.
- ✅ 9.18 Bổ sung sơ đồ checkout dưới sơ đồ service hiện tại tại `docs/SERVICE_FLOW.html`: Gateway kiểm phiên → Order lấy địa chỉ → Product reserve trực tiếp trên DB → Order transaction → RabbitMQ sau commit; giải thích nhiều request đồng thời, gửi lặp request và Product cache miss. Skill self-check PASS, geometry 0 finding, Playwright xem hình.
- ✅ 9.17 Đánh giá kiến trúc: cài skill `diagram-design`, ghi các điểm cần sửa vào `docs/DESIGN_SYSTEM_BUG.md`, vẽ sơ đồ luồng hoạt động giữa các service theo skill tại `docs/SERVICE_FLOW.html`. Kiểm tra hình học + self-check PASS; xem hình bằng Playwright.
- ✅ 9.12 🐞 Sửa lỗi review code 2026-11-28 (nên làm trước deploy)
  - ✅ a. Hoàn tiền trả hàng không trừ voucher → khách nhận lại nhiều hơn số đã trả (`return.service.ts`): chia phần giảm theo tỷ lệ, trần `order.total`, tính Decimal
  - ✅ b. Ảnh upload bị trình duyệt chặn khi web khác origin: helmet Gateway đặt `Cross-Origin-Resource-Policy: same-origin` → `cross-origin`
  - ✅ c. Upload ảnh qua Server Action giới hạn 1MB mặc định (form cho 5MB) → `serverActions.bodySizeLimit`
  - ✅ d. Tạo đơn lỗi + hoàn kho lỗi → che lỗi gốc bằng 503, mất stock; mapping `reserved` ngoài `try` (`order.service.ts`)
  - ✅ e. Voucher FREESHIP / giảm 0₫ vẫn trừ lượt → từ chối khi số tiền giảm = 0
  - ✅ f. Gateway proxy `/auth/internal/*` ra Internet → trả 404
  - ✅ g. Chiếm tài khoản trước qua Google (email chưa xác minh): link Google vào tài khoản có mật khẩu → xoá mật khẩu + tăng `sessionVersion`
  - ✅ h. Rate limit chung 1 bucket (mọi request từ container web cùng IP) → web forward IP khách, Gateway `trust proxy`
- ✅ 9.13 🐞 Tái hiện, sửa và kiểm thử lại các lỗi review code còn mở (b–d, f–i; 2026-11-30)
  - ✅ a. Tự duyệt trả hàng 48h: worker 60s, batch 100, status + history + outbox 1 transaction (9.22)
  - ✅ b. Giỏ lấy Product theo batch (tối đa 100 ID/request) và giới hạn 100 dòng giỏ
  - ✅ c. Trùng mã voucher trong cùng checkout → 400 rõ ràng trước khi reserve kho
  - ✅ d. Voucher đã dùng hoặc có usage → chặn xoá, giữ lịch sử
  - ✅ e. Mua ngay bấm 2 lần tạo 2 đơn → `Idempotency-Key` + `CheckoutAttempt` (9.22)
  - ✅ f. Upload chỉ cho SELLER/ADMIN, rate limit riêng 20/phút/IP tại Gateway, kiểm magic bytes và xoá file lỗi
  - ✅ g. Giữ variant ID theo tổ hợp phân loại khi đổi/hoán đổi SKU; đổi SKU hai giai đoạn để tránh unique conflict
  - ✅ h. Realtime kiểm lại JWT + session mỗi 30 giây; ngắt socket khi phiên bị thu hồi
  - ✅ i. Không tái hiện: mock đã có `sessionVersion`, `tsc --noEmit` Order/Product/Realtime PASS
- ✅ 9.14 Đồng bộ PROGRESS + context với code (2026-11-29): 1.17, 3.10, 4.9 đã xong; 1.11 còn refresh token tuỳ chọn, phần thu hồi JWT đã xong ở 9.5j. Sửa mô tả cũ về Phase 10, model Product, DTO, token khi đổi role, số Newman, exports shared và các việc còn treo.
- ✅ 9.16 Import sản phẩm Shopee VN (phát sinh 2026-11-29, thay 9.15): `pnpm import:shopee` (`scripts/import-shopee.mjs`) đọc `scripts/data/shopee-vn.json` (66 sp shopee.vn lọc từ mẫu miễn phí Bright Data github.com/luminati-io/Shopee-dataset-samples), map danh mục Shopee → 15 danh mục (thêm Thiết bị âm thanh, Điện gia dụng, Văn phòng phẩm, Máy ảnh & Flycam, Mẹ & Bé), tải ≤ 9 ảnh → `/media/images`, phân loại → biến thể cùng giá (≤ 2 nhóm × 10 lựa chọn), chia 5 shop; xoá 184 sp DummyJSON + 4 danh mục rỗng, bỏ `scripts/import-dummyjson.mjs`
- ✅ 9.15 (đã thay bằng 9.16) Import sản phẩm mẫu từ DummyJSON (phát sinh 2026-11-29): `pnpm import:dummyjson` (`scripts/import-dummyjson.mjs`) tải 184 sp (bỏ vehicle/motorcycle), map 24 danh mục DummyJSON → 11 danh mục tiếng Việt (thêm Sắc đẹp, Bách hoá, Thể thao & Dã ngoại, Đồng hồ), giá USD × `USD_RATE` (25.000, làm tròn nghìn), stock ≥ 10, tải thumbnail + ≤ 4 ảnh → upload `/media/images` (ảnh nằm ở volume `media_uploads`), tạo sp qua Gateway chia cho 5 shop (thêm `shop.mypham`, `shop.nhacua`, `shop.tonghop` @markethub.vn, pass 123456); 429 → chờ `Retry-After`; trùng tên trong shop → bỏ qua. Tên/mô tả giữ tiếng Anh
- ✅ 9.11 Seed data demo (phát sinh 2026-11-28): `pnpm seed:demo` (`scripts/seed-demo.mjs`) gọi API qua Gateway (env `API_URL`, `ADMIN_EMAIL/PASSWORD`), chạy lại tự bỏ qua; tạo 2 seller, 2 buyer, 7 danh mục, 20 sản phẩm (5 có biến thể, ảnh picsum), địa chỉ, 4 voucher (shop + MarketHub), 8 đơn đủ trạng thái, 2 đánh giá (1 có phản hồi), 1 yêu cầu trả hàng, giỏ 2 sp. Git không mang data → máy mới / VPS chạy lệnh này sau migrate
- ✅ 9.10 Kiểm thử web Docker trên Chrome sau merge, đối chiếu Figma (hoàn tất 2026-11-29): giỏ chọn item/shop, checkout nhiều seller, Mua ngay giữ giỏ, COD/phí ship/địa chỉ, voucher, biến thể, đánh giá và trả hàng buyer ↔ seller PASS với dữ liệu demo. Sửa form trả hàng ước tính tiền hoàn có trừ voucher theo công thức backend; TypeScript + Docker build web PASS, kiểm thử lại trên container mới. Chỉ xác nhận trạng thái hoàn tiền trong môi trường local, không có chuyển tiền thật.
- ✅ 9.9 🐞 Sửa merge Mac (`384f0dc`) ↔ Windows Phase 10 (`ca8bb70`) (phát sinh 2026-11-28): xoá migration trùng (address, shipping_address, payment_shipping), port `sessionVersion` (9.5j) + `StockRelease`/`stockReleasePending` (9.5d) vào schema Phase 10 bằng migration mới, khôi phục Phase 9 trong PROGRESS bị mất khi merge, build + test lại. Kết quả: build 5 service + web PASS, lint sạch, unit 28/28; DB local reset + migrate không drift; Newman auth 17/17 (25), product 30/30 (38), order 55/55 (76); realtime 11/11 WebSocket + polling; huỷ đơn khi Product chết 503 → retry 200, stock hoàn đúng 1 lần; token cũ 401 sau đổi mật khẩu / role; cookie state Google qua Gateway OK
- ✅ 9.8 Audit hệ thống theo `CODEX_SYSTEM_UPGRADE.md` (2026-11-21): cài 20 project Skills + Playwright MCP; chạy build/lint/unit, 83 Newman request, realtime 2 transport, Playwright functional + axe, dependency audit, DB EXPLAIN và performance baseline. Báo cáo tại `docs/audit/`; không sửa nghiệp vụ/source/schema trong task audit.
  - ✅ a. **[P1] Vá dependency DoS:** khóa `body-parser 2.4.0`, `multer 2.5.0`, `qs 6.17.1` bằng pnpm workspace overrides. `pnpm audit --prod` = 0 vulnerability; frozen install, backend build, unit 5/5, lint PASS (3 warning cũ), web webpack build PASS 27 route. Turbopack vẫn lỗi bind port của môi trường local đã ghi ở AUD-011.
  - ✅ b. **[P1] Sửa accessibility:** brand `#c2410c`, hover `#9a3412`, muted `#737373`; footer không nhảy heading, `/search` có `h1`. Axe-core chạy lại `/`, `/login`, `/register`, `/forgot-password`, `/search`: 0 violation WCAG 2 A/AA.
  - ✅ c. **[P2] Thêm security headers:** Next tắt `X-Powered-By`, thêm CSP/nosniff/frame/referrer/permissions policy; Gateway dùng Helmet. Web webpack + Gateway build PASS; `curl -I` response production local xác nhận header có hiệu lực, không còn fingerprint framework.
  - ✅ d. **[P0] Chặn secret mẫu khi chạy production:** shared preflight chạy trước Nest ở cả 5 service, production từ chối secret thiếu/ngắn/mẫu; 4 test nhánh + test Gateway process PASS, 5 backend build PASS. Tạo secret local ngẫu nhiên 64 ký tự trong `infrastructure/.env` đã Git-ignore để lần restart Docker sau không bị chặn.
- ✅ 9.7 Kiểm thử trước deploy (2026-11-21): Auth 9/9, Product 30/30, Order 44/44, Realtime WebSocket 11/11 + polling 11/11; lint và 5 unit test PASS; kiểm tra UI đăng nhập + tạo sản phẩm PASS. Sau khi sửa 9.5d–i đã chạy lại toàn bộ cùng kết quả; web Next 16.4.5 build production bằng webpack PASS (27 route).
- ✅ 9.1 GitHub Actions: build + test (`.github/workflows/ci.yml`)
- ✅ 9.2 Load test k6 (có/không Redis cache) — `loadtest/`, kết quả ở AGENT_CONTEXT mục LOAD TEST
- 🔄 9.5 🐞 Sửa lỗi trước deploy (phát sinh 2026-11-09)
  - ✅ a. Lint realtime `no-floating-promises` (`realtime.gateway.ts:30`) + script `lint` ở root + bước lint trong CI
  - ✅ b. 1.13 ObserveModule placeholder
  - ⬜ c. 1.12 secret thật (khi deploy)
  - ✅ d. **[P0] Huỷ đơn an toàn khi Product Service lỗi:** Order giữ `stockReleasePending`, chỉ chuyển `CANCELLED` sau khi hoàn kho thành công; Product ghi `StockRelease.operationId` để retry idempotent. Test outage: lần đầu 503, stock giữ 3; bật lại Product Service và retry → 200/CANCELLED, stock về 5; retry không hoàn kho lần hai.
  - ✅ e. **[P0] Nâng Next.js `16.4.3` → `16.4.5`:** hết advisory chặn build; production build webpack PASS, TypeScript PASS, sinh đủ 27 route. Turbopack trong môi trường Codex panic do không được bind cổng nội bộ, không phải lỗi source.
  - ✅ f. **[P0] Validation Product:** giới hạn `price` theo `Decimal(12,2)`, `stock` theo PostgreSQL `Int`; chặn `null` cho field bắt buộc ở create/update. Test giá tràn, stock tràn/null, patch `name: null` đều trả 400.
  - ✅ g. **[P0] Reset token dùng đúng một lần:** consume bằng `deleteMany` có điều kiện trong transaction trước khi update password; hai request đồng thời cho kết quả một 200 + một 400, dùng lại tiếp tục 400.
  - ✅ h. **[P1] Register race:** map Prisma `P2002` thành 409; 3 request đồng thời cho `[201, 409, 409]`.
  - ✅ i. **[P1] Google callback cấu hình qua compose:** `GOOGLE_CALLBACK_URL=${GOOGLE_CALLBACK_URL:-http://localhost:3000/auth/google/callback}`; production còn phải điền URL HTTPS trong `.env` server.
  - ✅ j. **[P1] Thu hồi JWT cũ sau đổi/reset mật khẩu và đổi role:** thêm `User.sessionVersion` + migration; JWT chứa version, đổi/reset mật khẩu và role tăng version; Auth guard, Gateway và Realtime kiểm tra version/role hiện tại qua internal endpoint có key. Test thật qua Gateway: token cũ 401 sau cả 3 luồng, token mới 200; migration local đã apply, build/unit/lint PASS.
  - 🔄 k. **[P2] Dọn test và cảnh báo:** ✅ đã sửa đủ 3 lint warning, `pnpm lint` sạch; còn thêm unit/integration test nghiệp vụ cho 9.5d–j và cấu hình lint web (7.8).
- 🔄 9.3 Deploy Cloud / VPS
  - ⬜ a. Email quên mật khẩu (1.10): đặt `SMTP_*`, `MAIL_FROM` trong `.env` server (cấu hình 1 lần, người dùng không cần làm gì); Gmail chỉ cho demo (~500 mail/ngày, dễ vào Spam) → production dùng Brevo / Resend / SendGrid, gửi từ `no-reply@<domain>` (chỉ đổi env, không sửa code)
  - ⬜ b. `FRONTEND_URL` = domain thật (link reset mật khẩu + redirect Google), `GOOGLE_CALLBACK_URL` = domain Gateway thật (thêm vào Authorized redirect URIs trên Google Console), `CORS_ORIGINS` = domain web
  - ⬜ c. Secret (`SMTP_PASS`, `GOOGLE_CLIENT_SECRET`, `JWT_SECRET`, `INTERNAL_API_KEY`) chỉ để trong `.env` server, không commit
  - ⬜ d. Google login cho người dùng thật: cần domain + HTTPS (Google không nhận callback IP trần, trừ localhost) → Google Console: Credentials thêm Authorized redirect URI `https://api.<domain>/auth/google/callback` (giữ localhost để dev); Google Auth Platform → **Branding** điền đủ (tên app, email hỗ trợ, domain, link Privacy policy / Terms) thì nút **Publish app** ở **Audience** mới bấm được (Testing chỉ đảm bảo cho tối đa 100 test user; thực tế 2026-11-17 tài khoản ngoài danh sách vẫn vào được vì chỉ xin scope cơ bản, nhưng Google không cam kết), scope `openid email profile` cơ bản nên thường không cần duyệt (thêm logo/tên → có thể phải xác minh vài ngày)
  - 🔄 e. Hạ tầng: **Azure for Students** (đã kích hoạt 2026-11-24, $100 credit, hết hạn 24/11/2027; DigitalOcean không còn trong GitHub Student Pack). Web Next.js lên Vercel (free) hoặc chung VPS (`Dockerfile.web`) — chờ chọn
    - Rà soát 2026-11-30: máy local chưa có Azure CLI, chưa có phiên Azure Portal/VM/IP để thao tác; `gh auth status` báo token không hợp lệ, nên chưa thể push image GHCR. Compose hiện là cấu hình local (Postgres/Redis/RabbitMQ public port, DB password mẫu); cần cấu hình production trước khi chạy trên VM. Chưa tạo tài nguyên Azure hoặc phát sinh chi phí.
    - ✅ Tạo VM (2026-12-05, Portal qua Claude in Chrome): `markethub-vm` · RG `Markethub-rg` · **East Asia** (Southeast Asia: mọi size `NotAvailableForSubscription` với gói Student) · Ubuntu Server 24.04 LTS x64 · **Standard_B2als_v2** (2 vCPU, 4GB, ~$38.4/tháng; không có B2s) · SSH key `~/.ssh/id_ed25519.pub`, user `azureuser` · Inbound 22, 80, 443 · OS disk 64GB StandardSSD_LRS · xoá IP/NIC cùng VM · không bật auto-shutdown (demo cần chạy liên tục)
    - ✅ IP public **Static `52.175.126.50`**, DNS **`markethub-demo.eastasia.cloudapp.azure.com`** (đã resolve)
    - ✅ SSH `ssh azureuser@52.175.126.50` (key `id_ed25519` có passphrase → `ssh-add --apple-use-keychain ~/.ssh/id_ed25519` một lần); VM 2 vCPU, 3.8GB RAM, disk 61GB, chưa có Docker → tiếp: cài Docker, f–j
    - ✅ Docker 29.10.1 + Compose v5.8.1, swap 4GB (`/etc/fstab`), user `azureuser` thuộc group docker
    - ✅ Deploy key `~/.ssh/github_deploy` (read-only) trên VM, đã thêm vào GitHub repo Deploy keys
    - Chi phí: tính theo giờ chạy, B2s ~30–40 USD/tháng nếu 24/7. Không dùng → **Stop trên Portal** (Stopped (deallocated), chỉ còn phí disk ~5 USD/tháng); `shutdown` trong Ubuntu vẫn tính tiền
  - ✅ f. Domain: `api.<domain>` → VPS, `<domain>` → web — tạm dùng **sslip.io** (`52-175-126-50.sslip.io`, `api.52-175-126-50.sslip.io`), sau đổi domain free Student Pack (chỉ sửa `.env` + Caddyfile + build lại web)
  - ✅ g. HTTPS: Caddy reverse proxy trước Gateway :3000 (tự cấp cert) — `infrastructure/docker-compose.prod.yml` (override: đóng port DB/Redis/RabbitMQ, mật khẩu Postgres từ env, Gateway/web chỉ 127.0.0.1, thêm Caddy 80/443) + `infrastructure/Caddyfile` + `.env.prod.example`
  - ✅ h. Image: **build trên VM** (Mac M1 ra arm64, `gh` token hỏng → chưa GHCR): `~/bin/build-all.sh` build lần lượt 9 image ~17 phút, RAM + swap đủ
  - ✅ i. Lên server: (phát sinh: sửa `seed-demo.mjs` — FREESHIP30K dùng cho đơn tai nghe 890k đã miễn ship → 400, chuyển sang đơn chuột 249k ✅) `.env` production (a–c, 1.12), migrate, seed ADMIN + sản phẩm mẫu `.env` production (secret `openssl rand`, chmod 600, chỉ trên VM), `dc up -d` 10 container, seed demo bằng container `node:24-slim` trong mạng compose. Google/SMTP chưa điền (a, d)
  - 🔄 j. Test end-to-end (smoke 2026-12-05 PASS: HTTPS Let's Encrypt, login, 5 đơn đủ trạng thái, 20 sp, socket.io 200, CORS 204, port 3000/5433/6379/5672/15672 đóng; còn test tay trên trình duyệt) trên domain thật: đăng ký, Google login, quên mật khẩu, mua hàng, realtime
- 🔄 9.4 Báo cáo đánh giá hiệu năng & khả năng mở rộng — [danh sách task chi tiết và trạng thái](./REPORT_TASKS.md).
  - ✅ 9.30 Xử lý merge conflict khi đồng bộ nhánh `main`, giữ đầy đủ nhật ký từ hai phía và kiểm tra lại trạng thái Git (không tự commit/push).
  - ✅ 9.31 Loại hồ sơ Chrome tạm `.tmp-chrome-*` khỏi Git và thêm quy tắc ignore; giữ dữ liệu trên máy, không tự commit/push hoặc rewrite lịch sử remote.
  - ✅ 9.4w Viết lại báo cáo MarketHub theo bố cục 3 phần đã duyệt, dàn trang Google Docs và kiểm tra PDF.
  - ✅ 9.4x Vẽ và chèn sơ đồ kiến trúc tổng thể và sơ đồ luồng Chương 2–9, xuất PDF để duyệt.
  - ✅ 9.4y Đối chiếu hình mục 2.2 Sổ địa chỉ với Figma, sửa hình và chú thích trên báo cáo gốc.
  - ✅ 9.4z Chèn hình Đăng ký và Đăng nhập vào mục 2.1, kiểm tra số hình, mục lục và PDF.
  - ✅ 9.4aa Rút gọn mục Kết quả kiểm thử, chỉ liệt kê các tính năng đã hoàn thành có kết quả xác nhận.
  - ✅ 9.4ab Bỏ mục Thử tải API sản phẩm, cập nhật dẫn chiếu, mục lục và PDF báo cáo.
  - ✅ 9.4ac Rút gọn sơ đồ tổng thể và sơ đồ Chương 2–9, kiểm tra bố cục và mục lục báo cáo.
  - ✅ 9.4ad Vẽ bản nháp Hình 1.1 với từng service và các kết nối chính. Chờ duyệt hình để cập nhật báo cáo.
  - ✅ 9.4ae Chèn sơ đồ kiến trúc đã duyệt, thêm chú thích Caddy và từng service bằng văn bản, kiểm tra lại PDF.
  - ✅ 9.4af Vẽ hai sơ đồ riêng cho đăng nhập và lưu địa chỉ. Chờ duyệt hình để cập nhật Chương 2.
  - ✅ 9.4ag Chèn riêng sơ đồ đăng nhập ở mục 2.1 và sơ đồ lưu địa chỉ ở mục 2.2, theo bố cục đã duyệt.
  - ✅ 9.4ah Vẽ bản nháp sơ đồ triển khai Azure VM và đối chiếu Docker Compose. Chờ duyệt hình để cập nhật báo cáo.
  - ✅ 9.4ai Hoàn thành bản nháp ERD và danh mục trường của bốn cơ sở dữ liệu. Chờ duyệt trước khi cập nhật báo cáo.
  - ✅ 9.4aj Chèn ảnh ERD đã duyệt vào mục 1.5 Kiến trúc tổng thể và kiểm tra lại mục lục, PDF.
  - ✅ 9.4ak Bổ sung ảnh Figma minh chứng tìm kiếm và chi tiết sản phẩm vào Chương 3 của báo cáo.
  - ✅ 9.4al Thêm mục "Liên kết dự án" (link Figma, GitHub) ở cuối báo cáo tiến độ Google Docs; quyền công khai do người dùng tự bật.
  - ✅ 9.4am Thay link Figma ở mục "Liên kết dự án" bằng link share người dùng gửi (node 10-328).
  - ✅ 9.4an Rà văn phong báo cáo tiến độ: thống nhất thuật ngữ (nhóm 2) và sửa câu văn, trình bày (nhóm 3) trên Google Doc.
  - ✅ 9.4ao Viết lại mục 10.4 Công việc còn lại: hoàn thành các phần đang hoàn thiện và làm thêm các chức năng chưa triển khai (theo 10.2).
- 🔄 9.6 Thanh toán online thử nghiệm qua **VNPay Sandbox + MoMo Test** (không thu tiền thật; giữ COD). Chốt 2026-12-13: 1 giao dịch `Payment` gom mọi đơn của 1 lần checkout (nhiều shop), số tiền = Σ total; đơn online chưa trả → seller chưa xác nhận được; quá 15 phút chưa trả → tự huỷ + hoàn kho.
  - ✅ a. Rà soát checkout/Order/Gateway/trạng thái thanh toán, chốt thiết kế (ở trên), chia task.
  - ✅ b. Order: `PaymentMethod` VNPAY/MOMO, bảng `Payment` (orders, amount, status, mã giao dịch cổng, raw), migration.
  - ✅ c. `POST /orders` nhận `paymentMethod`; `POST /payments` { orderIds, method } tạo giao dịch + trả `payUrl` (dùng cả cho thanh toán lại / đổi cổng).
  - ✅ d. VNPay: URL ký HMAC-SHA512, Return URL, IPN, querydr (code + unit test; chưa chạy sandbox thật vì chờ TmnCode/HashSecret).
  - ✅ e. MoMo: `create` ký HMAC-SHA256, redirect, IPN, query trạng thái.
  - ✅ f. Xử lý kết quả idempotent (sai chữ ký/số tiền từ chối, callback lặp bỏ qua, thành công → PAID + event realtime, thất bại → cho trả lại); worker huỷ đơn chưa trả sau 15 phút.
  - ✅ g. Gateway proxy `/payments`; env `VNPAY_*`, `MOMO_*` (`.env.example`, compose), không commit secret. VNPay cần người dùng tự đăng ký sandbox lấy `vnp_TmnCode` + `vnp_HashSecret`; MoMo dùng key test công khai.
  - ✅ h. Web: checkout chọn COD/VNPay/MoMo, `/checkout/payment-result`, nút Thanh toán lại ở chi tiết đơn, badge phương thức.
  - 🔄 i. Test (2026-12-13: unit 46/46, newman order 76/76 + 110 assertion, MoMo sandbox tạo payUrl thật + web chọn MoMo → cổng MoMo → trang kết quả huỷ / thanh toán lại / thành công (redirect ký giả lập), tự huỷ quá hạn PASS; còn: thanh toán thẻ test thật trên trang MoMo, VNPay chờ TmnCode/HashSecret, IPN thật trên VM): unit test chữ ký + xử lý kết quả, newman, sandbox thật trên web, COD vẫn chạy; cập nhật context + PROGRESS. IPN thật cần HTTPS public (thử trên VM Azure); local: trang kết quả kiểm chữ ký / query trạng thái.

  - ✅ 9.6j Rà cấu hình sandbox và chạy lại unit test, smoke test và Postman Order cho thanh toán/COD local. Các bước sandbox và IPN còn lại theo 9.6i.

### Phase 10 – Các luồng Figma mở rộng 🔄

> Rà soát qua `figma-ui-mcp` ngày 2026-11-25. Phase 7 chỉ hoàn tất bộ MVP ban đầu. Các frame dưới đây đã có trên Figma nhưng chưa có luồng hoàn chỉnh trong code; mỗi task gồm schema/migration, API/ủy quyền, UI buyer/seller liên quan và test nghiệp vụ. Các frame mới chủ yếu là desktop 1440; cần thiết kế/duyệt responsive trước khi code mobile/tablet. ID frame giúp tra đúng màn trong Figma.

- ✅ 10.1 Sổ địa chỉ người mua: CRUD nhiều địa chỉ, địa chỉ mặc định, chọn/tạo/sửa tại checkout, lưu snapshot người nhận + số điện thoại + địa chỉ vào từng đơn; trạng thái chưa có địa chỉ phải chặn đặt hàng. Figma `69:5152`, `69:5181`, `69:5374`, `69:5600`, `69:5824`. Form có nút lấy vị trí trình duyệt: xin quyền GPS, cho sửa dữ liệu sau tự điền. Đã thêm Address CRUD, màn sổ địa chỉ/checkout và snapshot địa chỉ vào Order.
- ✅ 10.2 Vận chuyển và thanh toán: phí ship/tổng theo từng seller, điều kiện miễn phí ship, phương thức COD và trạng thái thanh toán; lưu phí/giá cuối lúc đặt; seller nhập đơn vị vận chuyển, mã vận đơn, ngày dự kiến khi bắt đầu giao; buyer/seller xem tracking + lịch sử trạng thái. Figma `71:6071`, `71:6270`, `71:6517`, `71:6693`, `71:6802`. VNPay trên thiết kế ghi **“Sắp có”**: chỉ triển khai thanh toán online khi chốt thêm phạm vi, chưa coi là luồng đang dùng.
- ✅ 10.3 Chọn một phần giỏ và Mua ngay thực sự: tick từng item/shop, checkout chỉ item được chọn, giữ item còn lại; Mua ngay chuyển thẳng checkout với sản phẩm/phân loại/số lượng đang chọn và giữ nguyên giỏ; xử lý đồng thời tồn kho/giá và huỷ checkout. Figma `71:7030`, `71:7766`, `75:14194`, `75:17448`. Mở rộng task 4.9.
- ✅ 10.4 Ảnh sản phẩm, gallery và biến thể/SKU: `ProductImage`/`ProductVariant`, upload tối đa 9 ảnh (JPG/PNG/WebP ≤ 5MB), ảnh bìa/sắp xếp; tối đa 2 nhóm phân loại × 10 lựa chọn, giá/tồn kho/SKU theo biến thể; chọn biến thể ở detail/cart/checkout, reserve stock theo SKU và snapshot phân loại trong OrderItem. Form seller nhận ảnh file hoặc URL. Figma `71:7254`, `75:14420`, seller `71:8873`. Mở rộng 3.10; ảnh upload đã kiểm thử qua import 9.16, chọn biến thể trên Chrome ở 9.10. Còn hardening upload ở 9.13f.
- ✅ 10.5 Voucher shop/MarketHub: seller CRUD voucher, thời gian/đơn tối thiểu/hạn lượt/mỗi buyer 1 lần/giảm tiền hoặc %, voucher phí ship; buyer chọn/bỏ voucher theo đơn seller, tính và lưu discount snapshot an toàn khi checkout đồng thời; hiển thị lỗi hết hạn/không đủ điều kiện. Figma `71:7766`, `71:7988`, `75:18626`, seller `71:9249`, `71:9466`.
- ✅ 10.6 Đánh giá sản phẩm: `Review` model/API/UI; buyer đánh giá từng OrderItem đã giao tối đa 1 lần, sao/nội dung/tối đa 5 ảnh, ẩn tên tùy chọn; seller phản hồi, product detail hiển thị điểm trung bình, phân bố sao, lọc và phân trang. Đã tạo đánh giá và kiểm tra hiển thị trên Chrome (9.10). Figma `71:7254`, `71:8255`, `71:8352`, `75:17333`.
- ✅ 10.7 Trả hàng/hoàn tiền: buyer gửi yêu cầu trong 7 ngày sau giao (item + số lượng, lý do, mô tả, tối đa 5 ảnh, tài khoản nhận hoàn); seller chấp nhận/từ chối có lý do trong 48 giờ, quá hạn tự chấp nhận; theo dõi gửi hàng về, nhận hàng, đánh dấu hoàn tiền, lưu lịch sử và thông báo. `ReturnRequest`/API/UI đã có, luồng buyer ↔ seller kiểm thử trên Chrome ở 9.10. Hoàn tiền hiện ghi nhận trạng thái COD; chưa tích hợp chuyển tiền thật. Figma `71:8628`, `71:8821`, `75:16267`–`75:17045`, `75:19698`, seller `71:9789`, `71:10062`.
- ✅ 10.8 Wishlist và theo dõi shop: thích/bỏ thích sản phẩm, danh sách rỗng, follow/unfollow shop, danh sách shop theo dõi; hiển thị trạng thái trên product/shop, hỗ trợ người dùng đã đăng nhập. Figma `71:11020`, `71:11502`, `71:11719`, `71:12092`, `75:17645`, `75:17878`. Chưa có model/API/UI.
  - ✅ a. product-service: model `Wishlist` + migration, API `GET /wishlist`, `GET /wishlist/ids`, `PUT|DELETE /wishlist/:productId`
  - ✅ b. Gateway proxy `wishlist{/*path}` → product-service
  - ✅ c. auth-service: model `ShopFollow` + migration, API `GET /auth/follows`, `GET /auth/follows/:sellerId` ({ following, followers }), `PUT|DELETE /auth/follows/:sellerId` (chỉ SELLER, không tự theo dõi; trả `{ following, followers }`), `GET /auth/users/:id` thêm `followers`
  - ✅ d. Web: nút ♥ (product card, chi tiết), nút Theo dõi + số người theo dõi (`/shop/[sellerId]`), chưa đăng nhập → login `?next=`
  - ✅ e. Web: `/account/wishlist`, `/account/following` (trạng thái rỗng), link user-menu, đối chiếu Figma
  - ✅ f. Test: unit (product 8/8, auth 7/7, gateway 3/3), build 4 app, lint; newman product 41/45 qua compose (4 lỗi `/internal` :3002 đúng thiết kế, 10.8 15/15 PASS); test tay Chrome: ♥ thẻ/chi tiết, trang yêu thích + rỗng, Theo dõi + số follower, `/account/following`, user-menu
  - ✅ h. 🐞 Fix (phát sinh khi test tay): bấm ♥ lúc chưa đăng nhập → sau login ♥ vẫn đỏ giả (state lạc quan không hoàn khi Server Action redirect) → `like-button` hoàn state + tải lại danh sách; `follow-button` không đọc `result` undefined khi redirect
  - ✅ g. Cập nhật PROGRESS + AGENT_CONTEXT
- ✅ 10.9 Chat buyer ↔ seller: hội thoại gắn shop/sản phẩm, danh sách và tìm kiếm, tin nhắn chữ/ảnh, số chưa đọc, trạng thái gửi/lỗi/mất kết nối, cập nhật realtime; UI buyer + seller. Figma `71:12416`, `75:15560`, `75:15716`, `75:15877`, `75:18057`, `75:19122`, seller `71:12603`. Realtime hiện đẩy sự kiện đơn hàng và trả hàng, chưa lưu tin nhắn.
  - ✅ a. Backend: realtime-service + Prisma (`chat_db`, `Conversation`, `Message`), API `/chat/*` (mở/tìm hội thoại, tin nhắn chữ/ảnh, đã đọc, số chưa đọc), RabbitMQ exchange `chat` → socket `chat.message`/`chat.read`, Gateway proxy, compose `realtime-migrate`, unit + Postman
  - ✅ b. Web buyer: nút Chat ở chi tiết sp + trang shop, `/chat` (danh sách, tìm, khung chat, gửi chữ/ảnh, đang gửi/lỗi/gửi lại/mất kết nối), số chưa đọc Header, realtime
  - ✅ d. Web: Chat widget nổi ở chi tiết sản phẩm (Figma `75:19122`, nút nổi "Chat (N)"), test Chrome
  - ✅ c. Web seller `/seller/chat` (dùng chung component), test Chrome 2 tài khoản, cập nhật PROGRESS + AGENT_CONTEXT
- ✅ 10.10 Khám phá sản phẩm: lưu 20 sản phẩm xem gần đây (khách chưa đăng nhập lưu tại trình duyệt, có xoá lịch sử); gợi ý “Dành cho bạn”/bán chạy/giảm giá/sản phẩm tương tự/mua kèm dựa dữ liệu có thật, định nghĩa quy tắc xếp hạng + fallback. Figma `71:10330`, `71:11020`, `71:12876`. Homepage hiện chỉ hiện sản phẩm mới và cùng danh mục. Xong: xem gần đây (server + cookie khách, gộp khi đăng nhập), Dành cho bạn / Bán chạy, Có thể bạn cũng thích, Thường được mua kèm; tab Giảm giá tách sang 10.20.
- ✅ 10.20 Giá gốc / giảm giá sản phẩm: thêm `originalPrice` (Product + variant), form seller, ProductCard giá gạch + % giảm, tab "Giảm giá" ở Gợi ý cho bạn (sort theo % giảm).
- ✅ 10.11 Tìm kiếm/lọc/sắp xếp nâng cao: sort liên quan/bán chạy/đánh giá, lọc khoảng giá và số sao, URL giữ filter khi phân trang, trạng thái không có kết quả sau lọc; backend query/index phù hợp. Figma `71:11719`, `71:13208`, `75:14875`, `75:18230`. Sort áp dụng cả trang shop `/shop/[sellerId]` (frame “Seller Storefront — Follow · Chat · Sort”, G-n). Đã có Mới nhất/Giá tăng/Giá giảm trên `/search` và `GET /products` (7.13); chưa có các sort/filter nâng cao hoặc sort trang shop.
  - ✅ b. Product: `soldCount`, `ratingSum`, `ratingCount`, `ratingAvg` + index, bảng `ProcessedEvent` (migration `product_stats`)
  - ✅ c. Order outbox thêm event `review.created`; Product consumer queue durable `product.stats` (bind `order.status_changed`, `review.created`, ack thủ công): DELIVERED → cộng `soldCount`, review → cộng điểm; idempotent theo `eventId`
  - ✅ d. `GET /products`: sort `relevance|best_selling|rating`, lọc `minPrice|maxPrice|minRating`; key cache theo query mới
  - ✅ e. Đồng bộ dữ liệu cũ: Order `GET /internal/product-stats`, Product `POST /internal/products/stats/resync`
  - ✅ f. Web: bộ lọc + sort `/search`, sort `/shop/[sellerId]`, URL giữ filter khi phân trang, empty state sau lọc
  - ✅ g. Test (unit, newman, build Terminal, Chrome) + cập nhật PROGRESS / AGENT_CONTEXT
- ✅ 10.12 Giỏ khách chưa đăng nhập: lưu ở trình duyệt, cho thêm/sửa/xoá trước đăng nhập; sau login gộp vào giỏ tài khoản, xử lý item vượt tồn kho/đã xoá, báo kết quả và không làm mất dữ liệu. Figma `71:12876`, `71:13199`, `75:18900`. Code hiện buộc đăng nhập trước thao tác giỏ.
- 🔄 10.13 Mua lại và hoá đơn: từ đơn đã giao thêm lại item còn bán vào giỏ với giá/tồn kho hiện tại; trang hoá đơn A4 snapshot theo đơn, tải PDF/in, bao gồm seller/buyer, phân loại, phí ship, giảm giá và tổng. Figma `71:13851`, `71:13938`, `75:16047`, `75:16141`. Chưa có route/API/UI; cần xác định tính pháp lý của tên “hoá đơn” trước khi phát hành cho người dùng thật.
  - ✅ a. Order API `POST /orders/:id/reorder` (buyer, đơn DELIVERED/CANCELLED): giá + tồn kho hiện tại, bỏ qua sp xoá/hết, kẹp SL, thêm vào giỏ → `{ added, skipped }`
  - ✅ b. Hoá đơn dùng `GET /orders/:id` (snapshot sẵn), không thêm API
  - ✅ c. Web nút "Mua lại" (chi tiết đơn + OrderCard) → `/cart` + báo item bị bỏ qua, xử lý redirect login
  - ✅ d. Web `/orders/[id]/invoice` A4 + `@media print`, nút In / Lưu PDF (`window.print()`), ghi "Không phải hoá đơn GTGT"; buyer/seller/ADMIN
  - 🔄 e. Test: ✅ unit order 36/36 (thêm 2 test reorder), build order + web, lint không thêm warning, Postman order thêm 41a–41f; newman order 61/61 (86 assertion) PASS; test tay Chrome: mua lại DELIVERED (1 thêm, 1 "Hết hàng"), CANCELLED (→ `/cart`, cộng dồn SL), hoá đơn hiển thị đủ ✅; 2026-12-13 kiểm lại fix ♥ PASS; nút In / Lưu PDF nhận click nhưng Playwright bị chặn khi Chrome mở print UI, chưa xác nhận hộp thoại/lưu PDF
  - ✅ f. Docs: PROGRESS, AGENT_CONTEXT, HANDOFF
  - ✅ g. Fix ♥ 10.8 lần 2 (phát sinh): `like-button.tsx` dùng `useOptimistic`, chỉ ghi danh sách chung khi API thành công, reset `loadedFor` lúc bấm; typecheck PASS. Web build và container tạo lại 2026-12-13; Chrome: đăng xuất → ♥ → login → nút vẫn "Yêu thích" (chưa thích), PASS
- ⏸️ 10.14 Thiết kế/QA responsive các luồng 10.1–10.13: Figma mới chủ yếu desktop; bổ sung màn mobile 375/tablet 768, trạng thái rỗng/lỗi, buyer + seller, thiết kế thêm màn seller phản hồi đánh giá (10.6, Figma chưa có); duyệt thiết kế rồi kiểm tra luồng end-to-end ở 375/768/1440. Không đánh dấu Phase 7 responsive cũ là thiếu vì bộ màn MVP đã xong.
  - ✅ a. Chia task, đánh dấu tiến độ (chốt 2026-12-13: QA + sửa trên code, Figma chỉ vẽ thêm màn seller phản hồi đánh giá; code là chuẩn cho responsive)
  - ✅ b. QA 375 / 768 / 1440 (Chrome headless + CDP giả lập đúng chiều rộng, vì cửa sổ Chrome tối thiểu 500px và web chặn iframe): 17 màn buyer + 12 màn seller + 4 modal, không màn nào tràn ngang. Lỗi giao diện:
    1. Chi tiết đơn buyer (375 + 768): đơn không còn PENDING vẫn hiện nút "Huỷ đơn" mờ + ghi chú; hàng nút chật, "Trả hàng / Hoàn tiền" xuống 2 dòng, 768 xếp lệch
    2. Form sp seller (375): bảng phân loại cắt cột Giá gốc, SKU/Kho phải cuộn ngang
    3. Hoá đơn (375): cột tên sp quá hẹp (1–2 chữ / dòng)
    4. `/seller/products` (375): 15 chip danh mục xuống dòng chiếm gần 1 màn
    5. Seller Nav (375): 3/6 mục hiện, không có dấu hiệu cuộn ngang
    6. Trang chủ (375): tiêu đề "Đã xem gần đây" + Xoá lịch sử + Xem tất cả chật, xuống dòng
    7. Nhỏ: checkout nút "+ Thêm địa chỉ mới" 2 dòng; `/account` nút 2 cột xuống dòng; form trả hàng cắt tên sp ngắn; bảng seller products 768 cột tên hẹp
  - ⬜ c. Sửa lỗi tìm được (chỉ web)
  - ⬜ d. Figma: màn seller phản hồi đánh giá `/seller/reviews` (desktop + mobile), ghi FIGMA_UI.md
  - ⬜ e. Test lại 3 kích thước, cập nhật PROGRESS + context
- ✅ 10.15 Sắp xếp frame Figma theo chức năng (chỉ đổi vị trí, giữ frame không dùng ở cột riêng); ghi cách chia vào `FIGMA_UI.md` mục Bố cục Figma
- ✅ 10.16 Sửa lỗi nút lấy vị trí ở sổ địa chỉ và checkout: cho phép `localhost:3005` dùng vị trí trong Chrome, phân biệt lỗi quyền/GPS/hết giờ/dịch vụ địa chỉ, đặt thời gian chờ 10 giây; build và recreate web Docker. Chrome thật GPS thành công, Nominatim HTTP 200 có địa chỉ; Playwright xác nhận thông báo lỗi dịch vụ. Chưa bấm nút sau đăng nhập trên Chrome thật vì Chrome hiện cảnh báo mật khẩu test.
- ✅ 10.17 Lấy địa chỉ từ vị trí ổn định: GPS đã có tọa độ nhưng Nominatim không phân giải DNS nên form không điền địa chỉ; thêm BigDataCloud làm nguồn dự phòng ở trình duyệt sau khi người dùng cho phép, chỉ điền các cấp xác định được và yêu cầu bổ sung địa chỉ còn thiếu. Build web và kiểm thử trên trình duyệt PASS.
- ✅ 10.18 Tự điền Quận/Huyện và Địa chỉ cụ thể khi lấy vị trí: dùng địa giới cũ nếu BigDataCloud trả về và tên đường gần GPS từ Photon; bổ sung trường Nominatim còn thiếu, không suy đoán số nhà. Kiểm thử web đã điền cả 4 ô địa chỉ, vẫn yêu cầu người dùng xác nhận trước khi lưu.
- ✅ 10.19 Sửa ♥ không bấm được (phát sinh): container gateway/auth/product/order build trước code 10.8 → `/wishlist` 404; build lại image backend + migrate, nút ♥ báo lỗi khi API lỗi thay vì im lặng

---

## 3. Vấn đề còn treo
- Lint còn 3 warning (không chặn CI): `no-misused-spread` ở `auth.service.ts:27`, `product.service.ts:50` (spread DTO class, dữ liệu vẫn đúng); `realtime-flow.mjs:15` gửi `body` với GET (body undefined)
- `apps/web` chưa có lint (7.8)
- Figma: gói Starter tối đa 3 page; vẽ bằng figma-ui-mcp (plugin bridge 2.5.30, không tính lượt MCP chính thức; Figma MCP chính thức gói Starter đã hết lượt)
- Realtime: event phát lúc client mất kết nối / realtime-service tắt thì mất (queue exclusive) → frontend reconnect nên gọi lại API lấy đơn; chạy nhiều instance realtime vẫn đúng (mỗi instance nhận đủ event)
- Outbox: Realtime vẫn `noAck` + queue exclusive (thông báo tạm thời). Dependency mới có log (`dependency=`), chưa có metrics/dashboard.

- Forgot password chưa gửi email thật (đang log link `FRONTEND_URL/reset-password?token=...` ra console)
- `JWT_SECRET` còn giá trị mẫu
- `INTERNAL_API_KEY` đang là giá trị mẫu → đổi trước khi deploy (compose đã không public 3002)
- Postman product: 4 request `/internal` gọi thẳng :3002 → fail khi chạy bằng compose (đúng thiết kế, order collection đã cover reserve/release)
- Image migrate ~2.1GB (chứa full deps của stage build); máy 8GB build song song dễ đầy đĩa → build lần lượt
- Cache: Redis chết lúc ghi → không tăng được version → sau khi Redis sống lại có thể trả dữ liệu cũ tối đa 60s (TTL)
- Gợi ý (10.10) xếp theo quy tắc đơn giản (danh mục + bán chạy/đánh giá), chưa cá nhân hoá theo trọng số; mua kèm tính theo người mua chung (SQL trực tiếp, chưa cache) — dữ liệu lớn cần bảng tổng hợp
- Giá gốc (10.20) do seller tự nhập, chưa có lịch khuyến mãi (thời gian bắt đầu/kết thúc) hay kiểm tra giá gốc có thật; đơn hàng chỉ snapshot giá bán
- Search sản phẩm dùng ILIKE `%...%`, index `name` (btree) không có tác dụng → cân nhắc pg_trgm khi load test (9.2)

---

## 4. Nhật ký (mới nhất ở trên)

<<<<<<< HEAD
### 2026-12-22 (9.49 — domain tuandev.me)
- Thêm `tuandev.me` vào Cloudflare (Free), tạo A `markethub`, `api.markethub` → VM Azure (DNS only để Caddy tự lấy cert), Namecheap đổi sang Custom DNS Cloudflare; registry `.me` cập nhật sau ~15 phút. Trên VM: sao lưu `.env` (`.env.bak-sslip-*`), thay sslip.io → `markethub.tuandev.me`, build web từ worktree `08cf1ac` (`--env-file` chính + worktree), `up -d`. Kiểm tra: web 200, `/products` 200, CORS đúng origin, `/socket.io` 200, nút Google trỏ `api.markethub.tuandev.me`; sslip.io cũ ngừng. Còn: thêm redirect URI Google `https://api.markethub.tuandev.me/auth/google/callback` trên Google Console, IPN VNPay/MoMo đổi domain, test tay 9.3j; checkout chính trên VM vẫn `50ba44f` (chạy từ worktree).
- Google login lỗi `?error=google`: `.env` VM để trống `GOOGLE_CLIENT_ID/SECRET` → chép từ `infrastructure/.env` local (sao lưu `.env.bak-google-*`), tạo lại auth-service (không build); `/auth/google` 302 sang Google với redirect URI domain mới. VNPay: key đã nạp, IPN `/payments/vnpay/ipn` truy cập được (97 khi thiếu chữ ký); IPN URL khai lúc đăng ký sandbox, thanh toán thử thẻ NCB 389.000₫ → Payment PAID qua Return URL, không có request IPN từ VNPay.

### 2026-12-22 (9.48i — Chat Trợ lý Market)
- Thêm chat AI riêng `/chat/ai` cho tài khoản đăng nhập; Realtime Service lưu hội thoại/tin vào `chat_db`, giới hạn 10 câu hỏi/5 phút, phân loại câu hỏi, tìm Product API trước khi Hermes tư vấn về sản phẩm. Hermes được gọi qua API OpenAI-compatible và dùng fallback đã cấu hình trong Hermes. Gateway tăng timeout riêng cho POST chat AI; compose có biến `HERMES_API_URL`, `HERMES_API_KEY`, `HERMES_MODEL`.
- Kiểm tra cú pháp TypeScript mới, `git diff --check`, Docker Compose config đều qua. Web typecheck vẫn báo lỗi có sẵn ở chat cũ/checkout/shared; không báo lỗi ở file chat AI mới. Chưa kiểm thử end-to-end vì chưa có URL/khóa/đường mạng Hermes cho Market và backend dependencies không được cài trong workspace hiện tại.

### 2026-12-22 (9.48h — checklist fallback Hermes)
- Đã xác nhận repo chỉ ghi cấu hình Hermes trên VPS OCI (Gemini `gemini-2.5-flash`, API :8642), chưa có code fallback trong repo. Soạn checklist lệnh terminal cho trạng thái container, API, cấu hình model dự phòng và kết nối n8n. Chưa kiểm tra trực tiếp VPS: không có SSH host OCI trong repo; sandbox từ chối đọc `~/.ssh`.
=======
### 2026-12-22 (9.62 — thứ tự fallback Hermes)
- Đã sao lưu `/opt/data/config.yaml` và đảo hai mục fallback trong terminal Coolify. `hermes fallback list` xác nhận OpenRouter trước Gemini, model chính là `gpt-6.1-sol`.

### 2026-12-22 (9.61 — fallback Hermes Agent)
- Đối chiếu tài liệu chính thức về fallback khi gặp HTTP 429 và cách kiểm tra bằng `hermes fallback list` trong container. Chưa xác minh cấu hình thực tế trên VPS.

### 2026-12-22 (9.60 — nến đang chạy, bỏ cuối tuần)
- Người dùng báo hình 1D sai: XAUUSDT Futures giao dịch cả T7/CN (XAU giao ngay nghỉ) và nến 1D Binance đóng 07:00 VN nên chạy giờ khác bị trễ 1 ngày. Sửa: `Code in JavaScript` thêm `limit` (1h 80, 4h 60, 1d 50), Binance dùng `limit`; `Code in JavaScript1` lấy nến mở trước giờ chốt (nến cuối đang chạy, close = giá lúc chốt), bỏ nến mở trong khoảng T6 22:00 → CN 22:00 UTC, xuất `nenRaw`, `nenCuoiDangChay`; `Cấu hình biểu đồ` dùng `nenRaw` (tiêu đề ghi "bỏ cuối tuần - nến cuối đang chạy"); prompt ghi rõ nến cuối đang chạy, dòng Giá dùng % nến hiện tại (trước đó % cả 30 phiên, 1D −12,55% dễ hiểu nhầm). Kiểm tra: 24/30/30 nến, không còn nến cuối tuần, 3 hình đúng; gửi mail thật SMTP 250 OK; Publish, REST `active: true`. Hình bỏ khoảng trống cuối tuần (nến liền nhau như TradingView).

### 2026-12-22 (9.59 — hình nến trong mail)
- Thêm 3 node sau `Ghép bản tin`: `Cấu hình biểu đồ` (Code: lấy lại nến Binance đã đóng trước giờ chốt của từng khung, dựng URL `quickchart.io/chart?v=3` candlestick, trục giờ +7h), `Vẽ biểu đồ` (HTTP GET → file PNG, lỗi vẫn chạy tiếp), `Gộp ảnh` (Code: gom 3 PNG thành binary `chart_1h/4h/1d`, mail HTML = nội dung Hermes + link rút gọn + 3 ảnh). `Send a message` đổi định dạng `both` (text + HTML), đính kèm theo `$json.attachments`. QuickChart cần Chart.js v3 (v2 báo lỗi). Chạy thử: 3 ảnh ~50 KB, xem hình 4h/1D đúng; gửi mail thật 227 KB, SMTP 250 OK; Publish, REST `active: true`, version mới. Ảnh trong thân mail tải từ quickchart.io khi mở mail; file đính kèm vẫn còn nếu QuickChart lỗi.

### 2026-12-22 (9.58 — lịch ForexFactory + Publish)
- Thêm node `ForexFactory Calendar` (`nfs.faireconomy.media/ff_calendar_thisweek.json`, không key, Execute Once, lỗi vẫn chạy tiếp) giữa Code in JavaScript1 và RSS Read. Code in JavaScript2 lọc tin USD High trong 24h sau giờ chốt (giờ VN, dự báo, kỳ trước; file không có số thực tế), prompt rút gọn: NHẬN ĐỊNH / Giá / Hỗ trợ-Kháng cự / Vô hiệu / tối đa 3 tin. Node `Ghép bản tin` sau Hermes: nội dung rỗng hoặc chứa 429/rate limit/quota → báo lỗi, không gửi mail; nối thêm mục lịch kinh tế vào cuối mail. Thử bộ lọc với mốc 07:00 23/12 → Core PCE + Final GDP 20:30. Chạy cả luồng: Hermes trả bản tin ~1.450 ký tự, SMTP 250 OK. Publish, REST xác nhận `active: true`.

### 2026-12-22 (9.57 — nến XAUUSDT 3 khung)
- Binance spot không có XAU; Futures có `XAUUSDT` (chênh XAU giao ngay ~0,15%, PAXG ~0,6%). Thay node `Binance PAXG 1h` bằng `Binance XAUUSDT` (`fapi.binance.com/fapi/v1/klines`, không key): Code in JavaScript ra 3 item (1h/24, 4h/30, 1d/30) → 3 lần gọi; Gold API đặt Execute Once; Code in JavaScript1 lọc nến đóng trước giờ chốt, mỗi khung có % nến cuối, % cả khung, cao/thấp, danh sách OHLC; prompt yêu cầu phân tích từng khung và độ đồng thuận. Lưu, xác nhận qua REST. Chạy thử đến Code in JavaScript2 PASS từ VPS (fapi không bị chặn): đủ 24/30/30 nến, 8 tin, prompt ~9.000 ký tự. Chưa gọi Hermes (đang 429), chưa gửi mail.

### 2026-12-22 (9.56 — biến động giá trước giờ chốt)
- Giờ chốt = `timestamp` của Schedule Trigger (chạy tay dùng giờ hiện tại). Thêm node `Binance PAXG 1h` (`data-api.binance.vision` klines, `endTime` = giờ chốt, không cần key), Code in JavaScript1 chỉ dùng nến đã đóng trước giờ chốt, tính % thay đổi 1h/4h/24h, cao/thấp 24h; Code in JavaScript2 lọc RSS trong 24h trước giờ chốt, prompt ghi giờ chốt; tiêu đề mail dùng giờ chốt thay "05:00". Lịch hiện 07:00. Đã lưu. Chạy thử đến Code in JavaScript2 PASS (chốt 01:44, nến cuối 01:00, 24h −0,78%, 8 tin). Hermes trả 200 nhưng nội dung là lỗi 429 hết lượt subscription ChatGPT/Codex (reset ~21:09) → nếu lịch chạy lúc đó, mail sẽ chứa thông báo lỗi; chưa gửi mail.

### 2026-12-22 (9.55 — sửa workflow giá vàng)
- Hai node HTTP (Gold API, Hermes) chuyển sang Header Auth credential, bỏ header đọc `$env`; đã lưu, tải lại xác nhận không còn `$env`. Workflow đã có node Gmail gửi bản tin. Chờ người dùng tạo 3 credential (Gold API, Hermes, Gmail OAuth2) rồi chạy thử.
- n8n và Coolify không có `GOLD_API_KEY`; người dùng chọn bỏ key: node Gold API đổi sang `/price/XAU` (không auth, chỉ giá giao ngay, không OHLC), sửa Code in JavaScript1 và prompt Code in JavaScript2 tương ứng. Lưu, tải lại xác nhận; chạy thử đến Code in JavaScript2 PASS (giá XAU 3.614,48, RSS 40 tin). Còn credential Hermes và Gmail.
- Người dùng nhập lại credential Hermes API; chạy thử HTTP Request1 PASS: Hermes trả bản tin tiếng Việt (giá spot, 3 khung, tin RSS, kịch bản, rủi ro, URL nguồn). Còn credential Gmail và chạy gửi thật.
- n8n tự host không có nút đăng nhập Google sẵn cho Gmail OAuth2 (cần tự tạo Client ID/Secret); người dùng chọn SMTP: node "Send a message" đổi sang Send Email v2.1 (from/to Gmail, giữ tiêu đề + nội dung Hermes), đã lưu; credential SMTP điền sẵn User + `smtp.gmail.com:465` SSL, chờ người dùng dán Gmail App Password.
- Người dùng dán App Password, chạy thử node gửi mail: SMTP `250 OK`, accepted Gmail, rejected rỗng. Lưu workflow, xác nhận credential SMTP gắn đúng, Schedule Trigger 05:00 hằng ngày. Workflow chưa Publish nên lịch chưa tự chạy.

### 2026-12-22 (9.54 — kiểm tra workflow giá vàng)
- Hai execution gần nhất lỗi `access to env vars denied` trong HTTP Request lấy OHLC, header lấy khóa qua biểu thức biến môi trường. Sơ đồ hiện gọi Hermes rồi gửi Telegram; chưa có Gmail hoặc Send Email. Chỉ kiểm tra lịch sử và cấu hình.

### 2026-12-22 (9.53 — n8n Assistant qua Hermes)
- Gắn container Hermes vào mạng stack n8n với alias `hermes-agent`, dùng Base URL `http://hermes-agent:8642/v1`, model `hermes-agent` và khóa API Server riêng. n8n lưu model và trả lời câu hỏi về Schedule Trigger bằng tiếng Việt. Kết nối mạng được gắn vào container đang chạy; cần kiểm tra lại nếu Coolify tạo lại container Hermes.

### 2026-12-22 (9.52 — n8n Assistant Sandbox)
- Với phê duyệt của người dùng, tạo stack riêng dùng image Sandbox 1.8.1 tương ứng n8n 2.47.7. API Sandbox chỉ nối mạng Docker nội bộ, runner đăng ký thành công và n8n kiểm tra kết nối qua. Sửa restart policy của job chứng chỉ để job thoát một lần. Bật Assistant, bỏ qua web search. Câu hỏi thử không chạy workflow; model OpenRouter DeepSeek đang chọn trả HTTP 402 do max_tokens vượt credit.

### 2026-12-21 (9.50 — tìm thông tin đăng nhập Coolify)
- Tài liệu xác nhận tài khoản quản trị đã được tạo. Trang đăng nhập không điền sẵn email và không thấy mục Coolify trong các hồ sơ Chrome đọc được. Một số hồ sơ đang khóa; người dùng có thể kiểm tra từ Password Manager.
>>>>>>> df91558f035447b58c4ddb569ef351494070563e

### 2026-12-21 (9.48 — VPS OCI: Coolify, Hermes, n8n)
- Tạo lại máy OCI với SSH key mới, cài Coolify. Deploy Hermes Agent dùng Gemini (NVIDIA không gửi OTP), chat thành công. Deploy n8n Postgres + Worker, chuyển domain sang HTTPS, tạo tài khoản. Bật API Server Hermes cổng 8642 và nối Hermes vào mạng Coolify; nối n8n vào mạng này gây lỗi Redis `NOAUTH` nên đã trả về stack network. Kiểm tra gold-api.com trả JSON giá XAU. Việc mở domain công khai cho API Hermes đã dừng, chuyển sang phương án Cloudflare Tunnel + Access. Chờ tên miền trên Cloudflare để làm 9.48f–g.
- Codex CLI: `codex login --device-auth` lỗi vì tài khoản ChatGPT chưa bật device code trong Security Settings.

### 2026-12-20 (9.47 — tạm dừng Azure)
- Dừng `markethub-vm` trong Azure Portal và xác nhận Stopped (deallocated). Lượt tới bật VM và tạo giao dịch VNPay Sandbox mới để thử thanh toán và IPN.

### 2026-12-20 (9.46 — VNPay Sandbox trên Azure)
- Nạp hai biến Sandbox vào cấu hình VPS và tạo lại riêng Order Service. Tạo đơn và giao dịch VNPay qua Gateway công khai đều trả 201, giao dịch PENDING, Return URL trỏ về web Azure qua HTTPS. Đã mở cổng VNPay bằng Playwright; chờ người dùng xác nhận để đối chiếu trạng thái và IPN.

### 2026-12-20 (9.45 — triển khai thanh toán trên Azure)
- Sao lưu PostgreSQL trên VPS, tạo chat_db, chạy migration Auth/Product/Order/Realtime và chuyển stack sang image từ commit `08cf1ac`. Nạp ba biến MoMo Sandbox và xác nhận URL web/API HTTPS. Web, API sản phẩm trả 200; tạo đơn MoMo trả 201. Tạo giao dịch qua API trả 503 vì phía MoMo trả HTML 403. Thử yêu cầu tương đương cùng merchant Sandbox và URL callback: máy local trả 200 JSON với resultCode 0, VPS trả 403 HTML. Chưa có giao dịch Azure để xác nhận thanh toán hoặc IPN.

### 2026-12-20 (9.44 — build Docker trên Azure)
- Build qua SSH tuần tự 6 image ứng dụng và 4 image migration trong worktree riêng của commit `08cf1ac`. Lệnh báo BUILD_ALL_OK. Các container hiện tại chưa chuyển sang image mới; còn chuẩn bị chat_db, migration và cấu hình MoMo theo 9.43.

### 2026-12-20 (9.43 — khởi động Azure cho kiểm thử MoMo)
- Azure xác nhận VM đang chạy với IP 52.175.126.50. Docker tự khởi động lại stack sau khi VM lên; web và API công khai trả 200. Checkout trên VM ở commit `50ba44f`, cũ hơn commit có thanh toán `54ed342`. Order Service hiện thiếu cấu hình Sandbox và URL callback công khai, nên chưa tạo giao dịch trên Azure.

### 2026-12-20 (9.42 — thông báo MoMo Sandbox)
- Truy vấn chính giao dịch QR 15.000đ: MoMo trả mã 1000, giao dịch đã tạo và đang chờ xác nhận. Thêm hướng dẫn khi chọn MoMo trên checkout và gợi ý VNPay Sandbox hoặc COD. TypeScript web và git diff --check đều qua; chưa build lại image web hoặc xác nhận giao dịch bằng ví test.

### 2026-12-20 (9.41 — thử QR captureWallet)
- Gọi MoMo Sandbox bằng cấu hình local và `captureWallet` cho giao dịch riêng 15.000đ. Cổng hiển thị QR; người dùng quét bằng app MoMo thường và gặp thông báo giao dịch hết hạn hoặc không tồn tại. Cổng vẫn hiển thị khoảng 1 giờ 39 phút còn lại. Giữ nguyên luồng checkout MarketHub.

### 2026-12-20 (9.40 — đối chiếu demo MoMo)
- Demo và MarketHub cùng gọi API tạo giao dịch MoMo Sandbox; demo dùng `captureWallet`, MarketHub dùng `payWithMethod`. Demo vẫn yêu cầu xác nhận qua app và chưa đưa ra đường thử riêng khi không truy cập được app test.

### 2026-12-20 (9.39 — MoMo Sandbox local)
- Postman qua Gateway local tạo đơn và giao dịch đều trả 201, truy vấn giao dịch trả 200 và xác nhận PENDING. Playwright mở cổng MoMo Test, hiển thị thông tin đơn và phương thức thanh toán. Chờ xác nhận giao dịch test để kiểm tra kết quả trên MarketHub.

### 2026-12-20 (9.38 — hồi quy thanh toán sau build Docker)
- Unit test Order Service 46/46. Postman qua Gateway local: 76 request và 110 assertion đều qua, gồm COD, tạo giao dịch MoMo và xử lý phản hồi không hợp lệ. Ca VNPay tạo đơn và giao dịch trả 201, trạng thái PENDING; Playwright mở được trang chọn phương thức Sandbox. Chưa nghiệm thu thanh toán thành công, trang kết quả hoặc IPN Azure.

### 2026-12-20 (9.37 — Docker Order Service)
- Build image Order Service thành công, tạo lại riêng container và xác nhận hai biến VNPay đã được nạp. Nest khởi động thành công, PostgreSQL healthy, yêu cầu `GET /orders` không có token trả 401 sau khi khởi động.

### 2026-12-20 (9.36 — VNPay Sandbox local)
- Tạo lại container Order Service, xác nhận hai biến VNPay đã được nạp. Tạo đơn test qua Gateway: API đặt đơn và tạo giao dịch đều trả HTTP 201; giao dịch ở trạng thái PENDING. Playwright xác nhận VNPay hiển thị trang Chọn phương thức thanh toán (Test). Chưa xác nhận giao dịch, trạng thái sau khi quay về hoặc IPN.

### 2026-12-20 (9.35 — VNPay Sandbox)
- Xác nhận thư VNPay đã cấp thông tin tích hợp và trang kích hoạt báo thành công. Bước tiếp theo là cấu hình môi trường và thử thanh toán.

### 2026-12-20 (9.34 — kiểm tra chi phí Azure)
- Đối chiếu credit trong Education Hub và chi phí tháng 12 theo tài nguyên trong tổng quan subscription Azure for Students đang hoạt động.

### 2026-12-20 (9.33 — kiểm tra Azure cho VNPay)
- Sau khi đăng nhập Azure Portal, trang Overview xác nhận VM đang Stopped (deallocated) với IP công khai `52.175.126.50`. Chờ người dùng quyết định khởi động để kiểm tra lại HTTPS và IPN.
- Azure Portal chuyển sang trang đăng nhập Microsoft. Hai địa chỉ HTTPS web và API đã ghi trong Phase 9 đều hết thời gian kết nối khi kiểm tra từ máy local. Chưa xác nhận được trạng thái nguồn hoặc IP hiện tại của VM.

### 2026-12-20 (9.6j — kiểm thử lại thanh toán local)
- Khởi động lại PostgreSQL, Redis và RabbitMQ của Compose local. Order Service unit test 46/46, smoke test 1/1, Postman Order 76 request và 110 assertion đều qua. Đã kiểm tra tạo giao dịch MoMo Sandbox, quyền xem, hủy thủ công đơn MoMo chưa trả và hồi quy COD. Lượt này chưa chạy lại ca worker tự hủy quá hạn, chưa thanh toán trên cổng và chưa kiểm IPN từ cổng về VM. Hai biến VNPay vẫn để trống trong cấu hình local.

### 2026-12-20 (9.32 — dọn tệp tạm và ảnh kiểm thử)
- Chuyển ba hồ sơ Chrome tạm, thư mục log và ảnh Playwright, tệp `.DS_Store` ở gốc cùng 10 ảnh chụp kiểm thử Audit/Archify vào Thùng rác. Giữ ảnh và sơ đồ báo cáo trong `docs/report-assets`. Các ảnh đã xóa vẫn có thể khôi phục từ Thùng rác hoặc Git nếu đã được theo dõi.

### 2026-12-20 (9.31 — loại hồ sơ Chrome khỏi Git)
- Đã bỏ theo dõi 1.273 file trong `.tmp-chrome-1013`, `.tmp-chrome-1013b`, `.tmp-chrome-1013c` bằng `git rm --cached`; ba thư mục vẫn còn nguyên trên máy. Thêm `.tmp-chrome-*/` vào `.gitignore`, xác nhận Git không còn theo dõi và sẽ bỏ qua dữ liệu mới. Các file đã tồn tại trong commit `c010e15` trên `origin/main`; chưa rewrite lịch sử hoặc force-push.

### 2026-12-20 (9.30 — xử lý merge conflict)
- Đã resolve `docs/PROGRESS.md` bằng cách giữ nội dung từ cả hai phía; đổi nhóm task báo cáo trùng mã từ nhánh được merge thành 9.4al–9.4ao. Kiểm tra không còn conflict marker, unmerged path hoặc lỗi whitespace. Merge còn chứa các thư mục hồ sơ Chrome `.tmp-chrome-1013*` từ nhánh được merge; chưa tự ý loại bỏ.

### 2026-12-15 (9.4ak — ảnh Figma Chương 3)
- Xuất từ Figma MCP ảnh kết quả tìm kiếm có lọc và sắp xếp (71:13208) cùng vùng giá, biến thể và thao tác mua trên trang chi tiết (71:7263 trong frame 71:7254). Chèn Hình 3.1 và 3.2 vào mục 3.1 và 3.2, đổi sơ đồ tra cứu thành Hình 3.3. Đã kiểm tra hai đường dẫn Figma, trang đánh số 8–9 và 43 liên kết mục lục trong PDF 21 trang.

### 2026-12-15 (9.4aj — ERD trong Kiến trúc tổng thể)
- Chèn ảnh ERD đã duyệt thành Hình 1.2 trong mục 1.5, trên trang đánh số 5. Chú thích là văn bản Google Docs. Lưu danh mục 29 bảng và các trường trong HTML riêng. Đã kiểm tra ảnh, bản PDF 20 trang và 43 liên kết mục lục.

### 2026-12-15 (9.4ai — bản nháp ERD và danh mục trường)
- Đối chiếu Prisma schema và SQL migration của auth_db, product_db, order_db và chat_db. Bản nháp thể hiện 29 bảng, liệt kê 237 cột và 20 khóa ngoại, đồng thời ghi rõ hướng tham chiếu bằng ID giữa các database. Đã kiểm tra ảnh sơ đồ và liên kết từ tên bảng đến danh mục cột.
- Theo góp ý khi duyệt, rút phần hình xuống bốn database và các liên kết bằng ID. Chuyển danh mục chi tiết của 29 bảng và 237 trường xuống ngay sau sơ đồ.

### 2026-12-15 (9.4ah — bản nháp sơ đồ triển khai Azure VM)
- Đọc cấu hình Docker Compose hợp nhất của bản triển khai và đối chiếu nhật ký Azure. Cấu hình định nghĩa 10 image build từ mã nguồn gồm 6 image ứng dụng và 4 image Prisma migration, cùng 4 image hạ tầng có sẵn. Sơ đồ thể hiện 10 container chạy thường xuyên theo cấu hình, 4 job migration và đường truy cập HTTPS qua Caddy. Đã mở bản nháp trên Chrome để duyệt.
- Theo phản hồi khi duyệt, vẽ lại sơ đồ theo quy trình chuẩn bị và vận hành một VM. Bản mới thể hiện phần mềm cần cài, cấu hình trên VM, số image build và thứ tự khởi động từ PostgreSQL đến migration và các dịch vụ ứng dụng.

### 2026-12-15 (9.4ag — chèn hai sơ đồ riêng trong Chương 2)
- Đặt sơ đồ đăng nhập dưới ảnh biểu mẫu ở mục 2.1 và sơ đồ lưu địa chỉ dưới ảnh sổ địa chỉ ở mục 2.2. Bỏ chú thích của sơ đồ gộp và ghi nguồn hai sơ đồ trong REPORT_EVIDENCE. Đã kiểm tra hai trang đánh số 5–6, PDF 19 trang và 43 liên kết mục lục.

### 2026-12-15 (9.4af — bản nháp sơ đồ Chương 2)
- Đối chiếu mã Auth, API Gateway và Web, vẽ riêng luồng đăng nhập bằng email có nhánh báo sai thông tin và luồng lưu địa chỉ theo phiên người dùng. Đã kiểm tra hai ảnh PNG và mở bản duyệt trên Chrome.

### 2026-12-14 (9.4ae — Hình 1.1 và chú thích service)
- Thay Hình 1.1 trên Google Doc bằng ảnh riêng của sơ đồ đã duyệt. Viết vai trò của Auth, Product, Order và Realtime thành bốn đoạn văn bản dưới hình. Mục 1.5 nằm trọn ở trang đánh số 4. Đã cập nhật PDF 19 trang và kiểm tra 43 liên kết mục lục.
- Thêm đoạn giải thích Caddy tiếp nhận HTTPS, quản lý chứng chỉ TLS và định tuyến theo tên miền. Đã kiểm tra lại trang 4 và mục lục trong PDF.

### 2026-12-14 (9.4ad — bản nháp sơ đồ kiến trúc)
- Vẽ riêng Auth, Product, Order và Realtime theo Docker Compose và tuyến Gateway. Thể hiện Caddy trên VM, bốn CSDL PostgreSQL, vai trò Redis và RabbitMQ, cùng các lời gọi API nội bộ chính. Đã kiểm tra bản PNG để người dùng duyệt trước khi chèn vào Google Doc.
### 2026-12-15 (9.4ao — mục 10.4)
- Google Doc báo cáo tiến độ: mục 10.4 (người dùng đã xóa đoạn cũ) viết thành 2 đoạn: "Thứ nhất" hoàn thành các phần đang hoàn thiện (VNPay/MoMo thử nghiệm, giao diện điện thoại/máy tính bảng, VPS + kiểm thử tên miền demo), "Thứ hai" làm thêm các chức năng chưa triển khai (hoàn tiền COD thực tế, gợi ý cá nhân hóa, trợ lý AI); chép định dạng đoạn 10.3, kiểm tra trên trang.

### 2026-12-15 (9.4an — văn phong báo cáo)
- Google Doc báo cáo tiến độ, sửa bằng Tìm và thay thế (khớp hoa/thường, giữ dấu): thống nhất "người mua" (thay "khách"), "API Gateway", tên dịch vụ dạng "Order/Auth/Product/Realtime Service", "voucher" (thay ưu đãi / mã giảm giá), "bộ nhớ đệm". Viết lại câu ở 1.1, 1.3, 1.4, 3.2, 4.4, 8.2, 9.1, 10.2 (bỏ Docker/local, responsive, AI agent; thêm dấu chấm), 10.3 (7/7 ca gửi lại); đổi tiêu đề 4.3 thành "Đường đi của dữ liệu đặt hàng"; Tóm tắt thêm 2 câu kiến trúc + kết quả; sửa dòng 8.2 trong mục lục. Xuất txt kiểm tra: không còn cụm cũ. Nhóm 1 (bìa tháng 11, chủ thể "nhóm", mục tiêu đo bộ nhớ đệm, mã 9.10) chưa sửa.

### 2026-12-15 (9.4am — link Figma)
- Thay link Figma ở mục “Liên kết dự án” (Google Doc báo cáo tiến độ) bằng link share người dùng gửi (`.../MarketHub?node-id=10-328&t=...`); kiểm tra hyperlink trỏ đúng địa chỉ mới, định dạng giữ nguyên.

### 2026-12-15 (9.4al — liên kết dự án)
- Thêm mục “Liên kết dự án” ở cuối Google Doc báo cáo tiến độ (trang Tài liệu tham khảo, TNR 13, căn trái): Figma `figma.com/design/AtzitVsFhYGlEBL0l0mgm6`, GitHub `github.com/Anhtuanps123/EcommerceMicroservices`, đã kiểm tra hai hyperlink hiển thị đúng. Repo GitHub còn private, file Figma chưa xác nhận chế độ chia sẻ: người dùng tự bật công khai.

### 2026-12-15 (9.4u — thông tin bìa)
- Điền “GV HƯỚNG DẪN: Đỗ Thị Hương Lan” theo thông tin người dùng cung cấp trên bìa Google Doc báo cáo tiến độ; đọc lại dòng bìa để xác nhận. Task 9.4u tiếp tục 🔄.

### 2026-12-15 (9.4u — bổ sung trạng thái chức năng)
- Mục 10.2 Google Doc: hoàn thiện dòng “Deploy” người dùng đang sửa thành triển khai VPS + kiểm thử tên miền demo; thêm hai dòng chưa triển khai về chat với AI agent và AI agent nghiên cứu nhu cầu/gợi ý sản phẩm. Đọc lại ba dòng trong đúng nhóm; đây là nội dung báo cáo, chưa mở task triển khai AI. Task 9.4u tiếp tục 🔄.

### 2026-12-15 (9.4u — trình bày mục 10.2)
- Tách ba nhóm trạng thái ở mục 10.2 Google Doc thành tiêu đề đậm và 14 dòng tính năng riêng, giữ các phân biệt đã hoàn thành/đang hoàn thiện/chưa triển khai. Kiểm tra lại đúng ba tiêu đề không có bullet, các dòng tính năng là bullet. Task 9.4u tiếp tục 🔄.

### 2026-12-15 (9.4u — mục 10.2 báo cáo)
- Đối chiếu báo cáo với trạng thái Phase 9–10; đổi mục 10.2 thành “Trạng thái chức năng và kiểm thử” và chia ba nhóm: đã hoàn thành/kiểm thử local-Docker, đang hoàn thiện/chờ nghiệm thu, chưa triển khai. Ghi rõ giới hạn thanh toán sandbox, in PDF, responsive, E2E domain và hoàn tiền COD; đọc lại nội dung Google Doc sau khi sửa. Task 9.4u tiếp tục 🔄.

### 2026-12-15 (9.4u — đồng bộ kiểu Hình 6.4)
- Tạo lại Hình 6.4 từ cùng mẫu SVG của Hình 7.3: canvas 1056 × 252, hộp 300 × 66, Arial 26, màu/viền/mũi tên/khoảng cách thống nhất; export PNG và thay trong Google Doc ở đúng vị trí, kích thước 430 × 102,6 pt bằng hình cùng loại ở Chương 7. Kiểm tra lại ảnh mới và chú thích. Task 9.4u tiếp tục 🔄.

### 2026-12-15 (9.4u — ảnh Figma Chương 6–8)
- Kết nối Figma UI MCP Bridge 2.5.30, export 6 frame trực tiếp: đánh giá, yêu cầu trả hàng, hóa đơn (Chương 6); danh sách yêu thích (Chương 7); biểu mẫu sản phẩm có biến thể và danh sách voucher (Chương 8). Chèn ảnh vào Google Doc cạnh đoạn mô tả tương ứng, căn giữa/chú thích nghiêng 11 pt, đánh lại số hình 6.1–6.4, 7.1–7.3, 8.1–8.3; đọc lại cấu trúc xác nhận 10 chú thích của ba chương đều có ảnh ngay trước. Cập nhật ma trận nguồn `REPORT_EVIDENCE.md`. Chưa kiểm bố cục PDF và số trang mục lục sau khi thêm hình; 9.4u tiếp tục 🔄.

### 2026-12-15 (9.4u — vẽ lại Hình 6.1)
- Vẽ lại sơ đồ đánh giá, trả hàng, mua lại thành ba cột Người mua → Order Service → Kết quả tại `docs/report-assets/flows/chuong-06.svg`/`.png`; thay ảnh cũ trong Google Doc, kiểm tra ảnh mới 430 × 150,5 pt nằm ngay trước chú thích Hình 6.1. Task 9.4u tiếp tục 🔄.

### 2026-12-15 (9.4u — chú thích hình)
- Bỏ phần “Nguồn” khỏi 16 chú thích hình trong Google Doc báo cáo tiến độ; kiểm tra lại đủ 17 chú thích, không còn dòng nào ghi nguồn trong tên hình. Task 9.4u tiếp tục 🔄.

### 2026-12-15 (9.4u — chú thích Hình 1.2)
- Đã sửa chú thích trong Google Doc báo cáo tiến độ thành “Hình 1.2. Sơ đồ liên kết dữ liệu.” và đọc lại để xác nhận. Task rà soát báo cáo 9.4u tiếp tục 🔄.
### 2026-12-13 (9.4ac — rút gọn sơ đồ báo cáo)
- Rút gọn chín sơ đồ trong Google Doc gốc và cập nhật ảnh nguồn. Cắt phần chân trang của ảnh Figma xác nhận đặt hàng để bố trí mục 4.4 cùng trang với sơ đồ COD. Bản PDF giảm từ 21 còn 18 trang, 43 liên kết mục lục khớp với số trang.

### 2026-12-13 (9.4ab — bỏ mục thử tải API sản phẩm)
- Xóa mục thử tải, biểu đồ, chú thích và dẫn chiếu liên quan trong Google Doc gốc. Đánh số lại hai mục cuối Chương 10 và kiểm tra mục lục. Bản PDF còn 21 trang, Chương 10 nằm trọn ở trang đánh số 18 và tài liệu tham khảo ở trang 19.

### 2026-12-13 (9.4aa — kết quả kiểm thử)
- Rút gọn mục 10.2 trên Google Doc gốc thành năm nhóm tính năng đã hoàn thành và có kết quả kiểm thử. Bỏ ví dụ chi tiết, cập nhật dẫn chiếu ở Chương 4 và kiểm tra lại trang 18–19. Bản PDF có 22 trang và số trang trong mục lục khớp với bản trước.

### 2026-12-13 (9.4z — ảnh Đăng ký và Đăng nhập)
- Thêm hai ảnh biểu mẫu Figma vào Hình 2.1 trên trang 5, liên kết mỗi ảnh qua tên biểu mẫu trong chú thích. Đưa mục 2.2 cùng hình Sổ địa chỉ và sơ đồ luồng lên trang 6, cập nhật số hình và mục lục. Đã kiểm tra bố cục hai trang trong bản PDF 22 trang.

### 2026-12-13 (9.4y — ảnh Sổ địa chỉ)
- Thay ảnh đăng nhập ở Hình 2.1 bằng frame Figma `Address Book — Desktop 1440` (69:5600), gắn liên kết nguồn trong chú thích và kiểm tra hình ở trang đánh số 5. Bản PDF vẫn có 22 trang, các đề mục giữ nguyên số trang.

### 2026-12-13 (9.4x — sơ đồ kiến trúc và luồng tính năng)
- Chuyển sơ đồ tổng thể vào mục 1.5, chèn sơ đồ luồng Chương 2–9 và thay hình COD có dẫn chiếu cũ. Đối chiếu sơ đồ với mã nguồn và cấu hình triển khai. Bản PDF 22 trang có 15 chú thích hình, gồm 9 sơ đồ mới, và 44 đề mục khớp số trang. [PDF để duyệt](./report-assets/MarketHub-Bao-cao-13-12-2026.pdf).

### 2026-12-13 (9.4w — báo cáo ba phần)
- Viết lại trên Google Doc gốc theo mục lục đã duyệt. Phần I giới thiệu đề tài, Phần II gom Chương 2–9 về tính năng, Phần III trình bày tiến độ và đánh giá ở Chương 10. Ví dụ và sơ đồ COD nằm trong Chương 4. Áp dụng quy cách trình bày của mẫu Đồ án 1/2 UIT cho bản tiến độ, khổ A4, Times New Roman 13, giãn dòng 1,5 và bắt đầu đánh số từ Tóm tắt. Đối chiếu đủ 44 mục có số trang và liên kết trong [PDF 20 trang](./report-assets/MarketHub-Bao-cao-13-12-2026.pdf). Thông tin bìa chờ xác nhận.

### 2026-12-13 (9.4 — khôi phục cấu trúc báo cáo)
- Sau phản hồi người dùng, đối chiếu bản 09/12 đã đọc (11 chương, bìa, mục lục) với bản sửa. Khôi phục trực tiếp Google Doc gốc ID 1498nIT89... về khung 11 chương; thêm mục 11.6 liệt kê thay đổi so với 09/12, giữ ví dụ/đường dữ liệu ở Chương 2, cập nhật nội dung stale và nguồn hình sang phụ lục. Tạo lại mục lục 40 đề mục với số trang kiểm từ PDF, bỏ 4 đoạn trống làm xuất hiện trang trắng, gắn chú thích với ảnh. PDF cuối: 22 trang A4, đã xem bìa, mục lục, các chương sửa và phụ lục. [PDF](./report-assets/MarketHub-Bao-cao-13-12-2026.pdf). Task 9.4n/p/q/r/u vẫn mở cho ma trận toàn bộ frame và kiểm tra nội dung chuyên sâu.

### 2026-12-13 (9.4p — Chương 2)
- Đã sửa trực tiếp Chương 2 Google Doc gốc: ví dụ Buyer An đặt giỏ 2 shop thành 2 đơn COD 329.000₫ + 528.000₫ (nguồn 9.10), 5 bước đường đi Web → Gateway → Order/Auth/Product → outbox/RabbitMQ/Realtime, 2 nhánh lỗi; vẽ [sơ đồ tuần tự](./report-assets/checkout-sequence.html) từ code, chèn Hình 2.1. Xuất PDF A4 16 trang, kiểm tra riêng trang 3–5; cập nhật [ma trận nguồn](./REPORT_EVIDENCE.md). Task 9.4p vẫn 🔄 vì các chương chức năng khác chưa đủ ví dụ/ma trận.

### 2026-12-13 (9.4n–u)
- Sửa lại đúng Google Doc gốc ID 1498nIT89... đã chia sẻ cho 19522470@gm.uit.edu.vn; thay nội dung lỗi thời bằng bản có minh chứng, giữ cùng ID/quyền. Xuất PDF gốc sau sửa: 14 trang A4 (giữ ngắt chương và số trang của file cũ). Bản Doc mới tạo trước đó là bản nháp thừa, không dùng làm nguồn chính.
- Đã tạo [bản báo cáo có minh chứng](https://docs.google.com/document/d/1498nIT89CWgnB0GpEquLv3Zv67JgLVxElCzqAoL0SaM/edit) (7 trang A4): 5 ảnh Figma MCP, sơ đồ kiến trúc, biểu đồ k6; [ma trận nguồn](./REPORT_EVIDENCE.md), 2 HTML sơ đồ trong `docs/report-assets/`. Đã xuất PDF, kiểm tra bố cục và sửa chú thích hình A.6. Hoàn tất 9.4o/s/t; 9.4n/p/q/r/u còn cần mở rộng ma trận toàn bộ frame, use case, sơ đồ nhánh lỗi, bảng thực nghiệm và QA cuối.
- 🔄 Đã duyệt viết lại báo cáo có ma trận bằng chứng, ảnh Figma và sơ đồ/biểu đồ từ skill; bắt đầu thu thập nguồn, dựng hình, chỉnh Google Doc và kiểm tra PDF. Chi tiết trạng thái ở [REPORT_TASKS.md](./REPORT_TASKS.md).

### 2026-12-13 (9.4v)
- ✅ Chuyển toàn bộ task tài liệu/báo cáo 9.4a–v sang `docs/REPORT_TASKS.md`; PROGRESS giữ trạng thái tổng và liên kết, không sửa nội dung Google Doc.

### 2026-12-13 (9.4m)
- ✅ Kết nối lại Figma UI MCP Bridge 2.5.30 và đọc trực tiếp cả 3 page: `00 Design System` (37 node cấp page), `01 Buyer` (các luồng Auth, tìm kiếm, sản phẩm, shop, giỏ, checkout, địa chỉ, đơn/hoá đơn, đánh giá/trả hàng, wishlist, chat và trạng thái rỗng/lỗi/mobile/tablet), `02 Seller & Auth` (51 node cấp page: seller sản phẩm/đơn/voucher/trả hàng/chat, Auth, Admin và responsive). Đối chiếu Google Doc báo cáo tiến độ 09/12 với PROGRESS 13/12; các mục 11.1 đã lỗi thời. Ghi task sửa 9.4n–u, chưa chỉnh Google Doc.

### 2026-12-13 (9.6)
- 🔄 9.6 Thanh toán online: Order Service `Payment` (migration `payments`, enum VNPAY/MOMO), `POST /payments`, `GET /payments/:id`, Return URL + IPN VNPay/MoMo (ký HMAC, idempotent, chặn sai chữ ký / sai số tiền, kết quả đến muộn → REFUND_REQUIRED), event `order.paid`, seller không xác nhận đơn online chưa trả, worker hỏi cổng + huỷ đơn chưa trả sau 15 phút; Gateway `/payments`; compose + `.env.prod.example` thêm env cổng. Web: chọn phương thức ở checkout (bỏ khối COD tĩnh cũ), trang `/checkout/payment-result/[gateway]`, nút Thanh toán / đổi cổng, nhãn phương thức ở chi tiết đơn + hoá đơn, toast seller. Test: unit 46/46, newman order 76/76, MoMo sandbox thật tạo giao dịch + chuyển trang, kết quả qua redirect ký giả lập. 10.14 tạm dừng (⏸️).

### 2026-12-13 (10.9d)
- ✅ 10.9d Widget chat nổi ở chi tiết sp: đã đăng nhập (không phải shop của mình) → "Chat với shop" / nút nổi "Chat (N)" (≥ md, N = tin chưa đọc phía người mua) mở khung chat góc phải dưới (mobile toàn màn hình), tạo / mở hội thoại gắn sp, nút mở trang `/chat`; khách / shop của mình giữ nút cũ. Tách `useConversation` + `ChatBody` trong `chat-app.tsx` dùng chung trang chat và widget; `realtime.tsx` phát `chat:unread` để nút nổi cập nhật
- Test: typecheck + build image web PASS; Chrome: mở widget, gửi tin, shop trả lời hiện realtime + "Đã xem", đóng khung → shop gửi tin → nút nổi "Chat (2)" không cần tải lại, mobile 390px toàn màn hình, `/chat` vẫn chạy
- Khung Figma có nút thu nhỏ: gộp với Đóng (khung chỉ có Mở trang Tin nhắn + Đóng); dòng "Đang hoạt động" bỏ (chưa có trạng thái online)

### 2026-12-13 (10.9c)
- ✅ 10.9c Web chat người bán: `/seller/chat` dùng chung `ChatInbox`/`ChatApp` (role seller, `requireSeller`), mục "Tin nhắn" ở Seller Nav (mobile cuộn ngang khi đủ 6 mục), icon tin nhắn Header → `/seller/chat` khi chỉ có tin chưa đọc phía shop
- Test Chrome: buyer.an gửi → shop.congnghe thấy badge 3 + hội thoại; shop trả lời; buyer gửi qua API → danh sách phía shop cập nhật realtime; typecheck + build web PASS

### 2026-12-13 (10.9b)
- ✅ 10.9b Web chat người mua: `/chat` 2 cột (danh sách + tìm theo tên shop / tin cuối, badge chưa đọc; khung chat thẻ sản phẩm đang hỏi, ngày, bong bóng, "Đã xem", xem tin cũ hơn, gửi chữ / ảnh, Đang gửi… / Không gửi được · Thử lại, banner mất kết nối), mobile 1 cột; nút "Chat với shop" ở chi tiết sp + trang shop; icon tin nhắn + số chưa đọc ở Header (cập nhật qua socket)
- 🔧 Phát sinh khi test: `POST /media/images` chỉ cho SELLER/ADMIN → người mua không gửi được ảnh chat; người dùng chọn mở cho mọi user đăng nhập (JWT), vẫn giữ kiểm tra loại file / magic bytes / 5MB + rate limit upload ở Gateway
- Tách 10.9d widget chat nổi ở chi tiết sp (Figma `75:19122`)
- Test: tsc web, product 19/19; build Terminal (realtime, gateway, product, web) OK; Chrome (buyer.an + script shop.congnghe): mở chat từ sp, gửi chữ, shop trả lời hiện realtime + "Đã xem", badge Header, tắt realtime → banner + Thử lại → gửi được, gửi ảnh

### 2026-12-13 (10.9a)
- ✅ 10.9a Chat backend trong Realtime Service: Prisma 7 + DB `chat_db` (migration `init_chat`: `Conversation`, `Message`), `postgres-init.sql` thêm `chat_db` (volume cũ tạo tay, VM cũng cần), compose + prod compose `realtime-migrate`, CI generate realtime
- API `/chat/*` (mở/tìm hội thoại theo vai buyer/seller, tin chữ/ảnh/sp, `clientId` chống gửi trùng, đã đọc, số chưa đọc); exchange `chat` → socket `chat.message`, `chat.read`; Gateway proxy `chat{/*path}`; shared `CHAT_*`
- Test: unit realtime 8/8 (6 mới), gateway 3/3, lint; build Terminal OK; newman `chat.postman_collection.json` 23 request / 34 assertion PASS; script socket nhận `chat.message` + `chat.read` qua Gateway

### 2026-12-13 (10.13)

- ✅ 10.20 Giá gốc / giảm giá: Product thêm `originalPrice`, `discountPercent` (index), ProductVariant thêm `originalPrice` (migration `original_price`); `originalPrice` tuỳ chọn, phải > `price` (400), `null` = bỏ; có phân loại → lấy giá gốc của phân loại rẻ nhất; `discountPercent` tính khi tạo/sửa (làm tròn, tối thiểu 1%); `GET /products` thêm `onSale=true`, `sort=discount`. Web: form seller ô Giá gốc + cột Giá gốc ở bảng phân loại (kiểm tra > giá bán); ProductCard nhãn `-X%` + giá gạch; chi tiết sp giá gạch + % theo phân loại đang chọn; trang chủ tab "Giảm giá" (`onSale`, % giảm ↓); sort "Giảm nhiều" ở `/search`, `/shop`; seed demo 5 sp có giá gốc. Test: unit product 19/19 (`pricing.spec.ts`); typecheck web; build Terminal (product-migrate, product, web); newman product 92/97 (5 assertion `/internal` đúng thiết kế, 21z1–21z4 PASS); Chrome (shop.congnghe): giá gốc < giá bán → báo lỗi, Chuột 399.000 → 249.000 -38%, Bàn phím Red 1.290.000 -16% / Blue 1.590.000 -31% đổi theo phân loại, tab Giảm giá -38% trước -16%, `/search?sort=discount` đúng thứ tự.

- ✅ 10.10 Xem gần đây + gợi ý: Product thêm `RecentView` (migration `recent_views`, ≤ 20 / user) + API `/recent` (GET, PUT `:productId`, POST `merge`, DELETE), `GET /products/recommendations?ids&limit` (cùng danh mục sp gốc, còn hàng, bán chạy → đánh giá → mới, thiếu bù bán chạy toàn sàn, cache), `GET /products?ids=`; Order `GET /recommendations/bought-together?productIds` (người mua chung, bỏ đơn huỷ); Gateway proxy `/recent`, `/recommendations`. Web: `TrackView` ở chi tiết sp → Server Action ghi lượt xem (khách: cookie httpOnly `recent`), `saveToken` gộp lịch sử khách; trang chủ "Đã xem gần đây" (Xoá lịch sử, rỗng ẩn) + "Gợi ý cho bạn" tab Dành cho bạn / Bán chạy; trang `/recent` (+ user-menu); chi tiết "Có thể bạn cũng thích"; `/cart` "Thường được mua kèm" (thiếu bù gợi ý); `ProductGrid`. Test: unit product 16/16, order 39/39; typecheck web; build Terminal (product-migrate, product, order, gateway, web); newman product 84/89 (5 assertion của 4 request `/internal` đúng thiết kế, 21o–21y PASS), order 95/95 (41j–41k PASS); Chrome: gợi ý cùng danh mục bỏ sp đang xem, khách xem Tai nghe → cookie → đăng nhập buyer.an gộp lên đầu (3 sp), giỏ hiện 6 sp mua kèm từ đơn thật, Xoá lịch sử → khối ẩn, Dành cho bạn về bán chạy. Tab Giảm giá → task 10.20.

- ✅ 10.12 Giỏ khách: Order `POST /cart/merge` (≤ 30 dòng, dùng chung logic mua lại `addAvailable`: sp xoá / phân loại không còn / hết hàng → `skipped` kèm lý do, SL kẹp tồn kho) → `{ added, skipped }`. Web: chưa đăng nhập → giỏ lưu cookie httpOnly `guest_cart` (`productId.variantId.qty.tick~...`, 30 ngày), cart actions thêm/sửa/xoá/tick/xoá hết kiểm stock + phân loại như backend, Header đếm giỏ khách, `/cart` banner nhắc đăng nhập + Đặt hàng → `/login?next=/checkout`; login/register/Google (`saveToken`) gộp giỏ, lỗi giữ cookie; kết quả gộp lưu cookie `cart_merge` 10 phút → `MergeNotice` ở `/cart`, `/checkout` hiện 1 lần. Test: unit order 38/38; build order-service + web trong Terminal; newman order 64/64 (41g–41i merge); Chrome: khách thêm Chuột không dây → giỏ khách + banner, tăng SL 2 giữ sau tải lại, Đặt hàng → login buyer.an → `/checkout` có Chuột ×2 gộp cùng Tai nghe sẵn có + thông báo, tải lại không hiện lại; đã xoá Chuột khỏi giỏ buyer.an sau test.

- ✅ 10.11 Tìm kiếm/lọc/sắp xếp nâng cao: Product thêm `soldCount`, `ratingSum/Count/Avg` + index + `ProcessedEvent` (migration `product_stats`); Order outbox thêm `review.created` (cùng transaction tạo review), `GET /internal/product-stats`; Product consumer queue durable `product.stats` (ack thủ công, idempotent theo `eventId`), `POST /internal/products/stats/resync`. `GET /products` sort `relevance|best_selling|rating`, lọc `minPrice/maxPrice/minRating`. Web: `/search` bộ lọc giá + sao, sort mới, empty state sau lọc, URL giữ filter; `/shop/[sellerId]` sort; ProductCard ★ + Đã bán. Test: unit product 12/12, order 37/37; build trong Terminal (product-migrate, product, order, web) + migrate OK; resync 18 sp; E2E đặt đơn → DELIVERED → soldCount +2, review 3★ → ratingCount +1 PASS (tạo 1 đơn + 1 review test của `buyer.an`, shop Công Nghệ Số); newman product 46/50 (4 `/internal` đúng thiết kế, 16a–16e PASS), order 61/61; Chrome: sort Bán chạy, lọc giá giữ sort, 5★ → empty state, `/search?search=` mặc định Liên quan, shop sort Đánh giá cao, mobile 390 bộ lọc `<details>` PASS.
- ✅ 10.19: ♥ không bấm được do container gateway/auth/product/order cũ (trước 10.8) → `/wishlist` 404, UI nuốt lỗi. Prune build cache, build lại api-gateway, auth/product/order (+ migrate), web; `up -d` healthy. Qua Gateway: `PUT/DELETE /wishlist/:id`, `GET /wishlist/ids`, `PUT/DELETE /auth/follows/:sellerId`, `POST /orders/:id/reorder` PASS. `like-button.tsx` hiện hộp lỗi 4s khi API lỗi. Chrome (buyer test): ♥ tô đỏ, tải lại vẫn giữ, bấm lại bỏ thích PASS.
- ✅ 10.18: Nguồn Photon reverse trả GeoJSON với tên đường; BigDataCloud `localityInfo.informative` có quận cũ ở vị trí thử. Web kết hợp kết quả khi Nominatim lỗi hoặc trả thiếu Quận/Huyện/Địa chỉ cụ thể, chỉ lấy đường trong bán kính 150m và không lấy số nhà của POI lân cận. Docker build web PASS, recreate healthy, `git diff --check` PASS. Playwright tại `/account/addresses`: nút vị trí điền Tỉnh/Thành phố, Quận/Huyện, Phường/Xã và Địa chỉ cụ thể (tên hẻm/đường) PASS; không lưu địa chỉ test. Tên hẻm có thể thay đổi theo sai số GPS, người dùng phải kiểm tra trước khi lưu.
- ✅ 10.17: Nominatim DNS lỗi (`ENOTFOUND`) ở máy và container; GPS vẫn hoạt động. Helper web thử Nominatim tối đa 5s rồi dùng BigDataCloud client-side tối đa 8s, trả dấu hiệu vị trí gần đúng cho cả form Sổ địa chỉ và Checkout. Docker build web PASS (Next + TypeScript), recreate web healthy, `git diff --check` PASS. Playwright bấm "Dùng vị trí của tôi" trong Sổ địa chỉ: nhánh dự phòng điền Tỉnh/Thành phố + Phường/Xã, hiện nhắc bổ sung các ô trống; không lưu dữ liệu test.
- 🔄 Chrome/Playwright MCP hoạt động lại sau khi tiến trình Chrome cũ dùng profile MCP đã kết thúc. Khởi động lại Postgres/Redis/RabbitMQ vì web báo mất dữ liệu; homepage tải sản phẩm PASS. Bấm ♥ khi chưa đăng nhập → `/login?next=%2F`; đăng nhập buyer test → sản phẩm vẫn "Yêu thích", không đỏ giả, PASS. Từ danh sách đơn mở chi tiết → hoá đơn, nội dung seller/buyer/sản phẩm/tổng và ghi chú không phải GTGT hiển thị PASS. Bấm "In / Lưu PDF" làm Playwright chờ hộp thoại in và timeout; chưa xác nhận print UI hoặc file PDF.
- 🔄 Build lại image web từ source hiện tại PASS (Next 16.4.6, có route `/orders/[id]/invoice`), tạo lại container; image container khớp image mới, health `healthy`, homepage HTTP 200. Chưa kiểm tra ♥ và hộp thoại in trên UI: Playwright MCP báo profile Chrome đang được tiến trình khác sử dụng. Giữ task 10.13 mở.

### 2026-12-09 (10.13)

- 🔄 10.13 Mua lại + hoá đơn: `POST /orders/:id/reorder` (logic `CartService.reorder`, buyer của đơn DELIVERED/CANCELLED; sp xoá / phân loại không còn / hết hàng → `skipped` kèm lý do, SL kẹp theo tồn kho trừ phần đã có trong giỏ, giỏ ≤ 100 dòng) → `{ added, skipped }`; web `ReorderButton` (chi tiết đơn + `/orders`), trang `/orders/[id]/invoice` A4 (`@media print`, `window.print()`, ghi "không phải hoá đơn GTGT"), link Hoá đơn ở chi tiết đơn buyer + seller. Không có migration. Sau build: newman order 61/61 PASS, test tay mua lại + hoá đơn PASS; phát hiện fix ♥ 10.8 chưa đúng → sửa lại `like-button.tsx` (`useOptimistic`), chờ build web.

### 2026-12-09 (10.8)

- ✅ 10.8 Yêu thích + theo dõi shop: product-service model `Wishlist` (migration `20261209090000_wishlist`) + `/wishlist` API, Gateway proxy `wishlist`; auth-service model `ShopFollow` (migration `20261209090000_shop_follow`) + `/auth/follows` API, `users/:id` có `followers`; web nút ♥ (ProductCard, chi tiết), nút Theo dõi (trang shop), trang `/account/wishlist`, `/account/following`. Unit test + build + lint PASS; chờ build Docker để chạy newman + test tay.

- Test compose: `.env` thiếu `JWT_SECRET`/`INTERNAL_API_KEY` ≥ 32 ký tự → service crash (`assertProductionSecrets`), người dùng thêm secret; image migrate cũ 13 ngày → build lại `*-migrate`. Newman product 41/45 (4 `/internal`), test tay Chrome PASS; fix ♥ giả sau redirect login (cần build lại web).
- ✅ Viết `docs/HANDOFF.md` (bàn giao cho AI khác: quy tắc, môi trường, bẫy đã gặp, nháp task con 10.13).

### 2026-12-09 (9.4l)

- Viết lại chương 11 báo cáo tiến độ ngắn: bỏ "Ưu tiên 1–4"; 11.1 Các chức năng dự kiến phát triển (7 gạch: yêu thích/theo dõi shop, chat, khám phá sản phẩm, tìm kiếm nâng cao, giỏ khách, mua lại + hoá đơn, VNPay/MoMo sandbox), 11.2 Việc cần hoàn thiện cho bản demo (3 gạch), 11.3 Kết luận. Tham chiếu ở 2.2, 2.3 đổi sang mục 11.2; mục lục cập nhật, PDF vẫn 18 trang.

### 2026-12-09 (9.4k)

- ✅ Báo cáo tiến độ ngắn: bỏ mã task (9.x), đường dẫn API, dòng "Căn cứ đối chiếu"; giải thích Idempotency-Key, outbox, 409, p95, smoke test, Caddy, kết quả Product 26/30 (API nội bộ); 2.2/2.3 trỏ sang 11.1 thay vì lặp; viết lại chương 6 (voucher, đánh giá, trả hàng, quản trị viên) và 6.1 (chat chưa làm); kết luận 11.2 thành 2 đoạn (đã đạt / còn lại); "shop" → "cửa hàng", "domain" → "tên miền"; đổi tên file sang (09-12-2026); cập nhật mục lục, PDF 18 trang.

### 2026-12-09 (9.4j)
- ✅ Báo cáo tiến độ ngắn (Google Docs): thêm `CHƯƠNG 1. GIỚI THIỆU ĐỀ TÀI` gồm 1.1 Bối cảnh và mục tiêu, 1.2 Tính năng chủ chốt (người mua / người bán / quản trị viên), 1.3 Điểm kỹ thuật trọng tâm (Gateway + 4 service, Redis ~2x, giữ kho, idempotency, outbox RabbitMQ, Socket.IO, Docker/CI/Azure), 1.4 Cấu trúc báo cáo. Đánh số lại chương 2–11, mục, Hình 2.1–9.1; style Normal text cập nhật theo đoạn văn (TNR 13, 1,3, justify); cập nhật mục lục. PDF 18 trang. Viết lại 1.4 Cấu trúc báo cáo thành danh sách 4 phần (Mở đầu 1–2, Chức năng người dùng 3–6, Xử lý hệ thống 7–9, Kết quả và đánh giá 10–11) cho đỡ lặp. Tách nhóm Quản trị viên ở 1.2 thành 3 ý (danh mục, phân quyền, voucher MarketHub); mục lục cập nhật, PDF vẫn 18 trang.

### 2026-12-09 (9.4i)

- ✅ Sửa trực tiếp trên Chrome báo cáo tiến độ ngắn theo quy tắc trình bày đồ án: lề A4 3/2/2/2 cm, TNR 13, giãn 1,3, After 6pt, justify; bìa (ngày 09/12/2026, dòng Khoa/GVHD để trống) + trang MỤC LỤC tự động; phần mở đầu thành Chương 1, 9 mục cũ thành Chương 2–10 (Heading 1 IN HOA, căn giữa, sang trang mới), 15 mục con Heading 2 `n.m`; 9 hình đánh số theo chương (thêm Hình 1.1), ảnh + chú thích căn giữa, giữ ảnh liền chú thích, mỗi hình có câu dẫn; bỏ `·`; số trang giữa chân trang, bìa không số. PDF 15 trang.

### 2026-12-07 (9.4h)

- ✅ Đối chiếu hai Google Docs và thêm mục tra cứu tại Phase 9, kèm nguồn HTML của các sơ đồ, kết quả kiểm thử và tiêu chí nghiệm thu trên tên miền demo.

### 2026-12-07 (9.4g)

- ✅ Viết lại trang mở đầu báo cáo, nêu kết quả Docker, Azure và tiêu chí nghiệm thu hai đơn độc lập. Chạy `docs/DEMO_ACTIVITY.html`, chụp sơ đồ bốn làn bằng Playwright và chèn vào Google Doc. Kiểm tra trang đầu trên PDF xuất ra, báo cáo giữ 10 trang.

### 2026-12-07 (9.4f)

- ✅ Chỉnh trực tiếp báo cáo tiến độ MarketHub: thêm 4 sơ đồ trình tự API từ `docs/API_FLOWS.html`, chụp lại kiến trúc từ `docs/SERVICE_FLOW.html`, giữ 3 ảnh Figma. Đối chiếu checkout/outbox với mã nguồn và kết quả 9.22–9.24. Xuất PDF, kiểm tra 10 trang và 8 hình.


### 2026-12-06 (9.4e)
- ✅ Tạo báo cáo tiến độ Google Doc riêng: 10 trang, 10 mục, 6 hình (3 sơ đồ HTML chạy trên trình duyệt + 3 màn Figma). PDF xuất được 10 trang; Google Docs đọc lại có đủ 6 inline image, không còn placeholder. Không sửa code/commit/push.

### 2026-12-06 (9.4d)
- ✅ Rút ngắn chú thích và danh mục Hình 1–11; xoá đoạn chữ chú thích bị lặp và mục lục lỗi nằm giữa các ảnh, giữ đủ 11 ảnh Figma. Đọc lại Google Doc: mỗi ảnh có một tên ngắn, không còn đoạn lặp.
- ✅ Đối chiếu PROGRESS, context, HTML luồng service và Figma; cập nhật Google Doc báo cáo, thêm ảnh Checkout/Login qua Figma MCP. Đã đọc lại nội dung và xác nhận hai inline image xuất hiện đúng vị trí. Mục 9.4c còn Khoa, GVHD, số trang và cập nhật VNPay khi tính năng hoàn tất.

### 2026-11-30 (9.13)
- ✅ Tái hiện lỗi giỏ gọi Product theo từng item và xoá voucher đã dùng bằng unit test đỏ; sửa batch lookup, giới hạn giỏ, chặn trùng mã voucher, bảo toàn usage. Gia cố upload (role, magic bytes, 20 request/phút/IP), giữ ID biến thể khi đổi/hoán đổi SKU, kiểm lại session socket mỗi 30 giây. Mục i đã được sửa trước phiên này, `tsc --noEmit` PASS.
- Kiểm thử: Order 34/34, Product 6/6, Realtime 2/2; build cả bốn service, `pnpm lint` exit 0 (còn warning cũ), `git diff --check` sạch. Rebuild/recreate Gateway, Order, Product, Realtime trên Docker; Gateway healthy, `GET /products` 200, upload không đăng nhập 401, trang chủ Playwright tải thành công. Chưa kiểm luồng có tài khoản trên Docker vì không dùng credential trong phiên này.

### 2026-11-30 (9.23, 9.26–9.29)
- ✅ 9.23 Tách `CheckoutUseCase` và các port address/attempt/cart/inventory/orders; chuyển quy tắc gom item theo seller sang hàm thuần, giữ transaction Prisma + voucher + outbox trong adapter `OrderService`. Test adapter giả: thành công, replay, reserve lỗi, commit lỗi, confirm lỗi, snapshot sai thứ tự; Order unit 31/31, build/lint PASS. Rebuild/recreate Order trên Docker, Postman Order 55 request qua Gateway exit 0. Không đổi API, không commit.
- ✅ 9.29 Đóng gói 4 HTML Archify vào `.archify/ecommerce-diagrams.html` (tự chứa, 5,2 MB), thêm tab điều hướng; Chrome headless self-test `architecture/auth/product/order:PASS`.
- ✅ 9.28 Đọc ba Prisma schema, tạo ERD auth/product/order với 22 bảng, 184 cột và 15 quan hệ FK; `finalize` PASS cả ba, `visual-check` order_db PASS và đã xem ảnh desktop. Các ID xuyên database là tham chiếu logic, không vẽ thành FK.
- ✅ 9.27 Đối chiếu Compose và mã của web, Gateway, Auth, Product, Order, Realtime; tạo sơ đồ Archify với 27 tham chiếu nguồn tại commit `d071db57`. `finalize` và `visual-check` PASS, đã xem ảnh desktop; còn 4 giao điểm đường nối nhưng nhãn và luồng chính đọc được.
- ✅ 9.26 Cài `archify` và `archify-pr` cho Codex tại `.agents/skills/` bằng bản sao; CLI cập nhật `skills-lock.json`. `node .agents/skills/archify/bin/archify.mjs doctor` PASS toàn bộ kiểm tra.

### 2026-11-29 (9.24, 9.25)
- ✅ 9.24 + 9.25 test trên compose (commit `08589e4` + image mới): outbox khi RabbitMQ tắt tăng attempts, báo cáo pending/failing, bật lại gửi hết; socket/HTTP phân biệt Auth lỗi (503 / Service unavailable) với token sai (401 / Unauthorized), log dependency có retry. Hồi quy: idempotency 7/7, reservation 3 ca, Product treo 503 ~5,1s + RELEASED, Newman auth 17/17, order 55/55, product 26/30 (internal).

### 2026-11-29 (9.22)
- ✅ 9.22 Test lại sau rebuild: Product treo lúc checkout 3/3 → 503 "Product service unavailable" ~5,1s, reservation RELEASED ngay, stock 50 → 50, attempt EXPIRED (thêm retry release khi P2002 do reserve song song commit trước). Hồi quy idempotency 7/7, reservation 3 ca, Newman order 55/55 PASS. 9.22 ✅, F tách sang 9.23.
- 🔄 9.22 Nghiệm thu backlog A–E trên compose (image mới, migration outbox + stock_reservation đã apply). Idempotency: 2 request đồng thời cùng key → 1 tạo đơn + 1 nhận 409 "still processing", retry trả cùng id, stock 50 → 49 một lần, khác payload 409, key sai 400, key khác tạo đơn mới. Reservation: giả lập Order chết sau reserve / đã commit chưa confirm / không có attempt → RELEASED / CONFIRMED / RELEASED, stock 47 → 49 (đúng), chạy lại worker không đổi. Outbox: tắt RabbitMQ, tạo + huỷ đơn, restart Order, bật RabbitMQ → 2 event phát sau ~20s, pending 0. Auth pause → 503 sau 3,09s, stop → 503, token sai 401, `/products` 200. Trả hàng: 2 instance Order cùng chạy → APPROVED, 1 history, 1 event. Newman auth 17/17, order 55/55, product 26/30 (internal). Phát hiện: Product treo lúc checkout → Gateway cắt ở 10s vì Order chờ reserve 5s + release 5s; release đến trước reserve nên reservation HELD 15 phút (worker đã hoàn khi cho hết hạn). Đã sửa code (chưa rebuild để test lại).

### 2026-11-29
- ✅ 9.21 Đối chiếu `SERVICE_FLOW.html` với code (proxy.service, realtime.gateway, order.service create, product reserve/release, cache) rồi sửa: sơ đồ 1 vẽ lại bố cục (service xếp dọc, PostgreSQL tách 3 DB), bỏ mũi tên Gateway trỏ khoảng trống, thêm Gateway → Realtime (Socket.IO) / Redis (rate limit), trình duyệt → Gateway, Auth/Order → DB riêng, ghi chú Realtime + Gateway kiểm phiên qua Auth; sơ đồ 2 sửa bước 1 (Gateway tự verify JWT, Auth trả sessionVersion), thêm 3b đọc giỏ và 6b release khi transaction lỗi; sơ đồ 4 thêm nhánh Redis lỗi → trả thẳng không ghi cache, gộp các đường trả kết quả. Render Chrome headless kiểm tra không đè chữ / mũi tên lơ lửng. Không sửa code nghiệp vụ.
- ✅ 9.20 Thêm backlog A–F vào `DESIGN_SYSTEM_BUG.md`: checkout attempt/reservation, idempotency, outbox, deadline/lỗi, worker trả hàng, tách use case; mỗi mục có mục đích, việc làm và tiêu chí nghiệm thu. Ghi thứ tự triển khai, liên kết 4.10 và 9.13a/e để tránh task trùng. `git diff --check` sạch; không sửa code hay chạy test ứng dụng.
- ✅ 9.19 Vẽ thêm bản đồ 5 nghiệp vụ (đăng nhập, xem sản phẩm, giỏ hàng, đặt/hủy đơn, đánh giá/trả hàng) và sơ đồ Product GET qua Gateway → Redis hit/miss → product_db; ghi rõ Order gọi Product trực tiếp, Redis lỗi/tắt đọc DB, reserve stock không dùng cache. Đối chiếu controller/service; `self_check.py` PASS, `verify_geometry.py` 0 finding, Playwright xem sơ đồ. Không sửa code nghiệp vụ.
- ✅ 9.18 Thêm sơ đồ Sequence checkout và ba phần giải thích vào `SERVICE_FLOW.html`. Đối chiếu code: `reserve` đọc/trừ kho trực tiếp `product_db` bằng update có điều kiện trong transaction, không đọc Redis; `GET /products` cache miss thì query DB và ghi Redis TTL 60 giây. Phân biệt nhiều khách tranh món cuối (409), cùng giỏ gửi lặp (rollback + release stock), và buy-now gửi lặp (còn rủi ro tạo hai đơn). `self_check.py` PASS, `verify_geometry.py` 0 finding; Playwright xem hình. Không sửa code nghiệp vụ.
- ✅ 9.17 Cài `diagram-design` từ `cathrynlavery/diagram-design` vào `~/.codex/skills`, dùng màu và font web hiện tại. Ghi 6 nhóm vấn đề kiến trúc vào `DESIGN_SYSTEM_BUG.md` (checkout/reservation, outbox, tự duyệt trả hàng, timeout, idempotency buy-now, tách use case/port). Vẽ `SERVICE_FLOW.html` dạng Architecture khổ rộng; `self_check.py` PASS, `verify_geometry.py` 0 finding, Playwright mở/xem sơ đồ. Không sửa code nghiệp vụ.
- ✅ 9.14 Đối chiếu auth controller/service/guard, media controller, Product schema/DTO, Order create, shared exports và nhật ký Newman; cập nhật PROGRESS + AGENT_CONTEXT. Đánh dấu 1.17, 3.10, 4.9 ✅; giữ 1.11 ⬜ vì chưa có refresh token (thu hồi JWT đã làm 9.5j). Bỏ mô tả “chưa có” ở 10.4/10.6/10.7, ghi rõ phần 10.11 đã có sort cơ bản; context cập nhật schema ProductImage/ProductVariant, upload, API sort/buyNow, shared exports, token cũ 401, kết quả Newman gần nhất và task còn mở. Không sửa code nghiệp vụ.
- ✅ 9.10 Chrome/Playwright Docker: lúc đầu trang chủ báo lỗi vì Postgres/Redis/RabbitMQ dừng dù web healthy; khởi động lại hạ tầng, `GET /products` 200. Buyer An đặt giỏ 2 shop thành 2 đơn COD (329.000₫ + 528.000₫), chi tiết đúng địa chỉ/phí ship. Buyer Bình mua ngay jeans size 29, voucher FREESHIP30K giảm 30.000₫, đơn 389.000₫; thiếu size được chặn. Đánh giá SSD 4 sao hiện trên sản phẩm và đơn đổi “Đã đánh giá”. Phát hiện form trả hàng ước tính 1.290.000₫ cho đơn đã giảm voucher còn 1.240.000₫; sửa theo tỷ lệ discount/subtotal và trần order.total, Docker build/recreate web, form hiện 1.240.000₫. Tạo yêu cầu trả SSD trên dữ liệu local; seller chấp nhận, buyer nhập vận đơn, seller nhận hàng và đánh dấu hoàn tiền; lịch sử và paymentStatus `REFUNDED` hiển thị đúng. Console Playwright cuối lượt 0 error. Chưa kiểm thử chuyển tiền thật vì dự án chỉ COD/demo.
- ✅ 7.13 Figma MCP kết nối (page `01 Buyer`), đối chiếu Search desktop/mobile và Product Detail. Product Service nhận `sort` hợp lệ, sắp xếp trên toàn tập trước phân trang và tách cache key; web giữ sort khi đổi danh mục/trang. Product Card hiện hai dòng và badge hết hàng; thumbnail gallery có `aria-label`/`aria-pressed`; bỏ hai link footer `#`. `tsc --noEmit` web/product, Docker build hai image PASS; recreate hai service, web healthy. Playwright: giá tăng 1.000→25.000₫, giá giảm 100.000.000→9.995.000₫, thumbnail đổi trạng thái, mobile 375/desktop 1440 không tràn ngang; footer không còn `#`. Chưa kiểm thử cart/checkout vì cần đăng nhập; 10.11 còn các sort/filter nâng cao.
- ✅ 7.12 Review UI/UX web Docker `localhost:3005` với `ui-ux-pro-max` + Playwright: trang chủ và tìm kiếm mobile 375 px không tràn ngang; phát hiện sort “Mới nhất” chỉ là chữ tĩnh, sản phẩm hết hàng chỉ ghi “Kho: 0”, thumbnail gallery là nút không có accessible name, tên sản phẩm trên card bị cắt một dòng, 2 link footer trỏ `#`. Không đăng nhập nên chưa test cart/checkout; chỉ đánh giá, không sửa code.
- ✅ 10.16 Debug lấy vị trí: macOS đã bật Dịch vụ định vị và Chrome, quyền site `localhost:3005` trước đó là “Yêu cầu”, đã chuyển “Cho phép”. Chrome thật `getCurrentPosition` thành công, Nominatim reverse trả 200 và có `address` (không ghi tọa độ); web dùng chung helper GPS, lỗi cụ thể và timeout 10 giây. `pnpm --filter web exec tsc --noEmit` và Docker build web PASS; recreate web healthy. Playwright bấm nút trên bản mới: GPS thành công, Nominatim lỗi DNS riêng môi trường Playwright, UI hiện đúng lỗi dịch vụ địa chỉ. Chrome thật chưa bấm nút trong form vì cảnh báo mật khẩu test của Chrome khi đăng nhập.
- ✅ 9.16 Import Shopee VN: xoá 184 sp DummyJSON (khớp tên, 5 shop) + 4 danh mục rỗng (Bách hoá, Đồng hồ, Sắc đẹp, Thể thao & Dã ngoại, tạo lại khi import); import 66 sp trong ~2 phút, lỗi 0 (lần đầu 19 lỗi do nhóm phân loại rỗng `{variations:[null]}` → lọc nhóm thiếu tên); chạy lại → bỏ qua 66; tổng 86 sp, 15 danh mục; son Rom&nd 179.000₫ 8 ảnh 10 biến thể; `/uploads/*.jpg` 200; web chi tiết + search 200
- ✅ 9.15 Import DummyJSON: chạy trên Docker local 50 giây, tạo 184 sp, lỗi 0 (tổng 204 sp); chạy lại → bỏ qua 184; ảnh `/uploads/*.webp` 200, sp Rolex 350.000.000₫ danh mục Đồng hồ 4 ảnh; `/search?search=Rolex` 200
- ✅ 9.12 Sửa 8 lỗi review: (a) hoàn tiền = Σ giá × SL × (1 − discount/subtotal), Decimal, trần `order.total`; (b) helmet `crossOriginResourcePolicy: cross-origin`; (c) `experimental.serverActions.bodySizeLimit: 46mb`; (d) mapping `reserved` vào `try`, hoàn kho lỗi chỉ log (kèm operationId) và trả lỗi gốc; (e) voucher giảm 0₫ → 400 `<MÃ>: Voucher không giảm được cho đơn này`, `/vouchers/available` trả `error` tương ứng; (f) Gateway `/auth/internal*` → 404; (g) Google link lần đầu vào tài khoản có mật khẩu → xoá mật khẩu + tăng `sessionVersion`; (h) Gateway `trust proxy` (env `TRUST_PROXY`, mặc định `loopback, uniquelocal`), web `api()` phía server forward `X-Forwarded-For`. Test: build 5 service + web PASS, lint sạch, unit order 24/24 (thêm case hoàn tiền có voucher) + auth 5/5 (thêm 3 case Google link); Docker (rebuild gateway/auth/order/web): 9/9 case 9.12 PASS (hoàn 279.000 cho đơn 299.000 − 20.000; FREESHIP đơn ≥ 500k → 400, stock + lượt giữ nguyên; CORP; internal 404; IP khách qua XFF, SSR web mang IP trình duyệt); Newman auth 17/17, order 55/55, product 26/30 (4 request `/internal` :3002 không public trên compose, đúng thiết kế); realtime 11/11. (g) chỉ unit test (cần Google thật). Dữ liệu test để lại: buyer Bình thêm 1 đơn DELIVERED + 1 trả hàng REQUESTED, 1 đơn huỷ

### 2026-11-28
- ✅ 9.11 Seed data demo: viết `scripts/seed-demo.mjs` + script `seed:demo` ở root, chạy trên Docker local PASS lần đầu (22 sp gồm 2 sp test `RT A`/`RT C` có sẵn từ trước, 7 danh mục; buyer An 5 đơn PENDING/CONFIRMED/SHIPPING/DELIVERED/CANCELLED + giỏ 2 sp; buyer Bình 3 đơn DELIVERED + 1 trả hàng REQUESTED; voucher áp đúng tổng: jeans 389k − 20k + ship 30k = 399k, bàn phím 1.090k − 10% (trần 100k) = 990k); chạy lại → bỏ qua; trang chủ hiện ảnh; xoá 2 sp test `RT A`/`RT C` (ADMIN, còn 20 sp demo). Commit 9.9 = `71d3e43`, thêm `.playwright-mcp/` vào `.gitignore`
- 🔄 9.10 Sau khi recreate web, container và image cùng ID `1f31581f…`, healthy. Chrome/Playwright :3005: RT C thêm giỏ hiện thông báo thành công, giỏ 1 item; bỏ tick → tổng 0, nút đặt hàng ẩn; tick lại → checkout 1 item, 3₫ + ship 30.000₫ = 30.003₫, COD; thiếu địa chỉ → nút xác nhận disabled. Mua ngay điều hướng `/checkout?buy=...&qty=1`, quay lại giỏ vẫn 1 item; review 0 hiển thị empty state; browser console 0 error. Chưa tạo đơn hoặc kiểm chứng các trạng thái cần dữ liệu voucher/variant/review/return.
- ✅ 8.4 Xoá COPY `apps/web/public` khỏi Dockerfile vì thư mục không tồn tại; build image `infrastructure-web` thành công, Next.js compile và TypeScript PASS. Chưa recreate container web đang chạy.
- 🔄 9.10 Figma MCP kết nối (page `01 Buyer`): đối chiếu các frame 10.1–10.7, đặc biệt giỏ chọn item `71:7030`, Mua ngay/voucher `71:7766`, variant/review `71:7254`, COD/ship `71:6071`. `docker compose build web` FAIL tại Dockerfile:22 vì `apps/web/public` không tồn tại; image chạy :3005 vẫn từ 23/11. Chạy tạm source mới bằng Next dev :3006: Mua ngay RT C → `/checkout?buy=...&qty=1`, 1 sản phẩm 3₫ + ship 30.000₫ = 30.003₫, COD; thiếu địa chỉ nên nút đặt hàng disabled; form thêm địa chỉ mở, submit trống giữ focus tại Họ và tên. Review và Socket.IO trên :3006 bị CORS (origin chưa cấu hình), nên chưa kết luận các luồng đó. Đã tắt dev server :3006; còn test giỏ chọn item/voucher/variant/review/return trên bản Docker mới.
- 🔄 9.10 Chrome/Playwright trên Docker `localhost:3005`: tìm `áo` mở đúng `/search?search=áo` và hiện empty state; tài khoản test đăng nhập rồi quay lại `/cart` đúng; `/search` liệt kê 2 sản phẩm. Trang RT C đang chạy hiển thị lời giải thích Mua ngay kiểu cũ (thêm giỏ), trong khi source hiện tại đã điều hướng `/checkout?buy=...`; bấm Thêm vào giỏ/Mua ngay không thấy thay đổi, `/cart` vẫn 0. Kiểm tra Docker xác nhận image web được tạo 2026-11-23, container tạo lại 2026-11-28 từ đúng image cũ; cần build lại image web và test tiếp trước khi kết luận lỗi code.
- ✅ 9.9 Sửa merge `5922d8e` (Mac `384f0dc` × Windows Phase 10 `ca8bb70`): khi merge đã chọn bản Windows cho mọi file conflict → làm mất 9.5d/f/j, 1.17, 9.8c và gây lỗi build auth + migration trùng (`Address`, enum `PaymentMethod`). Đã xoá 6 migration Mac, thêm 3 migration `20261128090000_*` (sessionVersion, stockReleasePending, StockRelease); port lại sessionVersion (auth internal session + Gateway), hoàn kho idempotent theo biến thể + huỷ đơn an toàn, giới hạn giá/tồn kho (cả biến thể), cookie state Google + Gateway forward cookie, security headers Next, preflight secret product; event `order.status_changed` kèm `items`/`shipping`; gộp 2 service `web` trùng trong compose (bỏ `Dockerfile.web`, dùng `apps/web/Dockerfile` + healthcheck); xoá 6 file web Mac không dùng; lockfile thêm lại overrides 9.8a + helmet; shared bỏ type trùng. Postman auth sửa theo API địa chỉ Windows (`recipient`, xoá mặc định tự chuyển, DELETE 200), product test reserve không còn `stock`; `realtime-flow.mjs` thêm địa chỉ khi đặt đơn. Khôi phục mục Phase 9 + nhật ký 21–24/11 bị mất khi merge. Test xem 9.9.

### 2026-11-25
- ✅ 10.5 Voucher hoàn tất E2E qua Gateway: thêm `apps/order-service/test/voucher-flow.mjs`, xác minh voucher shop giảm tiền, phần trăm có trần, freeship; voucher MarketHub; lỗi đơn tối thiểu; mỗi buyer 1 lần; huỷ đơn hoàn lượt và cho dùng lại; 2 checkout đồng thời tranh voucher còn 1 lượt cho kết quả đúng 1×201 + 1×409. Regression order-service 13/13 test PASS; build order-service, api-gateway và web PASS. Dữ liệu test voucher/sản phẩm được dọn sau chạy; không commit/push.
- ✅ 10.2 + 10.3 hoàn tất xác minh: build `@ecommerce/shared`, `order-service`, `web` PASS; unit test order-service 13/13 PASS. Newman order qua Gateway 51/51 request, 69/69 assertion PASS, gồm phí ship/tổng theo seller, COD, bắt buộc mã vận đơn, SHIPPING → DELIVERED và paymentStatus. Thêm `apps/order-service/test/cart-selection-flow.mjs`: E2E qua Gateway PASS, checkout chỉ xoá item đã tick và giữ item còn lại; Mua ngay đặt đúng sản phẩm/số lượng và không thay đổi giỏ. Không commit/push.
- ✅ 10.7 Trả hàng/hoàn tiền (2026-11-25): order-service `ReturnRequest/ReturnItem/ReturnHistory` + migration `20261125160000_returns`, `PaymentStatus.REFUNDED`, API `/returns` (tạo, list buyer/seller, chi tiết, đổi trạng thái), tự chấp nhận 48h (lười, không cron), event `return.*` + realtime bind, Gateway route; web `/returns`, `/returns/[id]`, `/seller/returns(/[id])`, modal trả hàng ở chi tiết đơn, toast realtime, menu. Hoàn tiền chỉ ghi nhận, không hoàn tồn kho (người dùng chốt). Build order/gateway/realtime/web PASS, unit 19/19; Postman thêm 38e–38h; sau build: E2E `return-flow.mjs` 22/22, newman order 55 request / 76 assertion PASS; QA Chrome: buyer gửi yêu cầu (ảnh + tài khoản) → seller chấp nhận → nhận hàng → hoàn tiền, đơn hiện "Đã hoàn tiền". Fix tab trạng thái bị dính chữ (`lg:flex-1`, cần build lại web). Chưa QA mobile (Seller Nav 5 mục).
- ✅ 10.4 + 10.6 QA Chrome (Claude in Chrome, 2026-11-25): seller upload 3 ảnh + đổi bìa → gallery đúng; buyer đánh giá 4 sao + 2 ảnh → product detail summary/ảnh; seller phản hồi OK. Fix: `@IsUrl({ require_tld: false })` (review images, product imageUrl) vì URL upload localhost bị từ chối. API upload 6/6 PASS (401, sai định dạng, >9 ảnh, >5MB). Ghi chú: thumbnail item trong đơn chưa có ảnh (OrderItem chưa snapshot ảnh).
- 🔄 10.6 Đánh giá: model `Review` ở order-service (unique `orderItemId`, snapshot productId/sellerId/variantLabel, rating 1–5, content, images ≤ 5 URL, anonymous, reply/repliedAt; migration `reviews`). API `POST /reviews` (buyer, đơn DELIVERED, 1 lần / item → 409), `GET /reviews?productId&rating&page` (public, kèm summary TB + phân bố, ẩn danh → buyerId null), `GET /reviews/seller?replied`, `POST /reviews/:id/reply` (1 lần); `GET /orders/:id` items kèm `review`; Gateway proxy `/reviews`. Web: nút Đánh giá + modal ở chi tiết đơn đã giao, mục Đánh giá trang sản phẩm (lọc sao, phân trang), `/seller/reviews` (tab chưa/đã phản hồi, form phản hồi, menu Đánh giá); bỏ câu ghi chú Mua ngay cũ. Unit test 3 case (order 13/13), `next build` PASS, Postman thêm 38a–38d; Sau build: E2E `review-flow.mjs` 17/17, newman order 51/51 (69 assertion) PASS; next 16.4.3 → 16.4.6 (vá lỗ hổng bảo mật). Ảnh đánh giá tạm nhập URL (chờ upload 10.4).
- 🔄 10.5 Voucher: model `Voucher` (AMOUNT / PERCENT + maxDiscount / FREESHIP, minOrder, thời gian, usageLimit/usedCount, sellerId null = MarketHub) + `VoucherUsage` unique (voucher, buyer) (migration `vouchers`); Order thêm `discount`, `shippingDiscount`, `voucherCode`. API `/vouchers/mine|available`, POST/PATCH/DELETE (SELLER shop / ADMIN MarketHub); Gateway proxy `/vouchers`. Tạo đơn: tối đa 1 voucher / đơn, kiểm điều kiện + trừ lượt nguyên tử + ghi usage trong transaction; huỷ đơn hoàn lượt; lỗi `"<MÃ>: <lý do>"`. Web: `/seller/vouchers` (danh sách + form, menu Voucher), checkout chọn voucher từng shop (URL `?v=`, voucher MarketHub chỉ 1 đơn, lý do không dùng được), tổng giảm; chi tiết đơn hiện dòng voucher. Unit test voucher 8 case PASS (order 10/10), typecheck order/gateway/web PASS; chờ build để chạy E2E. Cập nhật context (mục Phase 10).
- 🔄 10.2 Vận chuyển + COD: `@ecommerce/shared` thêm `SHIPPING_FEE` 30.000, `FREE_SHIPPING_MIN` 500.000 (ngưỡng tự chọn, Figma không ghi rõ), `shippingFee()`; Order thêm `subtotal`, `shippingFee`, `paymentMethod` (COD), `paymentStatus` (UNPAID → PAID khi DELIVERED / CANCELLED khi huỷ), `carrier`, `trackingCode`, `estimatedDelivery` + bảng `OrderStatusHistory` (migration `order_shipping`, đơn cũ subtotal = total). Chuyển SHIPPING bắt buộc đơn vị vận chuyển + mã vận đơn (400); `GET /orders/:id` kèm `history`. Web: giỏ/checkout hiện phí ship từng shop + "Mua thêm X để miễn phí", tổng gồm phí, khối COD; chi tiết đơn có tạm tính/phí ship, khối "Vận chuyển & thanh toán" + timeline; seller "Bắt đầu giao" mở form vận đơn. Postman order: thêm 37a (SHIPPING thiếu vận đơn 400), assert phí ship. Typecheck order/web PASS, test order PASS; chờ build để chạy E2E.
- 🔄 10.3 Chọn một phần giỏ + Mua ngay: `CartItem.selected` (migration `cart_selected`, mặc định true, thêm lại item → tick), `PATCH /cart/selection { selected, items? }` (trống = cả giỏ); `POST /orders` chỉ đặt item đã tick (không tick → 400) và chỉ xoá item đó khỏi giỏ; `buyNow { productId, variantId?, quantity }` đặt thẳng 1 sp, không đụng giỏ. Web: ô tick item / shop / tất cả (optimistic), tổng tiền + số đơn theo item đã tick; checkout chỉ item đã tick; Mua ngay → `/checkout?buy=&variant=&qty=` (giá/kho hiện tại, nút Huỷ về trang sp). Typecheck order/web PASS, test order PASS; chờ build lại order-service để chạy E2E.
- 🔄 10.4 Biến thể/SKU + gallery: `cart.service` theo `variantId` (sp có phân loại bắt buộc chọn, kiểm kho theo biến thể), tạo đơn reserve + snapshot `variantId/variantLabel/sku`, huỷ đơn release theo biến thể; sửa sp bỏ hết phân loại → xoá `variantGroups`. Web: gallery thumbnail, chọn phân loại ở chi tiết (giá khoảng / giá biến thể, lựa chọn hết hàng bị khoá), giỏ/checkout/đơn hiện "Phân loại", form seller nhiều link ảnh + editor 2 nhóm × 10 lựa chọn (giá/kho/SKU). Typecheck product/order/web PASS, test product/order PASS. Chạy thật trên compose (người dùng build, 3 migration OK): script E2E qua Gateway 17/17 PASS (tạo sp 2 nhóm × 2, thiếu tổ hợp 400, giá min/kho tổng, giỏ bắt buộc chọn phân loại, vượt kho biến thể, 2 dòng cùng sp, đặt hàng snapshot phân loại/SKU/địa chỉ, trừ + hoàn kho theo biến thể khi huỷ, bỏ hết phân loại). Newman: auth 9/9, product 26/30 (4 `/internal`, đúng thiết kế); order collection cập nhật cho 10.1 (thêm "4a. Create address", "21a. Missing address (400)", tạo đơn gửi `addressId`) → 46/46 request, 62/62 assertion PASS. Chưa thử trên trình duyệt. Upload ảnh để sau.
- ✅ 10.1 Sổ địa chỉ: schema + migration auth/order, API địa chỉ theo chủ tài khoản, địa chỉ mặc định, trang `/account/addresses`, chọn/thêm/sửa/xoá ở checkout, GPS tự điền có thể sửa, chặn đặt hàng nếu thiếu/sai địa chỉ và snapshot người nhận/điện thoại/địa chỉ cho từng đơn. Typecheck order/web PASS; test auth/order 2/2 mỗi service PASS. Auth typecheck còn lỗi môi trường thiếu `nodemailer` trong node_modules (đã khai báo dependency); chưa chạy E2E với PostgreSQL.
- ✅ 7.9 Dùng `figma-ui-mcp` 2.5.30 đọc các frame trang `01 Buyer` và `02 Seller & Auth` (gồm luồng G/Gr), đối chiếu route FE, Prisma schema và API hiện có. Ghi 14 task full-stack còn thiếu vào Phase 10, kèm ID frame; tách rõ VNPay đang ghi “Sắp có” và responsive màn mới chưa thiết kế. Chỉ sửa tài liệu, không chạy test ứng dụng. Bổ sung: 10.11 sort áp dụng cả `/shop/[sellerId]`; 10.14 thêm thiết kế màn seller phản hồi đánh giá (đối chiếu page `02 Seller & Auth`).
- ✅ 10.15 Sắp xếp lại frame 2 page `01 Buyer` (12 hàng) và `02 Seller & Auth` (5 hàng) theo chức năng qua `figma-ui-mcp`; không sửa nội dung frame; frame trùng/nhãn cũ dời sang cột Không dùng.

### 2026-12-05
- ✅ 9.3e Tạo VM Azure trên Portal (Claude in Chrome): `markethub-vm`, East Asia, Standard_B2als_v2, Ubuntu 24.04, disk 64GB Standard SSD, cổng 22/80/443; IP Static `52.175.126.50`, DNS `markethub-demo.eastasia.cloudapp.azure.com`. Southeast Asia không cho gói Student tạo VM. SSH OK sau khi `ssh-add` key; cuối phiên Stop VM (deallocated)
- ✅ 9.3e Start lại VM; cài Docker 29.10.1 + Compose v5.8.1, swap 4GB; deploy key GitHub, clone repo
- ✅ 9.3f–i Deploy chạy tại https://52-175-126-50.sslip.io (sslip.io tạm, sau đổi domain Student Pack): thêm `infrastructure/docker-compose.prod.yml`, `Caddyfile`, `.env.prod.example`; build 9 image trên VM (~17 phút), `.env` secret ngẫu nhiên, seed demo; sửa `seed-demo.mjs` (FREESHIP30K trên đơn đã miễn ship → 400). Smoke test HTTPS PASS, port nội bộ đóng

### 2026-11-24
- 🔄 9.3e Đăng ký GitHub Student Pack + **Azure for Students** ($100, không cần thẻ) thành công; ghi cấu hình VM cần tạo vào 9.3e, phiên sau tạo VM
- 🔄 7.11-P P.2 Wave 1 code xong, chưa test với DB (Docker Desktop daemon trả 500): Order Service migration thanh toán/phí ship/vận chuyển + `OrderStatusHistory`; `pricing.ts` (30.000₫/đơn, miễn phí ≥ 500.000₫) + unit test; `POST /orders/preview`; `POST /orders` cần `checkoutId` (idempotent) + `paymentMethod` COD; SHIPPING bắt buộc carrier + mã vận đơn, DELIVERED → COD PAID; detail kèm history; event kèm `shipping`. Web: Checkout (phí ship từng shop, Payment Card, tổng từ preview, checkoutId), Order Card/Detail (vận chuyển, sao chép mã, timeline, Thanh toán, Tạm tính/Phí/Tổng), seller modal Bắt đầu giao, toast mã vận đơn. Postman order cập nhật. Build/lint/test order + tsc web PASS
- ✅ 7.11-P P.1: `docs/API_CONTRACT.md` (quy ước chung: định dạng, phân trang, mã lỗi, quyền, snapshot, idempotency; hợp đồng Wave 1 → P.H; 5 quyết định D1–D5 cần chốt: lưu ảnh, DB chat, PDF, voucher toàn sàn, gợi ý). `packages/shared` thêm `PaymentMethod`, `PaymentStatus`, `Carrier`, `SHIPPING_FEE`, `FREE_SHIPPING_MIN`, `ShippingInfo`, `OrderPricing`; `OrderStatusChangedEvent` thêm `items` (bắt buộc, Order Service đã gửi) + `shipping?`. Build shared/order/realtime, tsc web, lint + test order PASS
- ✅ Người dùng duyệt Figma desktop 7.11-F/G/Gr; bắt đầu code từ 7.11-P P.1 (tách P.1a hợp đồng API · P.1b quy ước · P.1c shared types Wave 1)
- 📝 Thêm task 7.11p Homepage mới + roadmap P.H: Home mới có thêm tính năng (Đã xem gần đây, Gợi ý 3 tab, Product Card giá sale / sao / đã bán / ♥), không chỉ đổi giao diện; phát hiện 2 dữ liệu chưa có task: `originalPrice` (giá sale sản phẩm, khác voucher) và `soldCount`. Spec Home viết lại ở `FIGMA_UI.md` 4.15; sửa "Đang làm" trỏ roadmap 7.11-P
- ⏸️ Dừng P.2: `docker compose --profile app up --build` lỗi OOM (cannot allocate memory) → phiên sau chạy service local, apply migration, Newman + test app (các bước ở P.2 "Làm tiếp")
- ✅ Regression prototype desktop P0/P1/P2 bằng figma-ui-mcp: Login vào Home mới `71:10330`; Home nối Search/Cart/Product mới; biến thể, gallery, checkout, voucher, review, return, chat và invoice có frame trạng thái/đích đại diện. Lập roadmap code 7.11-P theo 6 wave phụ thuộc + quality gate, giữ ranh giới service hiện tại và dùng snapshot cho dữ liệu đơn.
- ✅ 7.11-Gr-e nối Home mới vào prototype (spec `FIGMA_UI.md` 4.16): Login / Google OAuth / Logo / trạng thái rỗng → `Homepage — Recently viewed · For you` `71:10330`; icon Giỏ, "Thêm vào giỏ" → Cart G-e `71:7030`; Home search → Search P2, card → PD P2; Order History → Order Detail P0, Review nền → Order Detail P2; Cart khách "Đăng nhập để đặt hàng" → Login; tổng ~90 link, quét lại 0 link frame mới → frame cũ (page 02 sạch). Gắn "1,2k lượt thích" vào PD (bị lạc ở gốc page), xoá icon lạc ở page 02. Flow starting point phải đặt tay (plugin không có API). Plugin: quét reaction BFS song song (`getChildren` + `getReactions` theo tầng) ~2s/frame thay vì 36s tuần tự
- ✅ 7.11-Gr sửa Figma sau review (chờ duyệt, spec `FIGMA_UI.md` 4.16), page `01`: Gr-a (y 11920) frame trạng thái + link cho chọn biến thể/gallery, tick giỏ + số lượng, lọc/sắp xếp Search, gửi chat, tải PDF / hộp thoại in, 4 Order Detail có trạng thái trả hàng (thay card 228×512), Review đã gửi, bỏ/áp voucher; đổi link cũ sang frame mới (kể cả nền Voucher Picker `71:8081` → Cart `71:7030`). Gr-b (y 15000) Wishlist / Shop theo dõi / Chat trống, Search không kết quả sau lọc, voucher hết hạn, gộp giỏ khách vượt tồn kho. Gr-c (y 16600) chat widget dạng viewport không che đánh giá, nút "Đã thích" + số lượt thích, khối hoàn tiền ngân hàng + frame lỗi validation, ảnh thật cho Product Card (`Photo Slot` + component `Photo/*`), Homepage P2 gọn hơn, sửa tim/icon voucher/avatar seller. Plugin: `swapComponent` được trên instance lồng (`I<card>;<id>`); xoá component bị chặn (`contains-components`) → ẩn; root auto-layout cao cố định → `layoutSizingVertical: HUG`

### 2026-11-23
- ✅ 7.11-G Figma desktop P1 + P2 (chờ duyệt, spec `FIGMA_UI.md` 4.14/4.15): Design System thêm Checkbox, Rating, 18 icon, Product Card `State=Sale`; page `01` P1 y 5000 (Cart chọn sản phẩm, Product Detail biến thể + gallery + đánh giá, Checkout Mua ngay + voucher, Voucher Picker, Order Card đánh giá/trả hàng, Write Review, Return Request, 4 trạng thái trả hàng), P2 y 8400 (Homepage đã xem + gợi ý, PD ♥/theo dõi/chat widget, Wishlist, Storefront theo dõi + sắp xếp, Followed Shops, Chat, Cart khách + mua kèm + toast gộp giỏ, Search lọc giá/sao, Invoice A4, Order Detail Mua lại/Xuất hoá đơn); page `02` y 11200 (Product Form biến thể + nhiều ảnh, Vouchers + form, Returns + detail, Chat Inbox); prototype 26 link. Sửa font: text tạo bằng plugin bị Inter → quét `applyTextStyle` cả P0 + P1 + P2 sang Be Vietnam Pro
- ✅ 7.11-F Figma P0 desktop (chờ duyệt, spec `FIGMA_UI.md` 4.13): icon `Truck/Wallet/Copy/Banknote/ChevronDown`; `Checkout — Payment & Shipping` (phí ship từng đơn 30.000₫, miễn phí ≥ 500.000₫, Payment Card COD / VNPay Sắp có, tổng gồm phí ship); `Order Detail — Payment & Shipping` buyer (card Thông tin vận chuyển + Lịch sử đơn hàng timeline, dòng Thanh toán, Tạm tính/Phí/Tổng); seller detail CONFIRMED (card vận chuyển rỗng, Thu hộ COD) + modal `Start Shipping` (đơn vị, mã vận đơn, ngày dự kiến); Order Card có Badge COD + phí ship + mã vận đơn; prototype 5 link. Plugin: không thêm node vào trong instance (Input) → dùng frame Select tự dựng; `rotation` instance không ăn → tạo icon ChevronDown
- ✅ 7.10b–e Địa chỉ giao hàng (code): Auth model `Address` + migration `20261123100000_address`, API `/auth/addresses` (GET/POST, PUT/DELETE `:id`, PATCH `:id/default`; tự mặc định địa chỉ đầu, chỉ 1 mặc định, không xoá mặc định, tối đa 10, SĐT VN, không phải chủ → 404); Order cột `shippingName/Phone/Address` + migration `20261123100000_shipping_address`, `POST /orders` bắt buộc `shippingAddress`; Web: `components/address-form.tsx` (form + GPS Nominatim), `checkout/address-section.tsx` (card + modal chọn/thêm/sửa, khoá nút khi chưa có địa chỉ), `placeOrder(addressId)`, `/account/addresses`, nút Sổ địa chỉ, chi tiết đơn buyer/seller có Người nhận + Địa chỉ, `Modal` chuyển vào `ui.tsx`, `Permissions-Policy geolocation=(self)`. Test: build auth/order PASS, tsc web PASS, newman auth 18/18 + order 46/46 PASS (Docker rebuild auth/order/web), Chrome E2E 9 bước PASS, mobile 375 OK. Chưa test nút GPS trên trình duyệt thật
- 📝 Thêm backlog 7.11 hoàn thiện luồng mua hàng theo P0/P1/P2; đánh dấu 7.10 địa chỉ giao hàng đang do agent khác thực hiện để tránh làm trùng.
- ✅ 7.10a Figma địa chỉ giao hàng (desktop, đã duyệt; thêm modal Sửa địa chỉ + prototype): icon `MapPin/Plus/Locate`; Checkout có `Address Card` + frame `Checkout — No Address`; modal `Address Picker`, `Address Form` (có nút Dùng vị trí hiện tại), trang `Address Book`; Account thêm nút Sổ địa chỉ; chi tiết đơn buyer/seller (3 breakpoint) thêm Người nhận + Địa chỉ. Plugin: text trong instance Input sau khi đổi nội dung bị căn giữa → đặt `layoutGrow: 0`
- ✅ 7.9 Nút ẩn/hiện mật khẩu: Figma thêm component `Icon/Eye`, `Icon/EyeOff` (Icons), 4 variant Input có lớp `Eye Toggle` (20px, ẩn mặc định), bật ở 21 ô mật khẩu (Login, Register, Reset, Đổi/Đặt mật khẩu, desktop/mobile/tablet). Plugin không bind được BOOLEAN property cho con của variant → dùng override visible. Code: `components/password-input.tsx` (client, Eye/EyeOff, `aria-label`, `type="button"`), `ui.tsx` `Input` có `type="password"` tự dùng `PasswordInput` → mọi form không phải sửa. tsc PASS, Chrome (dev :3006) login: password → text → password PASS, register có nút
- ✅ Sửa lỗi web Docker mất toàn bộ CSS: image từng ép `next build --webpack` trong khi Tailwind 4 của web dùng loader `@tailwindcss/turbopack`, làm `@layer utilities` rỗng dù file CSS trả 200. Chuyển Docker build sang `pnpm --filter web build` (Turbopack); browser xác nhận font Be Vietnam Pro, nền `#f5f5f5`, header brand và toàn bộ layout áp dụng đúng. Đồng thời chỉ bật CSP `upgrade-insecure-requests` khi public API dùng HTTPS để local HTTP không bị nâng cấp sai.
- ✅ Hoàn tất 8.3: thêm `Dockerfile.web` multi-stage/standalone, service `web` vào Compose, `.dockerignore` cho `.next`, healthcheck Gateway/web và chờ Gateway healthy; một lệnh `docker compose -f infrastructure/docker-compose.yml --profile app up -d --build` chạy toàn bộ hệ thống.
- ✅ Tách `NEXT_PUBLIC_API_URL` cho browser và `API_INTERNAL_URL` cho Server Component. Browser test phát hiện link Google từng bị SSR thành `api-gateway:3000`; đã sửa để link/socket luôn dùng URL public, fetch server dùng mạng Compose, rebuild và xác minh lại.
- ✅ Docker regression: 9 container Up, Gateway/web healthy, migration 3 DB thành công; web/API HTTP 200. Auth 9/9 (12 assertion), Product 30/30 (38; chạy trong mạng Docker để test cả internal API không expose), Order 44/44 (60), realtime WebSocket 11/11 + polling 11/11.
- ✅ UI thực tế trên web container: Google OAuth link đúng `localhost:3000`, seller login PASS, homepage tải sản phẩm và `/seller/products` hiện đúng 2 sản phẩm. Web production build PASS 27 route; lint sạch, unit 5/5, `pnpm audit --prod` 0 vulnerability; security headers có hiệu lực.

### 2026-11-21
- ✅ Rollout Docker hoàn tất: build đủ 5 app image, migration Auth/Product/Order up-to-date, recreate đồng bộ 5 app container (không đụng volume); 8 container Up. Helmet/OAuth cookie xác nhận trên response thật.
- ✅ Regression container mới qua Gateway: Auth 9/9 (12 assertion), Product 30/30 (38), Order 44/44 (60), realtime WebSocket 11/11 + polling 11/11. JWT cũ 401 sau đổi mật khẩu, token mới 200; OAuth nonce khớp cookie. UI login seller → homepage → `/seller/products` tải đúng 2 sản phẩm.
- ✅ Phát hiện và dừng process Product Service cũ còn expose host `:3002`; xác nhận cổng đã đóng. Test internal reserve/release lại từ trong container với internal key thật: 200/204, cleanup PASS.
- ✅ Rollout Docker bản sửa audit: dọn build cache để tránh đầy ổ; build tuần tự đủ Auth/Product/Order/Realtime/Gateway và recreate đồng bộ thành công.
- ✅ Regression tổng sau nhóm sửa audit: shared + 5 backend build PASS; web webpack build PASS 27 route; unit 5/5; lint sạch; `pnpm audit --prod` 0 vulnerability. JWT change/reset/role và OAuth state cookie đã test qua Gateway tạm trên DB local.
- ✅ 1.17 OAuth state binding: nonce 256-bit trong state khớp cookie HttpOnly/SameSite=Lax, callback consume cookie; Gateway forward Cookie/Set-Cookie. Test response thực tế + build/lint Auth/Gateway PASS.
- ✅ 9.5k dọn sạch 3 lint warning (DTO class spread x2, GET body undefined); `pnpm lint` hiện PASS không warning.
- ✅ 9.5j JWT revocation: `sessionVersion` thu hồi ngay token cũ sau change/reset password và đổi role; kiểm tra tập trung tại Auth/Gateway/Realtime, 3 regression thực tế PASS. Migration `session_version` đã apply local.
- ✅ 9.8a–d: vá dependency DoS, accessibility, security headers và production secret gate; các build/test tương ứng PASS. Tiếp tục 9.5j thu hồi JWT cũ.
- ✅ 9.8 Audit độc lập trước deploy: tạo 6 file báo cáo trong `docs/audit`, ảnh Playwright, phân loại 12 finding P0–P3. Functional/API/realtime PASS; axe FAIL contrast/heading; `pnpm audit` FAIL 2 high + 1 moderate; build webpack PASS, Turbopack local FAIL do bind port.
- ✅ Sửa 9.5d–i: hoàn kho khi huỷ có trạng thái chờ + operation id idempotent; Product validation trả 400; reset token consume nguyên tử; register race trả 409; callback Google cấu hình qua env; Next nâng 16.4.5. Hai migration mới `stock_release_pending` và `stock_release_idempotency` đã apply trên compose.
- ✅ Regression sau sửa: auth 9/9 (12 assertion), product 30/30 (38), order 44/44 (60), realtime WebSocket 11/11 + polling 11/11; unit 5/5, lint PASS (3 warning cũ), web production build webpack PASS 27 route. Edge test concurrency/outage của 9.5d/f/g/h đều PASS.
- ✅ 9.7 Regression trước deploy: Auth 9/9 (12 assertion), Product 30/30 (38), Order 44/44 (60), realtime WebSocket 11/11 + polling 11/11; lint PASS (3 warning), unit test 5/5 PASS; UI đăng nhập seller/buyer và tạo sản phẩm PASS.
- 🐞 Phát hiện và tái hiện 9.5d–j: mất hoàn kho khi huỷ lúc Product Service lỗi; Next.js bị chặn build bởi advisory; Product input tràn/null trả 500; reset token dùng đồng thời 2 lần; register race trả 500; Google callback compose còn localhost; JWT cũ còn dùng được sau đổi mật khẩu. Thêm task theo mức P0/P1/P2, chưa sửa source.

### 2026-11-18
- ✅ 9.4b Báo cáo: sửa font (đặt `namedStyleType` qua API xoá text style → set lại TNR/cỡ chữ sau, heading 16/14 đậm), mục lục 33 dòng (chương + mục con + phụ lục) link tới heading, danh mục hình link Figma. Kiểm tra lại: toàn bộ text TNR (trừ 6 dòng lệnh Courier New)
- ✅ 9.4a Báo cáo tổng viết vào Google Doc qua connector: bìa, mục lục, danh mục hình, 6 chương, phụ lục A–D (API, RabbitMQ, cách chạy, màn Figma), 6 bảng, 9 hình Figma (ảnh qua `get_screenshot`, có tên + kích thước + link); khổ A4, lề 3/2/2/2 cm. Figma Starter hết lượt MCP → Hình 5, 7 để ô chèn tay. Mục lục viết tay (Google Docs API không chèn được mục lục tự động)
- Lên kế hoạch deploy để demo: thêm 9.3e–j (VPS, domain, HTTPS Caddy, image GHCR, `.env` server, test E2E); thêm 9.6 thanh toán VNPay sandbox (làm sau deploy)

### 2026-11-17

- ✅ 1.18 Google login trên compose PASS (key đã có trong `infrastructure/.env`); lỗi lúc 16:10 do Postgres/Redis/RabbitMQ tắt, bật lại thì OK
- Bổ sung 9.3d: phải điền Branding mới Publish được; app hiện Testing, User type External
- Thêm task 1.22: tạo email riêng cho MarketHub làm hộp thư gửi (thay Gmail cá nhân trong `SMTP_USER`)

### 2026-11-11
- ✅ 1.21 (+ Figma Change Password 60:3347, Set Password 60:3444, Account bỏ ghi chú) `PATCH /auth/password` (JWT) `{ currentPassword?, newPassword }`: có mật khẩu → sai/thiếu mật khẩu cũ 400; Gateway thêm vào nhóm `AUTH_RATE_LIMIT`; web trang `/account/password` (mật khẩu hiện tại / mới / nhập lại), nút Tài khoản trỏ sang đây thay vì `/forgot-password`
- ✅ 1.20 `/auth/me` trả `hasPassword`; tài khoản chỉ có Google → nút "Đặt mật khẩu", form không có ô mật khẩu hiện tại; bỏ ghi chú "đổi mật khẩu dùng luồng quên mật khẩu"
- 🔄 1.10 Code xong: `nodemailer`, env `SMTP_HOST/PORT/USER/PASS`, `MAIL_FROM` (compose đã truyền), gửi không await (không lộ email tồn tại qua thời gian phản hồi), chưa cấu hình → log link như cũ; chờ người dùng điền Gmail App Password để test gửi thật
- Test qua Gateway (Docker): register → `hasPassword` true, không token 401, sai/thiếu mật khẩu cũ 400, mật khẩu mới < 6 → 400, đổi đúng 200 → login mật khẩu cũ 401 / mới 200; user `password = NULL` → `hasPassword` false, đặt mật khẩu không cần mật khẩu cũ 200 → login 200; forgot không SMTP → log link. Build, test, lint auth PASS, web tsc PASS. Rebuild toàn bộ image (cache Docker mất do đầy đĩa Mac)
- Thêm task 1.20 (tài khoản Google không có mục mật khẩu), 1.21 (đổi mật khẩu bằng mật khẩu cũ, email chỉ cho Quên mật khẩu); 1.10 (gửi email thật) đã có
- ✅ 1.19 `googleAuthUrl`: thiếu `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` (kể cả chuỗi rỗng từ compose) → warn log + 302 `FRONTEND_URL/login?error=google` thay vì sang Google. Test: không key → 302 `/login?error=google`, có key → 302 Google; build, test, lint PASS

### 2026-11-09
- Thêm task 1.18, 1.19 (Google login trên máy Windows báo `client_id` thiếu do chưa có `infrastructure/.env`), 1.10 bỏ tuỳ chọn + ghi cách làm SMTP; người dùng làm sau
- ✅ Test local sau 9.5 (compose `--profile app` build lại, máy Windows 12 CPU / 16GB): newman auth 9/9, order 44/44, product 26/30 (4 `/internal`, đúng thiết kế); realtime `test:flow` 11/11 (WebSocket + polling). DB máy Windows thiếu `admin@test.com` / `seller@test.com` → seed ADMIN bằng `ADMIN_EMAIL`/`ADMIN_PASSWORD`, seller tạo qua register + become-seller
- ✅ 9.5a Lint: `realtime.gateway.ts` `void socket.join(...)` (hết lỗi `no-floating-promises`); root thêm `pnpm lint` (= `pnpm -r lint`, web chưa có script nên bỏ qua); CI thêm bước `pnpm lint` sau build. `pnpm lint` PASS (3 warning), build 7 package PASS, test 5/5 PASS
- ✅ 9.5b / 1.13 ObserveModule: 5 service bỏ `YOUR_APP_KEY`, chỉ import `ObserveModule.forRoot` khi có `OBSERVE_APP_KEY` + `OBSERVE_APP_SECRET` (`.env` nạp đồng bộ trong `ConfigModule.forRoot` nên đọc được); compose `x-env` thêm 2 biến (mặc định trống). Chạy thử realtime: không key → start OK, có key → `ObserveModule` + agent worker khởi tạo, start OK
- Ghi task tuỳ chọn: 1.10, 1.11, 1.17 (OAuth state cookie), 3.10, 3.11 (pg_trgm), 4.9, 4.10 (outbox), 7.8 (lint web); thêm 9.5 sửa lỗi trước deploy
- ✅ 9.2 Load test k6: `loadtest/products.js` (50 VU 30s qua Gateway, list/detail/search 50/30/20), `seed.sql` 10.000 sp `[k6]` + `cleanup.sql`; product-service thêm `CACHE_ENABLED` (compose `${CACHE_ENABLED:-true}`), chạy k6 bằng Docker `grafana/k6:1.4.2`, Gateway tạm `RATE_LIMIT=10000000`. Kết quả: có cache ~1.550 req/s, p95 51–63ms; không cache ~770 req/s, p95 105ms; 0% lỗi → cache ~2x throughput. Đã khôi phục env + xoá dữ liệu seed

### 2026-11-08
- ✅ 7.0a-v.9.3 Code responsive Product Detail: Overview mobile dọc (ảnh full width) / md ngang (ảnh 300) / lg ảnh 450; nút mobile chuyển vào `StickyBar` (Thêm vào giỏ | Mua ngay chia đôi, hết hàng không có bar), tablet dọc full width; Breadcrumb thêm `hideLastOnMobile` (mobile bỏ tên sp); cùng danh mục < lg 4 sp (2 / 4 cột). 🐞 Footer (`usePathname`, 9.1) ngoài `<Suspense>` → Next báo blocking-prerender ở route động → bọc `<Suspense>` trong layout. tsc PASS, Chrome 375/768/1440 không tràn ngang, console sạch
- ✅ 7.0a-v.9.4 Code responsive Cart + Checkout + Order Success: Cart Item / Checkout Item < lg dạng card (thumb + body), ≥ lg bảng (body `lg:contents` thành ô grid, `CART_GRID` thêm cột thumb, chỉ ở lg); Cart mobile "Giỏ hàng (N)", "Xoá tất cả" lên hàng tiêu đề < lg; Checkout Bar / Summary Bar: mobile `StickyBar` (Cart: tổng + "Đặt hàng"; Checkout: tổng, note, 2 nút chia đôi), tablet card (Checkout dọc, nút căn phải); banner lỗi mobile dọc; Success card full width (max 720), đơn 2 dòng mobile, nút dọc ("Xem đơn hàng" trên). tsc PASS, Chrome 375/768/1440 (giỏ 2 seller, checkout, success, giỏ trống) không tràn ngang
- ✅ 7.0a-v.9.5 Code responsive Order History + Order Detail: Status Tabs mobile cuộn ngang (`components/scroll-tabs.tsx` tự cuộn tab đang chọn vào giữa), md chia đều; Order Card mobile header 2 dòng, footer dọc (tổng trên, nút chia đều); Order Detail: Status Steps co giãn, nhãn Thông tin đơn 88px (mã đơn wrap), bảng sp → dòng < md (`md:contents`), actions mobile dọc (note trên, 2 nút chia đều); component dùng chung seller (seller tinh chỉnh ở 9.7). tsc PASS, Chrome 375/768/1440 (list, rỗng, PENDING, CANCELLED) không tràn ngang
- ✅ 7.0a-v.9.6 Code responsive Auth + Account: Auth layout mobile card full width (padding 20/24), tablet card 420 padding trên/dưới 48, desktop giữ nguyên (áp cả Forgot/Reset/states); Account mobile Profile Card dọc (avatar 72, nhãn 110, Primary full width + hàng 2 nút), tablet ngang như desktop. tsc PASS, Chrome 375/768/1440 (login, register, forgot, reset, account BUYER + SELLER) không tràn ngang
- ✅ 7.0a-v.9.7 Code responsive Seller: Seller Nav < lg 2 tab ngang trên Content (lg sidebar); Sản phẩm: nút mobile "+ Thêm", ô tìm full width, bảng ≥ md (thêm cột thumb), < md dòng (tên + danh mục · "giá · Kho: N" · "Badge … Sửa Xoá", `md:contents`); Form: mobile dọc, ảnh xem trước trên ô link, 2 nút chia đôi, md Giá/Tồn kho/Danh mục 1 hàng; Delete Modal full width tối đa 440 + nút chia đôi mobile; Đơn: Status Tabs `ScrollTabs`, footer mobile nút chính full width lên đầu + hàng nút phụ (`OrderButtons`), chi tiết đơn nút chia đều. Phát hiện chưa có trang Admin → thêm 7.7. tsc PASS, Chrome 375/768/1440 (sản phẩm, form, đơn, chi tiết, modal) không tràn ngang → 7.0a-v.9 xong
- ✅ 7.7 Trang Admin `/admin/categories`: `session.requireAdmin` (chưa đăng nhập → login, không phải ADMIN → `/`), `/admin` → `/admin/categories`, sidebar Quản trị (≥ lg), bảng Tên · Ngày tạo (≥ md) · Sửa/Xoá, modal thêm/sửa (state, giữ tên khi lỗi 409), modal xoá (sp → Chưa phân loại); `lib/category-actions.ts` (`saveCategory`, `deleteCategory`). tsc PASS, E2E Chrome PASS (redirect buyer, thêm, 409, sửa, xoá, 375/768/1440 không tràn). Lưu ý: tên danh mục unique phân biệt hoa/thường → Phase 7 xong
- ✅ 7.0a-v.9.2 Code responsive Homepage / Search / Shop: hero mobile chỉ banner chính (H1), tablet 2 banner phụ 1 hàng; chip danh mục mobile cuộn ngang (`chipClass` thêm `shrink-0 whitespace-nowrap`), md wrap; lưới 2 / 4 / 6 cột (Search 2 / 4 / 5); "Xem thêm" full width mobile; Search < lg sidebar → card chip, Result Bar mobile 2 dòng, Empty gợi ý 3 (mobile) / 4 danh mục; Shop header wrap, ô tìm full width mobile. tsc PASS, Chrome headless 375/768/1440 không tràn ngang (home, search, search rỗng, shop). 🐞 Dev server :3005 kẹt HMR server-side: Search/Shop vẫn render `product-card` bản cũ ("Kho" cùng hàng giá) dù source đã đổi → cần restart `next dev`
- ✅ 7.0a-v.9.1 Code khung responsive: `layout.tsx` main padding (px-4 / md:px-6 / xl:px-0); Header mobile 2 hàng (ô tìm `order-last w-full`), md 1 hàng, tên user + "Đăng ký | Đăng nhập" chỉ ≥ lg (dưới lg: icon user → /login); Footer client (`usePathname`): mobile chỉ MarketHub + copyright, md 2×2, lg 4 cột, ẩn mobile ở /cart, /checkout, /checkout/success; Product Card < lg "Kho" xuống dòng; `components/sticky-bar.tsx` (fixed bottom < md + spacer); toast realtime full width mobile. tsc PASS, Chrome headless 375/768/1440 không tràn ngang (home, cart). Web chưa cấu hình ESLint
- 🐞 Docker Postgres/Redis/RabbitMQ đã dừng (5 ngày) → service lỗi 500 / auth restart loop → `docker compose up -d postgres redis rabbitmq`
- ✅ 7.0a-v.8 + 8a + 8b duyệt hết (Admin mobile ẩn cột Ngày tạo) → responsive Figma xong. Chia 7.0a-v.9 thành 9.1–9.7. Trước đó: duyệt Seller (Seller Nav ngang). Phát sinh 8a: Account thêm nút Primary "Trở thành người bán" (desktop `23:3394` + mobile/tablet); 8b: Admin Categories Mobile / Tablet (page `02`, y 9000) + Form / Delete Modal mobile. 🐞 Script tìm "Actions" đầu tiên trúng Actions của Header → sửa lại header mobile/tablet Account
- 🔄 7.0a-v.8 Figma: Seller (page `02`, y 7000) Products / Form / Orders / Order Detail / Empty ×2 Mobile + Tablet, Delete Modal mobile; Account Mobile / Tablet (page `01`, x 19240 / 19715); Seller Nav ngang thay sidebar; spec `FIGMA_UI.md` 4.11; chờ duyệt. Plugin: `clone` sang page khác bằng `parentId` = page id được
- ✅ 7.0a-v.7 (duyệt: giữ card trắng full width trên mobile) Figma: Login / Register / Forgot / Reset — Mobile + Tablet (y 2000), Forgot Sent / Reset States / Google Redirect mobile (y 3100); spec `FIGMA_UI.md` 4.11
- ✅ 7.0a-v.6 (duyệt: giữ "Xem shop ›" → badge xuống dòng mã đơn; giữ footer) Figma: Order History Mobile (x 14440) / Tablet (x 14915) + Empty; Order Detail Mobile (x 16040) / Tablet (x 16515) + Status Cancelled mobile; spec `FIGMA_UI.md` 4.11. Plugin: frame FIXED + layoutGrow clone sang auto-layout mới → co 1px (chữ thành chấm) → set `layoutSizingHorizontal/Vertical: "HUG"` sau `layoutGrow: 0`
- ✅ 7.0a-v.5 (duyệt: giữ "Quay lại giỏ hàng" trong sticky bar mobile, Success mobile bỏ footer) Figma: Checkout Mobile (x 11240) / Tablet (x 11715) + Error Banners + Viewport sticky; Order Success Mobile (x 12840) / Tablet (x 13315); spec `FIGMA_UI.md` 4.11
- ✅ 7.0a-v.4 (duyệt: mobile bỏ footer, tiêu đề rút gọn, tablet giữ card) Figma: Cart — Mobile 375 (x 8040) + Tablet 768 (x 8515) + Empty Mobile (x 9640) / Tablet (x 10115), y 2000; Viewport sticky checkout bar (x 8040 y 3400); bảng → card dòng; spec `FIGMA_UI.md` 4.11
- ✅ 7.0a-v.3 Figma: Product Detail — Mobile 375 (x 4840) + Tablet 768 (x 5315), y 2000; duyệt bỏ nhãn Số lượng / Người bán; thêm Sticky Action Bar mobile + frame Viewport 375×812 (x 6183); spec `FIGMA_UI.md` 4.11. Plugin không hỗ trợ `layoutPositioning: ABSOLUTE` → minh hoạ sticky bằng frame thường bọc trang; nút chia đều dùng `layoutSizingHorizontal: "FILL"`. Plugin: frame đổi HORIZONTAL → VERTICAL phải `layoutSizingVertical: "HUG"` (`primaryAxisSizingMode` không ăn), bỏ `layoutGrow` con
- ✅ 7.0a-v.2 (duyệt: giữ tên danh mục ở Result Bar mobile → tách hàng "N sản phẩm / Sắp xếp"; Empty mobile 3 gợi ý) Figma page `01 Buyer` y 2000: Search — Mobile 375 (x 1640) + Tablet 768 (x 2115) + Empty Mobile (x 3200) / Tablet (x 3675); clone khung Homepage, chip danh mục thay sidebar, Result Bar mobile 2 dòng, card Compact, Pagination; spec `FIGMA_UI.md` 4.11
- Plugin: `clone` bỏ qua `insertIndex` → đổi thứ tự bằng clone phần sau xuống cuối rồi xoá bản gốc; `setComponentProperties` lỗi với instance variant → dùng `swapComponent`
- ✅ 7.0a-v.1 Homepage responsive duyệt: không ẩn "Kho" → thêm variant Product Card `State=Compact` + `Compact Out of stock` (Bottom dọc: giá trên, Kho dưới, cao 290), thay 20 card mobile/tablet bằng instance mới (giữ dữ liệu); ảnh 166/171 × 190 chấp nhận; footer mobile bỏ 3 cột link; cập nhật `FIGMA_UI.md` 4.11
- ✅ Docs: sửa ghi chú "7.6 chưa commit" (đã commit `e84e943`)

### 2026-11-04
- 🔄 7.0a-v Figma (figma-ui-mcp) page `01 Buyer` y 2000: Homepage — Mobile 375 (header 2 hàng, hero 1 banner, chip cuộn ngang, lưới 2 cột, footer gọn) + Tablet 768 (header 1 hàng, banner phụ 1 hàng, lưới 4 cột, footer 2×2); Product Card master: `Image` STRETCH theo bề rộng (desktop không đổi), < 1024 ẩn "Kho"; spec `FIGMA_UI.md` 4.11; chờ người dùng duyệt
- ✅ 7.6 Thông báo realtime: cài `socket.io-client`; `components/realtime.tsx` (client) đặt trong Header `Account` (Suspense), Server Component truyền `getToken()` xuống → `io(API_URL, { auth: { token } })`, `key={token}` (become-seller → kết nối lại), đăng xuất → unmount → disconnect; `order.created` → toast "Đơn hàng mới #..." (chỉ seller), `order.status_changed` → toast cho bên không thực hiện (`changedBy ≠ mình`), link tới chi tiết đơn buyer/seller; chấm số trên Bell (bấm → xoá), toast tự ẩn 6s, tối đa 3; mọi event + reconnect → `router.refresh()`. Build + tsc PASS, test Chrome headless 15/15 PASS (compose `--profile app`)
- 🐞 Toast "Đơn hàng mới" đếm số dòng thay vì tổng số lượng → sửa cộng `quantity`

### 2026-11-02
- ✅ Docs: thêm mục "▶ Phiên sau bắt đầu từ đây" ở đầu file (trạng thái chưa commit, cách chạy, kế hoạch 7.6)
- ✅ 7.5 FE seller theo Figma: khung `/seller` (sidebar Kênh người bán, `session.requireSeller`: chưa đăng nhập → login, BUYER → `/account`); `/seller/products` (tìm tên, chip danh mục, 10/trang, Badge Đang bán / Hết hàng, rỗng → Empty State), `/seller/products/new` + `/[id]/edit` (`ProductForm` + Server Action `lib/product-actions.ts`: kiểm tra field tiếng Việt, rỗng → null, 403/404), modal xoá; `/seller/orders` (tab trạng thái, tên người mua, Doanh thu đơn) + `/seller/orders/[id]`; `components/order-buttons.tsx` thay `cancel-order-button` (nút theo luồng PENDING → CONFIRMED → SHIPPING → DELIVERED / huỷ, dùng chung buyer), `order-actions.changeOrderStatus` (400/403/409 → "Đơn vừa được cập nhật"); tách `OrderStatusCard`, `OrderInfo`, `OrderItems` dùng chung chi tiết đơn buyer/seller; `/account` thêm Trở thành người bán / Kênh người bán. Build + tsc PASS, test Chrome headless 29/29 PASS (7.4 chạy lại 27/27)
- 🐞 Sửa: buyer huỷ đơn mà seller vừa xác nhận → backend 403, trước đó hiện message tiếng Anh và câu báo mất khi trang refresh → giữ `OrderButtons` luôn mount + gộp 403
- ✅ 7.4 FE theo Figma: `/cart` (nhóm theo seller + tên shop qua `/auth/users?ids`, stepper → PATCH, xoá item / xoá tất cả, cảnh báo "Chỉ còn N" khi tồn kho giảm, sp không còn bán → khoá nút Đặt hàng, giỏ trống), số giỏ trên Header; `/checkout` (Đơn i/K, `POST /orders`, banner lỗi 409/404/400) → `/checkout/success?ids=`; `/orders` (tab trạng thái, 10/trang, huỷ đơn PENDING) + `/orders/[id]` (Status Step, CANCELLED, 400/403/404 → not-found); `session.authed()` (chưa đăng nhập / 401 → login `?next`), Server Action gọi `refresh()` để cập nhật Header; component dùng chung `components/order.tsx`, `cancel-order-button.tsx` (cho 7.5). Build PASS, test Chrome headless (playwright-core) 27/27 PASS: 2 seller tạo qua API, thêm giỏ / Mua ngay, đổi SL, seller xoá sp + giảm stock, 409 → trả stock → đặt 2 đơn, tab, huỷ đơn → hoàn stock
- ⚠️ Next 16 (`cacheComponents`) giữ trang trước trong DOM ẩn (`display: none`) → test tự động đếm phần tử phải lọc phần tử hiển thị
- ✅ 7.3 FE theo Figma: trang chủ (hero tĩnh, chip danh mục, 18 sp mới + "Xem thêm" tải trang kế ở client), `/search` (sidebar danh mục, `?search&categoryId&page`, 20/trang, rỗng → Empty State + gợi ý danh mục), `/products/[id]` (breadcrumb, giá, stepper, tên seller qua `/auth/users/:id`, mô tả, 6 sp cùng danh mục, Thêm vào giỏ / Mua ngay → Server Action `POST /cart/items`, chưa đăng nhập → login `?next`, 400 → "Chỉ còn N"), `/shop/[sellerId]` (tìm trong shop, chip danh mục, 12/trang); component ProductCard, Pagination, EmptyState, Breadcrumb, QuantityStepper, ô tìm kiếm Header giữ từ khoá; `not-found.tsx`, `error.tsx`; build PASS, test trình duyệt PASS (seed 36 sp: 3 user demo `*@demo.com`/123456, admin nâng role bằng SQL)
- ⚠️ Chạy `next build` khi `next dev` đang chạy từng làm dev server lỗi "Jest worker ... child process exceptions" → restart `pnpm dev`
- ✅ 7.2 Auth FE: login / register / quên + đặt lại mật khẩu / Google callback theo Figma; JWT lưu cookie httpOnly qua Server Action (`lib/auth-actions.ts`, `lib/session.ts`), Header Guest/Logged in (Suspense), menu user theo role, trang `/account` (chưa đăng nhập → `/login?next=`); test trình duyệt PASS: đăng ký, 409 email trùng, sai mật khẩu, `?next`, đăng xuất, quên → link log → đặt lại (không khớp / thành công / token sai), callback token sai → `/login?error=google`
- ✅ 1.14 Google callback redirect `FRONTEND_URL/auth/callback#token=...` (lỗi/huỷ → `/login?error=google`), forgot password log link reset đầy đủ; compose thêm `FRONTEND_URL`; build PASS, rebuild container, callback sai → 302 PASS
- ✅ 7.1 `apps/web`: Next.js 16.4 + Tailwind 4 (create-next-app, gộp vào pnpm workspace, port 3005), token Figma → `@theme`, font Be Vietnam Pro, Header (guest) + Footer theo Figma, component Button/Input/Badge/Chip, `api()` + types + `formatPrice`; build PASS, chụp màn hình so Figma khớp; chưa test gọi API thật (Docker tắt) → test ở 7.2/7.3
- ✅ 7.0a Người dùng duyệt màn 8–12 (seller, tài khoản, admin, auth)
- ✅ 7.0b xong luồng 4 Giỏ (`cart/update` + `action_type`, giỏ nhóm theo shop, chọn item để mua), luồng 1 Checkout (`place_order` trả 1 `checkoutid` + nhiều `orderids` = 1 đơn / shop, khớp thiết kế project), luồng 5 Đơn mua (tab theo `list_type`, API đếm badge, thông báo polling); đề xuất (chưa thêm task): sort `GET /products`, mua 1 phần giỏ, `GET /orders/count`; làm sau (người dùng chốt): biến thể sp, voucher, địa chỉ + phí ship, thanh toán online
- 🔄 7.0b Shopee bằng REA (gắn Chrome người dùng qua CDP :9222): xong luồng 2 Search (`search_items` sort `by`/offset `newest`, filter động, shop liên quan), gợi ý thêm sort cho `GET /products`; luồng 3 tự động bị Shopee chặn anti-bot (`/verify/traffic/error`) → dừng, luồng 1, 3, 4, 5 chuyển sang người dùng tự ghi HAR; xong luồng 3 Chi tiết sp từ HAR (`pdp/get_pc` BFF, biến thể `models`, `select_variation_pc`)
- ✅ 1.16 `GET /auth/users/:id` + `GET /auth/users?ids=a,b` (public, tối đa 100, trả `{ id, fullName, role }`, không email). Test 8 case PASS trực tiếp :3001 và qua Gateway (Docker), newman auth 9/9

### 2026-11-01
- ✅ 1.15 `POST /auth/become-seller` (BUYER → SELLER, trả token mới), `PATCH /auth/users/:id/role` (ADMIN, không tự đổi mình), seed ADMIN từ `ADMIN_EMAIL`/`ADMIN_PASSWORD` khi khởi động (thêm vào `.env` + compose); copy `roles.guard.ts` sang auth-service. Test 12 case PASS trực tiếp :3001 và qua Gateway (Docker), seller mới tạo/xoá sản phẩm PASS, newman auth 9/9
- ✅ 8.2 `infrastructure/docker-compose.yml`: profile `app` thêm 3 job migrate (target `migrate`, Postgres healthcheck) + 5 service, chỉ Gateway public :3000, service gọi nhau bằng tên container, secret qua biến môi trường (mặc định dev); Dockerfile cài `openssl` cho Prisma. Build 8 image lần lượt PASS, migrate PASS, newman qua Gateway: auth 9/9, order 44/44, product 26/30 (4 request internal :3002 không public, đúng thiết kế)
- ⚠️ Sự cố: build song song 5 image làm đầy ổ đĩa → Docker Desktop hỏng (VM I/O error); người dùng dọn đĩa, khởi động lại Docker, `docker builder prune` + `image prune`, build lần lượt
- ✅ 0.5 Đồng bộ PROGRESS.md với code: đánh dấu xong 2.4–2.7, 6.1, 8.1 (code có từ commit `1eb0f46` ngày 2026-10-27 nhưng chưa ghi), task kế tiếp → 8.2

### 2026-10-28
- ⬜ 7.0b Lên kế hoạch phân tích luồng Shopee bằng REA (`docs/SHOPEE_FLOW_ANALYSIS.md`), làm tiếp sau
- ✅ 7.0a-w Sao chép Register, Forgot (+ Sent), Reset (+ States) sang `01 Buyer` (x âm, trái Login), nối lại 16 link + Login buyer: Quên mật khẩu, Đăng ký, Header Đăng ký; Tài khoản: Đổi mật khẩu → Forgot
- ✅ 7.0a-o–u Figma: Seller Products/Orders rỗng, Seller Order Detail, Account + User Menu (overlay), Admin Categories (+ form/xoá modal), caption "Mua ngay", Empty State thêm property `Icon`, Toast master cao 62px; prototype page `01` +14 link, page `02` +47 link/overlay + flow Admin
- ✅ 7.0a-n Rà soát UI Figma ↔ backend: thêm checklist F (task UI) vào `FIGMA_UI.md`; thêm task backend 1.14 (bug OAuth callback trả JSON), 1.15 (trở thành SELLER), 1.16 (API tên user), 3.10 (upload ảnh), 4.9 (Mua ngay); `CLAUDE.md` bỏ quyền tự push
- ✅ 7.0a-m Prototype: nút Google thiếu bước OAuth redirect → thêm frame `Google OAuth — Redirect` trên `01 Buyer` và `02 Seller & Auth` (After delay 1.5s → trang đích, Huỷ → Login)
- ✅ 7.0a-l Prototype `02 Seller & Auth`: clone Login (Seller), frame Seller Orders — Confirmed, Delete Modal làm overlay; 2 flow (Seller, Auth), seller 18 link + 5 overlay + 2 close, auth 19 link
- ✅ 7.0a-h, i Figma page `02 Seller & Auth`: Seller Products, Product Form, Delete Modal, Seller Orders (+ toast `order.created`), Register, Forgot Password (+ Sent), Reset Password (+ States); người dùng duyệt màn 2–7
- ✅ 7.0a-k Prototype Figma: vẽ Login + Order Detail — Delivered, toast realtime vào trong frame, 28 link + flow start "Buyer: Đăng nhập → Mua hàng → Hoàn thành đơn"; nâng plugin figma-ui-mcp lên 2.5.30 (bản 2.1 không có setReactions; Figma MCP chính thức hết lượt)
- ✅ 7.0a-j Thêm mục "Checklist task Figma" vào `docs/FIGMA_UI.md`
- ✅ 7.0a-d–g Figma (figma-ui-mcp) page `01 Buyer`, xếp ngang sau Product Detail: Seller Storefront, Cart (+ Empty), Checkout (+ Error Banners 409/404), Order Success, Order History (+ Empty), Order Detail (+ Cancelled) + Toast realtime; dùng component/variables/text style của `00 Design System`, chỉ field backend có
- ✅ 7.0a-b, c Figma: component Pagination Item, Quantity Stepper, Tab, Empty State, Toast, Status Step, Footer; màn Search (+ empty), Product Detail. Gói Starter giới hạn 3 page (gộp màn buyer vào page `01 Buyer`) và hết lượt MCP → d–g viết spec trong `docs/FIGMA_UI.md`
- ✅ 7.0a-a Figma (file AtzitVsFhYGlEBL0l0mgm6): page `00 Design System` (20 biến màu, 12 biến spacing/radius, 11 text style Be Vietnam Pro, 2 shadow, component Icon/Button/Badge/Input/Category Chip/Product Card/Header) + page `01 Homepage` (desktop 1440, chỉ dùng field backend có); lưu workflow vào `docs/FIGMA_UI.md`
- ✅ 7.0 Tạo `docs/FIGMA_UI.md` (khung trống để thiết kế UI bằng Figma trước khi code frontend)

### 2026-10-26
- ✅ 5.6 Script `apps/realtime-service/test/realtime-flow.mjs` (`pnpm test:flow`): 11 check PASS cả trực tiếp :3004 lẫn qua Gateway, transport websocket + polling, sau restart RabbitMQ vẫn nhận event; regression newman auth 9/9, product 30/30, order 44/44 PASS
- ✅ 5.5 Gateway proxy `/socket.io` (polling + upgrade) bằng `http-proxy-middleware` → `REALTIME_SERVICE_URL`; Realtime tắt → 504
- ✅ 5.1–5.4 realtime-service (:3004, không DB): Socket.IO gateway, middleware verify JWT (`auth.token` hoặc header `Authorization`, sai → connect_error `Unauthorized`), join room `user:{id}`; consumer RabbitMQ (queue exclusive riêng mỗi instance, bind `order.*`) → emit `order.created` / `order.status_changed` tới room buyer + seller của đơn
- Push code commit `c490f24` (4.8 + 2.3)
- ✅ 2.3 Gateway proxy `cart{/*path}`, `orders{/*path}` → Order Service (`ORDER_SERVICE_URL`); Order Service tắt → 503 PASS; regression auth 9/9, product 30/30 qua Gateway PASS
- ✅ 4.8 Postman collection Order (`postman/order-service.postman_collection.json`, 44 request qua Gateway: cart, tạo đơn 2 seller, list/detail/403, đổi trạng thái đủ luồng, hoàn stock, cleanup), newman 44/44 (60 assertion) PASS → Phase 4 xong
- Build lại 4 app PASS

### 2026-10-25
- ✅ 4.7 RabbitMQ: `amqplib` + `amqp-connection-manager` (auto reconnect), global `EventsService`, topic exchange `orders` (durable), message JSON persistent; `order.created` (payload = Order kèm items, 1 event/đơn) sau transaction tạo đơn, `order.status_changed` `{orderId,buyerId,sellerId,from,to,changedBy}` sau đổi trạng thái; publish không await (không làm chậm/lỗi request). Test PASS: queue bind `#` nhận đủ 2 created + 2 status_changed, đổi sai (400) không có event, RabbitMQ stop → POST /orders vẫn 201 (15ms), start lại → event được gửi bù
- ✅ 4.6 `GET /orders` (đơn của buyer), `GET /orders/seller` (SELLER/ADMIN, đơn có sellerId = mình), `GET /orders/:id` (buyer/seller của đơn hoặc ADMIN, khác → 403); list có page/limit/status, mới nhất trước, kèm items. Test 19 case PASS
- ✅ 4.5 `PATCH /orders/:id/status`: PENDING→CONFIRMED|CANCELLED, CONFIRMED→SHIPPING|CANCELLED, SHIPPING→DELIVERED; ADMIN / seller chủ đơn đổi, buyer chủ đơn chỉ huỷ khi PENDING; updateMany theo status cũ (đổi đồng thời → 409); huỷ → release stock. Test 20 case PASS (403/400/404, stock hoàn đúng, 5 huỷ đồng thời → hoàn stock 1 lần)
- ✅ 4.4 Create order `POST /orders`: giỏ → reserve (Product internal API) → tách Order theo seller (total Decimal, snapshot name/price) + xoá giỏ trong 1 transaction; lỗi sau reserve → release; checkout trùng → 409 (deleteMany count ≠ số item). Test PASS: 401, giỏ rỗng 400, 2 seller → 2 đơn (24 / 21.75), stock trừ đúng, thiếu stock 409 rollback + giữ giỏ, sp đã xoá 404, 5 request đồng thời → 1×201 + 4×409 stock trừ 1 lần, product down 503
- ⚠️ Sự cố: ~26 watcher `nest start` tồn đọng từ các lần test (pkill pattern sai) → hết file descriptor hệ thống (30518/30720), Bash lỗi; đã kill, còn 6830
- ✅ 4.3 Cart API: `GET/DELETE /cart`, `POST /cart/items` (cộng dồn), `PATCH/DELETE /cart/items/:productId`; kiểm tra sản phẩm tồn tại + đủ stock qua `ProductClient` (HTTP `GET /products/:id`); GET trả kèm product (null nếu đã xoá); curl 16 case PASS (401/400/404/503/204). Lưu ý: Prisma 7 `migrate dev` không tự generate → chạy `prisma generate`
- ✅ 4.2 Model order_db + migration `init`: Cart (userId unique), CartItem (unique cartId+productId), Order (buyerId, sellerId, status, total Decimal), OrderItem (snapshot name/price); quyết định: checkout giỏ nhiều seller → tách nhiều Order (seller chỉ quản lý đơn của mình); build PASS
- ✅ 4.1 Scaffold order-service: copy khung product-service (bỏ cache/category/product/internal guard, ioredis, mapped-types), port 3003, `order_db`, `.env` thêm `PRODUCT_SERVICE_URL`; build PASS, start PASS (`GET :3003` → Hello World!, Prisma connect OK)
- ✅ 3.9 Postman collection Product (30 request qua Gateway + internal :3002), newman 30/30 (38 assertion) PASS; regression auth collection qua Gateway 9/9 PASS → Phase 3 xong
- ✅ 3.8 `POST /internal/products/reserve` (trừ stock nhiều item trong 1 transaction, `updateMany where stock >= qty`, thiếu → 409, không có → 404, trả giá/seller) + `release` (hoàn stock); `InternalGuard` header `x-internal-key`; Gateway không proxy `/internal`; test 10 request song song stock 5 → đúng 5 thành công PASS
- ✅ 3.7 Redis cache (ioredis) cho list/detail, TTL 60s, key gắn version `products:version` → create/update/delete product + sửa/xoá category tăng version; Redis chết → đọc DB; test hit/invalidate/TTL/fallback PASS
- ✅ 2.2 Gateway proxy `/products{/*path}`, `/categories{/*path}` → Product Service (`PRODUCT_SERVICE_URL`); test qua :3000 CRUD/list/detail/401/400/404/503 PASS
- ✅ 3.6 `GET /products/:id` (public, ParseUUIDPipe, kèm category, không có → 404); build PASS, test 200/404/400 PASS
- ✅ 3.5 `GET /products` (public): page/limit (max 100), lọc categoryId/sellerId, search insensitive; bật `transform: true` cho ValidationPipe; build PASS, test list + regression PASS
- ✅ 3.4 CRUD Product: `POST/PATCH/DELETE /products`, check chủ sở hữu (ADMIN bỏ qua), cài `@nestjs/mapped-types`; build PASS, curl 18 case PASS
- ✅ 3.3 CRUD Category: `RolesGuard` + `@Roles`, `GET/POST/PATCH/DELETE /categories`; build PASS, curl 15 case PASS (401/403/409/400/404/204)
- Sửa context: register không nhận `role`

### 2026-10-24
- Người dùng commit `42359de` (product-service 3.1–3.2). Ghi mục "Làm tiếp từ đây" để hôm sau tiếp tục 3.3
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
