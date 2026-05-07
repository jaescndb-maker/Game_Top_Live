---
id: 007-follow-up-rebuildability-gap
status: pending
branch: ai/007-follow-up-rebuildability-gap
scope: "docs or small data-pipeline planning only"
---

# Goal

After the first MVP slice exists, document the smallest next step to reduce rebuildability gaps for the MVP-critical data only.

# Constraints

- Do not attempt full pipeline reconstruction in this task unless explicitly re-scoped later.
- Limit the audit to the data paths required by the first MVP flow.
- Separate confirmed direct-db edits from speculative rebuild concerns.

# Acceptance

- The task output lists the MVP-critical data that is not reproducible today.
- Each gap has a proposed smallest repair path.
- The output makes clear which rebuildability gaps block scale-up versus which do not block the first MVP.
