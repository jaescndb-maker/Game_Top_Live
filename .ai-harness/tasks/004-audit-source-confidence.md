---
id: 004-audit-source-confidence
status: completed
branch: ai/004-audit-source-confidence
scope: "docs only"
---

# Goal

Audit the source confidence of the MVP-critical spirits, teams, builds, and strategy claims so later user-facing answers can separate fact from inference.

# Constraints

- Read files and database contents only.
- Do not edit the database in this task.
- Start with the currently highlighted unicorn-related content and the `伊兰黑猫爆杀反热门队` path.
- Label each item as confirmed fact, working assumption, or inference.
- For every uncertain item, point to the current storage location and the next verification path.

# Acceptance

- A docs artifact maps MVP-critical claims to current source locations.
- Each mapped claim has a confidence label and short reason.
- Unverified claims are explicit so they can be excluded or caveated in the first MVP answer flow.
