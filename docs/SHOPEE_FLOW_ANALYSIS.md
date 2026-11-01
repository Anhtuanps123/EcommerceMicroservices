# Phân tích luồng Shopee bằng REA (tham khảo UX/API)

> Mục đích: học luồng nghiệp vụ + cách chia API của Shopee để so với project, **không** sao chép / scrape.
> Trạng thái: chưa bắt đầu (lên kế hoạch 2026-10-28). Task: 7.0b trong `docs/PROGRESS.md`.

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
| 1 | Giỏ nhiều shop → checkout (ưu tiên) | `POST /orders` tách 1 Order / seller | ⬜ |
| 2 | Search + danh sách (lọc, sort, phân trang) | `GET /products?page&limit&search&categoryId` | ⬜ |
| 3 | Chi tiết sản phẩm + tồn kho / biến thể | `GET /products/:id`, stock | ⬜ |
| 4 | Giỏ hàng (thêm, đổi số lượng, xoá) | Cart API | ⬜ |
| 5 | Trạng thái đơn + thông báo | Order status + Realtime `order.*` | ⬜ |

## Cách làm mỗi luồng

1. Người dùng mở shopee.vn, đăng nhập.
2. Agent ghi network cho kịch bản → lọc request API (bỏ ảnh / tracking).
3. Ghi lại: sơ đồ luồng `A → B → C`, danh sách endpoint (method, path, mục đích), điểm khác với project.
4. Rút ra việc nên áp dụng → thêm task vào `PROGRESS.md` nếu cần.

## Ghi chép kết quả

(chưa có)
