# Báo cáo audit MarketHub

Ngày audit: 2026-11-21. Phạm vi: source hiện tại, Docker local, API Gateway, ba database local và website tại `localhost`. Không kiểm thử production, SMTP thật hoặc Google OAuth thật.

## Findings

### AUD-001 — P0 — Secret mặc định có thể được dùng khi deploy — ✅ Đã sửa 2026-11-21

**Evidence:** `infrastructure/docker-compose.yml:23` có fallback `INTERNAL_API_KEY=change_this_internal_key`; tài liệu dự án cũng ghi `JWT_SECRET` hiện là giá trị mẫu.

**Impact:** nếu deploy mà không override, người biết giá trị mặc định có thể gọi API stock nội bộ khi truy cập được mạng service; JWT mẫu làm mất tính bí mật của token.

**Acceptance criteria:** deployment phải fail-fast khi thiếu `JWT_SECRET`, `INTERNAL_API_KEY` và mật khẩu hạ tầng; secret được inject từ môi trường server, không có fallback production và không commit vào Git.

**Kết quả sửa:** cả năm backend process gọi chung `assertProductionSecrets` trước khi khởi tạo Nest. Khi `NODE_ENV=production`, process từ chối secret thiếu, ngắn hơn 32 ký tự hoặc giá trị mẫu; development không bị chặn. Test bốn nhánh PASS và Gateway production với secret mẫu thoát lỗi đúng. `infrastructure/.env` bị Git ignore đã được tạo hai secret local ngẫu nhiên 64 ký tự để profile Docker app vẫn chạy sau lần restart kế tiếp.

### AUD-002 — P1 — Dependency backend có advisory DoS mức high

**Evidence thực tế:** `pnpm audit --prod --audit-level=moderate` trả exit code 1:

- `body-parser <2.4.0`, GHSA-27r3-jxmh-p828, high, đi qua Express của cả năm service.
- `multer <2.5.0`, GHSA-q7qp-rjg7-q26m, high, đi qua `@nestjs/platform-express`.
- `qs <=6.16.0`, GHSA-6pq8-jhm2-2vcw, moderate.

**Impact:** request được tạo đặc biệt có thể làm tăng tài nguyên hoặc gây từ chối dịch vụ. Multer chưa được app sử dụng trực tiếp nên khả năng khai thác thấp hơn body-parser.

**Acceptance criteria:** nâng bản vá tương thích của Nest/Express hoặc dùng override có kiểm chứng; audit không còn advisory; chạy lại 5 build, unit, 83 Newman request và realtime.

### AUD-003 — P1 — JWT cũ không bị thu hồi sau đổi mật khẩu hoặc đổi role — ✅ Đã sửa 2026-11-21

**Evidence:** `apps/auth-service/src/auth/auth.service.ts:153-160` chỉ cập nhật password; payload tại dòng 223-225 chỉ có `sub/email/role`; guard tại `apps/auth-service/src/auth/jwt-auth.guard.ts:15-20` chỉ kiểm tra chữ ký và expiry. Token có TTL một ngày.

**Impact:** token bị đánh cắp tiếp tục dùng được sau khi chủ tài khoản đổi/reset mật khẩu; role cũ tiếp tục có hiệu lực tới khi token hết hạn.

**Acceptance criteria:** triển khai token/session version hoặc access token ngắn + refresh rotation/revocation; tất cả gateway/service thống nhất kiểm tra; regression chứng minh token cũ trả 401 sau reset, đổi mật khẩu và đổi role.

**Kết quả sửa:** thêm `User.sessionVersion` vào DB và JWT. Đổi/reset mật khẩu hoặc đổi role tăng version; Auth guard, Gateway và Socket.IO đối chiếu version/role hiện tại qua internal endpoint có `INTERNAL_API_KEY`. Regression thật qua Gateway PASS: token cũ chuyển từ 200 thành 401 sau change password, reset password và BUYER → SELLER; token đăng nhập/token role mới vẫn 200. Migration đã apply local; shared/Auth/Gateway/Realtime build, unit 5/5, lint PASS.

### AUD-004 — P1 — OAuth state chưa ràng buộc với phiên bắt đầu đăng nhập — ✅ Đã sửa 2026-11-21

**Evidence:** `apps/auth-service/src/auth/auth.service.ts:171` tạo JWT state rỗng; callback chỉ xác minh chữ ký tại dòng 191-194. Không có nonce/state lưu trong cookie hoặc server để đối chiếu với browser đã khởi tạo flow.

**Impact:** còn nguy cơ login CSRF/session swapping nếu callback hợp lệ bị đưa sang browser khác.

**Acceptance criteria:** state chứa nonce ngẫu nhiên và được ràng buộc với cookie `httpOnly`, `secure`, `sameSite=lax` hoặc store server-side; callback consume một lần; test state sai, state replay và state từ browser khác đều thất bại.

**Kết quả sửa:** state JWT chứa nonce ngẫu nhiên 256-bit khớp cookie `google_oauth_state` HttpOnly, SameSite=Lax, path chỉ callback, Secure khi callback HTTPS và TTL 10 phút. Gateway chuyển tiếp Cookie/Set-Cookie; callback luôn xoá cookie trước khi xử lý nên replay/browser khác thất bại. Test response thật qua Gateway xác nhận nonce khớp, thuộc tính cookie đúng và callback consume cookie; Auth/Gateway build + lint PASS.

### AUD-005 — P1 — Event realtime có thể mất

**Evidence:** `apps/realtime-service/src/realtime/order-events.consumer.ts:20` tạo queue tên ngẫu nhiên `exclusive`; dòng 33 dùng `noAck: true`. Order publish sau DB transaction nhưng chưa có transactional outbox.

**Impact:** realtime-service ngắt kết nối thì queue bị xóa; consumer crash khi đang xử lý vẫn mất message; order-service crash sau commit trước publish làm mất notification. Dữ liệu đơn vẫn đúng và UI có thể refresh API, nhưng thông báo không bảo đảm.

**Acceptance criteria:** xác định SLA cho notification; nếu cần delivery bảo đảm, dùng durable queue + manual ack + DLQ và outbox/publisher retry có idempotency; test restart RabbitMQ và restart service tại các failure point.

### AUD-006 — P1 — Tương phản màu không đạt WCAG AA — ✅ Đã sửa 2026-11-21

**Evidence thực tế:** axe-core 4.14 chạy trên `/`, `/login`, `/register`, `/forgot-password`, `/search`; cả 5 trang FAIL `color-contrast` mức serious. Ví dụ:

- Trắng `#fff` trên brand `#f05523`: 3.48:1, cần 4.5:1 cho text 14px.
- Brand `#f05523` trên `#fff1ea`: 3.15:1.
- Muted `#9e9e9e` trên trắng: 2.67:1.

Token nằm tại `apps/web/src/app/globals.css:8-19`, nên lỗi lan sang header, link, giá, caption và footer.

**Acceptance criteria:** điều chỉnh semantic color token mà vẫn giữ nhận diện; axe không còn violation serious; kiểm tra trực quan các state hover/disabled/error và cả mobile/desktop.

**Kết quả sửa:** đổi brand sang `#c2410c`, hover `#9a3412`, muted `#737373`. Chạy lại axe-core trên đủ 5 route audit: 0 violation WCAG 2 A/AA.

### AUD-007 — P2 — Cấu trúc heading chưa nhất quán — ✅ Đã sửa 2026-11-21

**Evidence thực tế:** axe báo `heading-order` trên login/register/forgot-password và `page-has-heading-one` trên `/search`.

**Impact:** người dùng screen reader khó hiểu cấu trúc trang và điều hướng theo heading.

**Acceptance criteria:** mỗi trang có một `h1`; không nhảy cấp heading; axe không còn hai rule này.

**Kết quả sửa:** footer dùng heading cấp 2 và `/search` có `h1` mô tả trang. Chạy lại axe-core trên đủ 5 route audit: không còn `heading-order` hoặc `page-has-heading-one`.

### AUD-008 — P2 — Thiếu security headers ở frontend và gateway — ✅ Đã sửa 2026-11-21

**Evidence thực tế:** `curl -I` cho thấy `X-Powered-By: Next.js/Express`; không có CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`. HSTS chỉ cần sau khi có HTTPS.

**Impact:** lộ fingerprint framework và thiếu lớp phòng vệ trình duyệt cho XSS/clickjacking/content sniffing.

**Acceptance criteria:** tắt `poweredByHeader`; cấu hình CSP phù hợp Next/Google OAuth/Socket.IO, `frame-ancestors`, nosniff, referrer và permissions policy; verify bằng integration test trên domain HTTPS.

**Kết quả sửa:** Next tắt `X-Powered-By` và trả CSP, nosniff, deny framing, referrer/permissions policy; Gateway dùng Helmet. Xác minh response production local trên cổng tạm 3015/3010 bằng `curl -I`; cả hai không còn `X-Powered-By`, các header phòng vệ đều hiện diện. HSTS cần kiểm tra lại trên domain HTTPS khi deploy.

### AUD-009 — P2 — Test tự động hiện tạo cảm giác bao phủ cao hơn thực tế

**Evidence:** `pnpm -r test` báo 5/5 nhưng mỗi service chỉ có một test scaffold; web không có script test/lint. Các case nghiệp vụ chủ yếu nằm trong Postman và script realtime, chưa chạy trong CI.

**Impact:** race condition, authorization, stock compensation và UI regression có thể lọt dù CI xanh.

**Acceptance criteria:** thêm integration test cho auth race/reset token, order cancellation outage/retry/idempotency và RBAC; đưa Newman/realtime critical flow vào CI; thêm Playwright cho login, catalog, cart, checkout, seller/admin.

### AUD-010 — P2 — Search chứa chuỗi không dùng được B-tree index

**Evidence:** `ProductService` dùng `contains + insensitive` (`ILIKE '%term%'`) tại `apps/product-service/src/product/product.service.ts:19-23`; DB chỉ có B-tree `Product_name_idx`. `EXPLAIN` local cho thấy Seq Scan. Dataset local chỉ 15 sản phẩm nên đây chưa phải lỗi latency hiện tại.

**Impact:** khi catalog lớn, search phải scan bảng; cache chỉ giảm request lặp lại, không giải quyết query mới.

**Acceptance criteria:** đo trên dataset đại diện; nếu vượt SLO, dùng `pg_trgm` GIN/GiST hoặc search service; ghi migration/rollback và so sánh `EXPLAIN (ANALYZE, BUFFERS)` trước/sau.

### AUD-011 — P2 — Build mặc định bằng Turbopack không chạy được trong môi trường local hiện tại

**Evidence thực tế:** `pnpm build` thất bại ở web do Turbopack worker không được bind port (`Operation not permitted`); `next build --webpack` compile, typecheck và sinh 27 route thành công.

**Impact:** developer local không có một lệnh build ổn định giống CI; có thể nhầm lỗi môi trường thành lỗi source.

**Acceptance criteria:** xác minh trên máy ngoài Codex và CI; nếu vẫn tái hiện, pin webpack cho build hoặc báo upstream với panic log; không bỏ qua build production.

### AUD-012 — P3 — Bảng idempotency hoàn kho chưa có retention

**Evidence:** `StockRelease` lưu mọi `operationId` và không có cleanup. Local đã có 10 dòng.

**Impact:** bảng tăng vô hạn theo số lần hoàn kho, dù tốc độ thấp.

**Acceptance criteria:** xác định thời gian retry tối đa, thêm cleanup an toàn theo `createdAt` và metric; không xóa key còn trong cửa sổ retry.

## Không phát hiện trong phạm vi đã chạy

- Không thấy `dangerouslySetInnerHTML`, localStorage/sessionStorage cho JWT hoặc SQL viết tay từ input.
- CORS từ origin lạ không được cấp `Access-Control-Allow-Origin`; preflight localhost hợp lệ trả 204.
- Postman xác nhận ownership/RBAC cơ bản, validation và status transition hoạt động.
- Playwright không thấy console error, HTTP 5xx hoặc horizontal overflow trên sáu route khách ở 375/768/1440px.
