# FIGMA UI - Thiết kế giao diện

> File thiết kế UI trên Figma trước khi code frontend (Phase 7).
> API backend xem `docs/ECOMMERCE_MICROSERVICES_AGENT_CONTEXT.md`.
> Quy trình bắt buộc: mục 7 (Marketplace Figma Design Workflow).

---

## 1. Link Figma

- File Figma: https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled
- Prototype:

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

**Chưa có trong backend (không vẽ dữ liệu giả):** rating, số lượng đã bán, giá gốc/giảm giá, voucher, phí ship, địa chỉ giao hàng, thanh toán, tên/avatar shop, sort theo giá, lọc theo khoảng giá.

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
| Input | State=Default/Focus/Error/Disabled | Form auth, checkout |
| Category Chip | State=Default/Active | `GET /categories` (name) |
| Product Card | State=Default/Out of stock/Loading, props Name/Category/Price/Stock | `GET /products` item; `stock=0` → Out of stock |
| Header | State=Guest/Logged in | search → `?search`, cart count `GET /cart`, user `GET /auth/me`, Bell = realtime |

---

## 4. Danh sách màn hình

| # | Màn hình | Role | Link frame Figma | API dùng | Trạng thái |
|---|---|---|---|---|---|
| 1 | Homepage | Public | [Homepage — Desktop 1440](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=8-31) | `GET /categories`, `GET /products?page=1&limit=18`, `GET /cart` | 🔄 chờ duyệt |
| 2 | Tìm kiếm / danh mục | Public | | `GET /products?search&categoryId&page` | ⬜ |
| 3 | Chi tiết sản phẩm | Public | | `GET /products/:id`, `POST /cart/items` | ⬜ |
| 4 | Gian hàng seller | Public | | `GET /products?sellerId` | ⬜ |
| 5 | Giỏ hàng (nhiều seller) | Buyer | | `GET/PATCH/DELETE /cart...` | ⬜ |
| 6 | Checkout + xác nhận đơn | Buyer | | `POST /orders` | ⬜ |
| 7 | Lịch sử đơn + chi tiết | Buyer | | `GET /orders`, `GET /orders/:id`, `PATCH /orders/:id/status` | ⬜ |
| 8 | Seller: sản phẩm + đơn | Seller | | `POST/PATCH/DELETE /products`, `GET /orders/seller` | ⬜ |
| 9 | Auth: login / register / quên mật khẩu | Public | | `/auth/*` | ⬜ |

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
- Chưa làm: responsive tablet/mobile cho Homepage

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
