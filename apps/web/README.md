# web – Frontend Next.js

```bash
cp .env.example .env.local   # NEXT_PUBLIC_API_URL = API Gateway
pnpm build:shared            # ở root, lần đầu
pnpm dev                     # http://localhost:3005
```

- Design token (màu, font, radius, shadow, text style) ở `src/app/globals.css`, lấy từ Figma page `00 Design System`.
- Gọi API qua Gateway bằng `api()` trong `src/lib/api.ts`, kiểu dữ liệu ở `src/lib/types.ts`.
