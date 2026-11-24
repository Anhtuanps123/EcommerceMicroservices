# Kế hoạch cải thiện

## Gate trước deploy

1. **P0 secret production — ✅ xong 2026-11-21:** năm service fail-fast với secret thiếu/ngắn/mẫu; local Docker dùng secret ngẫu nhiên trong file bị Git ignore.
2. **P1 dependency advisory — ✅ xong 2026-11-21:** khóa ba bản vá transitive; audit 0 vulnerability, build/test/lint PASS.
3. **P1 JWT lifecycle — ✅ xong 2026-11-21:** session version được kiểm tra ở Auth, Gateway và Realtime; regression change/reset password và đổi role PASS.
4. **P1 OAuth state — ✅ xong 2026-11-21:** nonce 256-bit bind với cookie HttpOnly/SameSite=Lax và được consume tại callback; test Gateway PASS.
5. **P1 accessibility color — ✅ xong 2026-11-21:** sửa semantic token và heading; axe 5/5 route không còn violation WCAG 2 A/AA.
6. **P2 security headers — ✅ code xong 2026-11-21:** Next CSP/policy headers và Gateway Helmet; response local PASS. Kiểm tra HSTS lần cuối trên domain HTTPS khi deploy.

## Sau deploy tối thiểu

1. Chốt SLA notification; nếu realtime phải đáng tin cậy, triển khai durable queue/manual ack/outbox.
2. Đưa Newman, realtime và Playwright critical path vào CI.
3. Thêm test nghiệp vụ cho concurrency, compensation và authorization.
4. Thu thập latency, error rate, DB query time và Core Web Vitals thật.
5. Chỉ tối ưu index/search khi metric vượt SLO.

## Thứ tự triển khai đề xuất

```mermaid
flowchart LR
  S[Secret gate] --> D[Dependency patches]
  D --> J[JWT + OAuth]
  J --> A[Accessibility + headers]
  A --> T[CI integration tests]
  T --> E[Event durability]
  E --> P[Measured DB/performance work]
```

Mỗi finding nên làm theo một PR nhỏ, có regression test và rollback riêng. Không cần đổi framework, ORM hoặc tách thêm service.
