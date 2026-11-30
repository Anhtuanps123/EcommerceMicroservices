# API CONTRACT — 7.11 (Wave 1 → P.H)

> Hợp đồng dữ liệu cho roadmap 7.11-P (`PROGRESS.md`), theo Figma desktop đã duyệt 2026-11-24 (`FIGMA_UI.md` 4.13–4.16).
> API hiện có giữ nguyên (`ECOMMERCE_MICROSERVICES_AGENT_CONTEXT.md`); file này chỉ ghi phần **thêm / đổi**.
> Khi code xong một wave: chuyển phần đó sang agent context, đánh dấu ✅ ở đây. Sai khác khi code → sửa file này trước.

---

## 0. Quyết định cần chốt trước wave tương ứng

| # | Vấn đề | Đề xuất mặc định | Wave |
|---|---|---|---|
| D1 | Lưu ảnh upload | Product Service lưu đĩa (`UPLOAD_DIR`, volume Docker), Gateway proxy `GET /uploads/*`; interface `ImageStorage` để đổi sang S3/Cloudinary khi deploy | 2 |
| D2 | DB cho Chat | Realtime Service thêm `chat_db` (Prisma) — đổi kiến trúc: Realtime có DB riêng | 4 |
| D3 | Tải PDF hoá đơn | Trình duyệt in → "Lưu PDF" (CSS `@media print`), không thêm thư viện PDF phía server | 5 |
| D4 | Voucher MarketHub (toàn sàn) | ADMIN tạo; giảm chia cho các đơn theo tỷ lệ tạm tính, làm tròn đồng, phần dư vào đơn cuối | 3 |
| D5 | "Dành cho bạn" | Rule-based từ danh mục đã xem + yêu thích (cùng Product Service); "đã mua" để sau vì nằm ở Order Service | 5 |

---

## 1. Quy ước chung (P.1b)

### 1.1 Định dạng

- JSON, tiền là **string Decimal** (`"890000.00"`), số lượng/đếm là number, thời gian ISO 8601 UTC.
- Id là UUID; id sai định dạng → 400 (`ParseUUIDPipe`).
- Phân trang: query `page` (≥1, mặc định 1), `limit` (1..100, mặc định theo API) → `{ items, total, page, limit }`, mới nhất trước nếu không có `sort`.
- Danh sách ngắn cố định (recent 20, gợi ý 12) trả mảng thường, không phân trang.

### 1.2 Mã lỗi

| Status | Khi nào | Web xử lý |
|---|---|---|
| 400 | Body/query sai, bước trạng thái không hợp lệ, vi phạm rule nghiệp vụ (hết hạn đổi trả, voucher không đủ điều kiện) | Hiện `message` đã dịch ở form / banner |
| 401 | Thiếu / sai / hết hạn token | `authed()` → `/login?next=` |
| 403 | Sai role hoặc không phải chủ tài nguyên | Trang 404 / thông báo không có quyền |
| 404 | Không có tài nguyên (hoặc của người khác mà không được lộ sự tồn tại) | `notFound()` |
| 409 | Xung đột: hết hàng, đặt trùng, đổi đồng thời, tạo trùng (review, follow) | Banner + `refresh()` lấy dữ liệu mới |
| 422 | Dữ liệu tham chiếu không còn hợp lệ (địa chỉ, item giỏ đã đổi) | Yêu cầu chọn lại |
| 429 | Rate limit Gateway | "Thao tác quá nhanh" |
| 503 | Service phụ thuộc lỗi (Product/Order/RabbitMQ khi bắt buộc) | "Hệ thống bận, thử lại" — thao tác phải an toàn khi retry |

Body lỗi giữ dạng NestJS `{ statusCode, message, error }`. `message` tiếng Anh ngắn, ổn định để web map sang tiếng Việt; lỗi nghiệp vụ cần phân biệt thêm field `code` (vd `VOUCHER_MIN_SPEND`, `RETURN_WINDOW_EXPIRED`).

### 1.3 Quyền

- `BUYER` = mọi user đăng nhập (SELLER/ADMIN cũng mua được).
- `SELLER` chỉ thao tác tài nguyên có `sellerId = sub`; `ADMIN` được mọi thứ trừ khi ghi rõ.
- Tài nguyên của người khác: đọc → 403 (đơn hàng, như hiện tại) hoặc 404 (review/return/chat của người khác — tránh dò id).

### 1.4 Snapshot

Đơn hàng không đọc lại dữ liệu đã đổi: `OrderItem` lưu tên, giá, tên phân loại, ảnh; `Order` lưu địa chỉ, phí ship, voucher (mã + số tiền giảm), phương thức thanh toán. Sửa/xoá Product, Variant, Voucher không làm đổi đơn cũ.

### 1.5 Idempotency

- Thao tác có thể retry phải an toàn: reserve/release kho theo `operationId` (đã có), tạo đơn theo `checkoutId`, cộng `soldCount` theo `orderId`, gộp giỏ theo `mergeId`, gửi chat theo `clientMessageId`.
- Bật/tắt (wishlist, follow) dùng `PUT`/`DELETE` → gọi lặp trả cùng kết quả, không 409.
- Consumer RabbitMQ phải chịu được event lặp (at-least-once).

---

## 2. Wave 1 — Order P0: thanh toán, phí ship, vận chuyển (7.11b/c/d) — 🔄 đã code, chờ test với DB

Service: **Order**. Rule (Figma 4.13): phí ship **theo từng đơn (1 seller)** 30.000₫, **miễn phí khi tạm tính ≥ 500.000₫**; chỉ `COD` (VNPAY trả 400 tới task 9.6); COD tự `PAID` khi `DELIVERED`.

### 2.1 Model

```text
enum PaymentMethod { COD VNPAY }
enum PaymentStatus { UNPAID PAID REFUNDED }
enum Carrier { GHN GHTK VIETTEL_POST JT OTHER }

Order +
  checkoutId        String           // 1 lần bấm đặt hàng; @@unique([checkoutId, sellerId])
  paymentMethod     PaymentMethod @default(COD)
  paymentStatus     PaymentStatus @default(UNPAID)
  subtotal          Decimal(12,2)    // Σ price × quantity
  shippingFee       Decimal(12,2)    // sau miễn phí
  discountTotal     Decimal(12,2) @default(0)   // Wave 3
  total             Decimal(12,2)    // GIỮ TÊN: = subtotal + shippingFee − discountTotal (tổng thanh toán)
  carrier           Carrier?
  trackingCode      String?
  estimatedDelivery DateTime?
  shippedAt         DateTime?
  deliveredAt       DateTime?
  history           OrderStatusHistory[]

OrderStatusHistory { id, orderId, status, note?, changedBy, createdAt }   @@index([orderId, createdAt])
```

Migration đơn cũ: `subtotal = total`, `shippingFee = 0`, `checkoutId = id`, history 1 mốc `status` hiện tại lúc `createdAt`.

### 2.2 API

```http
POST /orders/preview        JWT  body = CreateOrderBody (bỏ checkoutId) → CheckoutPreview   (không ghi DB, không reserve)
POST /orders                JWT  CreateOrderBody → 201 Order[]   (1 đơn / seller)
PATCH /orders/:id/status    JWT  { status, shipping?: { carrier, trackingCode (4–40 chữ/số/-), estimatedDelivery? } }
GET  /orders, /orders/seller, /orders/:id   → Order thêm field mới; /:id kèm history (mới nhất trước)
```

```ts
CreateOrderBody = {
  checkoutId: uuid;                 // web tạo khi mở trang Checkout; gửi lại cùng id → trả đơn đã tạo (201, cùng id), không tạo trùng; id trùng của buyer khác → 409
  shippingAddress: ShippingAddress; // như hiện tại
  paymentMethod: 'COD';
  // Wave 2: cartItemIds?: uuid[] | buyNow?: { productId, variantId?, quantity }
  // Wave 3: vouchers?: { platform?: code, shops?: Record<sellerId, code> }
}

CheckoutPreview = {
  groups: { sellerId, items: PreviewItem[], subtotal, shippingFee, freeShippingRemaining, discount, total }[];
  subtotal; shippingFee; discountTotal; total;    // tổng các group
  unavailable: { productId, variantId?, reason: 'NOT_FOUND' | 'OUT_OF_STOCK' | 'NOT_ENOUGH' }[];
}
```

- Server tự tính mọi số tiền; client không gửi giá/tổng.
- `SHIPPING` bắt buộc `shipping.carrier` + `trackingCode` (thiếu → 400); `estimatedDelivery` trống → `createdAt + 5 ngày`. Ghi `shippedAt`.
- `DELIVERED` → `deliveredAt = now`, COD → `paymentStatus = PAID`.
- Mỗi lần đổi trạng thái thêm 1 dòng `OrderStatusHistory` trong cùng transaction; `note` để trống ở Wave 1 (web tự ghép mã vận đơn / "Đã thu COD" từ Order), dành cho đổi trả.
- Huỷ: giữ luồng release kho hiện có; đơn đã `PAID` online (sau 9.6) → `REFUNDED` (Wave 3 / 9.6).

### 2.3 Event

```ts
order.created          payload = Order kèm items (như cũ, thêm field mới)
order.status_changed   { orderId, buyerId, sellerId, from, to, changedBy,
                         items: { productId, variantId?, quantity }[],      // Product cộng soldCount khi to = DELIVERED
                         shipping?: { carrier, trackingCode, estimatedDelivery } }   // toast "đang giao" kèm mã
```

---

## 3. Wave 2 — Sản phẩm, biến thể, ảnh, checkout chọn món (7.11e/f/g)

### 3.1 Product Service — model

```text
Product +
  originalPrice  Decimal(12,2)?   // giá gốc để hiện -x% (P.H); null = không giảm; phải > price
  hasVariants    Boolean @default(false)
  options        Json?            // [{ name: "Màu sắc", values: ["Đen","Trắng"] }], ≤ 2 nhóm × 10 giá trị
  soldCount      Int @default(0)  // P.H
  ratingAvg      Decimal(2,1) @default(0), ratingCount Int @default(0)   // Wave 3
  // price / stock khi hasVariants: price = min giá variant, stock = Σ stock variant (server tự cập nhật)

ProductVariant { id, productId, sku?, values Json (["Đen","Pro"] theo thứ tự options), price, originalPrice?, stock, @@unique([productId, values]) }
ProductImage   { id, productId, url, position Int }   // position 0 = ảnh bìa; tối đa 9; imageUrl cũ = ảnh bìa
```

### 3.2 Product Service — API

```http
POST   /products/images            SELLER/ADMIN  multipart file (jpeg/png/webp, ≤ 2MB) → { url }
POST   /products, PATCH /products/:id   body thêm: originalPrice?, images?: string[] (url đã upload, thứ tự = position),
                                    options?, variants?: { id?, sku?, values, price, originalPrice?, stock }[]   (gửi đủ → thay toàn bộ)
GET    /products/:id               + images[], options, variants[], originalPrice, soldCount, ratingAvg, ratingCount
GET    /products                   item + originalPrice, soldCount, ratingAvg, ratingCount, imageUrl (ảnh bìa)
```

- `images` chỉ nhận url do `/products/images` trả (cùng origin), không nhận URL tuỳ ý.
- Validate: variant `values` khớp `options`, không trùng tổ hợp; `originalPrice > price` (không thì 400).
- Internal reserve/release: item thêm `variantId?` — sản phẩm có biến thể mà thiếu `variantId` → 400; reserve trả thêm `variantName` ("Đen, Pro"), `imageUrl`.

### 3.3 Order Service — Cart / Order

```text
CartItem + variantId String?        @@unique([cartId, productId, variantId])
OrderItem + variantId String?, variantName String?, imageUrl String?    // snapshot
```

```http
GET    /cart                       item thêm { id, variantId, product (kèm variant đã chọn) }
POST   /cart/items                 { productId, variantId?, quantity }
PATCH  /cart/items/:itemId         { quantity?, variantId? }     // đổi theo id dòng (thay :productId); đổi phân loại trùng dòng khác → gộp
DELETE /cart/items/:itemId
POST   /orders, /orders/preview    + cartItemIds?: uuid[]  (chỉ đặt các dòng chọn; trống → 400)
                                   | buyNow?: { productId, variantId?, quantity }  (không đụng giỏ)
```

- Đặt từ giỏ: transaction chỉ xoá các `cartItemIds` đã đặt; số dòng xoá ≠ số gửi → 409 (giỏ đổi / đặt trùng).
- Buy now: chống trùng bằng `checkoutId`.
- Item chọn có sp đã xoá → 422 kèm danh sách id.

---

## 4. Wave 3 — Đánh giá, voucher, đổi trả (7.11h/i/j)

### 4.1 Review — Product Service

```text
Review { id, productId, orderItemId @unique, buyerId, variantName?, rating 1..5, comment? (≤ 500), images String[] (≤ 5),
         anonymous Boolean, sellerReply?, repliedAt?, createdAt }   @@index([productId, createdAt])
```

```http
POST  /reviews                     JWT  { orderItemId, rating, comment?, images?, anonymous? } → 201
GET   /products/:id/reviews        public ?page&limit=10&rating&hasImages&hasComment
      → { items, total, page, limit, summary: { avg, count, byStar: {5..1}, withImages, withComment } }
PATCH /reviews/:id/reply           SELLER chủ sp  { reply }
GET   /reviews/mine?orderItemIds=  JWT → review của mình (Order Card hiện "Đã đánh giá")
```

- Product gọi Order internal `GET /internal/order-items/:id` (`x-internal-key`) → `{ buyerId, productId, variantName, orderStatus }`; chỉ buyer chủ + `DELIVERED`, sai → 403; trùng `orderItemId` → 409.
- Cập nhật `ratingAvg/ratingCount` trong cùng transaction; invalidate cache.
- Tên hiển thị: `anonymous` → `N***` (chữ đầu + ***).

### 4.2 Voucher — Order Service

```text
enum VoucherScope { SHOP PLATFORM }   enum DiscountType { AMOUNT PERCENT }
Voucher { id, code @unique (A-Z0-9, 4..20), name, scope, sellerId? (SHOP), discountType, discountValue, maxDiscount?,
          minSpend, quota, usedCount, startsAt, endsAt, createdAt }
VoucherUsage { voucherId, orderId @unique, buyerId, amount }    // 1 voucher / buyer / lần dùng: @@unique([voucherId, buyerId])
Order + shopVoucherCode?, shopDiscount, platformVoucherCode?, platformDiscount   (discountTotal = tổng)
```

```http
GET   /vouchers/available?sellerIds=a,b&subtotals=...   JWT → [{ voucher, eligible, reason?: 'MIN_SPEND' | 'EXPIRED' | 'USED_UP' | 'ALREADY_USED', missing? }]
GET   /vouchers/:code              JWT → voucher (nhập mã) — không có / hết hạn → 404 / 400 code
GET   /vouchers/seller ?status=active|upcoming|ended&page   SELLER
POST  /vouchers, PATCH /vouchers/:id   SELLER (scope SHOP, sellerId = mình) / ADMIN (PLATFORM); endsAt > startsAt; đã có lượt dùng → chỉ sửa name, quota (≥ usedCount), endsAt
POST  /orders/preview, /orders     + vouchers?: { platform?: code, shops?: Record<sellerId, code> }
```

- Mỗi đơn tối đa 1 voucher shop + phần chia của 1 voucher MarketHub (D4).
- Tạo đơn: trong transaction `updateMany where usedCount < quota → increment` (hết lượt → 409), ghi `VoucherUsage`; huỷ đơn → hoàn lượt.
- Preview trả lý do không đủ điều kiện, không trừ lượt.

### 4.3 Return — Order Service

```text
enum ReturnStatus { REQUESTED ACCEPTED REJECTED REFUNDED CANCELLED }
ReturnRequest { id, orderId, buyerId, sellerId, status, reason (enum), description (≥ 20), evidence String[] (≥ 1 ảnh, ≤ 6),
                refundAmount, bankName?, bankAccount? (6..19 số), bankHolder? (IN HOA không dấu) — bắt buộc khi COD,
                rejectReason?, returnTrackingCode?, respondBy (createdAt + 48h), createdAt, updatedAt }
ReturnItem { returnId, orderItemId, quantity }
ReturnHistory { returnId, status, note?, changedBy, createdAt }
```

```http
POST  /returns                     JWT buyer  { orderId, items: [{ orderItemId, quantity }], reason, description, evidence, bank? } → 201
GET   /returns?status&page         JWT buyer;  GET /returns/seller?status&page  SELLER
GET   /returns/:id                 buyer / seller / ADMIN
PATCH /returns/:id                 { action: 'ACCEPT' | 'REJECT' (rejectReason) | 'SHIP_BACK' (trackingCode, buyer) | 'REFUND' (seller) | 'CANCEL' (buyer, khi REQUESTED) }
GET   /orders/:id                  + returnRequest? (mới nhất)
```

- Chỉ đơn `DELIVERED`, trong 7 ngày từ `deliveredAt` (quá → 400 `RETURN_WINDOW_EXPIRED`); mỗi đơn 1 yêu cầu đang mở (409).
- `refundAmount` = Σ giá × SL trả − phần giảm giá chia theo tỷ lệ; phí ship không hoàn.
- Quá `respondBy` chưa phản hồi → tự `ACCEPTED` (job định kỳ trong Order Service, chạy lại an toàn).
- `REFUNDED` chỉ là trạng thái nghiệp vụ có audit (chưa có cổng tiền); `paymentStatus = REFUNDED` khi hoàn toàn bộ.
- Event `return.status_changed { returnId, orderId, buyerId, sellerId, from, to }` → Realtime toast.

---

## 5. Wave 4 — Yêu thích, đã xem, theo dõi shop, chat (7.11k/l)

### 5.1 Product Service

```text
Wishlist     { userId, productId, createdAt }   @@id([userId, productId])
ShopFollow   { userId, sellerId, createdAt }    @@id([userId, sellerId])
RecentView   { userId, productId, viewedAt }    @@id([userId, productId])   giữ 20 mới nhất / user
Product + likeCount Int @default(0)
```

```http
PUT    /wishlist/:productId        JWT → 204;  DELETE → 204   (idempotent, cập nhật likeCount)
GET    /wishlist?filter=all|sale|in_stock&page    JWT → product card (sp đã xoá bỏ qua; hết hàng vẫn trả)
PUT    /follows/:sellerId          JWT → 204;  DELETE → 204;  GET /follows?page → [{ sellerId, followedAt, productCount, previewImages[4] }]
GET    /shops/:sellerId/stats      public → { followerCount, productCount, ratingAvg, isFollowing? (khi có JWT) }
POST   /recently-viewed            JWT { productId } → 204 (upsert viewedAt, cắt còn 20)
POST   /recently-viewed/merge      JWT { items: { productId, viewedAt }[] (≤ 20) } → 204   (gộp lịch sử khách, giữ 20 mới nhất)
GET    /recently-viewed            JWT → Product card[] (≤ 20);  DELETE /recently-viewed → 204
GET    /products/:id               + liked? (khi có JWT)
```

Gateway thêm route `/wishlist`, `/follows`, `/shops`, `/recently-viewed`, `/reviews`, `/uploads` → Product; `/vouchers`, `/returns` → Order; `/chat` → Realtime.

### 5.2 Chat — Realtime Service (D2)

```text
Conversation { id, buyerId, sellerId, lastMessageAt, buyerUnread, sellerUnread }   @@unique([buyerId, sellerId])
Message { id, conversationId, senderId, clientMessageId, type TEXT|IMAGE|PRODUCT|ORDER, text?, imageUrl?, refId?, createdAt, readAt? }
        @@unique([senderId, clientMessageId])
```

```http
POST /chat/conversations           JWT { sellerId } → conversation (có rồi thì trả cái cũ); không chat với chính mình → 400
GET  /chat/conversations?search&page   JWT → [{ id, peer: { id, fullName }, lastMessage, unread, lastMessageAt }]
GET  /chat/conversations/:id/messages?before=<id>&limit=30   JWT (thành viên, khác → 404)
POST /chat/conversations/:id/read  JWT → 204
```

Socket.IO (cùng kết nối hiện có):

```ts
emit 'chat.send' { conversationId, clientMessageId, type, text?, imageUrl?, refId? }  → ack { message } | { error }
on   'chat.message'  Message          // tới room user:{peer} và các tab của người gửi
on   'chat.read'     { conversationId, readerId, readAt }
```

- Gửi lặp cùng `clientMessageId` → trả message cũ (không nhân đôi).
- Reconnect → web gọi lại REST lấy tin mới; không đưa nội dung chat vào exchange `orders`.
- Text ≤ 1000 ký tự; ảnh dùng `/products/images`-style upload riêng `/chat/images` (D1).

---

## 6. Wave 5 — Search, gợi ý, hoá đơn, mua lại, giỏ khách (7.11m/n/o)

### 6.1 Search — Product Service

```http
GET /products  + sort=relevance|newest|sold|price_asc|price_desc|rating (mặc định newest; relevance khi có search)
               + minPrice, maxPrice, minRating (3|4|5), onSale=true, ids=a,b (≤ 50, giữ thứ tự ids)
```

`minPrice > maxPrice` → 400. Cân nhắc index `(categoryId, price)`, `soldCount`, pg_trgm (3.11) — đo bằng `EXPLAIN ANALYZE`.

### 6.2 Gợi ý — Product Service

```http
GET /products/recommendations?tab=for_you|bestseller|sale&limit=12   (JWT tuỳ chọn)
```

- `bestseller`: `soldCount` desc; `sale`: `originalPrice > price`, sort % giảm.
- `for_you` (D5): danh mục từ recent + wishlist của user, loại sp đã xem gần nhất; khách / không đủ dữ liệu → như `bestseller`.

### 6.3 Hoá đơn, mua lại — Order Service

```http
GET  /orders/:id                   đủ dữ liệu cho trang /orders/[id]/invoice (server render, chỉ buyer / seller / ADMIN)
POST /orders/:id/buy-again         JWT buyer → { cartItemIds: uuid[], skipped: { productId, variantId?, reason }[] }
```

Số hoá đơn = `HD-<orderCode>`; ghi chú "không thay thế hoá đơn GTGT". Mua lại: thêm vào giỏ sp/variant còn bán, cắt theo tồn kho; web mở `/cart?selected=<ids>`.

### 6.4 Giỏ khách — Order Service

- Khách lưu `localStorage` `cart:v1 = { items: { productId, variantId?, quantity }[] }`, hiển thị qua `GET /products?ids=`.

```http
POST /cart/merge                   JWT { mergeId: uuid, items: { productId, variantId?, quantity }[] (≤ 50) }
     → { cart, conflicts: { productId, variantId?, requested, applied, reason: 'NOT_FOUND' | 'NOT_ENOUGH' }[] }
```

Cộng vào giỏ server, cắt theo tồn kho; cùng `mergeId` gọi lại → không cộng lần 2 (lưu `CartMerge(mergeId)`). Web xoá localStorage sau khi thành công, hiện toast / banner conflict (Gr-b).

---

## 7. P.H — Homepage mới (7.11p)

- `soldCount`: Product Service consume `order.status_changed` (`to = DELIVERED`) — bảng `SoldCountApplied(orderId @id)` chống cộng trùng; cộng theo `items[].quantity`. Huỷ / trả hàng không trừ ngược (bản đầu). Product Service thêm kết nối RabbitMQ (queue durable `product.sold-count`, bind `order.status_changed`).
- Product card (mọi danh sách): `{ id, name, price, originalPrice, stock, imageUrl, category, soldCount, ratingAvg, ratingCount, liked? }`.
- Home gọi: `GET /categories`, `GET /products?limit=18` (Sản phẩm mới), `GET /recently-viewed` (đăng nhập) hoặc `GET /products?ids=` (khách), `GET /products/recommendations?tab=`.
