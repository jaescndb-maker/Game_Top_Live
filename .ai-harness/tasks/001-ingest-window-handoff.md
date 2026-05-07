---
id: 001-ingest-window-handoff
status: completed
branch: ai/001-ingest-window-handoff
scope: ".ai-harness/context.md, docs/PROJECT_BRIEF.md, .ai-harness/tasks"
---

# Goal

Read `.ai-harness/context.md` and convert the cross-window handoff into a concise project brief plus a revised long-task queue.

# Constraints

- Do not change game data, database files, or implementation scripts in this task.
- Distinguish confirmed facts, assumptions, and inferences.
- If `.ai-harness/context.md` still contains only the template, stop and report that real context is required.
- Keep the next task queue to small, verifiable tasks.

# Acceptance

- `docs/PROJECT_BRIEF.md` summarizes goal, current state, facts, assumptions, risks, and next steps.
- `.ai-harness/tasks` contains project-specific tasks instead of generic starter tasks.
- No production data files are modified.
