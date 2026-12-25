# HANDOFF — ghi chú bàn giao cho AI làm tiếp

> Cập nhật 2026-12-09. Đọc file này trước, rồi đọc theo thứ tự:
> 1. `CLAUDE.md` (quy tắc làm việc)
> 2. `docs/ECOMMERCE_MICROSERVICES_AGENT_CONTEXT.md` (kiến trúc, API, port, DB)
> 3. `docs/PROGRESS.md` (tiến độ, Phase 10)

> Deploy tự động (9.3k, 2026-12-25): CI pass trên `main` → build image GHCR → VM tự kéo về. Bước người dùng tự làm (SSH key, secrets, PAT GHCR, lần đầu): [`docs/DEPLOY_CICD.md`](./DEPLOY_CICD.md).

## 1. Quy tắc bắt buộc với người dùng

- Trả lời **tiếng Việt**, ngắn gọn.
- Làm **từng task một** theo thứ tự đã chốt: **10.8 ✅ → 10.13 → 10.11 → 10.10 → 10.12 → 10.9 → 9.6 → 10.14**. Deploy (9.3) đang tạm hoãn.
- **Trước mỗi task:** chia task con (a, b, c…: model/migration, API, Gateway, web, test, docs), gửi người dùng và **chờ đồng ý** rồi mới code.
- **Sau mỗi task:** báo cáo theo mẫu:
  - Đã làm
  - File sửa
  - Test: Build / API / test tay
  - Lưu ý
- `PROGRESS.md`:
  - Trước khi làm: đánh dấu 🔄.
  - Sau khi làm: đánh dấu ✅, ghi nhật ký theo ngày, cập nhật "Task kế tiếp".
  - Việc phát sinh (fix bug…) phải thêm thành task con trước khi làm.
- `AGENT_CONTEXT.md`: cập nhật khi thêm API, model hoặc route.
- **Docker: người dùng tự build.** AI không chạy `docker compose build` hay `up`, chỉ đưa lệnh. Được phép đọc log và trạng thái (`docker logs`, `docker ps`, `psql` select).
- **Git:**
  - Không tự `git push`.
  - Chỉ commit khi người dùng yêu cầu.
  - Kiểm tra không có `.env` hay secret trước khi commit.

## 2. Trạng thái hiện tại

- **10.8 Yêu thích + theo dõi shop: ✅ xong, CHƯA commit.**
  - Nhiều file đang sửa hoặc mới, xem `git status`.
  - File Prisma generated chỉ khác CRLF.
- **Fix cuối của 10.8** ([like-button.tsx](../apps/web/src/components/like-button.tsx), [follow-button.tsx](../apps/web/src/components/follow-button.tsx)) test lại 2026-12-09 vẫn lỗi (♥ giả sau login) → sửa lần 2 bằng `useOptimistic`, chờ build web để test lại. Lần test 18:20: image web đã build (18:19) nhưng container vẫn tạo từ 17:24 → chưa chạy bản mới, cần `docker compose --profile app up -d web` rồi test lại.
  - Cần người dùng build lại web: `docker compose --profile app build web && docker compose --profile app up -d web`.
  - Kịch bản test: đăng xuất → bấm ♥ → login → quay lại trang thì ♥ phải **trống**.
- **10.13 đang làm:** code a–d, f xong (người dùng chốt: mua lại cả đơn CANCELLED, tên "Hoá đơn" + ghi không phải GTGT). e: newman 61/61 + test tay mua lại / hoá đơn PASS. Còn: test hộp thoại in + fix ♥ (g) sau khi build lại web. Tài khoản test qa1013.* (mật khẩu ở scratchpad, không ghi vào repo). Sau đó → 10.11.

## 3. Môi trường (máy Windows, `d:\Ecommerce`)

- **`.env` của service:** các service không có `.env` local.
  - Prisma generate: `DATABASE_URL=postgresql://postgres:postgres@localhost:5433/x pnpm prisma generate`.
  - Sửa `packages/shared` thì chạy `pnpm build:shared` trước khi build service.
- **Kiểm tra code:**
  - Unit test: `pnpm test` trong từng app (vitest).
  - Build: `pnpm build`. Web: `next build` sẽ sinh lại kiểu route mới.
  - Lint: `pnpm lint` ở root (web không có script lint).
- **Compose** (`infrastructure/`): `infrastructure/.env` phải có `JWT_SECRET` và `INTERNAL_API_KEY` ≥ 32 ký tự. Image chạy `NODE_ENV=production`, thiếu secret là service crash.
- **Có migration mới thì phải build lại image migrate:**
  - Lệnh: `docker compose --profile app build <svc>-migrate`.
  - Chỉ build service thì migrate cũ báo "No pending migrations", rồi service lỗi thiếu cột.
  - Kiểm tra số migration đã chạy: `docker exec infrastructure-postgres-1 psql -U postgres -d order_db -tAc "select count(*) from _prisma_migrations"`.
- **Newman** (chạy ngoài thư mục repo để tránh `EBADDEVENGINES`):
  - Lệnh: `cd $TEMP && pnpm dlx newman run D:/Ecommerce/postman/<file>.postman_collection.json`.
  - Product qua compose: 4 request `/internal` (22, 23, 24, 26) fail là **đúng thiết kế**.
  - Rate limit login mặc định 20/phút. Đặt `AUTH_RATE_LIMIT=100` nếu cần.
- **DB local chưa seed demo.** Có thể chạy `pnpm seed:demo` (cần người dùng đồng ý), hoặc tự register tài khoản test qua API.
- **Test tay:** web `http://localhost:3005`, Gateway `http://localhost:3000`, dùng Claude in Chrome.
- **Bẫy đã gặp:**
  - Server Action gọi `authed()` mà chưa đăng nhập sẽ **redirect**: client nhận `result === undefined`. Phải xử lý trường hợp này, không đọc thẳng `result.x`.
  - `cx` trong `ui.tsx` chỉ nối chuỗi, **không merge** class Tailwind.
  - Output Bash dài bị hook context-mode cắt. Dùng Read hoặc `ctx_execute`.

## 4. Task 10.13: Mua lại + hoá đơn (đã duyệt, đang làm — xem PROGRESS)

Yêu cầu (PROGRESS 10.13):
- Từ đơn **đã giao**, thêm lại các item còn bán vào giỏ, theo giá và tồn kho hiện tại.
- Trang **hoá đơn A4** snapshot theo đơn, in hoặc tải PDF. Hoá đơn gồm seller, buyer, phân loại, phí ship, giảm giá, tổng.
- Figma: `71:13851`, `71:13938`, `75:16047`, `75:16141`.
- Lưu ý pháp lý: không gọi là "hoá đơn VAT". Nên đặt tên "Phiếu mua hàng" hoặc ghi rõ "không phải hoá đơn GTGT". Hỏi người dùng.

Code liên quan:
- Order:
  - `apps/order-service/src/order/order.service.ts`: `findOne` kiểm quyền buyer/seller/ADMIN.
  - `order.controller.ts` có các route `POST /`, `GET /`, `GET seller`, `GET :id`, `PATCH :id/status`.
  - `Order` đã snapshot đủ dữ liệu: subtotal, shippingFee, discount, shippingDiscount, total, voucherCode, recipient, phone, address, items (name, price, variantLabel, sku), history.
- Cart: `apps/order-service/src/cart/cart.service.ts`. `addItem(userId, { productId, variantId, quantity })` cộng dồn và kiểm stock qua `checkStock`.
- Web:
  - `apps/web/src/app/orders/[id]/page.tsx` và `apps/web/src/components/order.tsx`, `order-buttons.tsx`.
  - Server Action: `apps/web/src/lib/order-actions.ts`, `cart-actions.ts`.
  - Tên shop và người mua: `lib/catalog.ts` `getUsers`, `format.ts` `shopName` / `buyerName`.

Task con đề xuất (gửi người dùng duyệt trước):
- **a. Order API mua lại** `POST /orders/:id/reorder` (JWT, chỉ buyer của đơn, đơn DELIVERED; có thể cho cả CANCELLED, hỏi người dùng):
  - Mỗi item: gọi Product lấy giá và tồn kho hiện tại.
  - Bỏ qua sản phẩm hoặc biến thể đã xoá, hết hàng. Kẹp số lượng theo tồn kho.
  - `addItem` vào giỏ.
  - Trả `{ added: [...], skipped: [{ name, reason }] }`.
  - Gateway đã proxy `orders{/*path}`, không cần sửa.
- **b. Hoá đơn:** không cần API mới, dùng `GET /orders/:id` (đã có snapshot).
  - Nếu cần mã hoá đơn hoặc ngày xuất thì suy từ `orderCode` và mốc DELIVERED trong history.
- **c. Web nút "Mua lại"** ở chi tiết đơn và OrderCard (đơn DELIVERED):
  - Server Action gọi API ở mục a.
  - Thành công thì về `/cart` kèm thông báo các item bị bỏ qua.
  - Chú ý trường hợp redirect login (xem mục 3).
- **d. Web trang `/orders/[id]/invoice`** (buyer, seller của đơn, ADMIN):
  - Layout A4 có `@media print` (ẩn Header/Footer).
  - Nút "In / Lưu PDF" gọi `window.print()`, không thêm thư viện PDF.
  - Seller có link tương ứng ở `/seller/orders/[id]`.
- **e. Test:**
  - Unit test reorder: bỏ qua item hết hàng hoặc đã xoá, kẹp số lượng, không phải buyer trả 403, đơn chưa giao trả 400.
  - Postman order: thêm request.
  - Build, lint.
  - Test tay sau khi người dùng build `order-service` và `web`.
- **f. Docs:** cập nhật PROGRESS, AGENT_CONTEXT (route reorder, trang invoice).
