---
id: 006-implement-first-mvp-slice
status: pending
branch: ai/006-implement-first-mvp-slice
scope: "small read-only query surface, docs, or prompt layer change defined by 005-define-first-mvp-query-flow"
---

# Goal

Implement the first smallest MVP slice defined by `005-define-first-mvp-query-flow`.

# Constraints

- Do not expand scope beyond the single MVP flow.
- Prefer a small docs or read-only query layer change before deeper pipeline work.
- The default user path must answer the supported question directly.
- Any raw SQL, logs, or diffs should remain optional audit artifacts.
- Include a focused local verification step.

# Acceptance

- The implemented slice answers at least one supported MVP question end-to-end.
- The output distinguishes confirmed fact, working assumption, and inference where relevant.
- Verification passes, or the exact blocker and next fix are documented.
