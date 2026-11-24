# Trạng thái Skills và MCP

Ngày xác minh: 2026-11-21.

## INSTALLED — project scope

- `wshobson/agents` commit `42203085`: api-design-principles, architecture-patterns, microservices-patterns, architecture-decision-records, auth-implementation-patterns, code-review-excellence, debugging-strategies, e2e-testing-patterns, sql-optimization-patterns.
- `vercel-labs/agent-skills` commit `5a37a632`: vercel-composition-patterns, vercel-react-best-practices, web-design-guidelines.
- `vercel/next.js` commit `794836c3`: next-dev-loop, next-bundle-optimizer, next-cache-components-optimizer.
- `supabase/agent-skills` commit `c9be0e93`: supabase-postgres-best-practices.
- `prisma/skills` commit `a6f19295`: prisma-cli, prisma-client-api, prisma-orm-setup.
- `nextlevelbuilder/ui-ux-pro-max-skill` commit `2de1134d`: ui-ux-pro-max.

Tất cả được ghi trong `skills-lock.json`. CLI đánh dấu hai skill Next.js có risk cao do có script/quyền thực thi; nguồn là repository Next.js chính thức nhưng vẫn phải review trước mỗi lần dùng.

## ALREADY_PRESENT

- `find-skills` và `nestjs-best-practices` đã có trong `.agents/skills`; CLI báo khác hash lock nên không ghi đè.

## MCP

- `playwright`: INSTALLED, enabled, command `pnpm dlx @playwright/mcp@latest`. Session hiện tại cần restart để nạp tool MCP mới; audit đã dùng Playwright CLI 1.65.1 trực tiếp.
- `postgres`: SKIPPED. Chưa có role DB read-only riêng; không lưu URI/password local vào cấu hình MCP. Database local được đọc bằng `psql` và chỉ chạy SELECT/EXPLAIN.

## SKIPPED/FAILED

- Superpowers: SKIPPED. Hướng dẫn `.codex/INSTALL.md` trong tài liệu trả 404; upstream hiện yêu cầu cài qua Codex Plugin Marketplace. Không dùng cách clone/symlink đã lỗi thời.
- `npx skills`: FAILED do dự án bắt buộc pnpm qua `devEngines`; đã dùng `pnpm dlx skills` thành công.
- NestJS official skill: SKIPPED vì chưa xác minh được package `@nestjs/skills` chính thức; giữ skill NestJS hiện hữu.

Skill mới sẽ được Codex phát hiện đầy đủ ở session tiếp theo.
