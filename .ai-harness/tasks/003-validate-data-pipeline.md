---
id: 003-validate-data-pipeline
status: pending
branch: ai/003-validate-data-pipeline
scope: "read-only validation outputs or docs"
---

# Goal

Run the safest read-only validation path for the current `roco_pvp.db` contents and compare the results with the handoff brief.

# Constraints

- Prefer read-only validation.
- Do not overwrite source data or regenerate the database.
- Record exact commands and outputs.
- Focus on counts, key tables/views, and presence of the highlighted teams or spirits from the brief.

# Acceptance

- The validation result is documented.
- The documented counts either match the brief or list exact mismatches.
- Any failing or missing step has a concrete next fix task.
