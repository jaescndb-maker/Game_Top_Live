# Plan: First MVP Team Build Answer

## Overview

Implement the first user-facing MVP slice for the Game repo as a read-only local answer flow for one supported question:

- `伊兰黑猫爆杀反热门队怎么配？`

The result should let a non-engineer ask that one question and get a direct build-sheet answer without reading logs, SQL, or diffs, while still keeping evidence boundaries visible.

## Context

- Preserve and reuse existing project artifacts:
  - `docs/PRODUCT_REQUIREMENTS.md`
  - `docs/READ_ONLY_VALIDATION.md`
  - `docs/MVP_SOURCE_CONFIDENCE_AUDIT.md`
  - `docs/FIRST_MVP_QUERY_FLOW.md`
- The current repo already has a populated read-only SQLite snapshot at `roco_pvp.db`.
- The current MVP scope intentionally excludes broad matchup reasoning, full skill legality audits, and arbitrary free-form team search.
- The default answer path should prefer structured repo assets over manual log or diff inspection.

## Validation Commands

- `node --test tests/first_mvp_answer.test.js`
- `node pvp_database/render_first_mvp_answer.js --team "伊兰黑猫爆杀反热门队"`
- `node pvp_database/render_first_mvp_answer.js --question "伊兰黑猫爆杀反热门队怎么配？"`

## Development Approach

- Testing approach: regular implementation with focused local tests.
- Complete each task fully before moving to the next.
- Keep the MVP read-only; do not mutate `roco_pvp.db`.
- Keep the supported question scope narrow and explicit.
- Every task that changes behavior must update or add tests.
- All listed validation commands must pass before the final task is marked complete.

## Success Criteria

- A local user can run one command and get a direct answer for the single supported MVP question.
- The answer clearly separates `事实`, `推荐`, and `未在本流中承诺`.
- Unsupported questions are rejected with a clear scope message instead of speculative output.
- MVP-critical rebuildability gaps for this answer flow are documented separately from the implementation.

## Implementation Steps

### Task 1: Build the read-only MVP extraction layer

**Files:**
- Create: `pvp_database/render_first_mvp_answer.js`
- Create: `tests/first_mvp_answer.test.js`

- [ ] inspect the existing SQLite schema and docs needed for the single-team answer flow
- [ ] implement a read-only extraction script that can load the fixed team build, source labels, and evidence metadata from `roco_pvp.db`
- [ ] make the script support the narrow fixed-team input path needed by the MVP
- [ ] add focused tests for the extraction path and the fixed supported team
- [ ] run `node --test tests/first_mvp_answer.test.js`

### Task 2: Render the first direct user-facing answer

**Files:**
- Modify: `pvp_database/render_first_mvp_answer.js`
- Modify: `tests/first_mvp_answer.test.js`
- Create: `docs/FIRST_MVP_ANSWER_USAGE.md`

- [ ] render the supported answer as a direct build-sheet style response with `事实`, `推荐`, and `未在本流中承诺`
- [ ] reject unsupported questions or unsupported team names with a stable scope message
- [ ] document the exact user command and expected narrow input scope
- [ ] extend tests to cover supported question text and unsupported question rejection
- [ ] run `node --test tests/first_mvp_answer.test.js`
- [ ] run `node pvp_database/render_first_mvp_answer.js --team "伊兰黑猫爆杀反热门队"`
- [ ] run `node pvp_database/render_first_mvp_answer.js --question "伊兰黑猫爆杀反热门队怎么配？"`

### Task 3: Document the MVP-critical rebuildability gap

**Files:**
- Create: `docs/MVP_REBUILDABILITY_GAP.md`

- [ ] list the MVP-critical data used by the first answer flow
- [ ] separate confirmed durable inputs from direct-db-only or recommendation-layer inputs
- [ ] propose the smallest next repair path for each non-reproducible dependency
- [ ] note which gaps do not block the first MVP and which would block future scale-up
- [ ] add or update tests only if behavior changed in this task

### Task 4: Verify the MVP slice end to end

**Files:**
- Modify: `docs/FIRST_MVP_ANSWER_USAGE.md` (if verification uncovered gaps)
- Modify: `docs/MVP_REBUILDABILITY_GAP.md` (if verification uncovered gaps)

- [ ] run the full validation command set again and confirm the output matches the documented scope
- [ ] verify the answer flow does not claim unsupported matchup truth or final skill legality
- [ ] verify the docs point users to the direct answer path instead of SQL/log inspection
- [ ] update any mismatched docs uncovered during verification
