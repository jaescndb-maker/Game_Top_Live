---
id: 005-define-first-mvp-query-flow
status: completed
branch: ai/005-define-first-mvp-query-flow
scope: "docs only"
---

# Goal

Based on the product requirements, validation results, and confidence audit, define the smallest user-facing MVP query flow for this knowledge base.

# Constraints

- No implementation in this task.
- Define the supported user question, input shape, output shape, and evidence boundary rules.
- Keep the scope to one narrow question flow tied to the currently validated/high-confidence entities.
- Make code/log/diff inspection optional audit paths, not required user steps.

# Acceptance

- The MVP query flow is specific enough for a follow-up implementation agent.
- The flow states what the user sees first, what evidence is shown, and how uncertainty is labeled.
- The flow excludes unsupported question types and low-confidence claims.

## Output

- `docs/FIRST_MVP_QUERY_FLOW.md`
