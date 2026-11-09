-- Dữ liệu load test: 10.000 sản phẩm "[k6] ..." của seller@test.com (xoá bằng cleanup.sql)
-- docker exec -i infrastructure-postgres-1 psql -U postgres -d product_db < loadtest/seed.sql
INSERT INTO "Product" (id, name, description, price, stock, "sellerId", "updatedAt")
SELECT gen_random_uuid(), '[k6] Sản phẩm ' || i, 'Mô tả sản phẩm load test ' || i, 10000 + (i % 500) * 1000, 100,
       'e826e798-8883-4171-b21f-2a3179b2fe27', now() - i * interval '1 second'
FROM generate_series(1, 10000) AS i;
