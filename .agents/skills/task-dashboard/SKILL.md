---
name: task-dashboard
description: Read the project's single docs/PROGRESS.md task source and present a concise, human-facing dashboard grouped by priority, status, blockers, and next actions. Use when the user asks to view, summarize, filter, prioritize, track, or control the project's tasks. Do not reorganize or edit tasks unless the user explicitly asks.
---

# Task Dashboard

Turn `docs/PROGRESS.md` into a dashboard for the project owner. Keep `docs/PROGRESS.md` as the only source of truth; do not create task files.

## Workflow

1. Read the entire `docs/PROGRESS.md`. Use headings, checkboxes, status labels, priority labels, dependencies, work logs, and test results as evidence.
2. Reconcile duplicate or repeated task descriptions by task ID when available. If there is no stable ID, keep the original heading and mark possible duplicates instead of silently merging them.
3. Distinguish completed work from open work. A checked subtask does not make its parent task complete when other required subtasks remain.
4. Present the dashboard in Vietnamese unless the user requests another language.
5. Report uncertainty explicitly. Never invent status, completion percentage, owner, deadline, or dependency.

## Default dashboard

Lead with these compact counters:

- Total open tasks
- P0, P1, and P2 open counts
- In progress count
- Blocked count
- Completed count when it can be determined reliably

Then show:

### Việc cần chú ý

List blocked, inconsistent, duplicated, or deploy-critical items first.

### P0 — Làm trước

Use a table with columns: `ID`, `Task`, `Trạng thái`, `Tiến độ`, `Blocker`, `Bước tiếp theo`.

### P1 — Làm tiếp

Use the same columns.

### P2 — Sau đó

Use the same columns.

### Đã hoàn thành gần đây

Show only the latest meaningful completed items. Keep historical detail collapsed into a short count or omit it when the source does not support a reliable chronology.

### Thứ tự đề xuất

Give a short numbered execution order based on priority, dependencies, deploy risk, and unfinished work. Explain only non-obvious ordering decisions.

## Display rules

- Prefer compact tables and progress bars such as `██████░░░░ 60%` when the percentage can be calculated from explicit checkboxes.
- If calculation is unreliable, use `3/7 checklist` or `Chưa xác định` instead of guessing.
- Use status badges consistently: `🔴 BLOCKED`, `🟠 IN PROGRESS`, `🟡 READY`, `⚪ BACKLOG`, `🔵 REVIEW`, `✅ DONE`.
- Show at most 10 tasks per priority in the main dashboard. Put additional tasks under a compact `Còn N task` line unless the user asks for the full list.
- Separate implementation tasks from test findings and historical notes.
- Do not dump the whole Markdown file back to the user.
- Cite the relevant `docs/PROGRESS.md` line when a task, blocker, or status may need verification.

## Filters

Honor natural-language requests such as:

- `chỉ hiện P0`
- `task đang bị block`
- `task frontend`
- `task backend/database`
- `task chưa test`
- `task trước khi deploy`
- `task hoàn thành tuần này`

Apply only filters supported by the file. Say when ownership, dates, or component tags are missing.

## Mutations

Dashboard requests are read-only. Edit `docs/PROGRESS.md` only when the user explicitly asks to add, update, close, reorder, or reprioritize tasks. After an authorized edit, regenerate the dashboard from the saved file so the displayed result matches the source of truth.
