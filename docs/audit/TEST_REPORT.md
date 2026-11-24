# Báo cáo kiểm thử local

Ngày chạy: 2026-11-21, macOS ARM64, Node 26.0.0, pnpm 12.10.1. Backend chạy bằng Docker Compose; web dev ở `:3005`; production web được chạy tạm ở `:3015` từ build webpack.

| Hạng mục | Kết quả | Bằng chứng |
|---|---|---|
| Frozen install | PASS | `pnpm install --frozen-lockfile`, exit 0 |
| Lint backend | PASS có warning | 5 service exit 0; 3 warning hiện hữu |
| Unit | PASS nhưng coverage yếu | 5 file/5 test, đều là scaffold |
| Build backend/shared | PASS | Nest/tsc exit 0 |
| Web build Turbopack | FAIL môi trường | worker CSS bind port bị `EPERM` |
| Web build webpack | PASS | compile + TypeScript + 27 route |
| Auth API | PASS | Newman 9/9 request, 12/12 assertion |
| Product API | PASS | Newman 30/30 request, 38/38 assertion |
| Order API | PASS | Newman 44/44 request, 60/60 assertion |
| Realtime WebSocket | PASS | 11/11 |
| Realtime polling | PASS | 11/11 |
| Playwright functional | PASS | 4/4 test, 26.9s |
| Axe accessibility | FAIL | 5/5 route có violation |
| Dependency audit | PASS sau sửa | 0 vulnerability (`body-parser 2.4.0`, `multer 2.5.0`, `qs 6.17.1`) |
| SMTP/Google OAuth thật | NOT_RUN | tránh gửi mail hoặc dùng tài khoản thật |
| Load test mới | NOT_RUN | đã có baseline k6 2026-11-09; không chạy lại khi dataset local nhỏ |

## Playwright thực tế

- Guest routes `/`, `/search`, `/login`, `/register`, `/forgot-password`, `/cart` tại 375, 768 và 1440px.
- Không có console error, page error, HTTP 5xx hoặc horizontal overflow.
- Invalid login hiển thị lỗi và giữ lại email.
- Seller login thành công và truy cập `/seller/products`.
- Tab đầu tiên tạo focus có outline nhìn thấy.
- Axe sau sửa: 0 violation WCAG 2 A/AA trên `/`, `/login`, `/register`, `/forgot-password`, `/search`.

## Regression sau rollout Docker 2026-11-21

- 8 container Up; cả ba Prisma schema up-to-date.
- Newman qua Gateway: Auth 9/9, Product 30/30, Order 44/44, không có assertion lỗi.
- Realtime qua Gateway: WebSocket 11/11 và polling 11/11.
- Session revocation và OAuth state cookie chạy đúng trên container mới.
- Browser thực tế: seller login thành công, homepage và `/seller/products` tải dữ liệu đúng.
- Dừng process Product cũ từng mở `:3002`; internal reserve/release được kiểm tra từ bên trong container, host không còn expose cổng service.

## Docker hóa frontend và regression 2026-11-23

- Sau rollout phát hiện UI Docker chỉ hiện HTML thô: CSS endpoint 200 nhưng `@layer utilities` rỗng do image ép Webpack trong khi dự án cấu hình Tailwind bằng Turbopack. Đã đổi production image sang Turbopack; browser xác nhận stylesheet có utility rules, font Be Vietnam Pro, màu nền/header và layout đúng. CSP chỉ nâng HTTP lên HTTPS khi public API thực sự dùng HTTPS.
- Thêm image production Next.js standalone và service `web` vào Compose; tổng cộng 9 container chạy, Gateway/web đều healthy. Ba migration job hoàn tất trước khi app service khởi động.
- Web `http://localhost:3005/` và Gateway `http://localhost:3000/` trả 200. Log Gateway xác nhận Server Component gọi `/products` và `/categories` qua mạng Compose.
- Auth 9/9 request, 12/12 assertion; Product 30/30, 38/38; Order 44/44, 60/60; realtime WebSocket 11/11 và polling 11/11.
- Product collection được chạy trong mạng `infrastructure_default`, vì port nội bộ `3002` chủ ý không expose. Reserve/release, kiểm tra thiếu key và chặn route internal tại Gateway đều PASS.
- Browser thực tế phát hiện link Google ban đầu bị SSR thành hostname nội bộ `api-gateway:3000`. Đã tách URL public dùng cho link/socket và URL nội bộ dùng cho server fetch; rebuild rồi xác nhận link là `http://localhost:3000/auth/google`.
- Browser login seller PASS; homepage tải dữ liệu và `/seller/products` hiển thị đúng 2 sản phẩm.
- Web production build webpack PASS 27 route; lint 5 service sạch; unit 5/5; `pnpm audit --prod` không có vulnerability. CSP, referrer policy, nosniff, frame policy và permissions policy có mặt trên response web.

## Baseline hiệu năng local

Điều kiện: 40 request tuần tự, cùng máy, cache đã warm, không phải load test production.

| Endpoint | Avg | p95 | Max |
|---|---:|---:|---:|
| Gateway `/products?page=1&limit=20` | 7.9ms | 11.1ms | 64.4ms |
| Gateway `/categories` | 6.1ms | 9.2ms | 39.5ms |
| Next dev `/` | 68.6ms | 107.7ms | 132.6ms |

Playwright production build ở `:3015`:

- `/`: DOMContentLoaded 400ms, transfer khoảng 286KB, 42 resource.
- `/search`: 144ms, khoảng 47KB sau cache browser.
- `/login`: 42ms, khoảng 29KB sau cache browser.

Các số này chỉ là baseline local; không đại diện latency Internet hoặc Core Web Vitals người dùng thật.

## Database

- auth_db: 32 user, 4 reset token.
- product_db: 15 product, 10 stock release.
- order_db: 95 order, 26 order item.
- PK/FK/unique và index ownership/pagination chính tồn tại.
- `EXPLAIN` dùng Seq Scan trên dataset rất nhỏ; riêng search `ILIKE '%term%'` sẽ không dùng B-tree name index khi dữ liệu lớn.
