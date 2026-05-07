# PROJECT_BRIEF

## Goal

Build a local PVP knowledge base for `洛克王国世界` that an AI agent or streamer can query for:

- spirit stats, types, traits, and skill pools
- team builds and recommended move sets
- type matchups and dual-type weaknesses
- matchup notes and counterplay for current popular teams and cores

## Current State

- The repo contains a populated SQLite database at `roco_pvp.db`, supporting Markdown knowledge files, import scripts, and supplement scripts.
- The handoff context says the database currently includes 75 spirits, 245 skills, 25 teams, 97 builds, and 324 type matchup rows.
- Recent work focused on unicorn-related teams and a high-offense `伊兰黑猫爆杀反热门队`.
- The project is useful as an exploratory knowledge base now, but rebuildability and source confidence are not yet solid.

## Confirmed Facts

- `.ai-harness/context.md` contains real project handoff content, not just a template.
- The repo currently contains:
  - `roco_pvp.db`
  - `pvp_hot_team_spirit_stats.csv`
  - `pvp_knowledge/`
  - `pvp_database/`
- The documented schema includes source, rules, type matchup, spirit, skill, team, build, and matchup tables plus FTS support.
- The documented rule base covers 18 elements and a full 18x18 matchup matrix.
- The handoff explicitly says some later fixes were written directly into `roco_pvp.db` and are not fully reproducible from scripts.
- The handoff explicitly says skill element parsing and some skill-source relationships are still incomplete.

## Assumptions

- The brief should treat `.ai-harness/context.md` as the authoritative handoff source for this task.
- The highest-value next work is to improve trust in the knowledge base before adding more teams or automation.
- The repo owner wants small follow-up tasks that can be verified locally without rewriting the data pipeline first.

## Inferences

- The immediate project risk is not missing data volume; it is unclear provenance and weak rebuildability.
- A useful near-term workflow is:
  - document what exists
  - validate the current database contents read-only
  - separate hard facts from strategy opinions
  - then choose the smallest MVP query surface
- Popular-core counterplay content is already driving the project direction, so validation should focus on the currently emphasized teams before expanding coverage.

## Risks

- Source mixing risk: official facts, guide content, and player inference may be blended in the same database records.
- Rebuild risk: direct database edits may be hard to reproduce or audit later.
- Legality risk: some recommended skill access paths may not yet be confirmed.
- Scope risk: adding more matchup content before validating current assets could deepen inconsistency.

## Next Steps

1. Audit current assets and classify each file or table as source data, derived data, script, or documentation.
2. Run a read-only validation pass against `roco_pvp.db` to confirm the counts and key tables described in the handoff.
3. Trace the highest-risk strategy claims back to their current storage location and mark whether each is confirmed fact or interpretation.
4. Define the smallest locally verifiable MVP query flow after the above facts are stable.
