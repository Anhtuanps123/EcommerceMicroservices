# Ma trận bằng chứng báo cáo MarketHub — 13/12/2026

Quy ước: ảnh Figma chứng minh thiết kế; mã nguồn chứng minh đã triển khai; kết quả trong PROGRESS chứng minh một lần kiểm thử cụ thể. Mốc đối chiếu là 13/12/2026. Chưa chạy lại toàn bộ phép đo trong lượt viết báo cáo.

| Luồng | Thiết kế Figma | Triển khai | Kiểm thử và kết luận |
|---|---|---|---|
| Đăng ký và đăng nhập | [Biểu mẫu Đăng ký](./report-assets/figma-register-card.png), node 18:2104 trong frame 18:2077; [Biểu mẫu Đăng nhập](./report-assets/figma-login-card.png), node 15:2127 trong frame 15:2100. Hình 2.1 | Auth Service, web /register và /login | PROGRESS 9.12: Newman Auth 17/17; Google production còn mở |
| Sổ địa chỉ | [Ảnh Sổ địa chỉ](./report-assets/figma-address-book.png), [Address Book — Desktop 1440](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=69-5600), Hình 2.2 | Auth Service, web /account/addresses | PROGRESS 10.1: CRUD nhiều địa chỉ, thiết lập mặc định và lưu địa chỉ giao hàng cùng đơn |
| Giỏ và checkout nhiều shop | [Cart](./report-assets/figma-cart.png) 71:7030; [Checkout](./report-assets/figma-checkout.png) 14:1475, page 01 | web cart/checkout; Order checkout use case | PROGRESS 9.12: Order 55/55; 9.13: hai shop → hai đơn COD; đã thử local |
| Đánh giá và trả hàng | [Biểu mẫu đánh giá](./report-assets/figma-review-ch6.png), node 71:8352, Hình 6.1; [Yêu cầu trả hàng](./report-assets/figma-return.png), node 71:8628, Hình 6.2 | Order Service review/return; web order detail | PROGRESS 10.6–10.7: đã kiểm thử local; ảnh Figma chỉ minh họa thiết kế |
| Wishlist và theo dõi | [Danh sách yêu thích](./report-assets/figma-wishlist.png), node 71:11502, Hình 7.1; page 01, node 71:11020 | web account/wishlist; Product/Auth API | PROGRESS 10.8, 10.19: Newman 15/15; tim giữ trạng thái khi tải lại |
| Chat buyer/seller | [Seller Chat](./report-assets/figma-seller-chat.png), 71:12603, page 02 | web chat và seller/chat; Realtime Service có chat DB | PROGRESS 10.9a–d: đã code; chưa có E2E domain |
| Tìm kiếm/lọc | Page 01 Buyer, [ảnh kết quả tìm kiếm](./report-assets/figma-search-results.png), [frame 71:13208](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=71-13208), Hình 3.1 | web search; Product Service | PROGRESS 10.11: thử lọc/sort, mobile 390; Newman 46/50 với 4 endpoint internal không public |
| Chi tiết sản phẩm và biến thể | Page 01 Buyer, [ảnh vùng chọn biến thể](./report-assets/figma-product-variants.png), node 71:7263 trong [frame 71:7254](https://www.figma.com/design/AtzitVsFhYGlEBL0l0mgm6/Untitled?node-id=71-7254), Hình 3.2 | web product detail; Product Service | PROGRESS 10.4: kiểm thử chọn biến thể, kiểm tồn và ghi biến thể trong đơn |
| Giỏ khách | page 01, node 71:12876 | web cart; Order cart/merge | PROGRESS 10.12: Newman 64/64; Chrome gộp giỏ sau login |
| Hoá đơn/in | [Thiết kế hóa đơn](./report-assets/figma-invoice.png), node 71:13851, Hình 6.3; page 01, node 71:13938 | web orders/[id]/invoice | PROGRESS 10.13: nội dung hiển thị; hộp thoại in/PDF chưa xác nhận; không phải hoá đơn GTGT |
| Thanh toán sandbox | Figma checkout cũ ghi VNPay “Sắp có” | Order Payment; web payment-result | PROGRESS 9.6: unit 46/46, Newman 76/76, MoMo tạo payUrl; VNPay key, thẻ test, IPN thật còn mở |
| Seller đơn/vận chuyển | [Seller Order](./report-assets/figma-seller-order.png), 71:6517, page 02 | web seller/orders; Order Service | PROGRESS 9.13: buyer/seller xử lý đơn và trả hàng local |
| Seller sản phẩm và voucher | [Biểu mẫu sản phẩm](./report-assets/figma-seller_product.png), node 71:8873, Hình 8.1; [Voucher cửa hàng](./report-assets/figma-seller_voucher.png), node 71:9249, Hình 8.2, page 02 | web seller/products, seller/vouchers; Product/Order Service | PROGRESS 10.2, 10.5: chức năng đã triển khai; ảnh Figma chỉ minh họa thiết kế |
| Responsive mở rộng | page 01/02 có frame 375/768; bộ màn mới chủ yếu desktop | web responsive nhiều route | PROGRESS 10.14 c–e tạm dừng; chưa nghiệm thu toàn bộ |
| Admin danh mục | page 02, node 23:3516 | web admin/categories | PROGRESS 7.7 hoàn tất; chưa thử lại trong lượt báo cáo |

## Thực nghiệm và giới hạn

### Ví dụ luồng COD hai cửa hàng

Nhật ký PROGRESS mục 9.10 ghi Buyer An đặt giỏ hai cửa hàng thành hai đơn COD 329.000₫ và 528.000₫. [Sơ đồ luồng COD](./report-assets/flows/chuong-04.svg) đối chiếu với `apps/web/src/lib/order-actions.ts`, `apps/order-service/src/order/checkout.use-case.ts` và `apps/order-service/src/order/order.service.ts`: Web → Gateway → Order → Auth (địa chỉ) → Product (giữ kho) → Order (tách seller, ghi đơn và outbox) → Product (xác nhận giữ kho) → Gateway/Web. Nhánh gửi lại cùng khóa và lỗi giữ kho được mô tả tại mục 4.3 của báo cáo Google Doc gốc.

- [Kịch bản k6](../loadtest/products.js): 50 virtual users, 30 giây, 50% list / 30% detail / 20% search qua Gateway; seed 10.000 sản phẩm.
- [PROGRESS mục 9.2](./PROGRESS.md): không cache khoảng 770 req/s, p95 105 ms; có cache khoảng 1.550 req/s, p95 51–63 ms; lỗi HTTP 0% trong lượt thử. Log k6 gốc không được lưu trong repo. Số liệu chưa độc lập tái lập.
- Phép đo ngắn trên máy phát triển không chứng minh hiệu năng production hoặc khả năng mở rộng khi tăng instance.
- Product 26/30 (các đợt sau 46/50, 92/97) gồm bốn endpoint /internal cố ý không public qua Gateway; không tính chúng là lỗi nghiệp vụ.
- Smoke Azure HTTPS được ghi trong PROGRESS; E2E buyer–seller trên domain, Google/SMTP production, IPN thật và hộp thoại in chưa có chứng cứ hoàn thành.

## Nguồn hình

Ảnh PNG ban đầu trong report-assets được export trực tiếp qua Figma UI MCP ngày 13/12/2026, scale 0,35. Sáu ảnh bổ sung cho Chương 6–8 được export từ cùng file “Untitled” ngày 15/12/2026, scale 0,75. Node ID ở bảng trên. Chúng là minh họa thiết kế.


## Nguồn sơ đồ theo chương

| Hình | Nguồn kiểm tra |
|---|---|
| [1.1 – Tổng thể](./report-assets/flows/tong-the.svg) | `infrastructure/docker-compose.yml`, `infrastructure/docker-compose.prod.yml`, `infrastructure/Caddyfile`, `apps/api-gateway/src/main.ts` và các bộ định tuyến của cổng API |
| [1.2 – ERD và danh mục bảng](./report-assets/database-erd.html) | `infrastructure/postgres-init.sql` và Prisma schema, SQL migration của Auth, Product, Order, Realtime |
| [Mục 2.1 – Luồng đăng nhập](./report-assets/flows/chuong-02-dang-nhap.svg) | `apps/auth-service/src/auth/auth.service.ts`, `apps/api-gateway/src/auth/auth.controller.ts`, `apps/web/src/lib/auth-actions.ts` |
| [Mục 2.2 – Luồng lưu địa chỉ](./report-assets/flows/chuong-02-luu-dia-chi.svg) | `apps/auth-service/src/auth/auth.controller.ts`, `apps/auth-service/src/auth/address.service.ts`, `apps/web/src/app/account/addresses/address-book.tsx` |
| [3.3 – Tra cứu](./report-assets/flows/chuong-03.svg) | `apps/product-service/src/product/product.service.ts` |
| [4.3 – Giỏ và COD](./report-assets/flows/chuong-04.svg) | `apps/order-service/src/cart/cart.controller.ts`, `apps/order-service/src/order/checkout.use-case.ts` |
| [5.2 – Trạng thái đơn](./report-assets/flows/chuong-05.svg) | `apps/order-service/src/order/order.service.ts`, `apps/realtime-service/src/realtime/realtime.gateway.ts` |
| [6.4 – Sau mua](./report-assets/flows/chuong-06.svg) | `apps/order-service/src/review`, `apps/order-service/src/return`, chức năng đặt lại trong Order |
| [7.3 – Tương tác](./report-assets/flows/chuong-07.svg) | `apps/product-service/src/wishlist`, `apps/product-service/src/product/product.service.ts`, `apps/realtime-service/src/chat` |
| [8.3 – Cửa hàng](./report-assets/flows/chuong-08.svg) | `apps/product-service/src/product/product.controller.ts`, `apps/order-service/src/voucher` |
| [9.1 – Quản trị](./report-assets/flows/chuong-09.svg) | `apps/product-service/src/category`, `apps/auth-service/src/auth/auth.service.ts` |
