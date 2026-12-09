# Các vấn đề thiết kế hệ thống

> Rà soát tĩnh ngày 2026-11-29 theo `architecture-patterns`. Tên file giữ theo yêu cầu; nội dung là lỗi và rủi ro **kiến trúc service**, không phải lỗi UI design system. Chưa kiểm thử bằng cách dừng tiến trình hoặc RabbitMQ giữa giao dịch.

## Trạng thái triển khai (cập nhật 2026-11-30, task 9.23)

| Mục | Trạng thái | Nghiệm thu trên compose |
| --- | --- | --- |
| A. Checkout attempt + reservation | ✅ code | `CheckoutAttempt` (order_db), `StockReservation` HELD/CONFIRMED/RELEASED (product_db), worker Product 60s hỏi `POST /internal/checkout-attempts/:id/reconcile`. Giả lập Order chết sau reserve / commit chưa confirm / không có attempt (404) → RELEASED / CONFIRMED / RELEASED, hoàn kho đúng 1 lần. Product treo lúc reserve → Order trả 503 sau ~5s, release-reservation hoàn ngay (release đến trước reserve → ghi RELEASED chặn reserve muộn) |
| B. Idempotency checkout | ✅ | Header `Idempotency-Key` (web → Gateway → Order). 2 request đồng thời cùng key: 1 tạo đơn, 1 nhận 409 "still processing"; retry trả cùng order id, stock trừ 1 lần; khác payload 409; key sai 400 |
| C. Outbox | ✅ | `OutboxEvent` ghi cùng transaction, worker 2s, backoff. Tắt RabbitMQ + restart Order → event phát sau khi RabbitMQ bật lại. Publish timeout 5s + backoff, worker 60s xoá bản ghi đã gửi > 7 ngày và log `pending/failing/oldestAge` (9.24). **Còn:** Realtime vẫn `noAck` + queue exclusive (thông báo tạm thời, web refetch khi reconnect) |
| D. Deadline + 401/503 | ✅ | Timeout Gateway upstream 10s, Gateway/Realtime/Order → Auth 3s, Order → Product 5s. Auth treo → 503 sau ~3s, Auth chết → 503, token sai 401. `callService` (@ecommerce/shared): retry 1 lần khi lỗi kết nối / 5xx cho đọc + thao tác idempotent (không retry reserve, không retry khi timeout), log `dependency=`; Realtime trả "Service unavailable" khi Auth lỗi, web kết nối lại sau 5s (9.25). **Còn:** metrics/dashboard |
| E. Worker tự duyệt trả hàng | ✅ | Worker 60s, batch 100, status + history + outbox 1 transaction; GET không ghi. 2 instance Order chạy cùng lúc → 1 history, 1 event |
| F. Tách use case/port | ✅ | `CheckoutUseCase` thuần TypeScript + port address/attempt/cart/inventory/orders; `OrderService` giữ các adapter HTTP/Prisma/Outbox. Test use case bằng adapter giả, Order unit 31/31, Postman Order 55 request qua Gateway exit 0 (9.23) |

## Đang làm đúng

- Auth, Product và Order sở hữu database riêng; Order chỉ lưu ID tham chiếu tới service khác, không tạo foreign key chéo database.
- Product trừ tồn kho của nhiều item trong một transaction; Order lưu snapshot giá, sản phẩm và địa chỉ để lịch sử không đổi theo dữ liệu hiện tại.
- Gateway là điểm vào của web; RabbitMQ tách Order và Realtime.

## Cần sửa theo ưu tiên

### P0 — Checkout có thể giữ kho mà không có đơn

**Hiện trạng:** `OrderService.create` gọi Product `/internal/products/reserve` trước khi ghi Order DB. Nếu tiến trình chết sau khi reserve hoặc lỗi hoàn kho trong `catch`, lượng tồn bị trừ nhưng không có bản ghi bền vững để tự khôi phục. `release` có `operationId` chống cộng hai lần, song `reserve` chưa có reservation ID/trạng thái bền vững.

**Tác động:** tồn kho ảo giảm, người mua khác không đặt được; cần dò log và sửa thủ công.

**Hướng sửa:** Order tạo checkout attempt với idempotency key trước; Product lưu reservation có ID, trạng thái và hạn dùng; commit/confirm sau khi Order DB thành công; worker đối soát tự release reservation hết hạn. Thiết kế retry và kiểm thử kill process ở từng điểm chuyển trạng thái.

**Code:** `apps/order-service/src/order/order.service.ts` (`create`), `apps/order-service/src/product/product.client.ts`, `apps/product-service/src/product/product.service.ts` (`reserve`, `release`).

### P0 — Sự kiện Order/Return có thể mất sau khi DB đã commit

**Hiện trạng:** `EventsService.publish` không chờ kết quả và chỉ ghi log nếu lỗi. Order/Return gọi publish sau transaction. RabbitMQ ngắt hoặc tiến trình restart có thể làm mất thông báo dù trạng thái DB đã đổi. Realtime dùng queue exclusive và `noAck`, nên thông báo khi không có subscriber hoặc khi consumer chết cũng không được phát lại.

**Tác động:** UI không nhận realtime; dữ liệu truy vấn từ API vẫn là nguồn đúng, nhưng các consumer tương lai có thể thiếu sự kiện nghiệp vụ.

**Hướng sửa:** ghi outbox row cùng transaction nghiệp vụ; worker phát lại với publisher confirm và retry; consumer idempotent. Với realtime chỉ là tín hiệu tạm thời, web reconnect phải refetch API; nếu cần hộp thư thông báo bền vững, thêm notification store riêng.

**Code:** `apps/order-service/src/events/events.service.ts`, `apps/order-service/src/order/order.service.ts`, `apps/order-service/src/return/return.service.ts`, `apps/realtime-service/src/realtime/order-events.consumer.ts`.

### P1 — Tác vụ tự duyệt trả hàng chỉ chạy khi có request

**Hiện trạng:** `autoApprove` quét toàn bộ return quá hạn mỗi lần list/detail/update, không giới hạn batch. Update trạng thái và ghi history là hai thao tác riêng; nếu thao tác thứ hai lỗi, lịch sử không khớp trạng thái.

**Hướng sửa:** worker định kỳ với batch giới hạn, transaction cho status + history + outbox, khóa/chọn bản ghi an toàn khi có nhiều worker.

**Code:** `apps/order-service/src/return/return.service.ts` (`autoApprove`). Task liên quan: `9.13a` trong `PROGRESS.md`.

### P1 — Các lời gọi giữa service thiếu timeout và chính sách retry

**Hiện trạng:** checkout gọi Auth và Product, Gateway gọi Auth để kiểm token; các `fetch` này chưa đặt deadline. Service đích treo có thể giữ request kéo dài. `ProxyService.verify` còn bắt mọi lỗi và trả 401, kể cả lỗi Auth tạm thời.

**Hướng sửa:** đặt timeout theo từng endpoint qua `AbortSignal.timeout`, phân biệt 401 với 503; retry có giới hạn chỉ cho thao tác đọc hoặc thao tác ghi đã có idempotency key. Theo dõi độ trễ và lỗi cho từng dependency.

**Code:** `apps/order-service/src/order/order.service.ts` (`create`), `apps/order-service/src/product/product.client.ts`, `apps/api-gateway/src/proxy/proxy.service.ts` (`forward`, `verify`).

### P1 — Mua ngay thiếu idempotency key

**Hiện trạng:** đường buy-now không xóa cart item nên hai request đồng thời có thể tạo hai đơn và trừ kho hai lần.

**Hướng sửa:** client gửi idempotency key cho mỗi ý định checkout; Order lưu key + kết quả với unique constraint; request lặp trả lại cùng kết quả. Kết hợp với reservation ở P0.

**Code:** `apps/order-service/src/order/order.service.ts` (`create`). Task liên quan: `9.13e`.

### P2 — Use case gắn trực tiếp với hạ tầng

**Hiện trạng:** `OrderService` cùng lúc xử lý quy tắc checkout, Prisma transaction, HTTP đến Auth/Product và publish sự kiện. Các module đã tách theo tính năng nhưng chưa có port rõ ràng để chạy use case bằng in-memory adapter.

**Hướng sửa:** khi thêm thanh toán, tách orchestration thành use case và các interface `OrderRepository`, `InventoryPort`, `AddressPort`, `EventPublisher`. Giữ Nest controller/Prisma/HTTP/RabbitMQ ở adapter. Chuyển dần theo use case, không cần viết lại toàn service.

**Code:** `apps/order-service/src/order/order.service.ts`.

## Thứ tự triển khai đề xuất

1. Idempotency cho checkout và reservation có đối soát (P0 + buy-now P1).
2. Transactional outbox cho Order/Return; định nghĩa rõ realtime là thông báo tạm thời.
3. Timeout, phân loại lỗi 401/503 và telemetry dependency.
4. Worker tự duyệt trả hàng có transaction.
5. Tách use case/port trước khi thêm VNPay, MoMo.

Sơ đồ hiện trạng: [SERVICE_FLOW.html](./SERVICE_FLOW.html).

## Kế hoạch triển khai

Các mục dưới đây là backlog gốc; trạng thái thực tế xem bảng **Trạng thái triển khai** ở đầu file. Ưu tiên theo mức rủi ro và phụ thuộc kỹ thuật; mỗi mục chỉ hoàn tất khi đạt tiêu chí nghiệm thu. Các thay đổi schema cần migration tương thích dữ liệu đang có.

### A. Checkout attempt và reservation bền vững — P0

**Mục đích:** không để tồn kho bị giữ vĩnh viễn khi Order chết sau bước reserve.

**Việc làm:**

1. Order tạo `CheckoutAttempt` trước lời gọi Product, gồm `attemptId`, buyer, request fingerprint, trạng thái và kết quả đơn nếu đã tạo. Định nghĩa rõ khi nào attempt được thử lại hoặc hết hạn.
2. Product nhận `reservationId` ổn định, lưu các item đã trừ, trạng thái và `expiresAt` trong cùng transaction trừ kho. Retry cùng ID trả cùng reservation; cùng ID nhưng payload khác trả lỗi.
3. Sau khi Order transaction thành công, Order xác nhận reservation; nếu tạo đơn thất bại, release theo cùng ID. Worker Product xử lý reservation quá hạn theo batch và hoàn kho đúng một lần. Cần trạng thái trung gian an toàn để worker không release một đơn đã commit; đối soát với Order trước khi hoàn khi trạng thái chưa rõ.
4. Ghi log/correlation ID cho attempt, reservation, order và lần đối soát; có cách truy vấn các bản ghi kẹt.

**Nghiệm thu:** kill/restart Order ở trước reserve, sau reserve, sau Order commit và trước confirm; cuối cùng mỗi attempt hoặc có đơn và stock đã trừ đúng, hoặc không có đơn và stock được hoàn đúng một lần. Retry đồng thời không trừ kho hai lần. Kiểm thử sản phẩm có và không có biến thể.

**Phạm vi:** Order/Product service, schema/migration của từng DB, worker và API nội bộ. **Phụ thuộc:** thiết kế trạng thái/timeout và test lỗi giữa service.

### B. Idempotency cho checkout giỏ hàng và Mua ngay — P0

**Mục đích:** cùng một ý định mua chỉ tạo một kết quả dù client bấm/gửi lại.

**Việc làm:** Web tạo key cho một ý định checkout và giữ key khi retry; Order lưu key theo buyer với unique constraint và request fingerprint. Request cùng key/payload trả lại kết quả đã lưu; cùng key/payload khác trả `409`; request đang chạy trả trạng thái có thể retry. Dùng cùng key làm đầu mối của `CheckoutAttempt` và reservation ở A. Xác định thời gian giữ key và cách hiển thị lỗi retry trên Web.

**Nghiệm thu:** hai request đồng thời cùng key ở cả cart và buy-now chỉ tạo một bộ đơn, trừ stock/voucher một lần; retry sau timeout hoặc mất response trả cùng order IDs. Key khác vẫn tạo giao dịch riêng nếu còn hàng. Test cả lỗi sau reserve.

**Liên kết:** `PROGRESS.md` **9.13e** đã ghi buy-now trùng; mở rộng mục này cho mọi kiểu checkout, không tạo một task độc lập trùng nội dung.

### C. Transactional outbox và consumer an toàn — P0

**Mục đích:** trạng thái Order/Return đã commit thì sự kiện tương ứng vẫn có thể được phát sau khi service hoặc RabbitMQ khởi động lại.

**Việc làm:** ghi `OutboxEvent` cùng transaction tạo/cập nhật Order/Return; worker lấy theo batch, publish với publisher confirm rồi mới đánh dấu đã gửi; retry có backoff, theo dõi bản ghi lỗi và dọn dữ liệu cũ. Event có ID/schema version; consumer xử lý lặp an toàn. Phân biệt event nghiệp vụ bền vững với thông báo Socket.IO tạm thời: Web refetch API khi reconnect; nếu cần lưu thông báo chưa đọc thì thiết kế notification store riêng.

**Nghiệm thu:** tắt RabbitMQ lúc commit, restart Order, bật RabbitMQ lại: event được phát; retry publish không gây tác dụng phụ lặp. Test Order created/status và Return created/status. Có chỉ số outbox pending/failed/oldest age.

**Liên kết:** `PROGRESS.md` **4.10** là task outbox hiện có; cập nhật phạm vi/ưu tiên task đó khi bắt đầu làm, không tạo task tương đương mới.

### D. Deadline, retry và mã lỗi giữa các service — P1

**Mục đích:** request không treo vô hạn và client nhận lỗi đúng nguyên nhân.

**Việc làm:** đặt timeout theo từng dependency cho Gateway → Auth, Gateway → upstream, Order → Auth/Product và Realtime → Auth; hủy request khi hết hạn. Phân biệt token sai/thu hồi (`401`) với Auth không sẵn sàng (`503`) trong Gateway. Chỉ retry có giới hạn cho GET hoặc POST đã có idempotency key; không retry reserve/checkout mù. Ghi dependency, thời gian, timeout, status và correlation ID vào telemetry.

**Nghiệm thu:** giả lập từng service chậm/không kết nối; request kết thúc trong deadline, trả `503` cho dependency lỗi và `401` cho token không hợp lệ. Retry không tạo thêm đơn hoặc trừ kho lần hai.

### E. Worker tự duyệt trả hàng — P1

**Mục đích:** yêu cầu quá 48 giờ được xử lý dù không ai mở trang, không mất lịch sử.

**Việc làm:** thay quét lười trong request bằng worker định kỳ theo batch có giới hạn; dùng cập nhật trạng thái có điều kiện và transaction ghi `ReturnHistory` + outbox. Thiết kế an toàn khi nhiều instance cùng chạy, có retry và chỉ số số yêu cầu quá hạn. Đường GET chỉ đọc, không kích hoạt thay đổi trạng thái.

**Nghiệm thu:** request quá hạn tự chuyển đúng một lần; hai worker chạy cùng lúc chỉ tạo một history/event; lỗi giữa các bước rollback toàn bộ rồi worker retry. List/detail không tự ghi dữ liệu.

**Liên kết:** `PROGRESS.md` **9.13a** đã ghi lỗi transaction và batch; mở rộng mục đó bằng worker định kỳ khi triển khai.

### F. Tách checkout use case và adapter — P2

**Mục đích:** giảm phụ thuộc hạ tầng trong logic đặt hàng, tạo chỗ mở rộng cho thanh toán.

**Việc làm:** trích quy tắc checkout/orchestration ra use case; định nghĩa các port nhỏ cho lưu đơn, tồn kho, địa chỉ và phát sự kiện. Prisma, HTTP, RabbitMQ nằm ở adapter; chuyển dần từ `OrderService.create` và giữ nguyên API/behavior. Không tách cả service trong một lần thay đổi.

**Nghiệm thu:** kiểm thử use case bằng adapter giả cho thành công, hết hàng, lỗi sau reserve và retry; integration test xác nhận adapter thật giữ nguyên kết quả API. Không đưa Prisma/HTTP vào module use case.

## Thứ tự thực hiện và mốc kiểm tra

| Mốc | Nội dung | Điều kiện chuyển tiếp |
| --- | --- | --- |
| 1 | Chốt contract attempt/reservation và idempotency (A + B), migration và test lỗi | Checkout retry/kill-process không giữ kho, không tạo đơn lặp |
| 2 | Outbox Order/Return (C; task 4.10) | Restart RabbitMQ/Order không làm mất event đã commit |
| 3 | Deadline + mã lỗi (D) | Lỗi dependency trả có thời hạn và đúng mã |
| 4 | Worker trả hàng (E; task 9.13a) | Quá hạn tự duyệt đúng một lần, history/event khớp |
| 5 | Tách checkout use case (F) | API hiện tại và test tích hợp không đổi hành vi |

Khi bắt đầu từng mốc, cập nhật task tương ứng trong `docs/PROGRESS.md` sang 🔄; chỉ đánh dấu ✅ sau khi đạt tiêu chí nghiệm thu và ghi nhật ký kiểm thử.
