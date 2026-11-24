<!-- CODEX_SMART_BROWSER_START -->
## Smart browser automation (Playwright MCP)

When a task involves browsing, UI verification, or end-to-end testing of this project:
1. Prefer the configured `playwright` MCP server and accessibility/DOM-based inspection.
2. Prefer semantic locators (role, accessible name, label, text) and stable test IDs; avoid fragile CSS/XPath and pixel coordinates.
3. Read only the relevant page/snapshot. Avoid repeated full-page screenshots, large dumps, and verbose logs unless necessary.
4. Use screenshots/vision only for visual regressions, canvas elements, inaccessible controls, or when semantic inspection fails.
5. Reuse known page state and locators; do not reopen or rescan pages without a reason.
6. Verify meaningful state changes and record concise reproduction steps for failures.
7. Never enter credentials, submit payments, delete data, publish, or make other irreversible/external changes without explicit approval.
8. Prefer local/staging environments and non-destructive test data. Do not run destructive tests on production.
9. If the MCP server is unavailable, explain the limitation; do not claim a test was executed.
10. Keep the final report concise: scope, steps, result, evidence, and unresolved issues.

For ordinary code-editing tasks, do not invoke browser tools unless browser verification materially helps.
<!-- CODEX_SMART_BROWSER_END -->
