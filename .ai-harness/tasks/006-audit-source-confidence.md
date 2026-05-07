---
id: 006-audit-source-confidence
status: pending
branch: ai/006-audit-source-confidence
scope: "docs only"
---

# Goal

Audit the most important strategy claims in the current knowledge base and label each as confirmed fact, working assumption, or inference.

# Constraints

- Read files and database contents only.
- Do not edit the database in this task.
- Start with the teams and matchup claims called out in `docs/PROJECT_BRIEF.md`.

# Acceptance

- A docs artifact maps each high-impact claim to its current source location.
- Each claim has a confidence label and a short reason.
- Any unresolved claim has a concrete follow-up verification step.
