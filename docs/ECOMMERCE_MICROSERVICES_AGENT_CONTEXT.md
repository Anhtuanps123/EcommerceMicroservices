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
     auth_db         product_db        order_db         WebSocket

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
- Chat để sau nếu cần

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
Integration test mới dùng:

```bash
docker compose up --build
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
│   └── realtime-service/
├── packages/
│   └── shared/
├── infrastructure/
│   ├── docker-compose.yml
│   └── postgres-init.sql
├── postman/
│   └── auth-service.postman_collection.json
├── docs/
│   └── ECOMMERCE_MICROSERVICES_AGENT_CONTEXT.md
├── package.json
├── pnpm-workspace.yaml
└── .gitignore
```

Project dùng **pnpm workspace / monorepo style**.

---

## 7. Trạng thái hiện tại

Đã có (cập nhật 2026-10-24):

```text
apps/api-gateway   :3000  → proxy /auth/* sang Auth Service      ✅
apps/product-service :3002 → model Category + Product, chưa có API  🔄
apps/auth-service  :3001  → register / login / JWT / me / forgot+reset password / Google OAuth ✅
infrastructure     → Postgres(5433) + Redis + RabbitMQ (Docker)  ✅
postman            → collection auth, 9 request PASS              ✅
```

Chưa có: order-service, realtime-service, packages/shared, frontend.

**Current target: Product Service** (Auth Service đã ổn)

### API Gateway (đã làm)

```text
Client → Gateway :3000 /auth/* → AUTH_SERVICE_URL (:3001) /auth/*
```

- `src/proxy/proxy.service.ts`: forward method + body JSON + header `Authorization` bằng `fetch`, trả nguyên status/body
- `src/auth/auth.controller.ts`: `@All('*path')` (Express 5 wildcard)
- Upstream chết → `503 Service unavailable`
- `.env`:

```env
PORT=3000
AUTH_SERVICE_URL="http://localhost:3001"
```

### Lưu ý chạy local

- Bật Docker Desktop → `docker compose -f infrastructure/docker-compose.yml up -d`
- Chạy từng service **trong thư mục của nó** (để đọc đúng `.env`):

```bash
cd apps/auth-service && pnpm start:dev
cd apps/api-gateway  && pnpm start:dev
```

- Postman: đổi biến `baseUrl` → `http://localhost:3000` để test qua Gateway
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

`postgres-init.sql` tạo sẵn `auth_db`, `product_db`, `order_db`.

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
└── order_db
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
│   │   │   └── password.dto.ts
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── auth.module.ts
│   │   └── jwt-auth.guard.ts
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
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  resetTokens PasswordResetToken[]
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
  "fullName": "Test User",
  "role": "BUYER"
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
→ (dev) log token ra console, sau này gửi email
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

### Login with Google (OAuth 2.0, tự viết bằng fetch, không dùng passport)

```http
GET /auth/google            → 302 sang Google (state = JWT ký bằng GOOGLE_CLIENT_SECRET, 10 phút)
GET /auth/google/callback   ?code&state → { accessToken }
```

```text
verify state → đổi code lấy access_token → userinfo (email_verified)
→ upsert user theo email (link googleId) → JWT như login thường
```

User chỉ có Google (password null) login thường → 401. Gateway proxy dùng `redirect: 'manual'` để trả 302.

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
- role optional enum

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
```

Không hard-code secret. `JWT_SECRET` hiện vẫn là giá trị mẫu → đổi trước khi deploy.

---

## 18. Dependency đã cài

```text
auth-service: @nestjs/config @nestjs/jwt @prisma/client @prisma/adapter-pg
              bcrypt class-validator class-transformer dotenv
              dev: prisma @types/bcrypt
api-gateway:  @nestjs/config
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
  id, name, description?, price Decimal(12,2), stock Int @default(0), imageUrl?
  sellerId   String   // User.id bên auth-service, không FK chéo DB
  categoryId String?  // xoá Category → SET NULL
  index: sellerId, categoryId, name
}
```

`.env`: `PORT=3002`, `DATABASE_URL=.../product_db`, `JWT_SECRET` (trùng auth-service để verify token).

---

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
8. Test Postman (9/9 request PASS)                 ✅
9. Gateway → Auth Service (test qua :3000 PASS)    ✅
10. Forgot / reset password (token log ra console) ✅
11. Login with Google (test thật PASS)             ✅
```

Tiếp theo:

```text
12. Product Service (:3002, product_db): Product, Category, CRUD
13. Gateway → Product Service
14. Redis cache cho Product
15. Order Service + RabbitMQ
16. Realtime Service
```

Còn treo:
- Forgot password: chưa gửi email thật (đang log token)
- `ObserveModule` còn placeholder `YOUR_APP_KEY` (cả 2 app)
- Đổi `JWT_SECRET` thật

Repo: https://github.com/Anhtuanps123/EcommerceMicroservices (branch `main`)

---

## 30. Rule quan trọng nhất cho Agent

- Luôn xem file này là nguồn ngữ cảnh chính
- Không bắt người dùng giải thích lại những gì đã ghi ở đây
- Nếu code thực tế khác file này, ưu tiên code thực tế rồi cập nhật lại context
- Không tự ý đổi kiến trúc lớn nếu người dùng chưa yêu cầu
- Giải thích ngắn gọn, đủ để người dùng hiểu mình đang làm gì
