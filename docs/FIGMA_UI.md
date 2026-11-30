# FIGMA UI - Thiết kế giao diện

> File thiết kế UI trên Figma trước khi code frontend (Phase 7).
> API backend xem `docs/ECOMMERCE_MICROSERVICES_AGENT_CONTEXT.md`.
> Quy trình bắt buộc: mục 7 (Marketplace Figma Design Workflow).

---

## 1. Link Figma

- File Figma: https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled
- Prototype: flow `Buyer: Đăng nhập → Mua hàng → Hoàn thành đơn` (page `01 Buyer`, bắt đầu từ [Login](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=15-2100)) — mở bằng nút ▶ Present
- Prototype page `02 Seller & Auth`: flow `Seller: Đăng nhập → Quản lý sản phẩm → Xử lý đơn` (bắt đầu [Login (Seller)](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=18-2304)) và `Auth: Đăng ký / Quên mật khẩu / Đặt lại mật khẩu` (bắt đầu [Register](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=18-2077))

---

## Checklist task Figma

> Tick `[x]` khi xong. "Chờ duyệt" = đã vẽ, chưa được người dùng duyệt.

### A. Setup
- [x] Tạo file Figma, kết nối MCP (figma-ui-mcp plugin bridge)
- [x] Lưu workflow + ràng buộc backend vào file này (mục 2, 7)
- [x] Chia page: `00 Design System`, `01 Buyer`, `02 Seller & Auth` (gói Starter tối đa 3 page)

### B. Design system (`00 Design System`) — ✅ đã duyệt
- [x] Variables màu (20) + spacing/radius (12)
- [x] Text style Be Vietnam Pro (11) + effect style Shadow/Card, Shadow/Popover
- [x] Icon/* (Search, Cart, User, Bell, Image, Bag, ChevronRight, Store)
- [x] Button, Badge, Input, Category Chip, Product Card, Header
- [x] Pagination Item, Quantity Stepper, Tab, Empty State, Toast, Status Step, Footer
- [x] Sửa Toast master (cao 62px, đủ 2 dòng)
- [x] Empty State: thêm property `Icon` (instance swap, mặc định Icon/Search)
- [ ] Shop Card, Modal (workflow 7.4 yêu cầu, chưa cần cho màn hiện tại)

### C. Màn Buyer (`01 Buyer`)
- [x] 1. Homepage — ✅ đã duyệt
- [x] 2. Tìm kiếm / danh mục + rỗng — ✅ đã duyệt
- [x] 3. Chi tiết sản phẩm — ✅ đã duyệt
- [x] 4. Gian hàng seller — ✅ đã duyệt
- [x] 5. Giỏ hàng nhiều seller (vượt stock, sp không còn bán) + giỏ trống — ✅ đã duyệt
- [x] 6. Checkout + banner lỗi 409/404 + đặt hàng thành công — ✅ đã duyệt
- [x] 7. Lịch sử đơn + rỗng, chi tiết đơn + CANCELLED + Delivered, Toast realtime — ✅ đã duyệt
- [x] Người dùng duyệt màn 2–7 (2026-10-28)

### D. Màn Seller & Auth (`02 Seller & Auth`)
- [x] 8a. Seller: danh sách sản phẩm của mình (`GET /products?sellerId`) — chờ duyệt
- [x] 8b. Seller: form tạo / sửa sản phẩm (`POST/PATCH /products`), modal xoá (`DELETE`) — chờ duyệt
- [x] 8c. Seller: danh sách đơn (`GET /orders/seller`) + đổi trạng thái (`PATCH /orders/:id/status`) + toast `order.created` — chờ duyệt
- [x] 9a. Đăng nhập (email/password + Google) — vẽ trên `01 Buyer` để nối prototype, chờ duyệt
- [x] 9b. Đăng ký (lỗi 409 email trùng) — chờ duyệt
- [x] 9c. Quên mật khẩu (+ đã gửi) + đặt lại mật khẩu (+ token hết hạn / thành công) — chờ duyệt
- [x] Seller: trạng thái rỗng (chưa có sản phẩm / chưa có đơn) — chờ duyệt
- [x] Người dùng duyệt màn 8–12 (2026-11-02)

### E. Hoàn thiện
- [ ] Responsive tablet / mobile (bắt đầu từ Homepage)
  - [x] Homepage mobile 375 + tablet 768 — chờ duyệt
- [x] Prototype luồng buyer: Login → Homepage → Product Detail → Cart → Checkout → Success → History → Order Detail → Delivered (link mục 1)
- [x] Prototype luồng seller + auth phụ (đăng ký, quên mật khẩu, đặt lại mật khẩu) trên `02 Seller & Auth` (link mục 1)
- [x] Prototype search (tìm → kết quả → rỗng), giỏ trống (Xoá tất cả → Giỏ trống), menu user, seller chi tiết đơn, admin danh mục
- [ ] Chốt đơn vị tiền / format giá
- [ ] Ghi quyết định đã duyệt vào mục 5
- [ ] Handoff frontend (mục 7.7) sau khi duyệt hết

### F. Thiếu / lệch backend (rà soát 2026-10-28)
- [x] Seller: màn chi tiết đơn — `GET /orders/:id` — chờ duyệt
- [x] Màn tài khoản — `GET /auth/me` (chỉ xem, backend chưa có API sửa hồ sơ) — chờ duyệt
- [x] Admin: quản lý danh mục + modal thêm/sửa (409) + modal xoá — chờ duyệt
- [x] Header: menu user (overlay) — Tài khoản, Đơn hàng của tôi, Kênh người bán (SELLER), Quản lý danh mục (ADMIN), Đăng xuất — chờ duyệt
- [x] Product Detail: giữ "Mua ngay", caption ghi rõ = thêm vào giỏ + mở giỏ, đơn gồm cả giỏ (đổi lại khi backend làm 4.9)
- [x] Google: backend redirect `/auth/callback#token=...` (1.14 xong), frontend route `/auth/callback` nhận token (7.2)
- [ ] Chờ backend: tên shop / người mua (1.16), upload ảnh (3.10), cách trở thành SELLER (1.15), gửi email quên mật khẩu (1.10)

---

## 2. Ràng buộc từ backend (vẽ đúng dữ liệu API có)

Chỉ vẽ field backend trả về. Field chưa có → không vẽ, ghi vào mục 6 nếu muốn bổ sung backend sau.

| Dữ liệu | Có trong API | Ghi chú UI |
|---|---|---|
| Product | `id, name, description?, price (string "999.99"), stock, imageUrl?, sellerId, category {id,name}?, createdAt` | `stock = 0` → trạng thái "Hết hàng"; không có `imageUrl` → ảnh placeholder |
| List product | `GET /products?page&limit(≤100)&categoryId&sellerId&search` → `{ items, total, page, limit }` | Chỉ sort mới nhất trước; lọc theo category, seller, tên |
| Category | `id, name` | Không có icon/ảnh category → chip chữ |
| Seller | chỉ có `sellerId` | Chưa có API tên shop / avatar shop |
| Cart | `items: [{ productId, quantity, product \| null }]` | `product = null` → "Sản phẩm không còn bán" |
| Order | `id, buyerId, sellerId, status, total, items [{ productId, name, price, quantity }], createdAt` | 1 đơn / seller; status: PENDING, CONFIRMED, SHIPPING, DELIVERED, CANCELLED |
| User | JWT: `sub, email, role (BUYER/SELLER/ADMIN)`; `/auth/me` | Login email/password, Google, quên mật khẩu |
| Realtime | `order.created`, `order.status_changed` | Toast / chấm thông báo |

**Chưa có trong backend (không vẽ dữ liệu giả):** rating, số lượng đã bán, giá gốc/giảm giá, voucher, phí ship, thanh toán, tên/avatar shop, sort theo giá, lọc theo khoảng giá.

---

## 3. Design system

Page `00 Design System` (variables + text/effect styles local trong file).

### Màu sắc (collection `Color`)

| Tên | Mã màu | Dùng cho |
|---|---|---|
| brand/primary · hover · subtle | #F05523 · #D9461A · #FFF1EA | Header, CTA, giá, chip active |
| bg/page · surface · muted | #F5F5F5 · #FFFFFF · #FAFAFA | Nền trang, card |
| border/default · strong | #E5E5E5 · #CFCFCF | Viền |
| text/primary · secondary · muted · on-brand | #222222 · #6B6B6B · #9E9E9E · #FFFFFF | Chữ |
| status/success · warning · error · info (+ `-subtle`) | #16A34A · #D97706 · #DC2626 · #2563EB | Badge trạng thái |

### Typography (font **Be Vietnam Pro**)

| Style | Size / line-height | Weight |
|---|---|---|
| Display | 32/40 | Bold |
| Heading/H1 · H2 · H3 | 24/32 · 20/28 · 16/24 | Bold · SemiBold · SemiBold |
| Body/Regular · Medium | 14/20 | Regular · Medium |
| Caption · Caption/Medium | 12/16 | Regular · Medium |
| Price/Large · Price/Default | 28/36 · 16/24 | Bold · SemiBold |
| Button | 14/20 | SemiBold |

### Spacing / Radius / Shadow (collection `Dimension`)

- space: 4, 8, 12, 16, 24, 32, 48, 64
- radius: sm 4, md 8, lg 12, full 999
- Shadow/Card (y2 blur8 8%), Shadow/Popover (y8 blur24 14%)
- Grid desktop: frame 1440, container 1200, product grid 6 cột × 190px, gap 12

### Component chung

| Component | Variants | Map backend |
|---|---|---|
| Icon/* | Search, Cart, User, Bell, Image, Bag, ChevronRight, Store | — |
| Button | Variant=Primary/Secondary/Ghost × State=Default/Disabled, prop `Label` | — |
| Badge | Tone=Brand/Success/Warning/Error/Info/Neutral | Order status: PENDING=Warning, CONFIRMED=Info, SHIPPING=Brand, DELIVERED=Success, CANCELLED=Neutral |
| Input | State=Default/Focus/Error/Disabled; lớp `Eye Toggle` (Icon/Eye 20px, ẩn mặc định, bật override ở ô mật khẩu) | Form auth, checkout; ô mật khẩu có nút ẩn/hiện |
| Category Chip | State=Default/Active | `GET /categories` (name) |
| Product Card | State=Default/Out of stock/Loading, props Name/Category/Price/Stock | `GET /products` item; `stock=0` → Out of stock |
| Header | State=Guest/Logged in | search → `?search`, cart count `GET /cart`, user `GET /auth/me`, Bell = realtime |

### Bố cục Figma

- Gói Starter: tối đa **3 page** → `00 Design System`, `01 Buyer` (các màn buyer xếp ngang), `02 Seller & Auth`
- Gói Starter giới hạn số lượt gọi Figma MCP → hết lượt thì chuyển sang viết spec (mục 4.x), vẽ khi có lượt lại
- Component bổ sung: Pagination Item, Quantity Stepper, Tab, Empty State, Toast (realtime), Status Step, Footer
- Mọi màn: frame 1440, Header (Logged in) + Main 1200 (padding top 16–24, bottom 48) + Footer
- Sắp xếp frame theo chức năng (2026-11-25): mỗi chức năng 1 hàng ngang, đầu hàng có text `Section — <tên>`; trong hàng: Desktop gốc + trạng thái → Mobile/Tablet → bản mở rộng `(G-x)` → `(Gr-x)`. Khoảng cách 120 giữa frame, 400 giữa hàng. Frame không dùng + nhãn cũ (Label P1/P2/Gr…) **giữ lại**, dời sang cột `Section — Không dùng` bên phải
  - `01 Buyer`: 1 Auth · 2 Trang chủ · 3 Tìm kiếm/Lọc/Sort · 4 Chi tiết sản phẩm · 5 Shop/Theo dõi shop · 6 Giỏ hàng · 7 Thanh toán/Voucher/Đặt hàng thành công · 8 Địa chỉ · 9 Đơn hàng/Hoá đơn · 10 Đánh giá/Trả hàng · 11 Tài khoản/Wishlist · 12 Chat
  - `02 Seller & Auth`: 1 Đăng nhập người bán · 2 Sản phẩm · 3 Đơn hàng/Giao hàng · 4 Voucher/Trả hàng/Chat · 5 Admin danh mục; cột Không dùng = Register, Forgot/Reset Password, Google OAuth, User Menu (trùng page 01) + Label P1 Seller
  - Frame mới: đặt vào đúng hàng chức năng, không xếp thành dải theo đợt (P1/P2/Gr) nữa

### 4.4 Spec — Gian hàng seller (đã vẽ)

- Shop Header (card trắng): avatar tròn 72 (Icon/Store trên nền brand/subtle) · `Người bán #<6 ký tự sellerId>` (H2) · `<total> sản phẩm` · Input "Tìm trong shop..." (→ `search` + `sellerId`)
- Hàng Category Chip (Tất cả active) → `categoryId` + `sellerId`
- Product Grid 6 cột × 2 hàng (`limit=12`), Pagination theo `total/limit`
- Không có tên shop, mô tả shop, rating, follower (backend chưa có)

### 4.5 Spec — Giỏ hàng nhiều seller (đã vẽ)

- Tiêu đề H1 "Giỏ hàng (N sản phẩm)"
- Table Header (card): Sản phẩm (fill) · Đơn giá 150 · Số lượng 150 · Thành tiền 160 · Thao tác 80
- Seller Group (card / seller, group theo `product.sellerId`): header Icon/Store + `Người bán #...` + "Xem shop ›"; mỗi item: thumb 80 · tên 2 dòng + category · đơn giá · Quantity Stepper (PATCH) · thành tiền (brand) · "Xoá" (DELETE item)
- Trạng thái item: `product = null` → tên muted "Sản phẩm không còn bán", chỉ có Xoá; vượt stock (400 `Only N in stock`) → caption đỏ "Chỉ còn N sản phẩm" dưới stepper
- **Không có checkbox chọn item**: `POST /orders` đặt toàn bộ giỏ
- Checkout Bar (card): "Xoá tất cả" (DELETE /cart) · Tổng thanh toán (Price/Large) · note "Sẽ tạo K đơn hàng — mỗi người bán 1 đơn" · Button Primary "Đặt hàng" 200×48
- Giỏ trống: Empty State "Giỏ hàng của bạn đang trống" + Button "Tiếp tục mua sắm"

### 4.6 Spec — Checkout + xác nhận đơn (đã vẽ)

- Voucher chưa có; địa chỉ giao hàng: xem 4.12; thanh toán + phí ship + vận chuyển: xem 4.13 (task 7.11)
- Checkout = modal/trang xác nhận từ giỏ: danh sách nhóm theo seller (tên sp, SL, thành tiền) + tổng + Button "Xác nhận đặt hàng" → `POST /orders`
- Lỗi: 409 thiếu stock / checkout trùng → banner đỏ + quay lại giỏ; 404 sp không còn → banner; 400 giỏ rỗng → Empty State
- Xác nhận thành công: icon check xanh, "Đặt hàng thành công", danh sách đơn vừa tạo (mỗi đơn: `#<6 ký tự id>` · Người bán · tổng · Badge Warning "Chờ xác nhận"), Button "Xem đơn hàng" (Primary) + "Tiếp tục mua sắm" (Ghost)

### 4.7 Spec — Lịch sử đơn + chi tiết (đã vẽ)

- Tab: Tất cả · Chờ xác nhận (PENDING) · Đã xác nhận (CONFIRMED) · Đang giao (SHIPPING) · Đã giao (DELIVERED) · Đã huỷ (CANCELLED) → `GET /orders?status=`
- Order Card: header `Người bán #...` · `#<id>` · ngày tạo · Badge status (map ở bảng Component); list item (thumb, tên, xSL, giá snapshot); footer: Tổng tiền + "Xem chi tiết" (Ghost) + "Huỷ đơn" (Secondary, **chỉ khi PENDING**)
- Pagination theo `total/limit`; rỗng → Empty State "Chưa có đơn hàng"
- Chi tiết đơn: Status Step PENDING → CONFIRMED → SHIPPING → DELIVERED (CANCELLED: hiện step Cancelled), thông tin đơn (id, seller, ngày), bảng item snapshot, tổng, Button "Huỷ đơn" khi PENDING
- Realtime: Toast góc phải trên khi nhận `order.status_changed` / `order.created`, cập nhật Badge + Status Step không cần reload

### 4.8 Spec — Seller: sản phẩm + đơn (đã vẽ, page `02 Seller & Auth`)

- Khung chung: Header (Logged in) + Main 1200 = Sidebar "Kênh người bán" 220 (Sản phẩm / Đơn hàng, item active nền brand/subtle) + Content 956
- Sản phẩm của tôi: H1 + "N sản phẩm" (`total`) + Button "+ Thêm sản phẩm"; Filter Bar: Input tìm tên (`search`) + Category Chip (`categoryId`), luôn kèm `sellerId` = mình; bảng: thumb · tên + category · Giá · Kho · Trạng thái (Badge Success "Đang bán" / Error "Hết hàng" khi `stock = 0`) · Sửa / Xoá; Pagination
- Form thêm / sửa (cùng 1 màn, sửa = điền sẵn + tiêu đề "Sửa sản phẩm"): Tên* · Mô tả · Giá (₫)* · Tồn kho (mặc định 0) · Danh mục (select `GET /categories`) · Link ảnh `imageUrl` + preview 120; Huỷ / Lưu sản phẩm. Lỗi field (Input Error + caption đỏ); 403 không phải chủ → toast lỗi
- Modal xoá: "Xoá sản phẩm?" + giải thích đơn cũ vẫn giữ snapshot → Huỷ / Xoá (`DELETE /products/:id` → 204)
- Đơn hàng: Tab trạng thái (`GET /orders/seller?status=`); Order Card: `Người mua #<6 ký tự buyerId>` · `Đơn #id · ngày` · Badge; item snapshot; footer: Doanh thu đơn + "Xem chi tiết" + nút theo luồng: PENDING → Huỷ đơn / Xác nhận đơn, CONFIRMED → Huỷ đơn / Bắt đầu giao, SHIPPING → Đã giao hàng, DELIVERED / CANCELLED → không có nút
- Realtime: Toast `order.created` "Đơn hàng mới #..." góc phải trên (frame gốc bỏ auto-layout)

### 4.10 Spec — Seller rỗng, chi tiết đơn, Tài khoản, Admin (đã vẽ)

- Seller rỗng: Empty State (icon Bag / Cart) trong card + CTA "+ Thêm sản phẩm" / "Quản lý sản phẩm"
- Seller chi tiết đơn: Breadcrumb Đơn hàng › Đơn #id; Status Step; thông tin (mã đơn, `Người mua #<6 ký tự buyerId>`, ngày); bảng item snapshot; "Doanh thu đơn"; nút theo trạng thái (mẫu CONFIRMED: Huỷ đơn / Bắt đầu giao)
- Tài khoản (`GET /auth/me`): avatar, họ tên, email, Badge vai trò, ngày tham gia (`createdAt`); "Đổi mật khẩu" (`hasPassword` false → "Đặt mật khẩu") → màn mật khẩu, "Đăng xuất" (xoá token ở frontend)
- Đổi mật khẩu (`PATCH /auth/password`, 1.21): card 420 như Đặt lại mật khẩu, Header đã đăng nhập; Mật khẩu hiện tại · Mật khẩu mới (≥ 6) · Nhập lại → nút "Đổi mật khẩu" + link "Huỷ" (về Tài khoản); 400 → lỗi dưới ô Mật khẩu hiện tại "Mật khẩu hiện tại không đúng."; tài khoản chỉ Google (1.20): tiêu đề / nút "Đặt mật khẩu", không có ô Mật khẩu hiện tại
- Menu user (overlay từ tên người dùng trên Header): Tài khoản · Đơn hàng của tôi · Kênh người bán (chỉ SELLER) · Quản lý danh mục (chỉ ADMIN) · Đăng xuất
- Admin danh mục: Sidebar "Quản trị"; bảng Tên · Ngày tạo · Sửa / Xoá, sort theo tên (`GET /categories`); modal thêm/sửa 1 field Tên (409 → "Tên danh mục đã tồn tại"); modal xoá giải thích sản phẩm chuyển "Chưa phân loại" (`categoryId = null`)

### 4.9 Spec — Auth (đã vẽ)

- Khung giống Login: Header (Guest) + card 420 giữa trang + Footer
- Đăng ký: Họ tên (optional) · Email · Mật khẩu (≥ 6) → `POST /auth/register` (luôn BUYER, không chọn role); lỗi 409 "Email đã được sử dụng"; "Đăng ký với Google" (`GET /auth/google`)
- Quên mật khẩu: Email → `POST /auth/forgot-password`; luôn hiện "Nếu email ... đã đăng ký, link đã được gửi" (API luôn 200, chống dò email)
- Đặt lại mật khẩu: trang mở từ link có `token`; Mật khẩu mới + Nhập lại (khớp kiểm tra ở frontend) → `POST /auth/reset-password`; 400 → "Link đã hết hạn" + Gửi lại link; thành công → Đăng nhập

---

### 4.11 Spec — Responsive (✅ duyệt hết 2026-11-08; page `01 Buyer` y 2000, Seller/Admin page `02` y 7000 / 9000)

Breakpoint: **mobile 375** (< 768), **tablet 768** (768–1023), **desktop 1440** (≥ 1024, Main 1200).

- ✅ duyệt 2026-11-08. Homepage — Mobile 375 (x 0): Header mobile 2 hàng (logo + giỏ/Bell/User icon, không tên user; hàng 2 ô tìm kiếm full width); Main padding 16, gap 16; Hero chỉ banner chính (title H1, ẩn 2 banner phụ); Danh mục = 1 hàng chip cuộn ngang; lưới sp 2 cột (card 166, gap 11/12), 8 sp; "Xem thêm" full width; Footer chỉ MarketHub + copyright
- Homepage — Tablet 768 (x 475): Header 1 hàng (logo, search grow, giỏ/Bell/User icon); Main padding 24; Hero banner chính 200 + 2 banner phụ thành 1 hàng; chip danh mục wrap; lưới 4 cột (card 171), 12 sp; Footer 2 × 2 cột
- Product Card < 1024: variant `State=Compact` / `Compact Out of stock` (giữ "Kho: N", xuống dòng dưới giá, card cao 290); ảnh 166/171 × 190 (không vuông, đã duyệt); component `Image` STRETCH theo bề rộng card. Text trong variant Compact chưa bind component property (plugin lỗi với variant) → sửa nội dung qua override khi `instantiate`
- Footer mobile: chỉ MarketHub + copyright (bỏ 3 cột link, đã duyệt)
- Search — Mobile 375 (x 1640) / Tablet 768 (x 2115): Header như Homepage (ô tìm có từ khoá); Breadcrumb; sidebar danh mục → card chip (mobile 1 hàng cuộn ngang, tablet wrap), chip đang chọn Active; Result Bar (mobile 2 dòng: "Kết quả cho “…” · <danh mục>" + hàng "N sản phẩm" / "Sắp xếp: Mới nhất"; tablet 1 hàng như desktop); lưới Compact 2 cột 8 sp / 4 cột 12 sp; Pagination thay "Xem thêm" — ✅ duyệt
- Search — Empty Mobile (x 3200) / Tablet (x 3675): Breadcrumb + Empty Box full width; mobile gợi ý 3 danh mục (1 hàng), tablet 4 — ✅ duyệt
- Product Detail — Mobile 375 (x 4840): Breadcrumb rút gọn "Trang chủ › <danh mục>"; Overview dọc (ảnh 311 vuông → tên H1 → danh mục → giá → stepper + "N sản phẩm có sẵn" → người bán → note); bỏ nhãn "Số lượng" / "Người bán"; Mô tả full width; "Sản phẩm cùng danh mục" Compact 2 cột 4 sp; **Sticky Action Bar** dính đáy màn hình (cao 72, nền trắng, bóng trên, "Thêm vào giỏ hàng" Secondary + "Mua ngay" Primary chia đôi) — code: `position: fixed; bottom: 0` chỉ < 768 + `padding-bottom` 72 cho trang; frame `· Viewport (sticky bar)` (x 6183, 375×812) minh hoạ màn đầu — ✅ duyệt
- Product Detail — Tablet 768 (x 5315): Breadcrumb đầy đủ; Overview ngang (ảnh 300 + Info fill), nút xếp dọc full width, bỏ 2 nhãn như mobile, không sticky bar; cùng danh mục 4 cột 4 sp — ✅ duyệt
- Cart — Mobile 375 (x 8040) / Tablet 768 (x 8515): bỏ Table Header; Title Row = tiêu đề + "Xoá tất cả" (mobile rút "Giỏ hàng (N)"); Cart Item dạng card: thumb 72 (tablet 80) + Body (tên wrap, danh mục · hàng "đơn giá … Xoá" · hàng "stepper + Chỉ còn N … thành tiền"); sp không còn bán chỉ còn "Xoá"; Warning Banner wrap. Mobile: **không footer**, **Sticky Checkout Bar** (Tổng thanh toán + giá Price/Large · "Đặt hàng" 140, note "Sẽ tạo K đơn…"), frame `· Viewport (sticky bar)` (x 8040 y 3400); tablet: Checkout Bar card như desktop, bỏ "Xoá tất cả" (đã ở Title Row), không sticky — ✅ duyệt
- Cart — Empty Mobile (x 9640) / Tablet (x 10115): tiêu đề + Empty Card full width, Header ẩn badge số giỏ — ✅ duyệt
- Checkout — Mobile 375 (x 11240) / Tablet 768 (x 11715): Breadcrumb "Giỏ hàng › Xác nhận đặt hàng"; Order Group full width, Item = thumb 56 + tên wrap + hàng "đơn giá ×SL … thành tiền"; Group Footer "Tổng đơn". Mobile: không footer, **Sticky Checkout Bar** (cao 156: hàng "Tổng (K đơn · N sp) … giá", note, 2 nút chia đôi "Quay lại giỏ hàng" | "Xác nhận đặt hàng"), Viewport x 11240 y 3400; tablet: Summary Bar card dọc (tổng + note, 2 nút căn phải) — ✅ duyệt
- Checkout — Error Banners Mobile (x 11240 y 3000): banner dọc (tiêu đề, mô tả wrap, "Về giỏ hàng ›" dưới); Tablet (x 11715 y 3300): như desktop — ✅ duyệt
- Order Success — Mobile 375 (x 12840): Success Card full width, text căn giữa wrap, mỗi đơn 2 dòng ("Đơn #… · Badge" / "Người bán … · tổng"), nút dọc full width ("Xem đơn hàng" trên), không footer; Tablet (x 13315): như desktop, card full width; Header ẩn badge giỏ — ✅ duyệt
- Order History — Mobile 375 (x 14440) / Tablet 768 (x 14915): Status Tabs mobile 1 hàng cuộn ngang (tab hug), tablet 6 tab chia đều; Order Card mobile: header 2 dòng ("icon · Người bán #… · Xem shop ›" / "Đơn #… · ngày … Badge"), item thumb 64 + tên wrap + xSL + giá, footer dọc (Tổng tiền phải, nút chia đều full width); tablet giữ header 1 hàng như desktop; mobile giữ footer — ✅ duyệt
- Order History — Empty Mobile (x 14440 y 3900) / Tablet (x 14915 y 3800): tiêu đề + tab + Empty Card — ✅ duyệt
- Order Detail — Mobile 375 (x 16040) / Tablet 768 (x 16515): Status Card full width, Status Steps co giãn (mobile bỏ padding 48, connector fill ~16px); Thông tin đơn: mobile nhãn 88, mã đơn wrap 2 dòng; bảng sp → dòng (thumb + tên wrap + "đơn giá ×SL … thành tiền"), Total Row; Actions mobile dọc (note trên, 2 nút chia đều), tablet như desktop; Toast realtime không vẽ lại (giữ góc phải trên); mobile giữ footer — ✅ duyệt
- Order Detail — Status Cancelled Mobile (x 16040 y 3200): Status Steps "Chờ xác nhận — Đã huỷ" full width — ✅ duyệt
- Auth — Mobile 375 / Tablet 768 (y 2000): Login (x -1640 / -1165), Register (x -3280 / -2805), Forgot (x -4920 / -4445), Reset (x -6560 / -6085); Header khách (ẩn Bell + badge giỏ). Mobile: card full width (padding 20/24), input + nút full width, text wrap; tablet: card 420 căn giữa, padding trên/dưới 48 — ✅ duyệt
- Auth phụ Mobile (y 3100): Forgot — Sent (x -4920), Reset — States hết hạn / thành công (x -6560), Google OAuth — Redirect (x -1640) — ✅ duyệt
- Seller (page `02 Seller & Auth`, y 7000, Mobile / Tablet): Sidebar "Kênh người bán" → **Seller Nav** 2 tab ngang "Sản phẩm | Đơn hàng" trên cùng Main. Products (x 0 / 475): Title Row (mobile nút "+ Thêm"), Filter Bar dọc (input full + hàng chip), bảng → dòng (thumb · tên + danh mục · "giá · Kho: N" · hàng "Badge … Sửa Xoá"); Form (x 1640 / 2115): mobile mọi field dọc full width, ảnh preview trên ô link, 2 nút chia đôi; tablet Giá/Tồn kho/Danh mục 1 hàng; Orders (x 3280 / 3755): card header mobile 2 dòng ("Người mua #… · Badge" / "Đơn #… · ngày"), footer mobile: Doanh thu → nút chính full width → hàng nút phụ; Order Detail (x 4920 / 5395): như buyer detail (nhãn "Người mua", "Doanh thu đơn"); Empty Products (x 6560 / 7035), Empty Orders (x 7900 / 8375): Empty State mobile 311, mô tả xuống dòng thủ công; Delete Modal mobile (x 9300): overlay 40% + modal 343 giữa màn — ✅ duyệt (Seller Nav ngang cho cả mobile + tablet)
- Account — Mobile 375 (x 19240) / Tablet 768 (x 19715), page `01`: mobile Profile Card dọc (avatar 72, nhãn 110, 2 nút chia đôi), tablet ngang như desktop (Info fill); cột nút = Primary "Trở thành người bán" (BUYER; SELLER/ADMIN → "Kênh người bán") · "Đổi mật khẩu" · "Đăng xuất" — đã thêm cả desktop `23:3394`; mobile: Primary full width + hàng 2 nút — ✅ duyệt
- Admin Categories (page `02`, y 9000): Mobile (x 0) bỏ sidebar, ẩn cột Ngày tạo, nút "+ Thêm"; Tablet (x 475) đủ 3 cột, bỏ sidebar; Form Modal / Delete Modal mobile (x 1640 / 2115): overlay + modal 343 giữa màn, nút chia đôi — ✅ duyệt

### 4.12 Spec — Địa chỉ giao hàng (task 7.10a, desktop, chờ duyệt 2026-11-23)

- Icon mới (`Icons`): `Icon/MapPin`, `Icon/Plus`, `Icon/Locate`
- Checkout Desktop: `Address Card` trên danh sách đơn (MapPin + "Địa chỉ nhận hàng" brand; tên · SĐT, địa chỉ, Badge "Mặc định", link "Thay đổi")
- `Checkout — No Address`: chưa có địa chỉ → text + nút "+ Thêm địa chỉ mới", nút Xác nhận đặt hàng Disabled + ghi chú
- `Address Picker (modal)` (x 22520): radio danh sách địa chỉ (chọn = viền brand + nền brand-subtle), "Sửa" từng dòng, nút viền "+ Thêm địa chỉ mới", Huỷ / Giao đến địa chỉ này
- `Address Form (modal)` (x 24160): nút "Dùng vị trí hiện tại" (GPS, tự điền), Họ tên + SĐT, Tỉnh / Quận / Phường (nhập tay), Địa chỉ cụ thể, checkbox mặc định, Trở lại / Lưu địa chỉ
- `Address Form — Edit (modal)` (x 24160, y 1100): "Sửa địa chỉ", form điền sẵn dữ liệu
- Prototype: Checkout "Thay đổi" → Picker; Picker "Sửa" → Edit, "+ Thêm" → Form; No Address "+ Thêm" → Form; Huỷ/Lưu quay lại
- `Address Book — Desktop 1440` (x 25800, `/account/addresses`): danh sách, Sửa / Xoá (địa chỉ mặc định không xoá), "Thiết lập mặc định"; Account thêm nút "Sổ địa chỉ"
- Chi tiết đơn buyer + seller (desktop/tablet/mobile): thêm dòng "Người nhận", "Địa chỉ" trong Thông tin đơn hàng
- Chưa vẽ: Checkout mobile/tablet (sau khi duyệt desktop)

### 4.13 Spec — Thanh toán, phí vận chuyển, thông tin vận chuyển (task 7.11-F, desktop, chờ duyệt 2026-11-23)

Quy tắc nghiệp vụ dùng trong thiết kế: phí ship tính **theo từng đơn (1 seller)** = 30.000₫, **miễn phí khi tạm tính ≥ 500.000₫**; thanh toán chỉ **COD** (VNPay "Sắp có", task 9.6); COD `Chưa thanh toán` → tự `Đã thanh toán` khi DELIVERED; đơn vị vận chuyển cố định GHN · GHTK · Viettel Post · J&T Express · Khác.

- Icon mới (`Icons`): `Icon/Truck`, `Icon/Wallet`, `Icon/Copy`, `Icon/Banknote`, `Icon/ChevronDown`
- `Checkout — Payment & Shipping — Desktop 1440` (page `01`, x 27440): Group Footer mỗi đơn = Tạm tính · Phí vận chuyển (đủ điều kiện: Badge Success "Miễn phí vận chuyển" + 30.000₫ gạch ngang; chưa đủ: 30.000₫ + caption "Mua thêm N ₫ để được miễn phí vận chuyển") · Tổng đơn; `Payment Card` (Icon/Wallet + "Phương thức thanh toán"): 2 option ngang — COD chọn sẵn (viền brand 2px, nền brand-subtle, radio chấm), VNPay disabled (nền muted, chữ muted, Badge Neutral "Sắp có"); Summary Bar: dòng "Tạm tính … · Phí vận chuyển …", "Tổng thanh toán" = tổng + phí ship, note ghi COD
- `Order Detail — Payment & Shipping — Desktop 1440` (buyer, x 29080, mẫu DELIVERED): `Shipping Row` 2 card ngang cao bằng nhau — **Thông tin vận chuyển** (Icon/Truck; Đơn vị vận chuyển, Mã vận đơn + nút "Sao chép", Giao dự kiến, Đã giao lúc) và **Lịch sử đơn hàng** (timeline mới nhất trên cùng: chấm success cho mốc hiện tại, chấm border cho mốc cũ, nối bằng line; mỗi mốc: tên · thời gian · ghi chú như mã vận đơn / tiền COD đã thu); Thông tin đơn thêm dòng "Thanh toán" = "Thanh toán khi nhận hàng (COD)" + Badge Success "Đã thanh toán" (Warning "Chưa thanh toán" trước khi giao); Total Row = Tạm tính · Phí vận chuyển · **Tổng thanh toán**
- `Seller Order Detail — Payment & Shipping — Desktop 1440` (page `02`, x 11000 y 4000, mẫu CONFIRMED): như buyer; card vận chuyển chưa có dữ liệu → hộp muted "Chưa có thông tin vận chuyển" + hướng dẫn bấm "Bắt đầu giao"; timeline mốc hiện tại màu brand; Total Row cuối = "Thu hộ COD"; buyer xem đơn CONFIRMED cũng dùng hộp rỗng này (text: "Người bán đang chuẩn bị hàng")
- `Seller — Start Shipping (modal) — Desktop 1440` (page `02`, x 12640 y 4000): mở khi bấm "Bắt đầu giao" (CONFIRMED → SHIPPING); modal 520: tiêu đề "Bắt đầu giao đơn #…", Đơn vị vận chuyển* (select), Mã vận đơn* (input), Ngày giao dự kiến (tuỳ chọn, trống → 3–5 ngày từ ngày đặt), note Info "người mua nhận thông báo kèm mã vận đơn", Huỷ / "Xác nhận giao hàng"
- `Order Card — Payment & Shipping (Order History)` (page `01`, x 30720): footer card thêm Badge Neutral "COD" + "Miễn phí vận chuyển" (success) hoặc "Phí vận chuyển 30.000 ₫"; đơn đang giao thêm "<đơn vị> · <mã vận đơn>"; nhãn "Tổng thanh toán" (đã gồm phí ship)
- Prototype: Checkout "Xác nhận đặt hàng" → Order Success; Order Card "Xem chi tiết" → Order Detail mới; Seller "Bắt đầu giao" → modal, Huỷ / Xác nhận → quay lại
- Chưa vẽ: mobile/tablet (sau khi duyệt desktop)

### 4.14 Spec — P1: chọn sản phẩm đặt, biến thể, ảnh, đánh giá, voucher, đổi trả (task 7.11-G, desktop, chờ duyệt 2026-11-23)

Giả định nghiệp vụ: mỗi sản phẩm trong đơn đã giao được đánh giá 1 lần; đổi trả trong 7 ngày kể từ khi giao, người bán phản hồi trong 48 giờ (quá hạn tự chấp nhận), phí ship không hoàn, đơn COD hoàn qua chuyển khoản; mỗi đơn tối đa 1 voucher MarketHub + 1 voucher shop; biến thể tối đa 2 nhóm phân loại × 10 lựa chọn, kho = 0 → phân loại hết hàng.

- Design System (page `00`, y 2440): `Checkbox/Checked|Unchecked|Indeterminate` (18px), `Rating/5|4|3|0` (sao 14px), icon mới `Heart, Star, MessageCircle, Send, Upload, Ticket, Undo, Printer, Check, Trash, X, Camera, FileText, RotateCcw, ArrowUpDown, Clock, Minus, Sparkles`; `Product Card` thêm variant **State=Sale** (tag -%, giá gốc gạch, ★ + "Đã bán", nút ♥ góc ảnh)
- Page `01` hàng P1 (y 5000):
  - `Cart — Select Items (G-e)` (x 0): checkbox từng sản phẩm / từng shop / "Chọn tất cả (N)" (indeterminate khi chọn một phần, sản phẩm không còn bán bị khoá), tổng + nút "Đặt hàng (N)" chỉ tính mục đã chọn, "Sẽ tạo N đơn hàng"; mỗi dòng "Phân loại: … ▾" (đổi phân loại)
  - `Product Detail — Variants · Gallery · Reviews` (x 1640): Gallery ảnh lớn + 5 thumb (thumb đang xem viền brand, ô "+N"); dòng ★ 4,8 · số đánh giá · Đã bán; Price Box giá theo phân loại + giá gốc gạch + tag -%; chip `Màu sắc` / `Phiên bản` (chọn: viền + nền brand-subtle; hết hàng: muted + gạch); tồn kho theo phân loại; "Mua ngay" → Checkout chỉ sản phẩm đang chọn; khối **Đánh giá sản phẩm**: điểm TB, phân bố 5→1 sao, lọc (Tất cả / N sao / Có hình ảnh / Có bình luận), danh sách (tên ẩn N***, sao, ngày · phân loại, nội dung, ảnh, phản hồi người bán), "Xem thêm đánh giá"
  - `Checkout — Buy Now · Voucher` (x 3280): 1 sản phẩm + phân loại, hàng "Voucher của shop" (tag "Giảm 20.000 ₫", "Đổi voucher ›"), Group Footer thêm dòng Voucher của shop; card `MarketHub Voucher` (mã đã áp + "Chọn voucher khác ›"); tổng = tạm tính + ship − voucher
  - `Voucher Picker (modal)` (x 4920): nhập mã + Áp dụng; "Có thể dùng" (ticket: stub màu MarketHub/FREESHIP, mức giảm, điều kiện · mã, HSD / sắp hết hạn đỏ, radio) / "Chưa đủ điều kiện" (mờ + lý do: mua thêm N ₫, không áp dụng danh mục); footer tóm tắt + Huỷ / Đồng ý
  - `Order Card — Review · Return` (x 6560): đơn đã giao có "Đánh giá" (primary) + "Yêu cầu trả hàng"; đơn đã đánh giá + đang trả hàng: Badge Info "Trả hàng: chờ người bán xử lý", nút "Xem đánh giá"
  - `Write Review (modal)` (x 8200): sản phẩm + phân loại, 5 sao lớn + nhãn (Tệ … Tuyệt vời), nhận xét (đếm ký tự 500), ảnh tối đa 5 (xoá từng ảnh, ô thêm), "Ẩn tên", Huỷ / Gửi đánh giá
  - `Return Request` (x 9840): 1. chọn sản phẩm + số lượng trả, 2. lý do (radio), 3. mô tả + ảnh/video bằng chứng (bắt buộc ≥ 1 ảnh), 4. hoàn tiền (tiền hàng, phí ship không hoàn, số tiền dự kiến; tài khoản ngân hàng cho đơn COD); thanh hành động mô tả luồng xử lý
  - `Order Detail — Return Status Card` (x 9840 y 6740): 4 trạng thái Chờ người bán xử lý (Huỷ yêu cầu) · Đã chấp nhận — gửi hàng về (địa chỉ, nhập mã vận đơn trả) · Đã hoàn tiền · Bị từ chối (lý do, Liên hệ người bán)
- Page `02` hàng P1 (y 11200), sidebar seller thêm **Voucher**, **Trả hàng** (badge số chờ xử lý), **Chat**:
  - `Seller Product Form — Variants · Images` (x 0): Giá/Tồn kho chung bị mờ khi có biến thể; **Hình ảnh (n/9)**: ô ảnh có "Ảnh bìa"/"Đặt làm bìa", nút xoá, ô kéo thả; **Biến thể**: nhóm (tên + lựa chọn dạng tag có ×, "+ Thêm", xoá nhóm), "Áp dụng cho tất cả" giá/kho, bảng SKU (Màu · Phiên bản · Giá · Kho · SKU; kho 0 viền đỏ)
  - `Seller Vouchers` (x 1640): tab Tất cả / Đang diễn ra / Sắp diễn ra / Đã kết thúc; bảng mã/tên · mức giảm · đơn tối thiểu · đã dùng (thanh tiến độ) · thời gian · trạng thái · Sửa/Xem; "+ Tạo voucher"
  - `Seller Voucher Form (modal)` (x 3280): tên chương trình, mã, tổng lượt, loại giảm (số tiền / %), mức giảm, giảm tối đa, đơn tối thiểu, áp dụng cho, bắt đầu/kết thúc (mẫu lỗi kết thúc trước bắt đầu); preview ticket người mua thấy
  - `Seller Returns` (x 4920): tab Chờ xử lý / Đã chấp nhận / Đã hoàn tiền / Đã từ chối / Tất cả; dòng yêu cầu: mã, đơn, khách, sản phẩm + phân loại, lý do, số tiền hoàn, Badge, hạn phản hồi, "Xử lý"
  - `Seller Return Detail` (x 6560): banner hạn phản hồi; sản phẩm trả, lý do + bằng chứng; **Phản hồi**: Chấp nhận (địa chỉ nhận hàng trả) / Từ chối (bắt buộc lý do); cột phải: hoàn tiền, đơn hàng, tiến trình 4 bước
- Prototype P1 (17 link): Product Detail "Mua ngay" → Checkout Buy Now; Cart "Đặt hàng (2)" → Checkout P0; "Chọn voucher khác" → Voucher Picker (Huỷ / Đồng ý → về); Order Card "Đánh giá" → Write Review (→ Order Card); "Yêu cầu trả hàng" → Return Request (Huỷ → Order Card, Gửi → Return Status); seller "+ Tạo voucher" → form (→ danh sách), "Xử lý" → Return Detail (→ danh sách)

### 4.15 Spec — P2: yêu thích / đã xem / theo dõi shop, chat, gợi ý, tìm kiếm nâng cao, hoá đơn / mua lại / giỏ khách (task 7.11-G, desktop, chờ duyệt 2026-11-23)

- Page `01` hàng P2 (y 8400):
  - `Homepage — Recently viewed · For you` (x 0, `71:10330`, task code 7.11p / P.H) — Home chính thức thay `8:31`, có thêm tính năng chứ không chỉ đổi hình:
    - Header, Hero + 2 banner tĩnh, chip Danh mục, "Sản phẩm mới" (lưới 6 cột, "Xem tất cả", "Xem thêm sản phẩm"): giữ như Home cũ — `GET /categories`, `GET /products?page&limit=18`
    - **Đã xem gần đây** (1 hàng × 6): 20 sản phẩm gần nhất; khách lưu trình duyệt, đã đăng nhập lưu server và gộp lịch sử khách khi login; "Xoá lịch sử" (xoá hết), "Xem tất cả" → tab Đã xem ở Wishlist; rỗng → ẩn khối; sp đã xoá → bỏ qua — API recent (7.11k) + `GET /products?ids=`
    - **Gợi ý cho bạn** (1 hàng × 6, chip tab): Dành cho bạn (theo danh mục đã xem/đã mua; khách/user mới → fallback Bán chạy), Bán chạy (`sort=sold`), Giảm giá (sp có `originalPrice`, sort % giảm); đổi tab chỉ tải lại khối — API gợi ý (7.11m) + `GET /products?sort`
    - **Product Card mới** (dùng chung Search/Shop/PD/Wishlist): badge `-x%` + giá gốc gạch (`originalPrice`, khác voucher), ★ trung bình + "Đã bán 1,2k" (`ratingAvg` 7.11h, `soldCount` cộng khi đơn DELIVERED), nút ♥ (wishlist 7.11k; khách → Login), badge Hết hàng (stock 0, chữ mờ), ảnh thật (7.11g)
    - Mỗi khối tải riêng (skeleton), lỗi một khối không làm hỏng trang
  - `Product Detail — Wishlist · Chat · Follow · Similar` (x 1640): Seller Row thêm "+ Theo dõi" + "Chat với shop"; nút "♥ Đã thích (1,2k)" cạnh Mua ngay; "Có thể bạn cũng thích"; **Chat Widget** mở (header shop + trạng thái, thẻ sản phẩm đang hỏi, bong bóng, "Đã xem", ô nhập + gửi ảnh) và nút nổi "Chat (2)" khi thu gọn
  - `Wishlist` (x 3280): tab Sản phẩm yêu thích / Shop đang theo dõi / Đã xem gần đây, lọc Tất cả / Đang giảm giá / Còn hàng, lưới thẻ (hết hàng vẫn giữ)
  - `Seller Storefront — Follow · Chat · Sort` (x 4920): header shop thêm ★, số người theo dõi, phản hồi chat; nút "✓ Đang theo dõi" + "Chat"; thanh sắp xếp Phổ biến / Mới nhất / Bán chạy / Giá ▾
  - `Followed Shops` (x 6560): thẻ shop (avatar, chỉ số, Badge tin mới/voucher, 4 ảnh sản phẩm, Xem shop / Bỏ theo dõi)
  - `Chat` (x 8200): 2 cột — danh sách hội thoại (tìm theo tên shop, tin cuối, giờ, badge chưa đọc, hội thoại đang mở nền brand-subtle) + khung chat (header shop · trạng thái · Xem shop, thẻ sản phẩm ngữ cảnh, bong bóng mình bên phải brand / shop bên trái trắng, tin ảnh, "Đã xem", ô nhập + gửi ảnh / sản phẩm / đơn hàng)
  - `Cart — Guest · Bought together` (x 9840): Header Guest, banner "Bạn chưa đăng nhập — giỏ lưu trên trình duyệt…" + Đăng nhập, nút "Đăng nhập để đặt hàng"; "Thường được mua kèm"; `Cart Merge after Login — Toast` (x 9840 y 10140) báo gộp giỏ (cộng số lượng, cắt theo tồn kho)
  - `Search — Sort · Price/Rating Filter` (x 11480): sắp xếp Liên quan / Mới nhất / Bán chạy / Giá ↑ / Giá ↓ / Đánh giá; sidebar thêm Khoảng giá (từ–đến + Áp dụng + mức nhanh), Đánh giá (5★, 4★ trở lên, 3★ trở lên), Xoá tất cả bộ lọc; thẻ State=Sale hiện ★ + đã bán
  - `Invoice — Print/PDF` (x 13120): toolbar (ẩn khi in) Quay lại / Tải PDF / In hoá đơn; tờ A4 794×1123: logo, số HĐ + ngày, người bán / người mua, bảng sản phẩm (phân loại), tạm tính · ship · voucher · tổng, thanh toán, ghi chú "không thay thế hoá đơn GTGT"
  - `Order Detail — Buy again · Invoice` (x 14760): hàng nút Quay lại danh sách · Xuất hoá đơn · Yêu cầu trả hàng · Đánh giá · **Mua lại** (thêm lại các sản phẩm còn bán vào giỏ, mở Giỏ hàng đã tick sẵn)
- Page `02`: `Seller Chat Inbox` (x 8200 y 11200): sidebar Chat, hộp thư 2 cột như buyer (tên khách N***, "đã mua N đơn", Xem đơn của khách)
- Prototype P2 (9 link): PD Chat / nút nổi → Chat; Theo dõi → Storefront; ♥ → Wishlist; Order Detail Mua lại → Cart (G-e), Xuất hoá đơn → Invoice, Yêu cầu trả hàng → Return Request, Đánh giá → Write Review; giỏ khách Đăng nhập → Login
- Chưa vẽ: mobile/tablet P1/P2; ảnh thật (placeholder icon thay `images[]`)

### 4.16 Spec — Sửa sau review P1/P2 (task 7.11-Gr, desktop, chờ duyệt 2026-11-24)

- **Gr-a — luồng prototype** (page `01`, hàng y 11920):
  - `Cart — Đã tick shop + tăng SL` (x 0): tick shop 2 / tick item / "Chọn tất cả" / nút + → frame này (tổng 2.307.000 ₫, 3 sản phẩm, 2 đơn); bỏ tick / nút − → quay lại; Đặt hàng → Checkout P0
  - `Product Detail — Đã chọn Trắng · Pro · ảnh 2` (x 1640): chip Trắng / Pro / thumb 2 → frame này (giá 1.190.000 ₫, -14%, kho 15); chip Đen / Tiêu chuẩn / thumb 1 → quay lại. Gallery dùng ảnh thật
  - `Search — Đã lọc: 500k–2tr · 4★ · Giá ↑` (x 3280): Giá ↑ / Áp dụng / mức giá nhanh → frame này (12 sản phẩm tăng dần); Liên quan / Xoá bộ lọc → quay lại; thẻ → Product Detail
  - `Chat — Đang nhập` (x 4920) → Gửi → `Chat — Đã gửi` (x 6560) → Gửi tiếp → `Chat — Gửi lỗi · Mất kết nối` (x 8200, Gr-b); "Thử lại" → Đã gửi
  - `Invoice — Đã tải PDF` (x 11480, toast tên file) · `Invoice — Hộp thoại in` (x 13120, xem trước bản in, toolbar ẩn); Huỷ / In → hoá đơn
  - `Order Detail — Trả hàng: …` 4 frame (x 14760 / 16400 / 18040 / 19680): Order Detail đầy đủ + card trả hàng (Chờ người bán xử lý kèm toast "Đã gửi" · Đã chấp nhận · Đã hoàn tiền · Bị từ chối); bỏ nút "Yêu cầu trả hàng" khi đã có yêu cầu. Return Request "Gửi yêu cầu" → frame Chờ xử lý (thay card 228×512 cũ); Nhập mã vận đơn → Đã hoàn tiền; Liên hệ người bán → Chat; Huỷ yêu cầu → Order Detail
  - `Order Card — Đã gửi đánh giá` (x 6560 y 13700): Write Review "Gửi đánh giá" → frame này (nút Xem đánh giá, badge "Đã đánh giá 5★", toast cảm ơn); "Huỷ" → Order Card cũ
  - `Checkout — Đã bỏ voucher MarketHub` (x 24600): "Bỏ chọn" ở voucher đã áp → frame này (tổng 870.000 ₫); "Chọn hoặc nhập mã" → Voucher Picker; Đồng ý / Huỷ → Checkout
  - Link cũ đổi đích: Address Picker → Checkout P0 (`71:6071`); Checkout P0 "Quay lại giỏ" → Cart G-e; "Quay lại danh sách" (Order Detail P2 + 4 frame trả hàng) → Order Card P1; Order Detail P0 → Order Card P0; Voucher Picker nền (`71:8081`) → Cart G-e (`71:7030`)
- **Gr-b — trạng thái rỗng / lỗi** (page `01`, hàng y 15000): Wishlist trống (x 0) · Shop theo dõi trống (x 1640) · Chat trống (x 3280) · Search không có kết quả sau lọc (x 4920, Xoá tất cả bộ lọc) · Voucher Picker mã hết hạn (x 6560, viền đỏ + lỗi dưới ô mã, nhóm "Chưa đủ điều kiện" giữ nguyên) · Cart gộp giỏ khách vượt tồn kho (x 8200, banner giải thích số lượng bị giảm). Review đã gửi, Return thành công / bị từ chối / hoàn tiền, Chat mất kết nối nằm trong Gr-a
- **Gr-c — UI/UX** (page `01`, hàng y 16600):
  - `Product Detail — Chat widget mở · Viewport` (x 0): widget mở ở góc phải viewport, không che nội dung đánh giá; trang PD dài chỉ còn nút nổi "Chat (2)"; nút "Chat với shop" / nút nổi → viewport này, ✕ → PD
  - Nút yêu thích: "♥ Đã thích" (tim tô đỏ) + chữ riêng "1,2k lượt thích"
  - Return Request: khối Hoàn tiền xếp dọc, 3 ô Ngân hàng / Số tài khoản / Chủ tài khoản (không dấu) có nhãn, hiện đủ tên; thanh hành động không còn bị cắt chữ. `Return Request — Lỗi nhập liệu` (x 1640): banner lỗi tổng, mô tả < 20 ký tự, chưa chọn ngân hàng, số tài khoản 6–19 chữ số, tên chủ tài khoản IN HOA không dấu
  - Ảnh thật: component `Photo/Headphone 1–8`, `Photo/Phone 1–2` (page `00`, x -1800); Product Card Default + Sale có lớp `Photo Slot` (mặc định `Photo/None` trong suốt) → đổi ảnh bằng swap instance. Đã gắn cho Search, Homepage (đã xem / gợi ý), thẻ liên quan ở PD; tên sản phẩm căn trái
  - Homepage P2: "Gợi ý cho bạn" còn 1 hàng (trang ngắn hơn ~310px); ẩn Footer component bị nhân đôi
  - Sửa lặt vặt: tim Wishlist tô đặc, icon trong cuống voucher màu trắng, avatar khách ở hộp thư seller dùng icon người, ô giá ở sidebar Search xếp dọc, dòng "Thanh toán" hoá đơn không dính chữ
- **Gr-e — nối Home mới vào prototype** (page `01`): luồng chính Login → `Homepage — Recently viewed · For you` (`71:10330`) → P1/P2 → P0 checkout; frame cũ P0 (`8:31`, `11:279`, `11:628`, `12:618`, `14:1228`, `14:1475`, `14:1924`, `15:2173`) giữ làm bản tham chiếu, không còn link nào từ frame mới trỏ về
  - Login "Đăng nhập" + Google OAuth (tự chuyển 1,5s) → `71:10330`; Logo mọi frame mới / dùng chung (Order Success, Order History, Account, Đổi/Đặt mật khẩu, Sổ địa chỉ, Address Picker/Form, Cart trống) → `71:10330`; icon Giỏ → Cart G-e `71:7030`
  - Home mới: ô tìm kiếm → Search `71:13208`, Product Card → PD P2 `71:11020`; nút "Khám phá/Tiếp tục mua sắm" ở trạng thái rỗng → `71:10330`
  - PD P2 + viewport chat "Thêm vào giỏ" → `71:7030`; Checkout "Quay lại sản phẩm" (voucher hết hạn) → PD `71:7254`; Checkout không địa chỉ "Quay lại giỏ" → `71:7030`
  - Order History "Xem chi tiết" → Order Detail P0 `71:6270`; Write Review nền "Xem chi tiết" → Order Detail P2 `71:13938`; Cart khách "Đăng nhập để đặt hàng" → Login (thay Checkout cũ)
  - Nút tìm kiếm ở Search đã lọc / không kết quả → `71:13208` (bỏ link về Search Empty cũ)
  - "1,2k lượt thích" gắn vào hàng nút PD P2 (trước đó nằm lạc ở gốc page)
  - Flow starting point: plugin không hỗ trợ → đặt tay trong Figma (chọn `Login — Desktop 1440` → Prototype → Flow starting point)
- Mobile/tablet: gộp vào 7.11-Fm, làm sau khi duyệt desktop

## 4. Danh sách màn hình

| # | Màn hình | Role | Link frame Figma | API dùng | Trạng thái |
|---|---|---|---|---|---|
| 1 | Homepage | Public | [Homepage](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=8-31) | `GET /categories`, `GET /products?page=1&limit=18`, `GET /cart` | ✅ duyệt |
| 2 | Tìm kiếm / danh mục | Public | [Search](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=11-279), [Empty](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=11-628) | `GET /products?search&categoryId&page&limit=20` | ✅ duyệt |
| 3 | Chi tiết sản phẩm | Public | [Product Detail](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=12-618) | `GET /products/:id`, `POST /cart/items`, `GET /products?categoryId&limit=6` | ✅ duyệt |
| 4 | Gian hàng seller | Public | [Storefront](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=14-990) | `GET /products?sellerId&search&categoryId&page` | ✅ duyệt |
| 5 | Giỏ hàng (nhiều seller) | Buyer | [Cart](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=14-1228), [Empty](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=14-1410) | `GET /cart`, `PATCH/DELETE /cart/items/:productId`, `DELETE /cart` | ✅ duyệt |
| 6 | Checkout + xác nhận đơn | Buyer | [Checkout](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=14-1475), [Lỗi](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=14-1610), [Success](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=14-1622) | `POST /orders` | ✅ duyệt |
| 7 | Lịch sử đơn + chi tiết | Buyer | [History](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=14-1708), [Empty](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=14-1912), [Detail](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=14-1924), [Cancelled](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=14-2081), [Delivered](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=15-2173) | `GET /orders?status&page`, `GET /orders/:id`, `PATCH /orders/:id/status` | ✅ duyệt |
| 8 | Seller: sản phẩm + đơn | Seller | [Products](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=18-1521), [Form](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=18-1735), [Delete Modal](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=18-1866), [Orders](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=18-1875), [Orders Confirmed](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=18-2376) | `GET /products?sellerId`, `POST/PATCH/DELETE /products`, `GET /categories`, `GET /orders/seller?status`, `PATCH /orders/:id/status` | ✅ duyệt |
| 10 | Seller: rỗng + chi tiết đơn | Seller | [Products Empty](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=23-2757), [Orders Empty](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=23-2984), [Order Detail](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=23-3197) | `GET /products?sellerId` (total 0), `GET /orders/seller`, `GET /orders/:id`, `PATCH /orders/:id/status` | ✅ duyệt |
| 11 | Tài khoản + menu user | Mọi role | [Account](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=23-3394), [User Menu](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=23-3479) (page `01`, bản sao page `02`), [Change Password](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=60-3347), [Set Password (Google)](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=60-3444) | `GET /auth/me`, `PATCH /auth/password` | ✅ duyệt |
| 12 | Admin: danh mục | Admin | [Categories](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=23-3516), [Form Modal](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=23-3688), [Delete Modal](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=23-3679) | `GET/POST/PATCH/DELETE /categories` | ✅ duyệt |
| 9 | Auth: login / register / quên mật khẩu | Public | [Login](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=15-2100) (page `01 Buyer`), [Register](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=18-2077), [Forgot](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=18-2154), [Sent](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=18-2214), [Reset](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=18-2225), [Reset states](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=18-2289) | `/auth/*` | ✅ duyệt |

---

## 5. Quyết định thiết kế đã duyệt

-

---

## 6. Ghi chú / câu hỏi / cần bổ sung backend

- Homepage: hero + 2 banner phụ là nội dung tĩnh (frontend), không từ API
- "Xem thêm sản phẩm" = gọi `page + 1`; "Xem tất cả" → màn Tìm kiếm / danh mục
- Giá: backend trả string `"999.99"`, UI format VND `1.290.000 ₫` (chưa chốt đơn vị tiền)
- Ảnh sản phẩm: dùng placeholder icon; khi có `imageUrl` thì hiển thị ảnh tỉ lệ 1:1
- Cần backend nếu muốn: rating, đã bán, giảm giá, tên shop (Seller storefront cần API public lấy tên seller)
- Responsive: Homepage mobile/tablet đã duyệt, Search + Empty đã duyệt, Product Detail đã duyệt, Cart + Empty đã duyệt, Checkout + Error + Success đã duyệt, Order History + Detail đã duyệt, Auth đã duyệt, Seller + Account + Admin đã duyệt → responsive Figma xong, các màn khác chưa (mục 4.11)
- Giỏ hàng: item `product = null` vẫn nằm trong giỏ → `POST /orders` trả 404 → hiện banner cảnh báo "xoá trước khi đặt"; tổng tiền không tính item này
- Chi tiết đơn: Order có `updatedAt` nhưng không có lịch sử thời gian từng bước → Status Step chỉ hiện tên bước, không hiện giờ
- Toast realtime nằm trong frame Order Detail (frame gốc bỏ auto-layout để đặt toast tuyệt đối góc phải trên)
- Prototype buyer (28 link, transition Dissolve 300ms): Login (Đăng nhập / Google) → Homepage → Product Card → Product Detail (Thêm vào giỏ / Mua ngay) → Cart (Đặt hàng) → Checkout (Xác nhận / Quay lại giỏ) → Order Success (Xem đơn hàng / Tiếp tục mua sắm) → Order History (Xem chi tiết đơn #A1B2C3) → Order Detail; bấm Toast = giả lập realtime `order.status_changed` → Order Detail — Delivered; Header: logo → Homepage, giỏ → Cart
- Google OAuth: nút "Đăng nhập / Đăng ký với Google" → frame `Google OAuth — Redirect` (mỗi page 1 bản, x -1640 y 1100): "Đang chuyển hướng tới Google…" + progress, tự chuyển sau 1.5s (After delay, giả lập callback) → Homepage (`01 Buyer`) / Seller Products (`02`), Huỷ → Login; không vẽ lại giao diện Google
- Login đặt trên `01 Buyer` (prototype không nối được giữa các page); Register / Forgot / Reset vẽ gốc ở `02 Seller & Auth`, **bản sao** ở `01 Buyer` (x -3280 → -6560) để buyer nối Quên mật khẩu / Đăng ký → sửa màn auth thì sửa cả 2 page
- Quên mật khẩu: backend đang log token ra console, chưa gửi email thật → màn "Kiểm tra email" dùng khi có gửi mail
- Prototype seller (18 link + 5 overlay + 2 đóng overlay): Login (Seller) → Sản phẩm; sidebar Sản phẩm ⇄ Đơn hàng; "+ Thêm sản phẩm" / Sửa → Form → Huỷ / Lưu → Sản phẩm; Xoá → overlay Delete Modal (Huỷ / Xoá = đóng); Đơn hàng: "Xác nhận đơn" #D4E5F6 → frame `Seller Orders — Confirmed` (badge Đã xác nhận, nút Bắt đầu giao, toast status_changed)
- Prototype auth: Login ⇄ Đăng ký, Quên mật khẩu → Đã gửi → bấm banner (giả lập mở link email) → Đặt lại → Trạng thái (thành công / hết hạn) → Đăng nhập; Login (Seller) là bản sao Login của `01 Buyer` (prototype không nối xuyên page)
- Menu user là frame overlay (page `01` + bản sao page `02`, prototype không nối xuyên page): page `01` nối Tài khoản / Đơn hàng / Đăng xuất, page `02` nối Kênh người bán / Quản lý danh mục / Đăng xuất
- Prototype bổ sung (2026-10-28): page `01` 14 link (search → kết quả → rỗng, Xoá tất cả → giỏ trống, menu user, Tài khoản); page `02` 47 link/overlay (Xem chi tiết đơn ×6, seller rỗng, admin Sửa/Xoá/Thêm = overlay + 4 đóng, menu user từ 7 Header) + flow "Admin: Quản lý danh mục"
- figma-ui-mcp: plugin trong Figma phải import lại từ gói 2.5.30 (cài npm chỉ cập nhật server); v2.5.30 có `setReactions`, `swapComponent`, `setPage({ flowStartingPoints })`; `modify` không hỗ trợ `layoutPositioning`
- figma-ui-mcp v2.1 không có `swapComponent` → Empty State giỏ hàng ẩn icon Search, đặt Icon/Cart lên trên (wrapper frame); component Toast master cao 26px (lỗi), instance đang resize tay 64px
- figma-ui-mcp 2.5.30: TEXT tạo mới mặc định font Inter (tham số `fontFamily` bị bỏ qua, `Be Vietnam Pro SemiBold` không load trực tiếp) → sau khi vẽ dùng `search_nodes({ fontFamily: "Inter" })` + `applyTextStyle` theo cỡ/độ đậm rồi gán lại `textDecoration` (style xoá gạch ngang); `instantiate` bỏ qua `insertIndex` → tạo frame bọc bằng `create({ insertIndex })` rồi instantiate vào; frame dọc tạo bằng `width` + `counterAxisSizingMode: FIXED` vẫn co lại → `modify` lại width sau khi tạo; `layoutWrap` không có tác dụng; `clone` xuyên page được
- Khi tạo TEXT bằng figma-ui-mcp phải truyền `textAutoResize: "WIDTH_AND_HEIGHT"`, nếu không chữ bị xuống dòng sau khi áp text style

---

## 7. Marketplace Figma Design Workflow (quy trình bắt buộc)

```text
---
name: marketplace-figma-design
description: Design, review, and refine UI/UX for a multi-vendor e-commerce marketplace inspired by common Shopee shopping patterns. Use when planning Figma screens, creating design specifications, reviewing Figma files through MCP, building a reusable design system, or preparing approved designs for frontend implementation. Do not implement frontend code unless the user explicitly approves the design-to-code phase.
---
```

### 7.1 Project context

The project is a learning-oriented multi-vendor e-commerce marketplace built with a microservices backend.

The backend is nearly complete. The current priority is UI/UX design, followed by frontend implementation against existing APIs.

The product should provide familiar e-commerce usability inspired by Shopee, without copying proprietary logos, branding, or unique visual assets.

### 7.2 Working modes

Determine which operations are actually available through the connected Figma MCP tools.

- Read mode: inspect existing files, frames, components, variables, and design metadata.
- Write mode: create or update native Figma content only when the connected account and tools support it.
- Specification mode: when canvas writing is unavailable, produce detailed frame specifications, component definitions, design tokens, and implementation-ready layouts.
- Prototype mode: when requested, build a browser-based frontend prototype separately from the production application.

Never claim that a Figma change succeeded unless the tool confirms success.

If write access is unavailable, explain the limitation and continue in specification mode. Do not silently substitute code or images for editable Figma components.

### 7.3 Design principles

Create a polished, modern, desktop-first marketplace.

Use:
- A warm orange brand accent.
- White or light neutral surfaces.
- Clear typography and consistent spacing.
- Strong product imagery and readable prices.
- Clear hierarchy for discounts, sold counts, ratings, and shop names.
- Responsive layouts for desktop, tablet, and mobile.
- Reusable components, Auto Layout, and semantic design variables when supported.

Treat Shopee as a usability reference, not a template to copy pixel by pixel.

> Áp dụng cho project: discounts, sold counts, ratings, shop names chỉ vẽ khi backend có (xem mục 2).

### 7.4 Required design system

Define and document:
- Brand, background, surface, border, text, success, warning, and error colors.
- Typography scale and font weights.
- Spacing scale, grid, breakpoints, radii, and shadows.
- Buttons, inputs, badges, product cards, shop cards, navigation, modals, and feedback states.
- Component variants and interaction states.
- Loading, empty, error, disabled, and out-of-stock states.

Reuse existing variables and components when available. Avoid creating duplicate components or inconsistent one-off values.

### 7.5 Marketplace screens

Design in the following order:

1. Homepage.
2. Search results, category listing, filtering, and sorting.
3. Product details.
4. Seller storefront.
5. Shopping cart with products from multiple sellers.
6. Checkout and order confirmation.
7. Buyer order history and order details.
8. Seller product and order management.

Prioritize the buyer shopping flow first. Seller administration screens come after the core shopping experience.

### 7.6 Iterative design workflow

For each stage:

1. Inspect the existing Figma file and repository context if available.
2. Define the screen's purpose, information hierarchy, and primary user actions.
3. Propose the layout and relevant components.
4. Create or update native Figma content only when supported and authorized.
5. Otherwise, provide a precise design specification.
6. Review spacing, alignment, consistency, responsiveness, and accessibility.
7. Present the result and identify outstanding decisions.
8. Wait for user approval before moving to the next major stage.

Apply only the changes requested by the user. Preserve approved screens unless a change requires updating them.

### 7.7 Frontend handoff

Do not write or modify production frontend code during the design phase unless explicitly instructed.

After design approval:
- Inspect the existing frontend stack and repository structure.
- Map approved Figma components to reusable React/Next.js components.
- Preserve design tokens and responsive behavior.
- Separate presentation components from API clients.
- Use existing backend API contracts and the API Gateway.
- Do not invent endpoints or rewrite backend services.
- Implement one approved screen at a time.
- Validate the implementation against the approved design.

### 7.8 Safety and change control

- Never overwrite an existing Figma file without explicit authorization.
- Prefer a dedicated draft file for initial experiments.
- Never claim that a frame, component, or variable was created unless confirmed.
- Do not change backend files during UI design.
- Ask for clarification when a major design decision is ambiguous.
- Keep a concise record of approved design decisions and pending work.

### 7.9 Example requests

"Design the marketplace homepage using the current design system."

"Review this Figma frame and identify layout inconsistencies."

"Create a product card specification with discount and sold-count variants."

"Prepare the approved homepage for Next.js implementation without changing the backend."
