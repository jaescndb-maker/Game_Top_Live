# PRODUCT_REQUIREMENTS

## Product Summary

Build a local, queryable PVP knowledge base for `洛克王国世界` that helps an AI agent or streamer answer high-value matchup questions quickly, with clear separation between confirmed game facts and strategy interpretation.

The product should make it easy to answer questions such as:

- 这个精灵的六维、属性、技能池和技能来源是什么？
- 这个热门核心或队伍怕什么，为什么？
- 这套推荐配招是硬事实、经验结论，还是待验证假设？

## User Goal

Turn the current mixed set of database records, markdown notes, and strategy knowledge into a trustworthy local tool that supports:

- fast retrieval of core PVP facts
- explainable counterplay recommendations for current热门核心/热门队
- streamer-style reasoning with visible evidence boundaries

## Target User

- Primary user: the repo owner acting as a PVP researcher / streamer who wants to ask tactical questions locally.
- Secondary user: an AI agent working in this repo that needs a small, auditable query surface instead of reading raw files or inspecting diffs by default.

## Problem Statement

The repo already contains useful PVP data, but the current product is not yet reliable enough as a day-to-day workflow because:

- some important data was written directly into `roco_pvp.db` and is not fully reproducible
- some skill element and skill-source relationships are incomplete
- official facts, guide content, and player inference may be mixed together
- the intended user workflow is not yet defined as a small verifiable MVP

## Confirmed Facts

- The repo contains a populated local SQLite database at `roco_pvp.db`.
- The handoff context describes 75 spirits, 245 skills, 25 teams, 97 builds, and 324 type matchup rows.
- The repo already contains markdown knowledge files, database schema/import scripts, and supplement scripts.
- Recent project direction focuses on unicorn-related teams and high-offense counterplay content.
- Rebuildability and source confidence are explicitly called out as current weaknesses.

## Assumptions

- The first useful product slice should answer a narrow set of high-frequency PVP questions rather than expose the full database.
- The user values answers that are watchable and tactically useful, but only if evidence boundaries stay visible.
- The next implementation run should start from read-only validation and source classification, not from adding more game content.

## Product Principles

- Facts and strategy opinions must be distinguishable in the product output.
- The default workflow should answer user questions directly; raw SQL, logs, and diff inspection are audit aids, not the primary interface.
- The first MVP should be locally verifiable from the repo state without requiring a full database rebuild.
- Scope should stay narrow until the current highlighted teams and claims are trustworthy.

## MVP Definition

### MVP User Outcome

A local user can ask a small set of supported questions about the currently emphasized PVP entities and receive:

- a concise answer
- the supporting facts used
- a confidence label for any non-factual recommendation

### MVP Question Set

The first MVP should support only a narrow question set around the currently emphasized content:

1. What are the core profile facts for a highlighted spirit?
2. What is the recommended build or role for a highlighted team member?
3. What counters a highlighted热门核心/热门队, and which parts of the answer are fact vs inference?

### MVP Out of Scope

- Full coverage for all spirits, teams, or mechanics
- Automated database rebuild from scratch
- Broad UI work
- Expanding to new strategy archetypes before validating current highlighted content
- Treating unofficial strategy claims as hard facts

## Success Criteria

The planning and follow-up implementation should be judged successful when:

- a non-engineer can read this document and understand the product goal and next steps
- pending tasks progress from fact validation to user-facing MVP definition in a clear order
- the first implemented MVP slice answers at least one supported user question without requiring the user to inspect code, logs, or diffs
- the answer path clearly marks confirmed fact, working assumption, and inference

## Constraints

- Planning only in this task; no product code changes
- Keep follow-up tasks small and locally verifiable
- Preserve completed task history
- Prefer existing repo assets and current data model over introducing new architecture
- Do not assume unverified skill legality, element typing, or matchup claims are correct

## Risks

- Source confidence risk: mixed provenance may produce plausible but untrustworthy answers.
- Rebuildability risk: direct DB edits may make future corrections hard to audit.
- Scope risk: adding more teams before validating current highlighted data may deepen inconsistency.
- Workflow risk: if the MVP is defined as “inspect database/logs manually,” it will fail the intended user experience.

## Execution Plan

1. Validate the current database snapshot read-only against the documented handoff.
2. Audit the source confidence of the MVP-critical spirits, teams, and strategy claims.
3. Define the smallest user-facing question flow that can ride on the validated data.
4. Implement only the first narrow answer surface for that flow.

## Verification

- `docs/PRODUCT_REQUIREMENTS.md` exists and is understandable without reading code.
- Pending tasks in `.ai-harness/tasks/` start with fact validation, then confidence labeling, then MVP definition, then first implementation.
- The planned user workflow centers on answering PVP questions directly, with logs and diffs treated as optional audit material.
