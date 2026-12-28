# ECOMMERCE MICROSERVICES - AGENT CONTEXT

> **AGENT MUST READ FIRST**
>
> Đây là file ngữ cảnh chính của project. Agent phải đọc file này trước khi phân tích, giải thích hoặc sửa code.
> Nếu thông tin đã có ở đây thì **không hỏi người dùng giải thích lại**.
> Nếu code thực tế khác file này, hãy kiểm tra code thực tế rồi cập nhật lại file ngắn gọn.
> Khi giải thích: **ngắn gọn, đủ ý, không dài dòng**.

---

## 1. Tên đề tài

**Xây dựng nền tảng thương mại điện tử đa người bán theo kiến trúc Microservices**

Trọng tâm kỹ thuật:
- Microservices Architecture
- API Gateway
- PostgreSQL
- Prisma ORM
- Redis cache
- RabbitMQ
- Realtime communication
- Docker / Docker Compose
- Cloud deployment
- Đánh giá hiệu năng và khả năng mở rộng

Không xem đây chỉ là một web CRUD bán hàng.

---

## 2. Kiến trúc tổng thể

```text
Frontend - Next.js
        |
        v
API Gateway :3000
        |
        +----------------+----------------+----------------+
        |                |                |                |
        v                v                v                v
 Auth Service       Product Service   Order Service   Realtime Service
    :3001               :3002            :3003            :3004
        |                |                |                |
     auth_db         product_db        order_db     WebSocket + chat_db

Infrastructure:
PostgreSQL + Redis + RabbitMQ
```

Luồng chung:

```text
Client
→ API Gateway
→ Target Service
→ Database / Redis / RabbitMQ
→ Response
```

---

## 3. Vai trò các service

### API Gateway
Port: `3000`

- Điểm vào duy nhất từ frontend
- Route request tới service tương ứng
- Sau này có thể thêm JWT validation, rate limit, logging

### Auth Service
Port: `3001`
Database: `auth_db`

- Register
- Login
- Hash password
- JWT generation
- JWT verification
- Role: `BUYER`, `SELLER`, `ADMIN`

### Product Service
Port dự kiến: `3002`
Database: `product_db`

- Product
- Category
- Seller product
- Product detail
- Basic stock
- Search
- Redis cache

### Order Service
Port dự kiến: `3003`
Database: `order_db`

- Cart
- Create order
- OrderItem
- Order status
- Order history
- Publish event qua RabbitMQ

Ví dụ:

```text
Order Service
→ OrderCreated
→ RabbitMQ
→ Realtime / Notification / Inventory
```

### Realtime Service
Port dự kiến: `3004`

- WebSocket / Socket.IO
- Realtime notification
- Order status realtime
- Chat buyer ↔ seller (10.9, lưu `chat_db`)

---

## 4. Technology stack

Backend:
- NestJS
- TypeScript

Frontend:
- Next.js
- TypeScript
- Tailwind CSS

Data & Infrastructure:
- PostgreSQL
- Prisma ORM
- Redis
- RabbitMQ
- Socket.IO / WebSocket
- Docker
- Docker Compose

Tools:
- Postman
- DBeaver
- Git
- GitHub
- SourceTree

Làm sau:
- GitHub Actions
- k6
- Cloud / VPS

---

## 5. Môi trường phát triển

Máy chính:
- MacBook Pro M1
- RAM 8GB

Có thể làm tiếp trên Windows công ty.

Workflow dev ưu tiên:

```text
NestJS / Next.js → chạy local

Docker:
- PostgreSQL
- Redis
- RabbitMQ
```

Không cần chạy toàn bộ app bằng Docker khi code thường ngày.

Observability (tuỳ chọn, cả 5 service): `ObserveModule` (`@nestjs/observe`, observe.nestjs.com) chỉ bật khi có env `OBSERVE_APP_KEY` + `OBSERVE_APP_SECRET`, không có thì bỏ qua.
Integration test chạy toàn bộ bằng Docker (mục DOCKER):

```bash
docker compose -f infrastructure/docker-compose.yml --profile app up -d --build
```

---

## 6. Cấu trúc project

```text
EcommerceMicroservices/
├── apps/
│   ├── api-gateway/
│   ├── auth-service/
│   ├── product-service/
│   ├── order-service/
│   ├── realtime-service/
│   └── web/               # Frontend Next.js :3005
├── packages/
│   └── shared/            # @ecommerce/shared: Role, JwtPayload, tên exchange/event + payload RabbitMQ
├── infrastructure/
│   ├── docker-compose.yml
│   └── postgres-init.sql
├── postman/
│   ├── auth-service.postman_collection.json
│   ├── product-service.postman_collection.json
│   └── order-service.postman_collection.json
├── docs/
│   └── ECOMMERCE_MICROSERVICES_AGENT_CONTEXT.md
├── package.json
├── pnpm-workspace.yaml
└── .gitignore
```

Project dùng **pnpm workspace / monorepo style**.

---

## 7. Trạng thái hiện tại

Đã có (cập nhật 2026-10-26):

```text
apps/api-gateway   :3000  → proxy /auth/* → Auth, /products, /categories → Product, /cart, /orders → Order, /socket.io → Realtime ✅
apps/product-service :3002 → Category CRUD (ADMIN) ✅, Product CRUD + list + detail ✅, Redis cache ✅, API stock nội bộ ✅
apps/order-service :3003  → model Cart/Order, Cart API, Create order, đổi trạng thái, xem đơn, RabbitMQ event ✅
apps/realtime-service :3004 → Socket.IO + JWT, consume order.* → push buyer/seller ✅
apps/auth-service  :3001  → register / login / JWT / me / forgot+reset password / Google OAuth ✅
infrastructure     → Postgres(5433) + Redis + RabbitMQ (Docker)  ✅
postman            → auth 18/18, product 30/30, order 46/46 PASS (newman, qua Gateway) ✅
apps/web           :3005  → Next.js 16 + Tailwind 4, design token Figma, Header/Footer, API client (7.1), Auth + Tài khoản (7.2), sản phẩm (7.3), giỏ + đặt hàng + đơn của tôi (7.4), kênh người bán (7.5), thông báo realtime (7.6), responsive, Admin danh mục (7.7) ✅
```

CI: `.github/workflows/ci.yml` (push main / PR → install, prisma generate, `pnpm build`, `pnpm lint` (oxlint 5 service), `pnpm -r test`). Load test: `loadtest/` (k6, mục LOAD TEST). Deploy: Azure VM (mục DEPLOY).

**Current target: Phase 9.3 deploy / 9.4 báo cáo.** Phase 0–8 xong.

### API Gateway (đã làm)

```text
Client → Gateway :3000 /auth/* → AUTH_SERVICE_URL (:3001) /auth/*
Client → Gateway :3000 /products{/*path}, /categories{/*path}, /media, /uploads, /wishlist{/*path}, /recent{/*path} → PRODUCT_SERVICE_URL (:3002)
Client → Gateway :3000 /cart{/*path}, /orders{/*path}, /vouchers{/*path}, /reviews{/*path}, /returns{/*path}, /recommendations{/*path}, /payments{/*path} → ORDER_SERVICE_URL (:3003)
Client → Gateway :3000 /chat{/*path} → REALTIME_SERVICE_URL (:3004)
Client → Gateway :3000 /socket.io (polling + WebSocket) → REALTIME_SERVICE_URL (:3004)
```

- `src/proxy/proxy.service.ts`: forward method + body JSON + header `Authorization` bằng `fetch`, trả nguyên status/body
- `src/auth/auth.controller.ts`: `@All('*path')` (Express 5 wildcard)
- `src/product/product.controller.ts`: `@All(['products{/*path}', 'categories{/*path}'])` (`{/*path}` = khớp cả `/products` lẫn `/products/:id`)
- `src/order/order.controller.ts`: `@All(['cart{/*path}', 'orders{/*path}'])`
- `main.ts`: `http-proxy-middleware` `pathFilter: '/socket.io'` + `server.on('upgrade', ...)` (proxy fetch không hỗ trợ WebSocket), Realtime tắt → 504
- Upstream chết / quá 10s → `503 Service unavailable`; header `Idempotency-Key` được forward
- `/auth/internal*` → 404 tại Gateway (API nội bộ không mở ra ngoài)
- `trust proxy` = env `TRUST_PROXY` (mặc định `loopback, uniquelocal`): `req.ip` lấy từ `X-Forwarded-For` của proxy nội bộ (web container, Caddy); web `api()` phía server forward `X-Forwarded-For` của khách → rate limit theo từng người
- helmet `crossOriginResourcePolicy: cross-origin` (web khác origin nhúng ảnh `/uploads`)
- Verify JWT (`ProxyService.verify`, `JWT_SECRET` trùng auth): không token → cho qua; token sai/hết hạn/thu hồi → 401 tại Gateway, Auth lỗi/treo (timeout 3s) → 503; hợp lệ → forward `Authorization` + `x-user-id`, `x-user-email`, `x-user-role` (header client tự gửi không được forward). Service vẫn tự verify JWT
- Rate limit (`src/rate-limit/rate-limit.middleware.ts`, áp mọi route trừ `/socket.io`): fixed window 60s theo IP, đếm trong Redis `ratelimit:{all|auth}:{ip}:{window}`; `RATE_LIMIT` (300) chung, `AUTH_RATE_LIMIT` (20) cho login/register/forgot/reset/password; vượt → 429 + `Retry-After`; Redis lỗi → cho qua
- CORS (`main.ts` `enableCors`): chỉ origin trong `CORS_ORIGINS` (phẩy ngăn cách), allow `Authorization, Content-Type`, expose `x-request-id, X-RateLimit-*, Retry-After`, preflight 204 tại Gateway; áp cả `/socket.io`
- Log (`src/logging/request-logger.ts`, `app.use` đầu tiên trong `main.ts`): 1 dòng/request `GET /products 200 12ms ip=... user=<id|-> rid=<uuid>`, ≥400 warn, ≥500 error, không log query; `x-request-id` tạo mới mỗi request → header response + forward xuống service
- `.env`:

```env
PORT=3000
AUTH_SERVICE_URL="http://localhost:3001"
PRODUCT_SERVICE_URL="http://localhost:3002"
ORDER_SERVICE_URL="http://localhost:3003"
REALTIME_SERVICE_URL="http://localhost:3004"
JWT_SECRET="..."   # trùng auth-service
REDIS_URL="redis://localhost:6379"
RATE_LIMIT=300
AUTH_RATE_LIMIT=100   # dev; production 20
CORS_ORIGINS="http://localhost:3005"   # frontend Next.js (không dùng 3000)
```

### Lưu ý chạy local

- Bật Docker Desktop → `docker compose -f infrastructure/docker-compose.yml up -d`
- Chạy từng service **trong thư mục của nó** (để đọc đúng `.env`):

```bash
cd apps/auth-service && pnpm start:dev
cd apps/api-gateway  && pnpm start:dev
```

- Postman: auth collection đổi `baseUrl` → `http://localhost:3000` để test qua Gateway; product, order collection mặc định qua Gateway. Chạy CLI: `pnpm dlx newman run postman/<file>` (chạy ngoài thư mục repo nếu bị `EBADDEVENGINES`)
- Dùng pnpm (repo có `devEngines`), `npx` trong repo sẽ lỗi `EBADDEVENGINES`

---

## 8. Workspace config

Root `package.json` cần có:

```json
{
  "name": "ecommerce-microservices",
  "private": true
}
```

`pnpm-workspace.yaml`:

```yaml
packages:
  - "apps/*"
  - "packages/*"
allowBuilds:
  '@prisma/engines': true
  bcrypt: true
  prisma: true
```

Stack thực tế: pnpm 12, NestJS 12 (Express 5), TypeScript 6, ESM (import có đuôi `.js`).

### packages/shared (`@ecommerce/shared`)

- `callService(url, { service, timeoutMs, retries?, logger })`: gọi service khác có deadline, retry khi lỗi kết nối / 5xx (không retry timeout), log `dependency=<service> <method> <path> <status|timeout|error> <ms> attempt=n` khi lỗi hoặc > 1s. Dùng ở Gateway / Realtime (kiểm phiên, retry 1), Order (địa chỉ, ProductClient: đọc / confirm / release retry 1, reserve 0), Product worker đối soát
- Type + hằng số (+ `assertProductionSecrets`): `Role`, `JwtPayload` (có `sessionVersion`), `ORDER_EXCHANGE`, `ORDER_CREATED`, `ORDER_STATUS_CHANGED`, `OrderStatus`, `OrderEvent`, `OrderStatusChangedEvent` (có `items`, `shipping?`), `PaymentMethod` (COD | VNPAY | MOMO), `PaymentStatus`, `PAYMENT_TIMEOUT_MINUTES`, `ORDER_PAID`, `OrderPaidEvent`, `SHIPPING_FEE`, `FREE_SHIPPING_MIN`, `shippingFee`, `ShippingInfo`, `RETURN_WINDOW_DAYS`, `RETURN_RESPONSE_HOURS`, `RETURN_CREATED`, `RETURN_STATUS_CHANGED`, `ReturnStatus`, `ReturnStatusChangedEvent`, `REVIEW_CREATED`, `ReviewCreatedEvent`, `CHAT_EXCHANGE`, `CHAT_MESSAGE`, `CHAT_READ`, `ChatEvent`. Không có export `Carrier` hoặc `OrderPricing`.
- Hợp đồng API giai đoạn 7.11: `docs/API_CONTRACT.md`; phần 10.1–10.7 đã triển khai, cần đối chiếu code khi dùng lại tài liệu này
- Service khai báo `"@ecommerce/shared": "workspace:*"`, import `from '@ecommerce/shared'`
- Build tsc → `dist/` (gitignore): clone mới hoặc sửa shared → `pnpm build:shared`; `pnpm build` ở root = `pnpm -r build` (shared build trước)

---

## 9. Infrastructure

File:

```text
infrastructure/docker-compose.yml
```

Config hiện tại (Postgres map ra **5433** để tránh trùng Postgres local):

```yaml
services:
  postgres:
    image: postgres:16
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: ecommerce
    ports:
      - "5433:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./postgres-init.sql:/docker-entrypoint-initdb.d/init.sql

  redis:
    image: redis:7
    ports:
      - "6379:6379"

  rabbitmq:
    image: rabbitmq:3-management
    ports:
      - "5672:5672"
      - "15672:15672"

volumes:
  postgres_data:
```

`postgres-init.sql` tạo sẵn `auth_db`, `product_db`, `order_db`, `chat_db` (volume cũ: `CREATE DATABASE chat_db;` bằng tay 1 lần, kể cả VM).

Run:

```bash
cd infrastructure
docker compose up -d
```

Check:

```bash
docker compose ps
```

---

## 10. Database strategy

Mỗi service sở hữu database riêng:

```text
PostgreSQL
├── auth_db
├── product_db
├── order_db
└── chat_db      (realtime-service)
```

Rules:
- Service không query trực tiếp database của service khác
- Giao tiếp qua HTTP hoặc RabbitMQ
- Giữ đúng domain boundary

---

# AUTH SERVICE

## 11. Scope hiện tại

Cần làm:
- Register
- Login
- JWT
- Verify JWT
- Role
- `GET /auth/me`

Không làm trong auth-service:
- Product
- Order
- Cart
- Payment
- Notification

---

## 12. Cấu trúc auth-service

```text
apps/auth-service/
├── src/
│   ├── auth/
│   │   ├── dto/
│   │   │   ├── register.dto.ts
│   │   │   ├── login.dto.ts
│   │   │   ├── password.dto.ts
│   │   │   ├── role.dto.ts
│   │   │   └── users.dto.ts
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── auth.module.ts
│   │   ├── jwt-auth.guard.ts
│   │   └── roles.guard.ts      # @Roles(...) copy từ product-service
│   ├── generated/prisma/   # Prisma client (generate)
│   ├── prisma/
│   │   ├── prisma.module.ts
│   │   └── prisma.service.ts
│   ├── app.module.ts
│   └── main.ts
├── prisma/
│   └── schema.prisma
├── prisma.config.ts        # DATABASE_URL cho Prisma CLI
└── .env
```

Prisma 7: generator `prisma-client` (ESM) + adapter `@prisma/adapter-pg`.
Guard JWT tự viết (`jwt-auth.guard.ts`), không dùng passport.

Không tạo thêm folder nếu chưa cần.

---

## 13. Prisma User model

```prisma
enum Role {
  BUYER
  SELLER
  ADMIN
}

model User {
  id        String   @id @default(uuid())
  email     String   @unique
  password  String?           // null nếu chỉ login Google
  googleId  String?  @unique
  fullName  String?
  role      Role     @default(BUYER)
  sessionVersion Int @default(0)   // tăng khi đổi/reset mật khẩu, đổi role → JWT cũ 401
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  resetTokens PasswordResetToken[]
  addresses   Address[]
}

model Address {            // sổ địa chỉ giao hàng
  id, userId (FK cascade), recipient, phone, province, district, ward, street
  isDefault Boolean @default(false), createdAt, updatedAt   @@index([userId])
}

model PasswordResetToken {
  id        String   @id @default(uuid())
  tokenHash String   @unique   // sha256, không lưu token gốc
  expiresAt DateTime           // 15 phút
  createdAt DateTime @default(now())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}
```

---

## 14. Auth APIs

### Register

```http
POST /auth/register
```

Body:

```json
{
  "email": "user@example.com",
  "password": "123456",
  "fullName": "Test User"
}
```

Flow:

```text
validate
→ check duplicate email
→ hash password
→ save user
→ return user without password
```

Email trùng: `409 Conflict`

### Login

```http
POST /auth/login
```

Body:

```json
{
  "email": "user@example.com",
  "password": "123456"
}
```

Flow:

```text
find user
→ compare password
→ create JWT
→ return accessToken + user
```

Sai thông tin: `401 Unauthorized`

### Current User

```http
GET /auth/me
```

Header:

```text
Authorization: Bearer <token>
```

---

### Forgot password

```http
POST /auth/forgot-password   { "email": "..." }
```

```text
find user → xoá token cũ → tạo token random → lưu sha256(token), hết hạn 15 phút
→ có SMTP_HOST: gửi email (nodemailer, không await) / không có: log link FRONTEND_URL/reset-password?token=... ra console
```

Luôn trả `200` dù email có tồn tại hay không (chống dò email).

### Reset password

```http
POST /auth/reset-password    { "token": "...", "newPassword": "..." }
```

```text
tìm token theo hash → hết hạn/không có: 400
→ transaction: update password + xoá toàn bộ token của user
```

### Đổi / đặt mật khẩu (đã đăng nhập)

```http
PATCH /auth/password   JWT  { "currentPassword"?: "...", "newPassword": "..." (>= 6) } → { message }
```

- User có mật khẩu: `currentPassword` sai / thiếu → 400; user chỉ có Google (`password` null): không cần `currentPassword` → đặt mật khẩu lần đầu
- `GET /auth/me` trả thêm `hasPassword` (boolean); web `/account/password` (nút "Đổi mật khẩu" / "Đặt mật khẩu")
- Gateway: `/auth/password` thuộc nhóm `AUTH_RATE_LIMIT`

### Login with Google (OAuth 2.0, tự viết bằng fetch, không dùng passport)

```http
GET /auth/google            → 302 sang Google (state = JWT ký bằng GOOGLE_CLIENT_SECRET, 10 phút)
GET /auth/google/callback   ?code&state → 302 FRONTEND_URL/auth/callback#token=<JWT> (lỗi/huỷ → FRONTEND_URL/login?error=google)
```

```text
verify state → đổi code lấy access_token → userinfo (email_verified)
→ upsert user theo email (link googleId; lần đầu gắn Google vào tài khoản có mật khẩu → xoá mật khẩu + tăng sessionVersion, chống chiếm tài khoản trước) → JWT như login thường
```

User chỉ có Google (password null) login thường → 401. Chưa cấu hình `GOOGLE_CLIENT_ID`/`SECRET` → `/auth/google` 302 `FRONTEND_URL/login?error=google`. Gateway proxy dùng `redirect: 'manual'` để trả 302.

### Thông tin user public (tên shop / người mua)

```http
GET /auth/users/:id          public → { id, fullName, role }, không có → 404
GET /auth/users?ids=a,b,c    public → [{ id, fullName, role }] (tối đa 100 uuid, id không có thì bỏ qua)
```

Không trả email. `fullName` có thể null → UI fallback `#<6 ký tự id>`. Query dùng `ValidationPipe({ transform: true })` riêng (global không bật transform).

### Theo dõi shop (JWT, `src/auth/follow.service.ts`, 10.8)

```http
GET    /auth/follows?page&limit        → { items: [{ id, fullName, role, followers, followedAt }], total, page, limit }
GET    /auth/follows/:sellerId         → { following, followers }
PUT    /auth/follows/:sellerId         → { following, followers } (idempotent; tự theo dõi → 400, không phải SELLER → 404)
DELETE /auth/follows/:sellerId         → { following, followers }
```

Model `ShopFollow { followerId, sellerId, createdAt }` (@@id cặp, FK User cascade). `GET /auth/users/:id` trả thêm `followers`.

### Sổ địa chỉ (JWT, `src/auth/address.*`)

```http
GET    /auth/addresses              → [Address] (mặc định trước, mới nhất trước)
GET    /auth/addresses/:id          → Address (Order Service gọi khi tạo đơn, forward JWT)
POST   /auth/addresses              { recipient, phone, province, district, ward, street, isDefault? } → 201
PUT    /auth/addresses/:id          body như POST (gửi đủ field)
PATCH  /auth/addresses/:id/default  → địa chỉ (bỏ mặc định các địa chỉ khác)
DELETE /auth/addresses/:id          → 200 { deleted: true }
```

- Route nằm trong `auth.controller.ts`, logic `address.service.ts`
- Địa chỉ đầu tiên tự mặc định, luôn ≤ 1 mặc định (transaction); sửa không bỏ được cờ mặc định; xoá địa chỉ mặc định → địa chỉ mới nhất còn lại thành mặc định
- SĐT `^(?:\+84|0)[0-9]{9,10}$`, địa chỉ người khác / không có → 404

### Thu hồi JWT (9.5j)

```http
GET /auth/internal/session/:id   header x-internal-key → { sessionVersion, role } | null
```

- JWT chứa `sessionVersion`; đổi/reset mật khẩu, đổi role, become-seller → tăng version
- Auth guard, Gateway (`ProxyService.verify`) và Realtime so `sessionVersion` + `role` hiện tại → lệch → 401
- Google OAuth: `/auth/google` đặt cookie httpOnly `google_oauth_state` (nonce, 10 phút, path callback), callback so nonce trong state JWT (chống login-CSRF); Gateway forward `cookie` / `set-cookie`

### Role

```http
POST  /auth/become-seller    JWT → { accessToken } mới (role SELLER)
PATCH /auth/users/:id/role   ADMIN  { "role": "BUYER" | "SELLER" | "ADMIN" } → user (không password)
```

- become-seller: chỉ BUYER (`updateMany where role = BUYER`), khác → 400; client phải thay token cũ bằng token mới
- Đổi role: không đổi được role chính mình → 400, id không phải uuid → 400, không có → 404; `sessionVersion` tăng, token cũ bị từ chối 401. Chưa có refresh token.
- Seed ADMIN (`onApplicationBootstrap`): có `ADMIN_EMAIL` + `ADMIN_PASSWORD` → upsert user ADMIN (đã có → chỉ nâng role, giữ mật khẩu)

## 15. JWT payload

```ts
{
  sub: user.id,
  email: user.email,
  role: user.role
}
```

Không nhét toàn bộ user vào token.

---

## 16. Validation

Register:
- email hợp lệ
- password >= 6 ký tự
- fullName optional
- không nhận `role` (luôn BUYER; lên SELLER qua `become-seller`, ADMIN seed từ env hoặc ADMIN đổi role)

Login:
- email hợp lệ
- password bắt buộc

Dùng global `ValidationPipe`.

---

## 17. Environment

```env
PORT=3001
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/auth_db"
JWT_SECRET="change_this_secret"
JWT_EXPIRES_IN="1d"
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
GOOGLE_CALLBACK_URL="http://localhost:3000/auth/google/callback"
FRONTEND_URL="http://localhost:3005"   # tuỳ chọn (mặc định này): redirect Google callback, link reset password
ADMIN_EMAIL="admin@test.com"   # tuỳ chọn: seed ADMIN khi khởi động
ADMIN_PASSWORD="123456"
SMTP_HOST="smtp.gmail.com"   # tuỳ chọn: trống → không gửi mail, log link reset
SMTP_PORT=465                # 465 → secure
SMTP_USER="...@gmail.com"
SMTP_PASS="..."              # Gmail App Password
MAIL_FROM="MarketHub <...@gmail.com>"   # mặc định SMTP_USER
```

Không hard-code secret. `JWT_SECRET` hiện vẫn là giá trị mẫu → đổi trước khi deploy.

---

## 18. Dependency đã cài

```text
auth-service: @nestjs/config @nestjs/jwt @prisma/client @prisma/adapter-pg
              bcrypt class-validator class-transformer dotenv nodemailer
              dev: prisma @types/bcrypt
product-service: như auth-service (trừ bcrypt) + @nestjs/mapped-types ioredis amqplib amqp-connection-manager
order-service: như product-service (trừ ioredis, mapped-types) + amqplib amqp-connection-manager
realtime-service: @nestjs/config @nestjs/jwt @nestjs/websockets @nestjs/platform-socket.io socket.io
                  amqplib amqp-connection-manager @prisma/client @prisma/adapter-pg class-validator class-transformer dotenv (dev: prisma)   dev: socket.io-client (test:flow)
api-gateway:  @nestjs/config @nestjs/jwt http-proxy-middleware ioredis
```

Chỉ cài package thực sự dùng.

# PRODUCT SERVICE

## Prisma models (product_db)

```prisma
model Category {
  id, name @unique, createdAt, updatedAt
  products Product[]
}

model Product {
  id, name, description?, price Decimal(12,2), originalPrice Decimal?, discountPercent Int (10.20), stock Int @default(0), imageUrl?, variantGroups Json?
  sellerId String   // User.id bên auth-service, không FK chéo DB
  categoryId String? // xoá Category → SET NULL
  soldCount, ratingSum, ratingCount Int, ratingAvg Float   // 10.11, cập nhật từ event Order
  images ProductImage[]; variants ProductVariant[]
  index: sellerId, categoryId, name, price, soldCount, ratingAvg, discountPercent
}

model ProductImage { id, productId, url, position; unique(productId, position) }
model ProductVariant { id, productId, sellerId, option1, option2?, sku, price Decimal(12,2), originalPrice Decimal?, stock; unique(productId, option1, option2), unique(sellerId, sku) }
model StockRelease { operationId String @id, createdAt }
model Wishlist { userId, productId (FK cascade), createdAt; @@id([userId, productId]) }   // 10.8
model ProcessedEvent { eventId @id, createdAt }   // 10.11: event RabbitMQ đã xử lý
model RecentView { userId, productId (FK cascade), viewedAt; @@id([userId, productId]) }   // 10.10: xem gần đây, ≤ 20 / user
```

`.env`: `PORT=3002`, `DATABASE_URL=.../product_db`, `JWT_SECRET` (trùng auth-service để verify token), `REDIS_URL="redis://localhost:6379"`, `INTERNAL_API_KEY` (key cho API nội bộ, Order Service dùng cùng giá trị).

Auth trong product-service (`src/auth/`):
- `jwt-auth.guard.ts` copy từ auth-service, `AuthModule` đăng ký `JwtModule` global
- `roles.guard.ts`: `@Roles('ADMIN', ...)` = JWT guard + kiểm tra role (sai role → 403)

## Category APIs

```http
GET    /categories        public, sort theo name
POST   /categories        ADMIN  { "name": "..." }
PATCH  /categories/:id    ADMIN  { "name": "..." }
DELETE /categories/:id    ADMIN  → 204, product của category → categoryId = null
```

Tên trùng → 409 (P2002), id không tồn tại → 404 (P2025), id không phải uuid → 400.

## Product APIs

```http
GET    /products        public  ?page=1&limit=20(max 100)&categoryId&sellerId&search
                        &sort=relevance|newest|best_selling|rating|price_asc|price_desc|discount (mặc định: có search → relevance, không → newest)
                        &minPrice&maxPrice (min > max → 400)&minRating(1–5, ratingAvg ≥)&ids(≤100 uuid, phẩy, 10.10)&onSale=true (discountPercent > 0, 10.20)
                        → { items (kèm category {id,name}, soldCount, ratingAvg, ratingCount), total, page, limit }; sort trước phân trang
GET    /products/recommendations  public ?ids(≤20, phẩy)&limit(≤50, 12) → [Product] (10.10: cùng danh mục sp gốc, còn hàng, bán chạy → đánh giá → mới; thiếu bù bán chạy toàn sàn; bỏ sp gốc; cache 60s)
GET    /products/:id    public  → product kèm category, images, variants; không có → 404
POST   /products        SELLER/ADMIN  { name, price, originalPrice?, description?, stock?, imageUrl?, images?, variantGroups?, variants? (kèm originalPrice?), categoryId? }
PATCH  /products/:id    SELLER (chủ sp) / ADMIN, các trường trên đều optional
DELETE /products/:id    SELLER (chủ sp) / ADMIN → 204
POST   /media/images    JWT (mọi role, 10.9b), multipart `files` (1–9 JPG/PNG/WebP ≤ 5MB mỗi file) → { urls }; GET /uploads/:filename public
```

- `sellerId` lấy từ JWT (`sub`), client không được gửi
- Chat (10.9b): `/chat` (`components/chat-inbox.tsx` server tải danh sách `?q`, hội thoại `?c`, tin, sp đang hỏi → `components/chat-app.tsx` client dùng chung buyer/seller theo `role`): gọi Gateway trực tiếp bằng token (như realtime), socket riêng nghe `chat.message` / `chat.read`, tin tạm theo `clientId` (Đang gửi… / Không gửi được · Thử lại, ảnh upload `/media/images` trước), banner mất kết nối + tải lại khi kết nối lại, "Đã xem" theo `readAt` bên kia; nút `components/chat-button.tsx` (Server Action `lib/chat-actions.openChat` → `/chat?c=`, shop của mình → `/seller/chat`) ở chi tiết sp + trang shop; Header icon tin nhắn + tổng chưa đọc (`/chat/unread`, `realtime.tsx` lấy lại khi có event chat; chỉ có tin chưa đọc phía shop → link `/seller/chat`); seller `/seller/chat` (10.9c, cùng component, role seller, mục Tin nhắn ở Seller Nav); widget nổi chi tiết sp `components/chat-widget.tsx` (10.9d, đã đăng nhập + không phải shop mình, dùng `useConversation` + `ChatBody` của `chat-app.tsx`, nút nổi "Chat (N)" nghe event window `chat:unread` từ `realtime.tsx`)
- Giá gốc (10.20): `originalPrice` > `price` (sai → 400), `null` = bỏ; có phân loại → `price`/`originalPrice` của sp = phân loại rẻ nhất; `discountPercent` = round((1 − price / originalPrice) × 100), tối thiểu 1, tính khi tạo/sửa
- Không phải chủ → 403, không có → 404, `categoryId` không tồn tại → 400 (P2003), `categoryId: null` → bỏ category
- `price` trả về dạng string (Decimal), vd `"999.99"`
- `UpdateProductDto` dùng `PartialType(OmitType(CreateProductDto, ['name', 'price', 'stock']))` và khai báo lại 3 trường này để bỏ qua được nhưng không nhận `null`
- Upload hiện kiểm `mimetype` và kích thước; giới hạn quyền/rate và magic bytes còn ở task 9.13f
- `search`: `name` ILIKE `%...%` (không dùng được btree index, sau cân nhắc pg_trgm)
- Global `ValidationPipe` bật `transform: true` (query string → number, DTO có default)

## Internal stock APIs (cho Order Service, Gateway không proxy `/internal`)

```http
POST /internal/products/reserve   header x-internal-key   { "items": [{ "productId", "quantity" }] }
     → 200 [{ id, name, price, sellerId, variantId?, variantLabel?, sku? }]   (giá / phân loại để Order lưu snapshot)
POST /internal/products/release   { "operationId": "...", "items": [...] } → 204 (hoàn stock idempotent khi huỷ đơn)
POST /internal/products/confirm               { reservationId } → 204 (Order đã commit đơn)
POST /internal/products/release-reservation   { reservationId } → 204 (tạo đơn lỗi → hoàn kho theo reservation)
```

- Reservation (9.22): reserve kèm `reservationId` (= `CheckoutAttempt.id` bên Order) → `StockReservation { items, snapshot, status HELD|CONFIRMED|RELEASED, expiresAt 15 phút }` cùng transaction trừ kho; retry cùng id trả lại snapshot, khác payload / đã RELEASED → 409; release-reservation chưa thấy reservation → ghi RELEASED trước để reserve đến muộn bị từ chối
- Worker đối soát (60s, batch 50): reservation HELD quá hạn → `POST ORDER_SERVICE_URL/internal/checkout-attempts/:id/reconcile` → COMMITTED: confirm, EXPIRED / 404: hoàn kho (product `.env` cần `ORDER_SERVICE_URL`)

- Reserve: 1 transaction, mỗi item `updateMany where stock >= qty → decrement` (atomic, không oversell), thiếu → 409 rollback toàn bộ, không có → 404
- Release: transaction tạo `StockRelease(operationId unique)` rồi increment stock; operation đã tồn tại thì bỏ qua, nên retry không cộng stock hai lần.
- Release: product đã xoá thì bỏ qua
- Sai/thiếu key → 401 (`src/auth/internal.guard.ts`); cả 2 đều `cache.invalidate()`

## Thống kê bán / đánh giá (`src/stats/`, 10.11)

```text
Order outbox → exchange orders → queue durable `product.stats` (bind order.status_changed, review.created; prefetch 10, ack thủ công)
→ StatsService.apply: transaction ProcessedEvent(eventId) + DELIVERED → soldCount += quantity / review → ratingSum, ratingCount, ratingAvg (SQL nguyên tử)
POST /internal/products/stats/resync   x-internal-key → gọi Order GET /internal/product-stats, ghi đè toàn bộ → { products }
```

- Event lặp (eventId đã có) bỏ qua; JSON lỗi → drop; DB lỗi → nack requeue sau 5s
- Không invalidate cache khi cập nhật thống kê (list/detail cập nhật sau TTL 60s); resync có invalidate
- "Liên quan" = trong các sp khớp tên: soldCount ↓, ratingAvg ↓, mới hơn (chưa có full-text ranking)
- Đã bán chỉ tính đơn DELIVERED, không trừ khi trả hàng
- Resync dùng cho dữ liệu có trước 10.11; chạy lúc ít đơn mới (event đang xử lý có thể bị cộng thêm sau ghi đè)

## Wishlist APIs (JWT, `src/wishlist/`, 10.8)

```http
GET    /wishlist?page&limit(≤100)   → { items: [Product + likedAt], total, page, limit } (mới thích trước)
GET    /wishlist/ids                → [productId] (tối đa 1000, web tô ♥)
PUT    /wishlist/:productId         → { liked: true } (idempotent), sp không có → 404
DELETE /wishlist/:productId         → 204 (idempotent)
```

Xoá sản phẩm → dòng wishlist xoá theo (cascade).

## Xem gần đây (JWT, `src/recent/`, 10.10)

```http
GET    /recent?limit(≤20)              → [Product + viewedAt] (mới xem trước)
PUT    /recent/:productId              → { viewed: true } (upsert viewedAt, cắt còn 20), sp không có → 404
POST   /recent/merge  { productIds (1–20, mới nhất trước) } → 200 { merged } (gộp lịch sử khách khi đăng nhập, sp không có bỏ qua)
DELETE /recent                         → 204
```

## Redis cache (`src/cache/`, global `CacheService`)

```text
GET list/detail → cache.wrap(key, load) → key = products:v{version}:list:{query} | detail:{id}, TTL 60s
create/update/delete product, update/delete category → cache.invalidate() = INCR products:version
```

- Tăng version thay cho xoá từng key (không cần SCAN), key cũ tự hết hạn
- Redis lỗi → bỏ qua cache, đọc DB (`enableOfflineQueue: false` để không treo request)

---

# ORDER SERVICE

`.env`: `PORT=3003`, `DATABASE_URL=.../order_db`, `JWT_SECRET` (trùng auth), `INTERNAL_API_KEY` (trùng product-service), `PRODUCT_SERVICE_URL="http://localhost:3002"` (gọi thẳng, không qua Gateway), `RABBITMQ_URL="amqp://guest:guest@localhost:5672"`.

`src/auth/`: `jwt-auth.guard.ts`, `roles.guard.ts` copy từ product-service.

## Prisma models (order_db)

```prisma
enum OrderStatus { PENDING CONFIRMED SHIPPING DELIVERED CANCELLED }

model Cart      { id, userId @unique, items CartItem[] }
model CartItem  { id, cartId, productId, variantId @default(""), selected @default(true), quantity   @@unique([cartId, productId, variantId]) }
model Order     { id, buyerId, sellerId, status @default(PENDING), stockReleasePending Boolean @default(false),
                  subtotal, shippingFee, discount, shippingDiscount, voucherCode?, total Decimal(12,2)   // total = subtotal + ship - giảm
                  paymentMethod COD, paymentStatus UNPAID|PAID|CANCELLED|REFUNDED,
                  carrier? (text), trackingCode?, estimatedDelivery?, recipient?, phone?, address?   // snapshot địa chỉ giao
                  items OrderItem[], history OrderStatusHistory[], voucherUsage?, returnRequest?
                  @@index([buyerId, createdAt]) @@index([sellerId, createdAt]) }
model OrderItem { id, orderId, productId, variantId?, variantLabel?, sku?, name, price Decimal(12,2), quantity }   // snapshot lúc đặt
model OrderStatusHistory { id, orderId, status, note?, changedBy, createdAt }   // 1 dòng / lần đổi trạng thái
// + Voucher, VoucherUsage, Review, ReturnRequest, ReturnItem, ReturnHistory (Phase 10)
```

- userId/buyerId/sellerId/productId: id bên service khác, không FK chéo DB
- Mỗi Order thuộc **1 seller**: checkout giỏ nhiều seller → tách nhiều Order (seller chỉ thấy/cập nhật đơn của mình)

`src/product/product.client.ts` (global `ProductClient`): `findOne(id)` → `GET PRODUCT_SERVICE_URL/products/:id`, 404 → null; `reserve(items)` / `release(items, operationId)` → `/internal/products/*` + `x-internal-key`; lỗi upstream trả 503 thay vì nuốt lỗi.

## Cart APIs (JWT, mọi role)

```http
GET    /cart                       → { items: [{ productId, quantity, product | null }] }  (null = sp đã xoá)
POST   /cart/items                 { productId, quantity(1..1000) } → cộng dồn, trả giỏ (201)
PATCH  /cart/items/:productId      { quantity } → trả giỏ
DELETE /cart/items/:productId      → 204
DELETE /cart                       → 204
POST   /cart/merge                 { items: [{ productId, variantId?, quantity }] (1–30) } → 200 { added, skipped } (10.12, gộp giỏ khách, cùng quy tắc mua lại)
```

- Giỏ tạo tự động khi thêm item đầu tiên (upsert theo userId)
- Sp không tồn tại → 404, vượt stock → 400 `Only N in stock`, item không có trong giỏ → 404
- Stock chỉ kiểm tra tạm ở giỏ, trừ thật khi tạo đơn (reserve)

## Order APIs (JWT)

```http
POST  /orders              header Idempotency-Key? (uuid)  { addressId, buyNow?, vouchers? } → 201 [Order kèm items]   (1 Order / seller, chi tiết ở Phase 10)
POST  /internal/checkout-attempts/:id/reconcile   x-internal-key → { status }   (Product worker gọi, Gateway không proxy /internal)
GET   /internal/product-stats                     x-internal-key → [{ productId, soldCount, ratingSum, ratingCount }] (10.11, Product resync)
PATCH /orders/:id/status   { status, carrier?, trackingCode?, estimatedDelivery? } → Order kèm items + history
GET   /orders              ?page&limit(max 100)&status → đơn của buyer { items, total, page, limit }
GET   /orders/seller       SELLER/ADMIN, cùng query → đơn có sellerId = mình
GET   /orders/:id          buyer / seller của đơn / ADMIN, khác → 403
POST  /orders/:id/reorder  buyer của đơn DELIVERED | CANCELLED → 200 { added: [{ productId, name, quantity }], skipped: [{ productId, name, reason }] } (10.13, `CartService.reorder`)
```

```text
lấy địa chỉ từ Auth (addressId) → CheckoutAttempt (buyerId + Idempotency-Key unique, requestHash, PENDING, hết hạn 15 phút)
  (cùng key: COMMITTED → trả lại đơn cũ, đang chạy → 409 retry, khác payload → 409)
→ item giỏ đã tick (hoặc buyNow; rỗng → 400)
→ ProductClient.reserve(items, attempt.id) (thiếu stock 409 / sp không có 404, Product tự rollback)
→ group theo sellerId
→ transaction: attempt PENDING → COMMITTED + deleteMany cartItems (count ≠ số item → 409 checkout trùng) + voucher + create Order + OrderItem (snapshot) + history PENDING + outbox order.created
→ thành công → confirm reservation; lỗi → attempt EXPIRED + release-reservation (lỗi thì worker Product đối soát)
```

Đổi trạng thái:

```text
PENDING → CONFIRMED | CANCELLED,  CONFIRMED → SHIPPING | CANCELLED,  SHIPPING → DELIVERED
```

- ADMIN / seller chủ đơn: mọi bước hợp lệ; buyer chủ đơn: chỉ huỷ khi PENDING; còn lại 403
- Bước không hợp lệ → 400; updateMany `where status = cũ` → đổi đồng thời 409
- CANCELLED → atomically đánh dấu `stockReleasePending`, gọi `ProductClient.release(..., "cancel:<orderId>")`; chỉ ghi `CANCELLED` sau khi hoàn kho thành công. Nếu Product Service lỗi, API trả 503 và lần gọi sau retry an toàn; operation id ngăn hoàn kho hai lần.

- Event `order.status_changed` kèm `items` và `shipping` (khi SHIPPING) để web toast mã vận đơn

## Phase 10 (2026-11-25)

```http
PATCH /cart/selection        { selected, items?: [{ productId, variantId? }] }  (trống = cả giỏ)
POST  /orders                { addressId, buyNow?: { productId, variantId?, quantity }, vouchers?: [{ sellerId, code }] }
PATCH /orders/:id/status     { status, carrier?, trackingCode?, estimatedDelivery? }  (SHIPPING bắt buộc carrier + trackingCode)
GET   /vouchers/available    JWT ?sellerId&subtotal&shippingFee → voucher shop + MarketHub đang chạy kèm { error, discount, shippingDiscount }
POST  /reviews              JWT { orderItemId, rating, content?, images?, anonymous? }
GET   /reviews              public ?productId(bắt buộc)&rating&page&limit(≤50) → { items, total, page, limit, summary: { average, count, distribution[1..5] } }
GET   /reviews/seller       SELLER/ADMIN ?replied=true|false&rating&productId&page → items kèm orderItem.name
POST  /reviews/:id/reply    SELLER chủ shop / ADMIN { reply }
POST  /returns             JWT { orderId, items: [{ orderItemId, quantity }], reason, description?, images?(≤5), bankName, bankAccount, accountHolder }
GET   /returns | /returns/seller (SELLER/ADMIN) ?status&page&limit ; GET /returns/:id (buyer / seller / ADMIN)
PATCH /returns/:id/status   { status, rejectReason?, carrier?, trackingCode? }
GET   /vouchers/mine | POST /vouchers | PATCH /vouchers/:id (gửi đủ trường) | DELETE /vouchers/:id   SELLER (voucher shop) / ADMIN (MarketHub, sellerId null)
```

- Biến thể (10.4): `CartItem.variantId` ("" = không biến thể), reserve/release theo `variantId`, `OrderItem` snapshot `variantLabel`, `sku`
- Giỏ (10.3): `CartItem.selected` (mặc định true); tạo đơn chỉ lấy item đã tick, chỉ xoá item đó; `buyNow` không đụng giỏ
- Ship (10.2): `@ecommerce/shared` `SHIPPING_FEE` 30.000 / đơn, miễn phí khi tạm tính ≥ `FREE_SHIPPING_MIN` 500.000; Order lưu `subtotal`, `shippingFee`, `discount`, `shippingDiscount`, `total`, `paymentMethod` COD, `paymentStatus` (DELIVERED → PAID, CANCELLED → CANCELLED), `carrier/trackingCode/estimatedDelivery`; `OrderStatusHistory` (GET /orders/:id kèm `history`)
- Voucher (10.5): `AMOUNT | PERCENT (maxDiscount) | FREESHIP`, `minOrder`, thời gian, `usageLimit`; tối đa 1 voucher / đơn; giảm 0₫ (vd FREESHIP khi đơn đã miễn ship) → 400, không trừ lượt; trong transaction tạo đơn: kiểm điều kiện → `updateMany usedCount < usageLimit` (không vượt lượt khi đồng thời) → `VoucherUsage` unique (voucher, buyer) = mỗi buyer 1 lần; huỷ đơn → xoá usage, hoàn lượt; lỗi trả `"<MÃ>: <lý do tiếng Việt>"`
- Đánh giá (10.6): `Review` unique `orderItemId` (chỉ đơn DELIVERED của buyer, 1 lần → 409), rating 1–5, `images` ≤ 5 URL, `anonymous` (API public trả `buyerId` null), seller phản hồi 1 lần (`updateMany where reply null` → 409); `GET /orders/:id` items kèm `review`
- Trả hàng (10.7): `ReturnRequest` (orderId unique = 1 yêu cầu / đơn, `ReturnItem`, `ReturnHistory`), chỉ đơn DELIVERED trong `RETURN_WINDOW_DAYS` 7 ngày (mốc history DELIVERED), số lượng ≤ đã mua, `refundAmount` = Σ giá × SL × (1 − discount / subtotal), trần `order.total` (trừ phần voucher đã giảm); luồng `REQUESTED → APPROVED | REJECTED (lý do)`, `APPROVED → SHIPPED_BACK (buyer, carrier + mã) → RECEIVED → REFUNDED` (seller/ADMIN), `REFUNDED` → Order `paymentStatus REFUNDED`; hoàn tiền chỉ ghi nhận (COD, seller tự chuyển khoản), không cộng lại tồn kho; seller quá `RETURN_RESPONSE_HOURS` 48h → tự APPROVED (`changedBy SYSTEM`, worker 60s trong Order Service, batch 100, status + history + outbox 1 transaction, nhiều instance không ghi lặp); event `return.created`, `return.status_changed` (realtime bind thêm `return.*`); `GET /orders/:id` kèm `returnRequest { id, status }`; web `/returns`, `/returns/[id]`, `/seller/returns`, nút "Trả hàng / Hoàn tiền" ở chi tiết đơn
- Địa chỉ (10.1): order gọi `AUTH_SERVICE_URL/auth/addresses/:id` (forward JWT), snapshot `recipient/phone/address`

## Thanh toán online (9.6, `src/payment/`, VNPay Sandbox + MoMo Test)

```prisma
enum PaymentMethod { COD VNPAY MOMO }
model Payment { id, buyerId, method, orderIds String[], amount Decimal, status PENDING|PAID|FAILED|REFUND_REQUIRED, txnRef @unique (gửi cổng), payUrl?, providerTxn?, result Json?, paidAt? }
```

```http
POST /orders                 { ..., paymentMethod?: COD | VNPAY | MOMO }  → đơn online PENDING + UNPAID
POST /payments               JWT { orderIds (1–50, đơn của mình, PENDING + UNPAID + online, chưa quá hạn), method } → 201 { id, method, amount, status, payUrl } (mỗi lần = 1 Payment, txnRef mới; dùng cho thanh toán lại / đổi cổng)
GET  /payments/:id           JWT buyer → { id, method, status, amount, orderIds, paidAt } (PENDING → hỏi cổng: MoMo query / VNPay querydr)
POST /payments/return/:gateway  public, body = query Return URL (vnpay | momo) → kiểm chữ ký → ghi nhận → view (sai chữ ký / số tiền → 400)
GET  /payments/vnpay/ipn     public → { RspCode 00|01|02|04|97 }      POST /payments/momo/ipn  public → 204
```

- 1 Payment gom mọi đơn của 1 lần checkout (nhiều shop), amount = Σ `total`; ký VNPay HMAC-SHA512 (v2.1.0, giờ GMT+7), MoMo HMAC-SHA256 (`payWithMethod`) trong `gateways.ts`
- `apply` idempotent: chỉ PENDING/FAILED → PAID; đơn `PENDING + UNPAID + !stockReleasePending` → `paymentStatus PAID` + outbox `order.paid` mỗi đơn (realtime forward `order.*`, web toast seller); có đơn đã huỷ trước khi tiền về → Payment `REFUND_REQUIRED` (log)
- Seller không CONFIRMED được đơn online chưa trả (400); huỷ đơn đã trả online → `paymentStatus REFUNDED` (ghi nhận, không hoàn thật)
- Worker 60s: hỏi cổng các Payment PENDING > 2 phút (quá 30 phút vẫn chưa có kết quả → FAILED), rồi huỷ đơn online UNPAID quá `PAYMENT_TIMEOUT_MINUTES` 15 phút (`changedBy SYSTEM`, hoàn kho như huỷ thường)
- Env: `FRONTEND_URL` (Return URL `/checkout/payment-result/{vnpay|momo}`), `PUBLIC_API_URL` (MoMo ipnUrl), `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET` (đăng ký sandbox.vnpayment.vn; IPN URL khai trên portal VNPay = `<API>/payments/vnpay/ipn`), `MOMO_PARTNER_CODE/ACCESS_KEY/SECRET_KEY` (key test công khai của MoMo), tuỳ chọn `VNPAY_URL`, `VNPAY_API_URL`, `MOMO_ENDPOINT`; thiếu key → 400 "… chưa được cấu hình"
- Local không nhận được IPN (cần HTTPS public): Return URL + query trạng thái đủ để cập nhật

## RabbitMQ events (`src/events/`, global `EventsService`)

```text
exchange: orders (topic, durable), message JSON persistent
order.created          payload = Order kèm items (1 event / đơn), sau transaction tạo đơn
order.status_changed   { orderId, buyerId, sellerId, from, to, changedBy, items: [{ productId, quantity }], shipping? (khi SHIPPING) }, sau đổi trạng thái
review.created         { reviewId, productId, rating } (10.11), cùng transaction tạo review → Product cộng điểm
```

- Transactional outbox (9.22): `EventsService.enqueue(tx, key, payload)` ghi `OutboxEvent` cùng transaction Order/Return; worker 2s lấy 50 dòng chưa gửi → publish (kèm `eventId`, `messageId`) → `publishedAt`; lỗi → `attempts` + backoff tới 60s. RabbitMQ chết / Order restart không mất event; publish timeout 5s; worker 60s xoá đã gửi > 7 ngày + log `Outbox pending= failing= oldestAge=`
- `amqp-connection-manager`: tự reconnect
- Mua kèm (10.10, `src/recommendation/`): `GET /recommendations/bought-together?productIds(1–30)&limit(≤50)` public → [productId]: sp khác mà người mua các sp gốc cũng đã mua (đơn không huỷ, mọi shop), xếp số người mua chung ↓ → tổng SL ↓ (SQL `$queryRaw`)
- Consumer Realtime: queue exclusive bind `order.*`, `return.*` (exchange `orders`) + `chat.*` (exchange `chat`); Product: queue durable `product.stats` (mục Thống kê)

---

# REALTIME SERVICE

Port `3004`, DB `chat_db` (10.9). `.env`: `PORT=3004`, `JWT_SECRET` (trùng auth), `RABBITMQ_URL`, `AUTH_SERVICE_URL`, `INTERNAL_API_KEY`, `DATABASE_URL=.../chat_db`.

## Chat (10.9, `src/chat/`, JWT)

```prisma
model Conversation { id, buyerId, sellerId (@@unique cặp), buyerName?, sellerName? (snapshot Auth, cập nhật khi mở), productId? (sp gắn gần nhất),
                     lastMessage?, lastSenderId?, lastMessageAt, buyerUnread, sellerUnread, buyerReadAt?, sellerReadAt? }
model Message { id, conversationId (FK cascade), senderId, text? (≤1000), imageUrl?, productId?, clientId? (@@unique senderId+clientId), createdAt }
```

```http
POST /chat/conversations             { sellerId, productId? } → 200 Conversation (mở/tạo; tự chat → 400, không phải SELLER → 404, Auth lỗi → 503)
GET  /chat/conversations             ?as=buyer|seller(mặc định buyer)&search&page&limit(≤100) → { items, total, page, limit } (lastMessageAt ↓; seller chỉ thấy hội thoại đã có tin; search theo tên bên kia / tin cuối)
GET  /chat/conversations/:id         → Conversation (không phải thành viên → 403)
GET  /chat/conversations/:id/messages ?before(ISO)&limit(≤100, 30) → { items (cũ → mới), hasMore }
POST /chat/conversations/:id/messages { text?, imageUrl? (http/https, upload qua /media/images), productId?, clientId? (uuid) } → 201 Message (rỗng → 400; cùng clientId → trả tin cũ)
POST /chat/conversations/:id/read    → 200 Conversation (unread phía mình = 0, readAt)
GET  /chat/unread                    → { buyer, seller, total }
```

- Gửi: transaction tạo Message + cập nhật Conversation (tin cuối, tăng unread bên kia) → publish exchange `chat` (topic) `chat.message` { conversationId, buyerId, sellerId, message, conversation }; đọc → `chat.read` { ..., readerId, readAt }
- Mỗi instance queue exclusive bind `chat.*` → socket emit cùng tên tới `user:{buyerId}`, `user:{sellerId}`; publish không outbox: RabbitMQ lỗi thì tin vẫn lưu, client tải lại khi reconnect
- Global `ValidationPipe` (whitelist, transform); compose `realtime-migrate` (chat_db) chạy trước realtime-service
- Postman: `postman/chat.postman_collection.json` (dùng tài khoản seed)

```text
Order Service → RabbitMQ exchange `orders` → queue exclusive (bind order.*) → RealtimeGateway → room user:{buyerId}, user:{sellerId}
```

- `src/realtime/realtime.gateway.ts`: `@WebSocketGateway()` (không CORS, browser đi qua Gateway), middleware `server.use` verify JWT (`handshake.auth.token` hoặc header `Authorization: Bearer`), sai / thu hồi → `connect_error` "Unauthorized", Auth lỗi / treo → "Service unavailable" (web `realtime.tsx` kết nối lại sau 5s); connect → join `user:{sub}`
- `src/realtime/order-events.consumer.ts`: `amqp-connection-manager` (tự reconnect, setup chạy lại → tạo lại queue), `noAck`, emit tên event = routing key (`order.created`, `order.status_changed`), payload giữ nguyên từ Order Service
- Queue exclusive mỗi instance → scale nhiều instance vẫn đủ event; event lúc client offline thì mất → client reconnect gọi lại API
- Client: `io('http://localhost:3000', { auth: { token } })` → `socket.on('order.created' | 'order.status_changed', ...)`
- Test: `cd apps/realtime-service && pnpm test:flow` (11 check, cần chạy đủ service)

---

# DOCKER

`Dockerfile` ở root dùng chung cho mọi service, `.dockerignore` loại `.env`, node_modules, dist, `src/generated`.

```bash
docker build --build-arg APP=order-service -t ecommerce/order-service .                    # runtime
docker build --build-arg APP=order-service --target migrate -t ecommerce/order-migrate .   # prisma migrate deploy
```

- Stage `build`: `pnpm install --filter "APP..."` (kèm `@ecommerce/shared`) → `prisma generate` (nếu có `prisma/schema.prisma`) → build → `pnpm deploy --prod --legacy /out`
- Stage `runtime`: `node:24-slim`, chỉ `dist` + node_modules prod (`"files": ["dist"]`), user `node`, `CMD node dist/main.js`
- Config hoàn toàn qua biến môi trường (không copy `.env`)
- Kích thước: gateway/realtime ~430MB, service Prisma ~880MB (Prisma CLI là peer của `@prisma/client`), image migrate ~2.1GB
- Stage `base` cài `openssl` (Prisma engine cần khi generate/migrate)

## docker-compose (`infrastructure/docker-compose.yml`)

```bash
docker compose up -d                              # chỉ Postgres / Redis / RabbitMQ (dev)
docker compose --profile app up -d --build        # + migrate + 5 service
```

- Profile `app`: `auth|product|order|realtime-migrate` (target `migrate`, chạy xong thoát) → service tương ứng (`depends_on: service_completed_successfully`), Postgres có healthcheck
- Chỉ Gateway `:3000` + web `:3005` public; service gọi nhau bằng tên (`http://product-service:3002`, `redis`, `rabbitmq`, `postgres:5432`)
- Web (`apps/web/Dockerfile`, build context root, `output: standalone`): `NEXT_PUBLIC_API_URL` = build arg `PUBLIC_API_URL` (URL Gateway trình duyệt gọi, mặc định `http://localhost:3000`); server (SSR / Server Action) dùng `API_INTERNAL_URL=http://api-gateway:3000`
- Secret qua biến môi trường / `infrastructure/.env` (gitignore): `JWT_SECRET`, `INTERNAL_API_KEY`, `GOOGLE_CLIENT_*`, `SMTP_*`/`MAIL_FROM` (trống → log link reset), `ADMIN_EMAIL`/`ADMIN_PASSWORD` (trống → không seed), `OBSERVE_APP_KEY`/`OBSERVE_APP_SECRET` (trống → tắt), `RATE_LIMIT`, `AUTH_RATE_LIMIT` (mặc định 20, chạy newman đặt 100), `CORS_ORIGINS`; mặc định giá trị dev
- Build trên máy 8GB: build lần lượt (`docker compose --profile app build <service>`), cần trống ~20GB đĩa
- Newman gần nhất qua Docker/Gateway (9.12): auth 17/17, order 55/55, product 26/30 (4 request `/internal` gọi thẳng :3002, compose không public → đúng thiết kế)
- Đang chạy service local thì tắt trước (trùng port 3000)

---

# FRONTEND (apps/web)

Next.js 16.4 (App Router, Turbopack, `cacheComponents: true`) + Tailwind 4 + `lucide-react` (icon). Port `3005`, gọi API qua Gateway (`NEXT_PUBLIC_API_URL`, mặc định `http://localhost:3000`).

- Next 16 khác bản cũ: đọc `apps/web/node_modules/next/dist/docs/` trước khi code (xem `apps/web/AGENTS.md`). Server Component đọc dữ liệu động phải nằm trong `<Suspense>`.
- `src/app/globals.css`: `@theme` = token Figma → class `bg-brand`, `text-fg-secondary`, `border-border`, `rounded-sm|md|lg`, `shadow-card|popover`, `text-display|h1|h2|h3|body|caption|price|price-lg|button`, `max-w-page` (1200)
- `src/lib/api.ts`: `api<T>(path, { method, body, token })` → JSON, lỗi → `ApiError(status, message)`; `src/lib/types.ts` kiểu response (Role, OrderStatus từ `@ecommerce/shared`); `src/lib/format.ts` `formatPrice` (VND `1.290.000 ₫`), `displayName`
- `src/components/ui.tsx`: Button + `buttonClass()` (dùng cho Link dạng nút), Input (`type="password"` → `password-input.tsx` có nút ẩn/hiện), Field (label + hint/error), Banner, Badge (tone), Chip; `header.tsx` (Guest / Logged in), `user-menu.tsx`, `footer.tsx`
- Auth: JWT lưu cookie httpOnly `token` (1 ngày), đặt/xoá trong Server Action `src/lib/auth-actions.ts` (login, register → tự login, forgotPassword, resetPassword, googleSession, logout); `src/lib/session.ts` `getToken()`, `getCurrentUser()` (`/auth/me`, React `cache`) → đọc cookie nên component phải nằm trong `<Suspense>`
- Trang: `(auth)/login` (`?next=` chỉ path nội bộ, `?error=google`), `register`, `forgot-password`, `reset-password?token=`; `auth/callback` (đọc `#token` → `googleSession`); `account` (chưa đăng nhập → `/login?next=/account`), `account/password` (đổi mật khẩu / đặt mật khẩu nếu `hasPassword` false, Server Action `changePassword`)
- Tìm kiếm nâng cao (10.11): `/search` sort Liên quan (khi có từ khoá) / Mới nhất / Bán chạy / Đánh giá cao / Giá, lọc khoảng giá (form GET) + số sao (`search-filters.tsx`, lg trong sidebar, < lg `<details>`), URL giữ filter khi phân trang, empty state "Không có sản phẩm phù hợp bộ lọc"; `/shop/[sellerId]` có sort; `components/sort-select.tsx` dùng chung; `catalog.ts` `SORT_OPTIONS`, `sortParam`, `filterParams`; ProductCard hiện ★ + Đã bán
- Sản phẩm (7.3): `src/lib/catalog.ts` (`getProducts/getProduct/getCategories/getSeller`, `pageParam/textParam/idParam` — categoryId không phải UUID bị bỏ qua), `api.ts` thêm `query()` + `errorMessage()`; trang `/` (LoadMore client), `/search?search&categoryId&page` (20/trang), `/products/[id]`, `/shop/[sellerId]` (12/trang); `components/product-card.tsx`, `pagination.tsx`, `search-box.tsx`; ui thêm `chipClass`, EmptyState, Breadcrumb, QuantityStepper; `lib/cart-actions.ts` `addToCart` (Server Action, chưa đăng nhập → login `?next`)
- Giỏ + đơn (7.4): `lib/session.ts` `authed(next, token => ...)` (chưa đăng nhập / API 401 → `/login?next=`); `lib/cart.ts` `getCart`, `splitCart` (nhóm theo seller, tách item `product = null`); Server Action `lib/cart-actions.ts` (add/update/remove/clear), `lib/order-actions.ts` (`placeOrder` → `/checkout/success?ids=`, `cancelOrder`) gọi `refresh()` để cập nhật trang + số giỏ Header; trang `/cart`, `/checkout`, `/checkout/success`, `/orders?status&page` (10/trang), `/orders/[id]`; `components/order.tsx` (OrderCard, StatusBadge, StatusSteps, ItemThumb, OrderStatusCard, OrderInfo, OrderItems) + `order-buttons.tsx` (nút đổi trạng thái theo luồng, `seller` prop) → `order-actions.changeOrderStatus`; `catalog.ts` `getUsers(ids)`; `format.ts` `orderCode`, `formatDateTime`, `ORDER_STATUS` (nhãn + tone Badge)
- Kênh người bán (7.5): `app/seller/` layout + sidebar, `session.requireSeller(next)` (chưa đăng nhập → login, BUYER → `/account`); `/seller/products?search&categoryId&page` (10/trang, `sellerId` = mình), `/seller/products/new`, `/seller/products/[id]/edit` (`product-form.tsx` + `lib/product-actions.ts` `saveProduct`/`deleteProduct`, sp người khác → 404), `/seller/orders?status&page` (`GET /orders/seller`), `/seller/orders/[id]`; `/account` có nút Trở thành người bán (`auth-actions.becomeSeller` → thay cookie token mới)
- Realtime (7.6): `components/realtime.tsx` (client, `socket.io-client`) trong Header `Account`, token từ Server Component (`getToken()`) → `io(API_URL, { auth: { token } })`, `key={token}`; `order.created` → toast seller, `order.status_changed` → toast bên không thực hiện (`changedBy`); chấm số trên Bell; event / reconnect → `router.refresh()`
- Responsive (7.0a-v.9, spec `docs/FIGMA_UI.md` 4.11): mobile-first, `md:` ≥768 (tablet), `lg:` ≥1024 (desktop); Header mobile 2 hàng / md 1 hàng / tên user ≥ lg; Footer (client, `usePathname`) mobile gọn, ẩn mobile ở /cart, /checkout, /checkout/success; `components/sticky-bar.tsx` `StickyBar({ spacer })` = thanh dính đáy < md (Product Detail, Cart, Checkout); bảng giỏ/checkout chỉ ≥ lg, < lg card (`lg:contents`); bảng item chi tiết đơn ≥ md; `components/scroll-tabs.tsx` hàng tab cuộn ngang mobile (Status Tabs đơn hàng); `/seller` < lg Seller Nav ngang (lg sidebar)
- Admin (7.7): `app/admin/` layout + sidebar (≥ lg), `session.requireAdmin(next)` (chưa đăng nhập → login, không phải ADMIN → `/`); `/admin` → `/admin/categories` (bảng + modal thêm/sửa/xoá, `category-dialogs.tsx`), Server Action `lib/category-actions.ts` (`saveCategory`, `deleteCategory`, 409 → "Tên danh mục đã tồn tại."); user-menu ADMIN có link
- Địa chỉ giao (10.1): `/account/addresses` (`address-book.tsx`, lấy vị trí trình duyệt), Server Action `saveAddress` / `deleteAddress` trong `lib/order-actions.ts`; `/checkout` `place-order.tsx` chọn / thêm địa chỉ, `placeOrder` gửi `addressId`; chi tiết đơn buyer/seller hiện Người nhận + Địa chỉ
- Yêu thích + theo dõi (10.8): `components/like-button.tsx` (♥ trên ProductCard / chi tiết, danh sách id tải 1 lần mỗi trang qua Server Action `likedIds`), `follow-button.tsx` (trang shop, `/account/following`), Server Action `lib/wishlist-actions.ts` (`setLiked`, `setFollowing`, chưa đăng nhập → login `?next=`); trang `/account/wishlist`, `/account/following`, link ở user-menu + `/account`
- Giỏ khách (10.12): chưa đăng nhập → `lib/guest-cart.ts` cookie httpOnly `guest_cart` (≤ 30 dòng, `productId.variantId.qty.tick~...`), `getCart` / cart actions / Header dùng giỏ khách; `/cart` Đặt hàng → `/login?next=/checkout`; `saveToken` (login, register, Google) gọi `mergeGuestCart` → `POST /cart/merge`, thành công xoá cookie + cookie `cart_merge` 10 phút → `components/merge-notice.tsx` ở `/cart`, `/checkout`; lỗi giữ cookie
- Xem gần đây + gợi ý (10.10): `components/track-view.tsx` ở chi tiết sp → Server Action `lib/recent-actions.ts` `recordView` (đăng nhập → `PUT /recent/:id`, khách → cookie httpOnly `recent` ≤ 20 id `a~b~...`), `clearRecent`; `lib/recent.ts` `getRecent` (React cache), `mergeRecent` trong `saveToken` cùng gộp giỏ; trang chủ "Đã xem gần đây" (1 hàng, Xoá lịch sử, rỗng ẩn) + "Gợi ý cho bạn" (`app/rec-tabs.tsx` chip tab Dành cho bạn = `getRecommendations(id đã xem)` / Bán chạy), trang `/recent` (khách dùng được, link ở user-menu), chi tiết sp "Có thể bạn cũng thích" (`getRecommendations([id])`), `/cart` "Thường được mua kèm" (`getBoughtTogether`, thiếu bù gợi ý); `ProductGrid` (`product-card.tsx`); mỗi khối lỗi → ẩn. tab Giảm giá (10.20) = `getProducts({ onSale: true, sort: 'discount' })`
- Giá gốc (10.20): form seller ô Giá gốc + cột ở bảng phân loại; ProductCard nhãn `-X%` + giá gạch; chi tiết sp giá gạch + % theo phân loại đang chọn (`add-to-cart.tsx`); sort "Giảm nhiều" (`discount`) ở `/search`, `/shop`
- Thanh toán online (9.6): checkout chọn COD / VNPay / MoMo (`place-order.tsx`), `order-actions.placeOrder` online → `POST /payments` → `redirect(payUrl)`; `payOrders` + `components/pay-button.tsx` (thanh toán lại / đổi cổng) ở `/checkout/success`, chi tiết đơn buyer, trang kết quả; `/checkout/payment-result/[gateway]` gửi query cho `POST /payments/return/:gateway` → Thành công / Chưa thành công / Đang chờ / Cần hoàn tiền; `format.ts` `PAYMENT_METHOD`, `PAYMENT_STATUS`, `awaitingPayment`, `paymentDeadline`; seller `OrderButtons unpaid` ẩn Xác nhận; `realtime.tsx` toast `order.paid` cho seller
- Mua lại + hoá đơn (10.13): `components/reorder-button.tsx` (đủ hàng → `/cart`, có item bỏ qua → báo lý do), Server Action `order-actions.reorder`; `/orders/[id]/invoice` hoá đơn A4 từ snapshot đơn (buyer / seller / ADMIN, link ở chi tiết đơn buyer + seller), in bằng `window.print()` + `@media print` trong `globals.css`, ghi rõ không phải hoá đơn GTGT
- Tên shop = `fullName` của seller (`format.ts` `shopName`), null → `Người bán #<6 ký tự id>`; người mua `format.ts` `buyerName` → `Người mua #...`
- `next.config.ts`: security headers (CSP…), `experimental.serverActions.bodySizeLimit: 46mb` (upload 9 ảnh × 5MB qua Server Action)
- Cần `pnpm build:shared` trước khi build/dev lần đầu; không chạy `next build` song song `next dev` (dev server có thể hỏng worker → restart)

# SEED DATA DEMO (`scripts/seed-demo.mjs`)

```bash
pnpm seed:demo        # cần đủ 5 service (local hoặc compose) + đã migrate; API_URL mặc định http://localhost:3000
```

- Gọi API qua Gateway (không ghi thẳng DB); đã có sản phẩm của shop demo → bỏ qua (chạy lại an toàn)
- Tài khoản (mật khẩu `123456`): ADMIN `admin@test.com` (seed env), SELLER `shop.thoitrang@markethub.vn`, `shop.congnghe@markethub.vn`, BUYER `buyer.an@markethub.vn`, `buyer.binh@markethub.vn`
- 7 danh mục, 20 sản phẩm (5 có biến thể, ảnh picsum.photos), địa chỉ, voucher `XINH20K` `CONGNGHE10` (shop) + `FREESHIP30K` `MARKETHUB50K` (MarketHub), đơn đủ trạng thái, đánh giá, trả hàng REQUESTED
- Git không chứa data (volume `postgres_data` riêng mỗi máy) → máy mới / VPS: migrate rồi chạy lệnh này

## Import Shopee VN (`scripts/import-shopee.mjs`)

```bash
pnpm import:shopee   # env API_URL, ADMIN_EMAIL/PASSWORD
```

- 66 sp shopee.vn trong `scripts/data/shopee-vn.json` (lọc từ mẫu miễn phí Bright Data github.com/luminati-io/Shopee-dataset-samples): tên/mô tả tiếng Việt, giá VND, 3–9 ảnh
- Danh mục Shopee cấp 1 → 15 danh mục MarketHub (thêm Thiết bị âm thanh, Điện gia dụng, Văn phòng phẩm, Máy ảnh & Flycam, Mẹ & Bé), chia 5 shop (thêm `shop.mypham`, `shop.nhacua`, `shop.tonghop` @markethub.vn)
- Ảnh tải về rồi upload `/media/images` (volume `media_uploads`); phân loại → biến thể cùng giá (≤ 2 nhóm, ≤ 10 lựa chọn, stock 20 / biến thể); 429 → chờ `Retry-After`; trùng tên trong shop → bỏ qua

## Xuất Shopee qua Chrome của chủ (`scripts/export-shopee-search.mjs`, 9.64)

```bash
pnpm export:shopee:categories -- --category thoi-trang-nam [--limit 3] | --all   # Chrome đã đăng nhập, mở --remote-debugging-port=9222
```

- `scripts/data/shopee-categories.json`: 15 danh mục MarketHub ↔ 1–2 danh mục Shopee (name, catid, url), limit 20 (chia đều); Bách hoá lọc theo tên danh mục chi tiết / tên sp
- Đọc thẻ trang danh mục (DOM, bỏ thẻ Ad) → `captures/shopee/<slug>.json` (gấp đôi quota làm dự phòng), chi tiết `/api/v4/pdp/get_pc` (giãn 4–6s) → `<slug>-detail.json`; chống trùng shopId:itemId với mọi file trong `captures/`; checkpoint, CAPTCHA/90309999 → dừng + `stoppedAt`
- Lọc `expectCategoryPattern` theo danh mục cấp 1 của get_pc (sp lệch → `excluded` + lý do, không xoá), thiếu thì cuộn sâu / trang 2–3 rồi lấy bù; `--category a,b` chạy nhiều slug
- Mapping thuần + test: `scripts/shopee-export-mapping.mjs` (`node --test scripts/shopee-export-mapping.test.mjs`); get_pc thường ẩn tồn kho → `stock` null; catid trong get_pc là id nội bộ (100xxx), khác catid trang danh mục
- Dữ liệu nhập (đã lọc, commit vào git để VM dùng): `scripts/data/shopee-detail/<slug>.json` (281 sp, bỏ `sourceRaw`), sp sai loại theo tên ở `scripts/data/shopee-title-excludes.json` (19)
- Nhập: `pnpm import:shopee:detail -- [--dry-run] [--category slug,slug] [--limit N]` (`scripts/import-shopee-detail.mjs`, API chung `scripts/lib/markethub-api.mjs`; `import-shopee.mjs` giữ cho 66 sp cũ): 6 shop (thêm `shop.thoitrangnam`), map thuần `toCreateProduct` (giá / giá gốc theo biến thể, stock null 50/sp · 20/biến thể · hết hàng 0, ≤ 10 lựa chọn ưu tiên còn hàng, SKU `SPD-<itemId>-i-j`), trùng tên trong shop → hậu tố `#<5 số cuối itemId>`; log `captures/import-<ngày>.json` (key shopId:itemId → productId, chống nhập lại); `--rollback <log>` xoá sp bằng token shop (ảnh còn trong volume)

# LOAD TEST (k6, `loadtest/`)

```bash
docker exec -i infrastructure-postgres-1 psql -U postgres -d product_db < loadtest/seed.sql     # 10.000 sp "[k6] ..."
RATE_LIMIT=10000000 CACHE_ENABLED=true|false docker compose -f infrastructure/docker-compose.yml --profile app up -d --no-deps product-service api-gateway
docker run --rm -i -e BASE_URL=http://host.docker.internal:3000 grafana/k6:1.4.2 run - < loadtest/products.js
docker exec -i infrastructure-postgres-1 psql -U postgres -d product_db < loadtest/cleanup.sql  # + up lại không biến env
```

- `products.js`: 50 VU, 30s, qua Gateway; 50% list (page 1–5), 30% detail (100 id), 20% search; threshold lỗi < 1%, p95 < 500ms
- product-service `CACHE_ENABLED=false` → `CacheService.wrap` bỏ qua Redis (mặc định bật)
- Kết quả 2026-11-09 (compose trên MacBook M1 8GB, Docker 8 CPU / 4GB, k6 cùng máy, 10k sp):

| | req/s | avg | p95 | p99 | lỗi |
|---|---|---|---|---|---|
| Có Redis cache | ~1.500–1.600 | 31–33ms | 51–63ms | 77–125ms | 0% |
| Không cache | ~770 | 65ms | 105ms | 139ms | 0% |

→ cache tăng throughput ~2x, giảm p95 ~40–50%; detail/search hưởng lợi nhiều nhất (p95 119 → 54ms, 109 → 50ms)

# DEPLOY (Azure VM, 9.3)

- VM `markethub-vm` (Azure for Students, East Asia, B2als_v2 2 vCPU / 4GB + swap 4GB, Ubuntu 24.04), IP static `52.175.126.50`, `ssh azureuser@52.175.126.50`
- Web `https://markethub.tuandev.me`, API `https://api.markethub.tuandev.me` (domain `tuandev.me` Namecheap, DNS Cloudflare, bản ghi A DNS only → IP VM; đổi domain = sửa `.env` + build lại web)
- Container chạy từ worktree `~/markethub-build-08cf1ac/infrastructure`: `docker compose --env-file ~/EcommerceMicroservices/infrastructure/.env --env-file .env -f docker-compose.yml -f docker-compose.prod.yml --profile app ...` (`.env` worktree chứa key VNPay/MoMo)
- `infrastructure/docker-compose.prod.yml` ghi đè compose: Postgres/Redis/RabbitMQ không public, `POSTGRES_PASSWORD` từ env, Gateway/web chỉ `127.0.0.1`, **Caddy** (`infrastructure/Caddyfile`, `WEB_DOMAIN`/`API_DOMAIN`) mở 80/443 + Let's Encrypt tự động
- Secret: `infrastructure/.env` trên VM (mẫu `.env.prod.example`, không commit); ADMIN `admin@test.com`, mật khẩu ngẫu nhiên trong `.env`
- Trên VM: `~/bin/dc` = `docker compose -f docker-compose.yml -f docker-compose.prod.yml --profile app`; build trên VM bằng `~/bin/build-all.sh` (~17 phút, Mac M1 build ra arm64 nên không dùng)
- Cập nhật code: `git pull` → `build-all.sh` (hoặc `dc build <service>`) → `dc up -d`
- CI/CD (9.3k, `docs/DEPLOY_CICD.md`): `.github/workflows/deploy.yml` chạy sau CI pass trên main → 10 image `ghcr.io/anhtuanps123/ecommerce-*:<sha>` → SSH VM `scripts/deploy-vm.sh` (thêm `-f docker-compose.ghcr.yml`, pull → migrate → up); web build với Repository variable `PUBLIC_API_URL`
- Seed: `docker run --rm --network infrastructure_default -v ~/EcommerceMicroservices/scripts:/scripts:ro -e API_URL=http://api-gateway:3000 -e ADMIN_EMAIL -e ADMIN_PASSWORD node:24-slim node /scripts/seed-demo.mjs` (sau `set -a; . ./.env`)
- Không dùng → Stop VM trên Portal (deallocated, chỉ tính phí disk)

# CODING RULES

## 19. Style chung

Code phải:
- ngắn
- rõ
- đơn giản
- dễ maintain
- không over-engineering

## 20. Function

- Function có 1 trách nhiệm rõ
- Không chia logic nhỏ thành quá nhiều function vụn
- Chỉ tách function khi logic lớn, tái sử dụng hoặc giúp code rõ hơn đáng kể

## 21. Variable

Không tạo biến trung gian nếu không cần.

Bad:

```ts
const userEmail = dto.email;
const email = userEmail;
const user = await find(email);
```

Better:

```ts
const user = await find(dto.email);
```

Tên nên rõ:
- user
- order
- product
- accessToken
- existingUser

Tránh:
- data1
- temp
- obj
- value2

## 22. Comment

Không comment từng dòng.
Chỉ comment để chia nhóm chức năng hoặc giải thích logic khó.

Ví dụ:

```ts
// Validate credentials
// Generate access token
// Publish order event
```

## 23. NestJS structure

```text
Controller
→ Service
→ Prisma / Repository
```

Rules:
- Controller mỏng
- Business logic nằm trong Service
- Không nhét business logic vào Controller

## 24. Microservice rules

- Mỗi service chỉ xử lý domain của mình
- Không truy cập database service khác
- HTTP khi cần response ngay
- RabbitMQ cho event bất đồng bộ

## 25. Error handling

Không bọc mọi function bằng `try/catch`.
Ưu tiên NestJS exceptions:
- ConflictException
- UnauthorizedException
- NotFoundException
- BadRequestException

---

# AGENT BEHAVIOR

## 26. Khi đọc code

Agent phải:
1. Đọc file này trước
2. Chỉ đọc các file source liên quan
3. Không hỏi người dùng giải thích lại project nếu file này đã có thông tin
4. Giải thích ngắn gọn

Format ưu tiên:

```text
Chức năng:
...

Luồng:
A → B → C

Thành phần chính:
- ...
- ...

Lưu ý:
...
```

Không giải thích từng dòng nếu người dùng không yêu cầu.

## 27. Khi code

Trước khi code:
1. Đọc file này
2. Đọc source liên quan
3. Xác định scope cần sửa
4. Không sửa ngoài scope

Trong khi code:
- code gọn
- không abstraction thừa
- không biến thừa
- không chia function vụn
- comment theo nhóm chức năng
- không refactor ngoài yêu cầu

Sau khi code:
1. Build
2. Test phần liên quan
3. Fix lỗi liên quan
4. Nếu kiến trúc/API/port/database thay đổi thì cập nhật lại file này

## 28. Báo cáo sau khi code

Trả lời ngắn:

```text
Đã làm:
- ...

File sửa:
- ...

Test:
- Build: PASS/FAIL
- API: PASS/FAIL

Lưu ý:
- ...
```

---

## 29. Next Step

Đã xong:

```text
1. Docker: PostgreSQL / Redis / RabbitMQ           ✅
2. Setup Prisma trong auth-service                 ✅
3. User model                                      ✅
4. Register                                        ✅
5. Login                                           ✅
6. JWT                                             ✅
7. GET /auth/me                                    ✅
8. Test Postman Auth (17/17 gần nhất)             ✅
9. Gateway → Auth Service (test qua :3000 PASS)    ✅
10. Forgot / reset password (token log ra console) ✅
11. Login with Google (test thật PASS)             ✅
12a. Product Service: Category CRUD (ADMIN)        ✅
12b. Product create/update/delete (chủ sp / ADMIN)  ✅
12c. Product list: phân trang, lọc, search         ✅
12d. Product detail                                ✅
13. Gateway → Product Service                      ✅
14. Redis cache cho Product                        ✅
14a. API stock nội bộ (reserve/release)           ✅
14b. Postman Product (30/30 khi gọi cả internal trực tiếp; qua compose/Gateway 26/30) ✅
15a. Order Service: scaffold (:3003, order_db)      ✅
15b. Order models + migration init                ✅
15c. Cart API                                      ✅
15d. Create order (reserve → tách theo seller)      ✅
15e. Cập nhật trạng thái đơn                       ✅
15f. Lịch sử đơn buyer / seller / chi tiết         ✅
15g. Publish event RabbitMQ                        ✅
15h. Postman Order (55/55 gần nhất)               ✅
15i. Gateway → Order Service                       ✅
16a. Realtime Service: Socket.IO + JWT + consume RabbitMQ ✅
16b. Gateway proxy WebSocket /socket.io             ✅
17a. Gateway verify JWT + truyền x-user-*           ✅
17b. Gateway rate limit (Redis)                    ✅
17c. Gateway log request + x-request-id             ✅
17d. Gateway CORS                                  ✅
18a. packages/shared (type + tên event dùng chung)  ✅
18b. Dockerfile dùng chung cho 5 service            ✅
18c. docker-compose chạy toàn bộ hệ thống          ✅
19a. become-seller, ADMIN đổi role, seed ADMIN       ✅
19b. API tên user public (1.16)                     ✅
```

Tiếp theo:

```text
20. CI GitHub Actions (9.1) ✅, load test k6 (9.2) ✅, Docker web E2E (9.10) ✅; reservation + idempotency + outbox (9.22) ✅, checkout use case/port (9.23) ✅; tiếp: lỗi review 9.13, thanh toán sandbox 9.6, deploy 9.3, báo cáo 9.4, luồng Figma 10.8–10.14
```

Còn treo:
- Forgot password: code gửi email xong, chưa test SMTP thật (1.10)
- Google login trên compose cần cấu hình OAuth/test thật (1.18); refresh token tuỳ chọn chưa có (1.11)
- Lỗi review 9.13, thanh toán thử VNPay/MoMo 9.6, luồng Figma 10.8–10.14
- Deploy 9.3: đã chạy trên Azure (mục DEPLOY); còn Google login / SMTP production, domain thật, test tay; báo cáo 9.4

Repo: https://github.com/Anhtuanps123/EcommerceMicroservices (branch `main`)

---

## 30. Rule quan trọng nhất cho Agent

- Luôn xem file này là nguồn ngữ cảnh chính
- Không bắt người dùng giải thích lại những gì đã ghi ở đây
- Nếu code thực tế khác file này, ưu tiên code thực tế rồi cập nhật lại context
- Không tự ý đổi kiến trúc lớn nếu người dùng chưa yêu cầu
- Giải thích ngắn gọn, đủ để người dùng hiểu mình đang làm gì
