# Phân tích luồng Shopee bằng REA (tham khảo UX/API)

> Mục đích: học luồng nghiệp vụ + cách chia API của Shopee để so với project, **không** sao chép / scrape.
> Trạng thái: xong 2026-11-02 (luồng 2 tự động qua CDP `:9222`; luồng 1, 3, 4, 5 từ HAR người dùng tự ghi). Task: 7.0b trong `docs/PROGRESS.md`.

## Phạm vi

- Chỉ quan sát **web shopee.vn** trên trình duyệt, tài khoản cá nhân (tự đăng nhập, không đưa mật khẩu cho agent).
- Không: decompile APK, Frida hook, vượt SSL pinning / anti-bot, gọi API hàng loạt, thanh toán thật (dừng ở bước xem lại đơn).

## Tool REA

| Mục tiêu | Tool |
|---|---|
| Ghi kịch bản thao tác | `capture_browser_scenario`, `observe_web_session` |
| Thứ tự gọi API, request/response | `inspect_web_network_capture` |
| Cấu trúc frontend: route, module gọi API | `analyze_web_bundle`, `trace_web_module_imports` |
| So 2 kịch bản (giỏ 1 shop vs nhiều shop) | `compare_web_captures` |

Agent dùng skill `reverse-engineer-anything` khi chạy.

## Luồng cần phân tích (map sang project)

| # | Luồng Shopee | So với project | Kết quả |
|---|---|---|---|
| 1 | Giỏ nhiều shop → checkout (ưu tiên) | `POST /orders` tách 1 Order / seller | ✅ |
| 2 | Search + danh sách (lọc, sort, phân trang) | `GET /products?page&limit&search&categoryId` | ✅ |
| 3 | Chi tiết sản phẩm + tồn kho / biến thể | `GET /products/:id`, stock | ✅ |
| 4 | Giỏ hàng (thêm, đổi số lượng, xoá) | Cart API | ✅ |
| 5 | Trạng thái đơn + thông báo | Order status + Realtime `order.*` | ✅ |

## Cách làm mỗi luồng

1. Người dùng mở shopee.vn, đăng nhập.
2. Agent ghi network cho kịch bản → lọc request API (bỏ ảnh / tracking).
3. Ghi lại: sơ đồ luồng `A → B → C`, danh sách endpoint (method, path, mục đích), điểm khác với project.
4. Rút ra việc nên áp dụng → thêm task vào `PROGRESS.md` nếu cần.

## Ghi chép kết quả

⚠️ 2026-11-02: tự động mở `/product/{shopid}/{itemid}` qua CDP → Shopee chặn anti-bot (`/verify/traffic/error`, "Page Unavailable"). Theo phạm vi không vượt anti-bot → **dừng tự động hoá**, luồng 1, 3, 4, 5 chuyển sang cách người dùng tự thao tác trên Chrome thường (không bật debug port) và lưu HAR (DevTools → Network → Save all as HAR) vào `captures/` (gitignore), agent đọc bằng `inspect_web_network_capture`.

HAR Chrome có `pageTimings.onLoad = null` → `inspect_web_network_capture` báo sai schema; agent đọc HAR trực tiếp bằng script Python (JSON). HAR chứa cookie + dữ liệu cá nhân (địa chỉ, tọa độ) → không chép vào docs.

Ghi chú cách chạy: trang search tải ~600 request (phần lớn ảnh/tracking) → đặt `max_network_transactions` ≥ 3000, mở thẳng URL search; chưa lấy body (body bị giới hạn tổng 1MB, ảnh chiếm hết).

### Luồng 2 – Search (2026-11-02)

```text
/search?keyword=X (SSR khung trang)
→ song song: search_items (kết quả) + search_user (shop liên quan) + curated_search + search_suggestion/prefills
→ sau đó: search_filter_config (bộ lọc sidebar theo keyword)
→ đổi sort/trang: gọi lại toàn bộ cụm trên với by/newest mới
```

| Endpoint | Tham số chính | Mục đích |
|---|---|---|
| `GET /api/v4/search/search_items` | `keyword`, `by` (đã thấy `relevancy`, `sales`), `order`, `limit=60`, `newest` (offset) | Danh sách sản phẩm |
| `GET /api/v4/search/search_filter_config` | `keyword` | Bộ lọc động (nơi giao, danh mục, vận chuyển...) |
| `GET /api/v4/search/search_user` | `keyword`, `limit=1` | Shop khớp keyword (khối "Shops related to") |
| `GET /api/v4/search/curated_search`, `search_suggestion`, `search_prefills` | `keyword` | Gợi ý / banner theo keyword |
| `POST /api/v4/cart/mini`, `POST /api/v4/web/subcart` | – | Badge giỏ ở header (gọi ở mọi trang) |

URL trang: `?page=1` (0-based) → API `newest = page × 60`.

So với project:
- Giống: 1 API list có `search` + phân trang + lọc `categoryId`.
- Khác: Shopee phân trang offset (`newest`), có **sort** (`by` + `order`); project chỉ sort mới nhất → nên thêm `sort=newest|price_asc|price_desc` vào `GET /products` (sales chưa có dữ liệu bán).
- Bộ lọc động theo keyword và tìm shop: ngoài phạm vi, bỏ qua.
- Header gọi API giỏ nhẹ (`cart/mini`) mọi trang → frontend chỉ cần số lượng giỏ, không cần cả giỏ (cân nhắc dùng `GET /cart` hoặc cache phía client).

### Luồng 3 – Chi tiết sản phẩm (2026-11-02, HAR người dùng tự ghi)

```text
/{slug}-i.{shopid}.{itemid}
→ (mở link lạ lần đầu: anti_fraud/captcha/* → người dùng giải captcha → anti_crawler/verify_signature)
→ GET pdp/get_pc?shop_id&item_id  (1 API "BFF" trả gần hết trang)
→ song song: get_ratings (6 đánh giá đầu), hot_sales/get_item_cards (sp bán chạy của shop), seo/pdp/relatedlink, webchat (chat với shop)
→ chọn phân loại / đổi số lượng: POST pdp/cart_panel/select_variation_pc → giá + stock + max_quantity của biến thể
```

| Endpoint | Input | Output chính |
|---|---|---|
| `GET /api/v4/pdp/get_pc` | `shop_id`, `item_id`, `display_model_id` | `item` (title, categories 3 cấp, mô tả), `product_images` (ảnh + `first_tier_variations`), `models[]` (biến thể: `model_id`, `name`, `price`, `stock`, `tier_index`), `product_price` (`price`, `price_before_discount`, `discount`), `shop_detailed` (tên shop, rating, follower, response_rate), `product_review` (rating, `historical_sold`), `product_shipping` |
| `POST /api/v4/pdp/cart_panel/select_variation_pc` | `{ item_id, shop_id, quantity, selected_tiers: {"0": idx} }` | `product_price`, `stock`, `max_quantity` của biến thể đang chọn |
| `GET /api/v2/item/get_ratings` | `itemid`, `shopid`, `limit=6`, `offset` | Đánh giá (phân trang riêng) |
| `GET /api/v4/pdp/hot_sales/get_item_cards` | `shop_id`, `item_id`, `limit=8` | Sp khác của shop |

- Giá là số nguyên **× 100000** (`7174000000` = 71.740đ), không dùng số thực.
- Sp định danh bằng cặp `(shop_id, item_id)`; biến thể (`model_id`) mới là đơn vị có giá + tồn kho riêng.

So với project:
- Giống: 1 API detail `GET /products/:id` trả sp kèm category.
- Khác lớn: Shopee có **biến thể** (model, 1–2 tầng phân loại), giá/stock theo biến thể; project 1 sp = 1 giá + 1 stock → **làm sau** (cần bảng biến thể, Cart/Order lưu thêm `variantId`).
- Detail trả kèm **thông tin shop** (tên, rating) trong cùng response → frontend project gọi thêm `GET /auth/users/:id` để lấy tên shop (đã có 1.16), chấp nhận được.
- Đánh giá, sp cùng shop tách API riêng, tải sau → project: sp cùng shop dùng `GET /products?sellerId=` (đã có); đánh giá chưa có (ngoài phạm vi).
- Giá dạng số nguyên tránh lỗi làm tròn; project dùng `Decimal(12,2)` trả string → cũng an toàn.

### Luồng 4 – Giỏ hàng (2026-11-02, HAR)

```text
Trang sp → POST cart/add_to_cart {shopid, itemid, modelid, quantity} → POST cart/mini (cập nhật badge)
→ /cart: POST cart/get (giỏ nhóm theo shop = cart_blocks, phân trang item_limit 20)
→ tăng/giảm/xoá/chọn: POST cart/update {action_type, updated_shop_order_ids[...]} → trả lại tổng tiền, voucher theo phần đang chọn
```

| Endpoint | Input chính | Ghi chú |
|---|---|---|
| `POST /api/v4/cart/add_to_cart` | `shopid`, `itemid`, `modelid`, `quantity` | Trả `cart_item` (giá snapshot) |
| `POST /api/v4/cart/get` | `version_list`, `pre_selected_item_list` | Giỏ nhóm theo shop (`cart_blocks[].shops/items`), kèm voucher shop, bundle deal |
| `POST /api/v4/cart/update` | `action_type` (0 = tải/chọn, 1 = đổi số lượng, 2 = xoá), item gửi kèm `quantity` + `old_quantity` | 1 endpoint cho mọi thao tác, trả lại bảng tính tiền |
| `POST /api/v4/cart/mini` | – | Header: số item + vài item gần nhất |

So với project:
- Giống: giỏ server-side theo user, cộng dồn khi thêm, đổi số lượng, xoá; frontend hiển thị nhóm theo shop (project nhóm ở client theo `product.sellerId`).
- Khác: Shopee dùng 1 endpoint `update` + `action_type`; project REST tách `PATCH/DELETE /cart/items/:productId` → giữ REST, rõ hơn.
- Shopee có **chọn item để mua** (checkbox), tổng tiền tính theo item chọn; project checkout cả giỏ → cân nhắc thêm `productIds` tuỳ chọn cho `POST /orders` (đề xuất, chưa làm).
- Voucher: **làm sau**; bundle deal, coin: bỏ qua.

### Luồng 1 – Giỏ nhiều shop → checkout (2026-11-02, HAR)

```text
/cart chọn item của 3 shop → bấm "Mua hàng"
→ POST cart/checkout (kiểm tra item/shop lỗi: problematic_items/shops)
→ /checkout: POST checkout/get + checkout/get_quick (shoporders[] mỗi shop 1 khối: items, shipping_fee, order_total) + địa chỉ
→ "Đặt hàng": POST checkout/place_order → { checkoutid, orderids[3] }
→ mpp/get_payment_redirection (COD → không chuyển trang) → /user/purchase/list/?type=7 (Chờ thanh toán)
```

| Endpoint | Ghi chú |
|---|---|
| `POST /api/v4/cart/checkout` | Validate trước khi sang trang checkout (hết hàng, đổi giá) |
| `POST /api/v4/checkout/get`, `get_quick` | Bảng tính đơn: `shoporders[]` (1 / shop), `shipping_orders`, phí ship, tổng |
| `POST /api/v4/checkout/place_order` | Gửi lại `checkout_price_data` (client gửi tổng tiền đã thấy để server đối chiếu), trả **1 `checkoutid` + nhiều `orderids`** |
| `POST /api/v4/mpp/get_payment_redirection` | Theo `checkout_id`: chuyển sang cổng thanh toán nếu cần |

So với project:
- **Giống thiết kế cốt lõi**: 1 lần đặt → tách 1 đơn / shop (`POST /orders` trả mảng Order theo seller) ✅.
- Khác: Shopee có thực thể **checkout** gom các đơn của 1 lần đặt (thanh toán 1 lần cho nhiều đơn); project không có → **làm sau** cùng thanh toán online (cần `checkoutId` chung).
- Shopee kiểm tra giỏ (`cart/checkout`) + xem trước tổng tiền trước khi đặt; project đặt thẳng từ giỏ, lỗi stock trả 409 → frontend hiển thị tổng từ `GET /cart` là đủ.
- Phí ship, địa chỉ, phương thức thanh toán: **làm sau** (project chưa có địa chỉ giao hàng).

### Luồng 5 – Trạng thái đơn + thông báo (2026-11-02, HAR)

```text
Sau đặt hàng → /user/purchase/list/?type=N (tab theo trạng thái)
→ GET order/get_order_list?list_type&offset&limit=5  + order/get_checkout_list (đơn chưa thanh toán gom theo checkout)
→ GET order/get_order_and_checkout_count (badge số đơn mỗi tab)
→ chi tiết: GET order/get_checkout_detail?checkout_id (trạng thái, đơn theo shop, phương thức thanh toán, nút hành động)
Thông báo: GET notification/get_notifications, order/get_notification (polling, không thấy WebSocket trong HAR)
```

- Trạng thái trả dạng **label key** (`label_pending_payment`, `label_to_pay`) → client dịch; kèm `primary_buttons/secondary_buttons` (server quyết định nút hiển thị: huỷ, liên hệ...).
- Tab đơn mua = lọc theo trạng thái (`list_type`), phân trang offset.

So với project:
- Giống: `GET /orders?status&page&limit` (tab theo status) + `GET /orders/:id`.
- Khác: Shopee có API đếm số đơn mỗi trạng thái → project có thể thêm `GET /orders/count` (đề xuất, nhỏ) hoặc gọi `GET /orders?status=X&limit=1` lấy `total`.
- Nút hành động theo trạng thái: project để frontend tự suy từ `status` + role (luật chuyển trạng thái đã cố định), không cần server trả nút.
- Thông báo: Shopee web dùng polling; project dùng Socket.IO realtime (`order.*`) → tốt hơn cho demo, giữ nguyên.

## Tổng kết & đề xuất

| Đề xuất | Mức | Ghi chú |
|---|---|---|
| `GET /products?sort=newest\|price_asc\|price_desc` | Nên làm | Luồng 2 |
| `POST /orders` nhận `productIds` tuỳ chọn (mua 1 phần giỏ) | Tuỳ chọn | Luồng 4 |
| `GET /orders/count` (badge tab đơn) | Tuỳ chọn | Luồng 5 |
| Biến thể sp, voucher, địa chỉ + phí ship, thanh toán online (`checkoutId`) | Làm sau | Sau khi xong các phần chính |
