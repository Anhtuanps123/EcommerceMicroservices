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
| 9 | CI, load test, deploy, báo cáo | 🔄 (9.1, 9.2 xong; 9.5 còn đổi secret khi deploy) |
| 10 | Các luồng Figma mở rộng (sau bộ MVP Phase 7) | 🔄 (10.1–10.7, 10.15 xong) |

**Đang làm:** — (10.7 xong 2026-11-25; kế tiếp 10.8 Wishlist + theo dõi shop)
**Task kế tiếp:** 1.18 Google login (compose) → 1.10 gửi email thật (chờ Gmail App Password) → 9.3 Deploy Cloud / VPS (kèm 9.5c đổi secret thật) → 9.4 Báo cáo hiệu năng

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
- ⬜ 1.11 Refresh token / thu hồi token cũ khi đổi role (tuỳ chọn)
- ⬜ 1.12 Đổi `JWT_SECRET`, `INTERNAL_API_KEY` thật (làm khi deploy 9.3, đặt trong `.env` server)
- ✅ 1.13 Xử lý `ObserveModule` placeholder `YOUR_APP_KEY` (cả 5 service) → đọc `OBSERVE_APP_KEY`/`OBSERVE_APP_SECRET` từ env, không có thì không bật
- ✅ 1.14 🐞 Google callback trả JSON `{ accessToken }` tại Gateway → trình duyệt kẹt ở trang JSON, frontend không lấy được token; sửa: redirect về `FRONTEND_URL/auth/callback#token=...` (phát hiện khi rà UI 2026-10-28)
- ✅ 1.15 Cách trở thành SELLER: register luôn BUYER, role chỉ set tay trong DB → API đăng ký bán hàng / ADMIN đổi role + seed ADMIN (UI Kênh người bán cần)
- ✅ 1.16 API public thông tin user (`fullName`) theo id → UI hiện tên shop / tên người mua thay cho `#<6 ký tự id>`
- ⬜ 1.17 Google OAuth: gắn state vào cookie trình duyệt (chống login-CSRF) (tuỳ chọn)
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
- ⬜ 3.10 Upload ảnh sản phẩm (tuỳ chọn; hiện form seller chỉ nhập link `imageUrl`)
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
- ⬜ 4.9 "Mua ngay": `POST /orders` luôn đặt cả giỏ → thêm đặt theo danh sách item / 1 sản phẩm (tuỳ chọn; nếu không làm thì UI đổi nút, xem `FIGMA_UI.md`)
- ⬜ 4.10 Outbox pattern cho event RabbitMQ (không mất event khi RabbitMQ chết + order-service restart) (tuỳ chọn)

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
- ✅ 9.1 CI GitHub Actions `.github/workflows/ci.yml` (push main / PR): pnpm (theo `packageManager`) + Node 24 + cache → `install --frozen-lockfile` → `prisma generate` (auth/product/order, `DATABASE_URL` giả) → `pnpm build` (shared → 5 service + web) → `pnpm -r test`. Verify local: generate, build 6 package, test 5/5 PASS; `next build` (bản sao, API không truy cập được) PASS. Chưa chạy lint (oxlint đang lỗi realtime)

### Phase 8 – Docker hoá ✅
- ✅ 8.1 Dockerfile dùng chung cho 5 service (`--build-arg APP`, stage `migrate`)
- ✅ 8.2 docker-compose chạy toàn bộ hệ thống (`--profile app`, job migrate, chỉ Gateway public :3000)
- ✅ 8.3 Web Next.js vào Docker (phát sinh 2026-11-25): `apps/web/Dockerfile` (output standalone), service `web` :3005 trong compose profile `app`, SSR gọi Gateway qua `API_INTERNAL_URL=http://api-gateway:3000`, trình duyệt gọi `NEXT_PUBLIC_API_URL` (build arg, mặc định localhost:3000); build xong, http://localhost:3005 trả 200

### Phase 9 – CI / Hiệu năng / Deploy 🔄
- ✅ 9.1 GitHub Actions: build + test (`.github/workflows/ci.yml`)
- ✅ 9.2 Load test k6 (có/không Redis cache) — `loadtest/`, kết quả ở AGENT_CONTEXT mục LOAD TEST
- 🔄 9.5 🐞 Sửa lỗi trước deploy (phát sinh 2026-11-09)
  - ✅ a. Lint realtime `no-floating-promises` (`realtime.gateway.ts:30`) + script `lint` ở root + bước lint trong CI
  - ✅ b. 1.13 ObserveModule placeholder
  - ⬜ c. 1.12 secret thật (khi deploy)
- ⬜ 9.3 Deploy Cloud / VPS
  - ⬜ a. Email quên mật khẩu (1.10): đặt `SMTP_*`, `MAIL_FROM` trong `.env` server (cấu hình 1 lần, người dùng không cần làm gì); Gmail chỉ cho demo (~500 mail/ngày, dễ vào Spam) → production dùng Brevo / Resend / SendGrid, gửi từ `no-reply@<domain>` (chỉ đổi env, không sửa code)
  - ⬜ b. `FRONTEND_URL` = domain thật (link reset mật khẩu + redirect Google), `GOOGLE_CALLBACK_URL` = domain Gateway thật (thêm vào Authorized redirect URIs trên Google Console), `CORS_ORIGINS` = domain web
  - ⬜ c. Secret (`SMTP_PASS`, `GOOGLE_CLIENT_SECRET`, `JWT_SECRET`, `INTERNAL_API_KEY`) chỉ để trong `.env` server, không commit
- ⬜ 9.4 Báo cáo đánh giá hiệu năng & khả năng mở rộng

### Phase 10 – Các luồng Figma mở rộng 🔄

> Rà soát qua `figma-ui-mcp` ngày 2026-11-25. Phase 7 chỉ hoàn tất bộ MVP ban đầu. Các frame dưới đây đã có trên Figma nhưng chưa có luồng hoàn chỉnh trong code; mỗi task gồm schema/migration, API/ủy quyền, UI buyer/seller liên quan và test nghiệp vụ. Các frame mới chủ yếu là desktop 1440; cần thiết kế/duyệt responsive trước khi code mobile/tablet. ID frame giúp tra đúng màn trong Figma.

- ✅ 10.1 Sổ địa chỉ người mua: CRUD nhiều địa chỉ, địa chỉ mặc định, chọn/tạo/sửa tại checkout, lưu snapshot người nhận + số điện thoại + địa chỉ vào từng đơn; trạng thái chưa có địa chỉ phải chặn đặt hàng. Figma `69:5152`, `69:5181`, `69:5374`, `69:5600`, `69:5824`. Form có nút lấy vị trí trình duyệt: xin quyền GPS, cho sửa dữ liệu sau tự điền. Đã thêm Address CRUD, màn sổ địa chỉ/checkout và snapshot địa chỉ vào Order.
- ✅ 10.2 Vận chuyển và thanh toán: phí ship/tổng theo từng seller, điều kiện miễn phí ship, phương thức COD và trạng thái thanh toán; lưu phí/giá cuối lúc đặt; seller nhập đơn vị vận chuyển, mã vận đơn, ngày dự kiến khi bắt đầu giao; buyer/seller xem tracking + lịch sử trạng thái. Figma `71:6071`, `71:6270`, `71:6517`, `71:6693`, `71:6802`. VNPay trên thiết kế ghi **“Sắp có”**: chỉ triển khai thanh toán online khi chốt thêm phạm vi, chưa coi là luồng đang dùng.
- ✅ 10.3 Chọn một phần giỏ và Mua ngay thực sự: tick từng item/shop, checkout chỉ item được chọn, giữ item còn lại; Mua ngay chuyển thẳng checkout với sản phẩm/phân loại/số lượng đang chọn và giữ nguyên giỏ; xử lý đồng thời tồn kho/giá và huỷ checkout. Figma `71:7030`, `71:7766`, `75:14194`, `75:17448`. Mở rộng task 4.9.
- ✅ 10.4 Ảnh sản phẩm, gallery và biến thể/SKU: upload tối đa 9 ảnh (JPG/PNG/WebP ≤ 5MB), ảnh bìa/sắp xếp; tối đa 2 nhóm phân loại × 10 lựa chọn, giá/tồn kho/SKU theo biến thể; chọn biến thể ở detail/cart/checkout, reserve stock theo SKU và snapshot phân loại trong OrderItem. Figma `71:7254`, `75:14420`, seller `71:8873`. Mở rộng task 3.10; code `Product` hiện chỉ có `imageUrl`, `price`, `stock` cấp sản phẩm.
 Đã làm: schema ProductImage/ProductVariant, CRUD + reserve/release theo SKU, giỏ theo variantId, OrderItem snapshot phân loại/SKU, UI gallery + chọn phân loại (detail), giỏ/checkout/đơn hiển thị phân loại, form seller nhiều link ảnh + bảng phân loại. **Còn:** upload ảnh file (≤ 9, JPG/PNG/WebP ≤ 5MB), test chạy thật.
- ✅ 10.5 Voucher shop/MarketHub: seller CRUD voucher, thời gian/đơn tối thiểu/hạn lượt/mỗi buyer 1 lần/giảm tiền hoặc %, voucher phí ship; buyer chọn/bỏ voucher theo đơn seller, tính và lưu discount snapshot an toàn khi checkout đồng thời; hiển thị lỗi hết hạn/không đủ điều kiện. Figma `71:7766`, `71:7988`, `75:18626`, seller `71:9249`, `71:9466`.
- ✅ 10.6 Đánh giá sản phẩm: buyer đánh giá từng OrderItem đã giao tối đa 1 lần, sao/nội dung/tối đa 5 ảnh, ẩn tên tùy chọn; seller phản hồi, product detail hiển thị điểm trung bình, phân bố sao, lọc và phân trang đánh giá. Figma `71:7254`, `71:8255`, `71:8352`, `75:17333`. Chưa có Review model/API/UI.
- ✅ 10.7 Trả hàng/hoàn tiền: buyer gửi yêu cầu trong 7 ngày sau giao (item + số lượng, lý do, mô tả, ảnh/video, tài khoản nhận hoàn); seller chấp nhận/từ chối có lý do trong 48 giờ, quá hạn tự chấp nhận; theo dõi gửi hàng về, nhận hàng, hoàn tiền, lưu bằng chứng/trạng thái và thông báo. Figma `71:8628`, `71:8821`, `75:16267`–`75:17045`, `75:19698`, seller `71:9789`, `71:10062`. `OrderStatus` hiện chỉ đến DELIVERED/CANCELLED, chưa có return workflow; cần chốt cơ chế hoàn tiền thật trước khi thực thi.
- ⬜ 10.8 Wishlist và theo dõi shop: thích/bỏ thích sản phẩm, danh sách rỗng, follow/unfollow shop, danh sách shop theo dõi; hiển thị trạng thái trên product/shop, hỗ trợ người dùng đã đăng nhập. Figma `71:11020`, `71:11502`, `71:11719`, `71:12092`, `75:17645`, `75:17878`. Chưa có model/API/UI.
- ⬜ 10.9 Chat buyer ↔ seller: hội thoại gắn shop/sản phẩm, danh sách và tìm kiếm, tin nhắn chữ/ảnh, số chưa đọc, trạng thái gửi/lỗi/mất kết nối, cập nhật realtime; UI buyer + seller. Figma `71:12416`, `75:15560`, `75:15716`, `75:15877`, `75:18057`, `75:19122`, seller `71:12603`. Realtime hiện chỉ đẩy sự kiện đơn hàng, chưa có lưu tin nhắn.
- ⬜ 10.10 Khám phá sản phẩm: lưu 20 sản phẩm xem gần đây (khách chưa đăng nhập lưu tại trình duyệt, có xoá lịch sử); gợi ý “Dành cho bạn”/bán chạy/giảm giá/sản phẩm tương tự/mua kèm dựa dữ liệu có thật, định nghĩa quy tắc xếp hạng + fallback. Figma `71:10330`, `71:11020`, `71:12876`. Homepage hiện chỉ hiện sản phẩm mới và cùng danh mục.
- ⬜ 10.11 Tìm kiếm/lọc/sắp xếp: sort liên quan/mới nhất/bán chạy/giá tăng-giảm/đánh giá, lọc khoảng giá và số sao, URL giữ filter khi phân trang, trạng thái không có kết quả sau lọc; backend query/index phù hợp. Figma `71:11719`, `71:13208`, `75:14875`, `75:18230`. Sort áp dụng cả trang shop `/shop/[sellerId]` (frame “Seller Storefront — Follow · Chat · Sort”, G-n). `GET /products` hiện chỉ lọc category/seller/tên và phân trang; UI chưa có sort/price/rating filter.
- ⬜ 10.12 Giỏ khách chưa đăng nhập: lưu ở trình duyệt, cho thêm/sửa/xoá trước đăng nhập; sau login gộp vào giỏ tài khoản, xử lý item vượt tồn kho/đã xoá, báo kết quả và không làm mất dữ liệu. Figma `71:12876`, `71:13199`, `75:18900`. Code hiện buộc đăng nhập trước thao tác giỏ.
- ⬜ 10.13 Mua lại và hoá đơn: từ đơn đã giao thêm lại item còn bán vào giỏ với giá/tồn kho hiện tại; trang hoá đơn A4 snapshot theo đơn, tải PDF/in, bao gồm seller/buyer, phân loại, phí ship, giảm giá và tổng. Figma `71:13851`, `71:13938`, `75:16047`, `75:16141`. Chưa có route/API/UI; cần xác định tính pháp lý của tên “hoá đơn” trước khi phát hành cho người dùng thật.
- ⬜ 10.14 Thiết kế/QA responsive các luồng 10.1–10.13: Figma mới chủ yếu desktop; bổ sung màn mobile 375/tablet 768, trạng thái rỗng/lỗi, buyer + seller, thiết kế thêm màn seller phản hồi đánh giá (10.6, Figma chưa có); duyệt thiết kế rồi kiểm tra luồng end-to-end ở 375/768/1440. Không đánh dấu Phase 7 responsive cũ là thiếu vì bộ màn MVP đã xong.
- ✅ 10.15 Sắp xếp frame Figma theo chức năng (chỉ đổi vị trí, giữ frame không dùng ở cột riêng); ghi cách chia vào `FIGMA_UI.md` mục Bố cục Figma

---

## 3. Vấn đề còn treo
- Lint còn 3 warning (không chặn CI): `no-misused-spread` ở `auth.service.ts:27`, `product.service.ts:50` (spread DTO class, dữ liệu vẫn đúng); `realtime-flow.mjs:15` gửi `body` với GET (body undefined)
- `apps/web` chưa có lint (7.8)
- Figma: gói Starter tối đa 3 page; vẽ bằng figma-ui-mcp (plugin bridge 2.5.30, không tính lượt MCP chính thức; Figma MCP chính thức gói Starter đã hết lượt)
- Realtime: event phát lúc client mất kết nối / realtime-service tắt thì mất (queue exclusive) → frontend reconnect nên gọi lại API lấy đơn; chạy nhiều instance realtime vẫn đúng (mỗi instance nhận đủ event)
- Event RabbitMQ: khi RabbitMQ chết, message chờ trong RAM của order-service → order-service restart lúc đó thì mất event (cân nhắc outbox pattern nếu cần)

- Forgot password chưa gửi email thật (đang log link `FRONTEND_URL/reset-password?token=...` ra console)
- `JWT_SECRET` còn giá trị mẫu
- Đổi role: token cũ vẫn mang role cũ tới khi hết hạn (1d), chưa có refresh/revoke (1.11)
- `INTERNAL_API_KEY` đang là giá trị mẫu → đổi trước khi deploy (compose đã không public 3002)
- Postman product: 4 request `/internal` gọi thẳng :3002 → fail khi chạy bằng compose (đúng thiết kế, order collection đã cover reserve/release)
- Image migrate ~2.1GB (chứa full deps của stage build); máy 8GB build song song dễ đầy đĩa → build lần lượt
- Cache: Redis chết lúc ghi → không tăng được version → sau khi Redis sống lại có thể trả dữ liệu cũ tối đa 60s (TTL)
- Search sản phẩm dùng ILIKE `%...%`, index `name` (btree) không có tác dụng → cân nhắc pg_trgm khi load test (9.2)
- Google OAuth: state chưa gắn cookie trình duyệt (chống login-CSRF chưa đầy đủ)

---

## 4. Nhật ký (mới nhất ở trên)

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
