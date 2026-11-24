# Kiểm thử luồng người bán → người mua

Ngày kiểm thử: 2026-11-23  
Môi trường: Docker local, Web `http://localhost:3005`, Gateway `http://localhost:3000`

## Dữ liệu kiểm thử

- Người bán: `seller-flow-1795410239504@test.local` — `Seller Flow Test`
- Người mua: `buyer-flow-1795410239504@test.local` — `Buyer Flow Test`
- Sản phẩm: `Sản phẩm E2E người bán 1795410239504`
- Product ID: `4da78200-340a-409c-ae95-24823641886b`
- Giá: `125.000 ₫`; tồn ban đầu: `5`
- Order ID: `ebc3ff35-2f49-4629-b4ba-01e0d206ac48`
- Mã hiển thị: `#EBC3FF`
- Địa chỉ và số điện thoại đều là dữ liệu giả phục vụ test.

Hai tài khoản được tạo qua API để chuẩn bị dữ liệu. Các bước tạo sản phẩm, xem sản phẩm, mua ngay, thêm địa chỉ, đặt hàng và xử lý đơn được thực hiện trên Web. Quyền SELLER được đổi qua API; trên Web đã xác nhận có nút `Trở thành người bán` và sau khi đăng nhập lại giao diện hiển thị đúng vai trò.

## Luồng đã chạy

1. Tạo tài khoản BUYER dành cho người bán.
2. Chuyển tài khoản sang SELLER và đăng nhập lại để nhận JWT mới.
3. Vào `Kênh người bán → Thêm sản phẩm`.
4. Nhập tên, mô tả, giá `125000`, tồn kho `5`, để danh mục `Chưa phân loại` và lưu.
5. Trang `Sản phẩm của tôi` hiển thị đúng 1 sản phẩm, giá, tồn kho và trạng thái `Đang bán`.
6. Đăng nhập tài khoản BUYER, mở trang chi tiết sản phẩm.
7. Chọn `Mua ngay`; hệ thống thêm sản phẩm vào giỏ rồi mở `/cart`.
8. Sang checkout. Tài khoản chưa có địa chỉ nên nút đặt hàng bị khóa và có hướng dẫn thêm địa chỉ.
9. Thêm địa chỉ giả, đặt làm mặc định rồi xác nhận đặt hàng.
10. Trang thành công tạo 1 đơn ở trạng thái `Chờ xác nhận`; giỏ được làm rỗng.
11. Phía BUYER xem được người bán, sản phẩm, tổng tiền, người nhận, số điện thoại, địa chỉ và nút hủy khi đơn còn PENDING.
12. Đăng nhập lại SELLER; đơn mới xuất hiện trong `Kênh người bán → Đơn hàng` với đúng người mua và tổng tiền.
13. SELLER chuyển trạng thái lần lượt `Chờ xác nhận → Đã xác nhận → Đang giao → Đã giao`.
14. Kiểm tra API sau cùng: Order là `DELIVERED`, tổng `125000`; tồn kho sản phẩm giảm đúng `5 → 4`.
15. Kiểm tra log Gateway/Auth/Product/Order/Realtime/Web trong khoảng chạy: không có lỗi 500 hoặc exception chưa xử lý.

## Những phần đang hoạt động tốt

- Phân quyền BUYER/SELLER và route bảo vệ đúng.
- Tạo sản phẩm, xem shop, giỏ hàng và checkout hoạt động xuyên suốt.
- Checkout bắt buộc có địa chỉ; địa chỉ mặc định được chọn tự động.
- Order lưu snapshot tên, số điện thoại và địa chỉ giao hàng.
- Đơn xuất hiện đúng cho seller sở hữu sản phẩm.
- Chuỗi trạng thái đơn và tồn kho hoạt động đúng trong happy path.
- Giao diện disable nút trong lúc gửi request, tránh click lặp thông thường.

## Thiếu sót và đề xuất

### P1 — nên có trước khi dùng như một sàn thật

1. **Chưa có hồ sơ shop/onboarding người bán.** Một BUYER có thể trở thành SELLER bằng một thao tác, chưa có tên shop riêng, mô tả shop, logo, địa chỉ lấy hàng, thông tin liên hệ, điều khoản hoặc bước duyệt.
2. **Chưa có thanh toán và trạng thái thanh toán.** Checkout chỉ tạo đơn COD mặc định nhưng không nói rõ phương thức; không có `UNPAID/PAID/REFUNDED`, cổng thanh toán hay đối soát cho seller.
3. **Chưa có vận chuyển thực tế.** Seller tự bấm `Bắt đầu giao` và `Đã giao hàng`; chưa có đơn vị vận chuyển, phí ship, mã vận đơn, tracking, thời gian giao dự kiến hoặc bằng chứng giao hàng.
4. **Chưa có hậu mãi.** Sau `DELIVERED` người mua chưa có xác nhận đã nhận, đánh giá sản phẩm/shop, yêu cầu đổi trả/hoàn tiền hoặc khiếu nại.
5. **Seller có thể tự đánh dấu `Đã giao`.** Cần xác nhận từ buyer hoặc webhook hãng vận chuyển để giảm gian lận/tranh chấp.
6. **Chưa có vòng đời sản phẩm đầy đủ.** Form chưa có SKU, biến thể, cân nặng/kích thước, trạng thái nháp/ẩn/đang bán, giá khuyến mãi và lịch sử thay đổi tồn kho.

### P2 — UX và vận hành

1. **Ảnh sản phẩm chỉ nhận URL.** Chưa upload ảnh, preview nhiều ảnh, chọn ảnh đại diện hay kiểm tra link ảnh hỏng.
2. **`Mua ngay` dùng toàn bộ giỏ hiện tại.** UI có ghi chú nhưng hành vi này dễ khiến buyer đặt kèm sản phẩm cũ; nên dùng checkout riêng cho sản phẩm vừa chọn hoặc hỏi xác nhận.
3. **Không có ghi chú đơn hàng/voucher/phí ship.** Tổng thanh toán hiện chỉ bằng tổng sản phẩm.
4. **Thiếu dashboard seller.** Chưa có doanh thu theo thời gian, số đơn theo trạng thái, sản phẩm bán chạy, cảnh báo sắp hết hàng và export đơn.
5. **Thiếu tìm kiếm/lọc nâng cao cho seller.** Cần lọc theo thời gian, mã đơn, tên người mua, trạng thái thanh toán/vận chuyển.
6. **Một số text có khoảng trắng thừa khi render/accessibility:** `1  sản phẩm`, `Đơn  #EBC3FF`, `Đơn  1 / 1`, `Tổng thanh toán ( 1 đơn · 1 sản phẩm )`.
7. **Header có thể flash trạng thái đăng nhập cũ ngay sau logout/chuyển trang** trong lúc nội dung streaming đang tải; sau khi trang ổn định thì trạng thái đúng.
8. **Thông báo realtime chưa được kiểm chứng bằng hai browser context đồng thời trong lần test này.** Cần test buyer giữ trang mở trong khi seller đổi trạng thái để xác nhận toast, badge và refresh tự động.

## Regression nên tự động hóa

- Tạo seller + sản phẩm tồn 5.
- Buyer thêm 1 sản phẩm, thêm địa chỉ và đặt hàng.
- Assert tồn kho còn 4, giỏ rỗng, order PENDING và seller nhìn thấy đúng đơn.
- Seller chuyển CONFIRMED → SHIPPING → DELIVERED.
- Assert buyer nhận đủ realtime event và UI đổi trạng thái không cần reload thủ công.
- Thêm nhánh seller hủy PENDING/CONFIRMED để kiểm tra tồn kho hoàn đúng và không hoàn hai lần.
