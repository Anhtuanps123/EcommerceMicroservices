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
| 2 | API Gateway | ✅ (proxy, verify JWT, rate limit, logging, CORS) |
| 3 | Product Service | ✅ |
| 4 | Order Service + RabbitMQ | ✅ |
| 5 | Realtime Service | ✅ |
| 6 | packages/shared | ✅ |
| 7 | Frontend Next.js | ⬜ |
| 8 | Docker hoá toàn bộ app | 🔄 |
| 9 | CI, load test, deploy, báo cáo | ⬜ |

**Đang làm:** —
**Task kế tiếp:** 8.2 docker compose chạy toàn bộ hệ thống

**Hướng đi (người dùng chốt 2026-10-26):** làm xong toàn bộ backend trước (Phase 5, 2.4–2.7, 6, 8); việc phụ / lỗi cần UI (1.10–1.13, OAuth redirect về frontend...) để sau khi có UI mới fix.

Ghi chú chạy test:
- Bật Docker (`docker compose -f infrastructure/docker-compose.yml up -d`), rồi `cd apps/<service> && pnpm start:dev` (hoặc `pnpm build && node "$PWD/dist/main.js"`).
- Tắt service: `pkill -f "EcommerceMicroservices/.*@nestjs\+cli"` (`pkill -f "nest start"` KHÔNG khớp); service chạy bằng `node dist/main.js` (đường dẫn tương đối) → tắt theo port: `kill $(lsof -ti tcp:3000 -sTCP:LISTEN)`.
- User test: `admin@test.com` / `seller@test.com` (pass `123456`, role set bằng SQL trong `auth_db`, register không nhận role).
- Clone mới / sửa `packages/shared`: chạy `pnpm build:shared` (service import `dist/`); `pnpm build` ở root build tất cả theo thứ tự phụ thuộc
- Postman: `pnpm dlx newman run postman/<file>` (chạy ngoài repo nếu `EBADDEVENGINES`); cả 3 collection chạy qua Gateway :3000.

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

### Phase 2 – API Gateway (:3000) ✅
- ✅ 2.1 Proxy `/auth/*` → Auth Service, upstream chết → 503
- ✅ 2.2 Proxy `/products/*`, `/categories/*` → Product Service
- ✅ 2.3 Proxy `/cart/*`, `/orders/*` → Order Service
- ✅ 2.4 Verify JWT tại Gateway, truyền user (id/role) xuống service
- ✅ 2.5 Rate limit
- ✅ 2.6 Logging request
- ✅ 2.7 CORS cho frontend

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

### Phase 4 – Order Service (:3003, order_db) ✅
- ✅ 4.1 Scaffold NestJS + Prisma (copy khung product-service, port 3003, `order_db`)
- ✅ 4.2 Model Cart, CartItem, Order, OrderItem, OrderStatus
- ✅ 4.3 Cart API (thêm/sửa/xoá item)
- ✅ 4.4 Create order (gọi Product Service lấy giá + kiểm tra stock qua HTTP)
- ✅ 4.5 Cập nhật trạng thái đơn (SELLER/ADMIN, buyer huỷ đơn PENDING)
- ✅ 4.6 Lịch sử đơn của buyer / đơn của seller
- ✅ 4.7 Publish `OrderCreated`, `OrderStatusChanged` lên RabbitMQ
- ✅ 4.8 Postman collection

### Phase 5 – Realtime Service (:3004) ✅
- ✅ 5.1 Scaffold NestJS + Socket.IO
- ✅ 5.2 Xác thực JWT khi connect socket
- ✅ 5.3 Consume event từ RabbitMQ
- ✅ 5.4 Push thông báo đơn hàng tới đúng buyer/seller
- ✅ 5.5 Gateway proxy WebSocket `/socket.io` → Realtime (proxy hiện tại dùng fetch, không hỗ trợ upgrade)
- ✅ 5.6 Test end-to-end: tạo/đổi trạng thái đơn → buyer/seller nhận event qua socket

### Phase 6 – packages/shared ✅
- ✅ 6.1 Type chung: JWT payload, Role, tên event RabbitMQ

### Phase 7 – Frontend Next.js ⬜
- ⬜ 7.1 Setup Next.js + Tailwind
- ⬜ 7.2 Auth: login/register/Google/quên mật khẩu
- ⬜ 7.3 Danh sách + chi tiết sản phẩm
- ⬜ 7.4 Giỏ hàng + đặt hàng
- ⬜ 7.5 Trang seller: quản lý sản phẩm, đơn hàng
- ⬜ 7.6 Thông báo realtime

### Phase 8 – Docker hoá ⬜
- ✅ 8.1 Dockerfile cho từng service
- ⬜ 8.2 docker-compose chạy toàn bộ hệ thống

### Phase 9 – CI / Hiệu năng / Deploy ⬜
- ⬜ 9.1 GitHub Actions: build + test
- ⬜ 9.2 Load test k6 (có/không Redis cache)
- ⬜ 9.3 Deploy Cloud / VPS
- ⬜ 9.4 Báo cáo đánh giá hiệu năng & khả năng mở rộng

---

## 3. Vấn đề còn treo
- Image service có Prisma ~880MB: Prisma CLI (peer của `@prisma/client`) vẫn nằm trong node_modules prod → tối ưu sau nếu cần
- CORS chỉ chặn trình duyệt đọc response; WebSocket không bị CORS → an toàn nhờ JWT (token không nằm trong cookie)
- ObserveModule tự thêm "Trace ID" vào log và lấy `x-request-id` client gửi (không phải rid của Gateway) → xử lý cùng 1.13
- Service chưa log theo `x-request-id` (chỉ Gateway log)
- Rate limit theo `req.ip`: deploy sau proxy/load balancer phải bật `trust proxy`, không thì mọi user chung 1 IP; `/socket.io` không qua rate limit (proxy đăng ký trước)
- Service vẫn tự verify JWT, chưa dùng `x-user-*` từ Gateway; muốn chỉ tin header thì phải chặn truy cập trực tiếp service (Docker network, task 8)
- Realtime: event phát lúc client mất kết nối / realtime-service tắt thì mất (queue exclusive) → frontend reconnect nên gọi lại API lấy đơn; chạy nhiều instance realtime vẫn đúng (mỗi instance nhận đủ event)
- Event RabbitMQ: khi RabbitMQ chết, message chờ trong RAM của order-service → order-service restart lúc đó thì mất event (cân nhắc outbox pattern nếu cần)

- Forgot password chưa gửi email thật (đang log token ra console)
- `JWT_SECRET` còn giá trị mẫu
- `ObserveModule` còn placeholder `YOUR_APP_KEY` (auth-service, api-gateway, product-service)
- Google OAuth: callback đang trả JSON; khi có frontend cần redirect về frontend kèm token
- Chưa có cách tạo ADMIN/SELLER qua API (register luôn BUYER) → đang set tay trong DB; cần seed admin hoặc API đổi role
- `INTERNAL_API_KEY` đang là giá trị mẫu → đổi trước khi deploy; Docker hoá thì không public port 3002 ra ngoài
- Cache: Redis chết lúc ghi → không tăng được version → sau khi Redis sống lại có thể trả dữ liệu cũ tối đa 60s (TTL)
- Search sản phẩm dùng ILIKE `%...%`, index `name` (btree) không có tác dụng → cân nhắc pg_trgm khi load test (9.2)
- Google OAuth: state chưa gắn cookie trình duyệt (chống login-CSRF chưa đầy đủ)

---

## 4. Nhật ký (mới nhất ở trên)

### 2026-10-26
- ✅ 8.1 1 `Dockerfile` ở root dùng chung (`--build-arg APP=<service>`), multi-stage `node:24-slim` + pnpm 12.10.1: build (install `--filter APP...` + shared, `prisma generate` nếu có schema, build, `pnpm deploy --prod --legacy /out`) → runtime (chỉ `dist` + node_modules prod, user `node`, `node dist/main.js`); target `migrate` chạy `prisma migrate deploy`. `.dockerignore` loại `.env`, node_modules, dist, generated. Thêm `"files": ["dist"]` cho 5 app + shared (deploy chỉ copy dist). Build 5/5 OK (gateway/realtime ~430MB, auth/product/order ~880MB, migrate 2.2GB); chạy container trỏ infra máy host: register (bcrypt)/login/products/socket.io qua gateway container OK, migrate "No pending migrations"
- ✅ 6.1 `packages/shared` (`@ecommerce/shared`, build tsc → `dist/`): `Role`, `JwtPayload` (role: Role), `ORDER_EXCHANGE`, `ORDER_CREATED`, `ORDER_STATUS_CHANGED`, `OrderStatus`, `OrderEvent`, `OrderStatusChangedEvent`; 5 service dùng `workspace:*`, bỏ 5 bản copy `JwtPayload` + hằng số event ở order/realtime; `@Roles(...)` kiểm tra kiểu `Role`, publish `order.status_changed` `satisfies OrderStatusChangedEvent`. Root script `build` (`pnpm -r build`, shared build trước) + `build:shared` (`prepare` không chạy khi `pnpm install` "up to date" → không dùng). Build 6/6 PASS, regression auth 9/9, product 30/30, order 44/44, realtime 11/11 PASS
- ✅ 2.7 CORS Gateway: `app.enableCors` whitelist `CORS_ORIGINS` (dev `http://localhost:3005`, Next.js phải đổi port vì 3000 là Gateway), allow `Authorization, Content-Type`, expose `x-request-id, X-RateLimit-*, Retry-After`, preflight 204 tại Gateway (không proxy, không tính rate limit); áp cả `/socket.io` → bỏ `cors: true` ở Realtime. Test curl (origin lạ không có `Access-Control-Allow-Origin`) + Chrome headless thật: trang :3005 login/orders/socket OK, trang :3006 bị chặn; regression auth 9/9, product 30/30, order 44/44, realtime 11/11 PASS → Phase 2 xong
- ✅ 2.6 Gateway log request (`src/logging/request-logger.ts`, `app.use` đầu tiên nên log cả 404/429/socket.io): 1 dòng/request khi xong `METHOD path status ms ip user rid`, ≥500 error, ≥400 warn; không log query string; `x-request-id` luôn tạo mới, trả về client + forward xuống service. Test: rid upstream nhận = rid log = header client, client gửi `x-request-id` giả bị bỏ; log đủ 200/401/404/429/503/socket.io; regression auth 9/9, product 30/30, order 44/44, realtime 11/11 PASS
- ✅ 2.5 Rate limit Gateway: middleware fixed window 60s theo IP, đếm bằng Redis (`INCR` + `EXPIRE`, nhiều instance dùng chung); chung `RATE_LIMIT` (mặc định 300/phút), `/auth/login|register|forgot-password|reset-password` riêng `AUTH_RATE_LIMIT` (mặc định 20, `.env` dev = 100 để chạy hết test); vượt → 429 + `Retry-After`, luôn trả `X-RateLimit-Limit/Remaining`; Redis chết → không chặn. Fix khi test: `req.path` trong middleware không phải path đầy đủ → dùng `originalUrl`; chuẩn hoá lowercase + bỏ `/` cuối (trước đó `/Auth/login/` lách được). Test limit nhỏ PASS; regression auth 9/9, product 30/30, order 44/44, realtime 11/11 PASS
- ✅ 2.4 Gateway verify JWT (`@nestjs/jwt`, `JWT_SECRET` trùng auth) trong `ProxyService`: không token → cho qua (route public, service tự chặn), token sai/hết hạn/không phải Bearer → 401 ngay tại Gateway (không gọi service); hợp lệ → forward `Authorization` + `x-user-id/email/role`; client tự gửi `x-user-*` bị bỏ. Service vẫn tự verify JWT (chưa tin header). Test: echo server thấy đúng header, product tắt + token sai → 401; regression auth 9/9, product 30/30, order 44/44, realtime 11/11 PASS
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
