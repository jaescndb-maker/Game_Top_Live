---
id: 003-validate-data-pipeline
status: completed
branch: ai/003-validate-data-pipeline
scope: "read-only validation outputs or docs"
---

# Goal

Run the safest read-only validation path for the current `roco_pvp.db` contents and compare the results with the handoff and `docs/PRODUCT_REQUIREMENTS.md`.

# Constraints

- Prefer read-only validation.
- Do not overwrite source data or regenerate the database.
- Record exact commands and outputs.
- Focus on counts, key tables/views, and presence of the highlighted spirits, teams, and matchup entities needed for the MVP question set.
- Treat SQL output as audit material; summarize the user-relevant result in docs.

# Acceptance

- The validation result is documented.
- The documented counts either match the brief or list exact mismatches.
- The documented result confirms which MVP-critical entities are present, missing, or uncertain.
- Any failing or missing step has a concrete next fix task.
