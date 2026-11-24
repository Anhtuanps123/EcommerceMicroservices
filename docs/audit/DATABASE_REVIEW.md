# Database review

## ERD logic

```mermaid
erDiagram
  User ||--o{ PasswordResetToken : owns
  Category ||--o{ Product : classifies
  Cart ||--o{ CartItem : contains
  Order ||--|{ OrderItem : snapshots
  User { string id PK string email UK string role }
  Product { string id PK string sellerId decimal price int stock }
  Order { string id PK string buyerId string sellerId string status boolean stockReleasePending }
  StockRelease { string operationId PK datetime createdAt }
```

Các quan hệ giữa service chỉ là ID logic; không tạo foreign key chéo database. Đây là lựa chọn phù hợp với ownership hiện tại.

## Điểm tốt

- UUID PK và unique email/googleId/tokenHash.
- `Cart.userId` unique, `(cartId, productId)` unique chống trùng item.
- Order có composite index `(buyerId, createdAt)` và `(sellerId, createdAt)` phù hợp list mới nhất.
- Reserve stock dùng atomic conditional update trong transaction.
- Release stock dùng operation ID unique để idempotent.
- OrderItem lưu snapshot giá/tên, không phụ thuộc Product sau checkout.

## Rủi ro và đề xuất

1. Search `contains/insensitive` sinh `ILIKE '%term%'`; B-tree trên `name` không hỗ trợ pattern này. Chỉ thêm `pg_trgm` sau khi đo dataset đại diện.
2. List order có thể lọc thêm `status`; nếu production có nhiều order/user, đo index `(buyerId,status,createdAt)` và `(sellerId,status,createdAt)` trước khi migration.
3. `StockRelease` cần retention sau cửa sổ retry để tránh tăng vô hạn.
4. Reset token hết hạn chỉ bị xóa khi user yêu cầu token mới; có thể cleanup định kỳ theo `expiresAt` nếu bảng tăng.
5. Migration mới đã được Docker job apply thành công trong môi trường local; cần backup và chạy migrate job trước service khi deploy.

Không chạy `EXPLAIN ANALYZE` trên thao tác ghi. Các kế hoạch đọc local dùng Seq Scan vì bảng chỉ 15–95 dòng, nên chưa đủ bằng chứng để tự thêm index.
