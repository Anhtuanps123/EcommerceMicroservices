# Tổng quan hệ thống MarketHub

Ngày audit: 2026-11-21

## Stack được xác minh

- Monorepo pnpm 12.10.1, Node.js 26 local; CI dùng Node.js 24.
- Frontend: Next.js 16.4.5 App Router, React 19.3, Tailwind CSS 4, Server Actions, Socket.IO client.
- Backend: năm ứng dụng NestJS 12/Express 5, TypeScript 6, ESM.
- Data: PostgreSQL 16, Prisma ORM 7.10.1, database-per-service.
- Hạ tầng: Redis 7, RabbitMQ 3, Docker Compose.
- Kiểm thử: Vitest, Newman/Postman, script Socket.IO và Playwright 1.65.1.

## Container và ranh giới service

```mermaid
flowchart LR
  U[Browser] --> W[Next.js :3005]
  W --> G[API Gateway :3000]
  U -->|Socket.IO| G
  G --> A[Auth Service :3001]
  G --> P[Product Service :3002]
  G --> O[Order Service :3003]
  G --> R[Realtime Service :3004]
  A --> AD[(auth_db)]
  P --> PD[(product_db)]
  O --> OD[(order_db)]
  P --> C[(Redis)]
  G --> C
  O --> Q[(RabbitMQ)]
  Q --> R
```

Ranh giới dữ liệu đang đúng với kiến trúc microservices: Auth, Product và Order sở hữu database riêng; ID của domain khác được lưu như scalar và service không join chéo database.

## Luồng nghiệp vụ chính

```mermaid
sequenceDiagram
  participant B as Buyer
  participant G as Gateway
  participant O as Order
  participant P as Product
  participant Q as RabbitMQ
  participant R as Realtime
  B->>G: POST /orders + JWT
  G->>O: forward JWT
  O->>P: reserve stock
  P-->>O: product snapshots
  O->>O: transaction cart -> orders
  O->>Q: order.created
  O-->>B: orders
  Q->>R: order.created
  R-->>B: Socket.IO notification
```

Hủy đơn dùng `stockReleasePending` tại Order và `StockRelease.operationId` tại Product để retry hoàn kho mà không cộng tồn kho hai lần.

## Vai trò và bề mặt chức năng

- BUYER: đăng ký/đăng nhập, giỏ hàng, checkout, lịch sử đơn, hủy đơn PENDING.
- SELLER: CRUD sản phẩm của mình, xem và cập nhật trạng thái đơn của mình.
- ADMIN: quản lý danh mục, đổi role, thao tác sản phẩm và đơn theo quyền quản trị.
- Public: danh sách/tìm kiếm/chi tiết sản phẩm, shop người bán, thông tin user công khai giới hạn.

## Đánh giá kiến trúc

Điểm tốt:

- Service boundaries rõ, controller mỏng và business logic chủ yếu nằm trong service.
- Gateway xác minh JWT và từng backend vẫn tự xác minh, giảm phụ thuộc vào header do client tự khai báo.
- Reserve stock dùng conditional update trong transaction; release stock đã có idempotency key.
- Cookie frontend là `httpOnly`, `sameSite=lax`, `secure` ở production; redirect `next` chặn URL ngoài site.
- Cache và rate limit có graceful degradation khi Redis lỗi.

Giới hạn cần xử lý trước production được ghi trong [AUDIT_REPORT.md](./AUDIT_REPORT.md), đặc biệt dependency advisory, vòng đời JWT, OAuth state, event durability và security headers.
