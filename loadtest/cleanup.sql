-- Xoá dữ liệu load test (sau đó cache tự hết hạn sau 60s)
DELETE FROM "Product" WHERE name LIKE '[k6] %';
