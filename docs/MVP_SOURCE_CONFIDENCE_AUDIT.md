# MVP Source Confidence Audit

Date: 2026-05-07

## Goal

Audit the MVP-critical claims around the currently highlighted unicorn content and the `伊兰黑猫爆杀反热门队` path so later answer flows can separate:

- confirmed fact
- working assumption
- inference

## Scope

This audit is intentionally narrow. It covers the claims most likely to appear in the first MVP answer flow:

1. highlighted spirit profile facts
2. highlighted team membership
3. recommended builds and key-skill legality assumptions
4. counterplay / strategy claims that sound factual but are currently interpretation

## Source baseline

Confirmed facts about provenance from the repo:

- [pvp_knowledge/README.md](/Users/bendong/Documents/CodeX/.ai-worktrees/Game/004-audit-source-confidence/pvp_knowledge/README.md:5) states that spirit stats, traits, and skill excerpts are grounded in BWiki, while team operation text comes from structure inference and guide references.
- [pvp_knowledge/spirits.md](/Users/bendong/Documents/CodeX/.ai-worktrees/Game/004-audit-source-confidence/pvp_knowledge/spirits.md:3) states that the skill excerpts are not recommended builds.
- [pvp_knowledge/teams.md](/Users/bendong/Documents/CodeX/.ai-worktrees/Game/004-audit-source-confidence/pvp_knowledge/teams.md:101) mixes roster facts with operation templates.
- [pvp_database/supplement_unicorn_thunder.js](/Users/bendong/Documents/CodeX/.ai-worktrees/Game/004-audit-source-confidence/pvp_database/supplement_unicorn_thunder.js:217) writes `折射` effects, `雷暴折射独角兽队`, and its team builds directly into the database from a recommendation source.
- [pvp_database/supplement_custom_team.js](/Users/bendong/Documents/CodeX/.ai-worktrees/Game/004-audit-source-confidence/pvp_database/supplement_custom_team.js:84) writes `伊兰亚龙` hard data from BWiki scrape, but also writes a default inferred build directly into the database.

## Labels

- `confirmed fact`: directly supported by current repo source policy plus current stored record shape.
- `working assumption`: stored and plausible, but the claim depends on a recommendation source, a type-change/build assumption, or a direct-to-DB supplement that is not independently corroborated in repo docs.
- `inference`: explicitly derived from structure, heuristics, or local interpretation rather than a primary fact source.

## Claim map

| MVP-critical claim | Label | Why | Current storage location | Next verification path |
|---|---|---|---|---|
| `白金独角兽` base profile is `光/幽`, `99/61/161/77/92/105`, trait `目空`. | confirmed fact | `spirits.md` explicitly treats these as BWiki-backed hard data. The same values are stored in `spirits`. | [pvp_knowledge/spirits.md](/Users/bendong/Documents/CodeX/.ai-worktrees/Game/004-audit-source-confidence/pvp_knowledge/spirits.md:81), `roco_pvp.db: spirits(name='白金独角兽')` | Re-open the BWiki spirit page if this profile is questioned; no repo-side inconsistency found. |
| `黑猫巫师` base profile is `普通/武`, `152/91/163/67/119/70`, trait `预警`. | confirmed fact | Same pattern as above: BWiki-backed spirit profile and matching DB row. | [pvp_knowledge/spirits.md](/Users/bendong/Documents/CodeX/.ai-worktrees/Game/004-audit-source-confidence/pvp_knowledge/spirits.md:201), `roco_pvp.db: spirits(name='黑猫巫师')` | Re-open the BWiki spirit page if needed. |
| `伊兰亚龙` base profile is `龙/冰`, `112/91/190/69/99/90`, trait `嫉妒`. | confirmed fact | Stored in `spirits` from the BWiki supplement path, not from local strategy prose. | `roco_pvp.db: spirits(name='伊兰亚龙', source_id=12)`, [pvp_database/supplement_custom_team.js](/Users/bendong/Documents/CodeX/.ai-worktrees/Game/004-audit-source-confidence/pvp_database/supplement_custom_team.js:73) | Re-run the same BWiki scrape path read-only or inspect the referenced BWiki page manually. |
| `洛神杯宝马队` roster is `白金独角兽 / 蹦床松鼠 / 黑猫巫师 / 寂灭骨龙 / 利灯鱼 / 圣剑-X`. | confirmed fact | The roster appears in `teams.md`, and the DB has matching `team_members`. The repo explicitly treats roster sources differently from gameplay opinions. | [pvp_knowledge/teams.md](/Users/bendong/Documents/CodeX/.ai-worktrees/Game/004-audit-source-confidence/pvp_knowledge/teams.md:101), `roco_pvp.db: teams(name='洛神杯宝马队'), team_members` | Check BWiki roster listing if the exact six members are challenged. |
| `狮鹫` roster is `黑猫巫师 / 皇家狮鹫 / 帕帕斯卡 / 圣剑-X / 圣羽翼王 / 音速犬`. | confirmed fact | Same as above: roster is treated as a source fact and matches DB `team_members`. | [pvp_knowledge/teams.md](/Users/bendong/Documents/CodeX/.ai-worktrees/Game/004-audit-source-confidence/pvp_knowledge/teams.md:113), `roco_pvp.db: teams(name='狮鹫'), team_members` | Check BWiki roster listing if needed. |
| `雷暴折射独角兽队` roster is `白金独角兽 / 闪电鳗鱼 / 卡瓦重 / 星光狮 / 号子鱼 / 魔力猫`. | working assumption | It is stored cleanly in `teams` and `team_members`, but the source is a guide recommendation plus supplement script, not the BWiki roster index. | `roco_pvp.db: teams(name='雷暴折射独角兽队'), team_members`, [pvp_database/supplement_unicorn_thunder.js](/Users/bendong/Documents/CodeX/.ai-worktrees/Game/004-audit-source-confidence/pvp_database/supplement_unicorn_thunder.js:229) | Verify against the cited guide source, then compare to any future BWiki or user-validated roster note before surfacing as a stable “popular team” fact. |
| `伊兰黑猫爆杀反热门队` roster is `伊兰亚龙 / 黑猫巫师 / 圣剑-X / 音速犬 / 绒光优优 / 魔力猫`. | working assumption | The roster exists only in the DB snapshot and is sourced from `用户实战思路-伊兰叶绿黑猫魔能爆`. There is no parallel markdown source in repo. | `roco_pvp.db: teams(name='伊兰黑猫爆杀反热门队'), team_members, sources(name='用户实战思路-伊兰叶绿黑猫魔能爆')` | Verify from the original user handoff or durable task/progress logs that introduced source 15. If this cannot be reconstructed, caveat or exclude the team from first-answer defaults. |
| `白金独角兽` recommended four-slot for the highlighted aggressive path is `折射 / 魔法增效 / 快速移动 / 晒太阳`. | working assumption | Stored as a recommendation for team 23 and also as a recommendation in the temporary unicorn fix path. It is not a BWiki fact and not implied by `spirits.md`, which says skill excerpts are not builds. | `roco_pvp.db: build_recommendations(spirit='白金独角兽', team in 22/23)`, [pvp_database/supplement_unicorn_thunder.js](/Users/bendong/Documents/CodeX/.ai-worktrees/Game/004-audit-source-confidence/pvp_database/supplement_unicorn_thunder.js:248) | Confirm through the cited guide or later user battle notes. Present as “recommended build” only, never as hard profile fact. |
| `黑猫巫师` in `伊兰黑猫爆杀反热门队` should run `魔能爆 / 彗星 / 嗜痛 / 音爆`. | working assumption | This build is recommendation-derived and one key move has mixed provenance: `魔能爆` comes from a separate source entry, while the team build comes from source 15. | `roco_pvp.db: build_recommendations(spirit='黑猫巫师', team='伊兰黑猫爆杀反热门队')`, `spirit_skill_access(spirit='黑猫巫师', skill='魔能爆')` | Verify both halves separately: 1) move access or legality for `魔能爆`; 2) whether source 15 actually recommends this slot package. |
| `伊兰亚龙` in `伊兰黑猫爆杀反热门队` should run `叶绿光束 / 龙吟 / 升龙咆哮 / 湮灭`. | working assumption | `龙吟 / 升龙咆哮 / 湮灭` are stored as fact-like access from the BWiki supplement path, but `叶绿光束` is stored as `recommendation` with `source_kind='type_change_or_pvp_build'`. The four-slot package therefore depends on an unconfirmed legality assumption. | `roco_pvp.db: build_recommendations(spirit='伊兰亚龙', team='伊兰黑猫爆杀反热门队')`, `spirit_skill_access(spirit='伊兰亚龙', skill='叶绿光束')` | First verify whether `叶绿光束` is actually legal for the intended form/bloodline/type-change context. If legality is unverified, the entire build must be caveated. |
| `魔力猫` in `伊兰黑猫爆杀反热门队` can be justified as `草光补盲，反独角兽狼王`. | inference | The DB stores this as a team role / rationale, but the “反独角兽狼王” part is matchup interpretation, not a hard source fact. | `roco_pvp.db: team_members(team='伊兰黑猫爆杀反热门队', spirit='魔力猫')`, `build_recommendations` rationale | Verify via explicit matchup notes, damage/calculation sheets, or user battle logs. Without that, present as a hypothesis. |
| `折射` has the long per-type effect table used by the unicorn answer flow. | working assumption | The effect text is stored in `skills`, but it was injected from the guide supplement rather than BWiki. The DB row is stable; the authority level is not. | `roco_pvp.db: skills(name='折射')`, [pvp_database/supplement_unicorn_thunder.js](/Users/bendong/Documents/CodeX/.ai-worktrees/Game/004-audit-source-confidence/pvp_database/supplement_unicorn_thunder.js:217) | Verify against the cited guide page, then against the current in-game/BWiki skill text if available. Until then, treat detailed subtype bonuses as guide-backed, not confirmed fact. |
| “`雷暴折射独角兽队` should not lead with naked `白金独角兽`; use `闪电鳗鱼` or `星光狮` to start tempo.” | inference | This is team operation text inserted from a recommendation source and local reconstruction. It is not a primary roster fact. | `roco_pvp.db: teams(name='雷暴折射独角兽队').opener_plan`, [pvp_database/supplement_unicorn_thunder.js](/Users/bendong/Documents/CodeX/.ai-worktrees/Game/004-audit-source-confidence/pvp_database/supplement_unicorn_thunder.js:229) | Verify with battle logs or explicit guide wording before presenting as anything stronger than “recommended opener plan.” |
| “`洛神杯宝马队` current stored opening/midgame/endgame plan is trustworthy for MVP answers.” | inference | The repo itself says the roster is factual but the operation text is structure inference. The DB also carries a note saying this defensive version is no longer recommended. | [pvp_knowledge/teams.md](/Users/bendong/Documents/CodeX/.ai-worktrees/Game/004-audit-source-confidence/pvp_knowledge/teams.md:104), `roco_pvp.db: teams(name='洛神杯宝马队').notes` | Do not use the stored plan as a default answer. If a user asks, label it as historical / inferred and redirect to the newer unicorn attack variants. |
| “`伊兰黑猫爆杀反热门队` beats `首领化白金独角兽` by reading with `叶绿光束`, and `黑猫魔能爆+彗星` can trade up for numbers advantage.” | inference | This is the central strategy claim, but its support is only the source-15 recommendation path plus derived move legality assumptions. No repo battle log or explicit matchup note independently confirms it. | `roco_pvp.db: teams(name='伊兰黑猫爆杀反热门队').win_condition/opener_plan/midgame_plan/endgame_plan`, `build_recommendations` for `伊兰亚龙` and `黑猫巫师` | Verify with durable user feedback logs, explicit replay evidence, or a dedicated matchup note file. Exclude from first MVP “counter” answers unless caveated as user strategy. |

## What the first MVP can safely say

Safe to answer as fact:

- highlighted spirit base typing, statline, and trait for `白金独角兽`, `黑猫巫师`, and `伊兰亚龙`
- roster membership for `洛神杯宝马队` and `狮鹫`

Safe to answer only with caveat:

- `雷暴折射独角兽队` roster and all of its recommended builds
- `伊兰黑猫爆杀反热门队` roster
- `折射` subtype-effect detail table
- `黑猫巫师` / `伊兰亚龙` special anti-meta build packages

Not safe to answer as fact in the first MVP:

- any opener/midgame/endgame plan as if it were a confirmed matchup truth
- any claim that a team “counters” `白金独角兽` or `恶魔狼` without explicit caveat
- any claim that depends on `叶绿光束` access for `伊兰亚龙` unless legality is separately verified

## Recommended filter for the next MVP implementation

Use this output rule in the first answer flow:

1. If a claim comes from `spirits` hard profile fields backed by BWiki-oriented sources, show it as fact.
2. If a claim comes from `team_members`, `build_recommendations`, `core_rules`, or team operation fields with `recommendation` / `inference`, show the source label inline.
3. If a build depends on `spirit_skill_access.source_kind` like `type_change_or_pvp_build` or `boss_bloodline_or_pvp_build`, downgrade to `working assumption`.
4. If the only support is a local strategy source like `本地 PVP 知识库` or `用户实战思路-*`, never surface it as uncaveated fact.

## Verification used for this audit

- read-only repo inspection of the files listed above
- read-only `sqlite3` queries against `roco_pvp.db` for `sources`, `spirits`, `teams`, `team_members`, `build_recommendations`, `spirit_skill_access`, and `core_rules`

