---
id: 000-pm-plan-from-request
status: completed
branch: ai/000-pm-plan-from-request
scope: "docs/PRODUCT_REQUIREMENTS.md, .ai-harness/tasks"
---

# Task

Act as the product manager for this project. Read:

- .ai-harness/pm_request.md
- .ai-harness/context.md if it exists
- docs/PROJECT_BRIEF.md if it exists
- existing .ai-harness/tasks/*.md

Convert the user's product request into a clear, executable plan.

## Requirements

1. Create or update docs/PRODUCT_REQUIREMENTS.md.
2. Clarify the user goal, target user, success criteria, constraints, and non-goals.
3. Split the work into small tasks under .ai-harness/tasks/.
4. Each task must include a concrete scope and verification method.
5. Do not implement product code in this task. This task is planning only.
6. Keep existing completed tasks as completed. Replace or refine pending tasks when they no longer match the product request.

## Verification

- docs/PRODUCT_REQUIREMENTS.md exists and is readable by a non-engineer.
- Pending tasks are ordered so the next harness run can execute the first useful implementation step.
- The plan makes code/log/diff inspection optional audit material, not the primary user workflow.
