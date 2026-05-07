# READ_ONLY_VALIDATION

## Scope

This document records a read-only validation pass against the current `roco_pvp.db` snapshot on `2026-05-07`. It compares the live database with:

- `.ai-harness/context.md` handoff counts and highlighted entities
- `docs/PRODUCT_REQUIREMENTS.md` MVP question scope

The goal here is auditability, not rebuildability. No source data, scripts, or database contents were overwritten.

## User-Relevant Result

### Facts

- The core handoff counts match the current database exactly: `spirits=75`, `skills=245`, `teams=25`, `build_recommendations=97`, `type_matchups=324`.
- The key views and FTS tables needed for the MVP query path exist: `v_spirit_full_profile`, `v_team_build_sheet`, `v_type_weaknesses`, `v_skill_options_by_type_change`, `skills_fts`, `spirits_fts`, `matchup_fts`.
- The highlighted `伊兰黑猫爆杀反热门队` is present in `v_team_build_sheet` with the six expected members and the expected recommended skills.
- The highlighted spirit set is only partially covered as exact database entities:
  - Present: `白金独角兽`, `恶魔狼`, `圣羽翼王`, `伊兰亚龙`, `黑猫巫师`, `圣剑-X`, `音速犬`, `绒光优优`, `魔力猫`
  - Missing as exact spirit names: `狼王`, `岚鸟`
- The highlighted team set is also only partially covered as exact team entities:
  - Present: `伊兰黑猫爆杀反热门队`, `伊兰黑猫高攻反热门队`, `独角兽进攻修正版（临时）`, `雷暴折射独角兽队`, `洛神杯宝马队`
  - Missing as exact team name: `高速闪击队`
  - Nearby substitute present: `高速压制队`
- The matchup layer is the weakest part for the MVP question set:
  - `matchup_notes` contains only one direct hit related to the highlighted handoff entities: `星陨狼王队`
  - Generic `高速队` coverage exists
  - Direct entries for `白金独角兽`, `恶魔狼`, `岚鸟`, `圣羽翼王`, and `高速闪击队` were not found in the current `matchup_notes` text search

### Assumptions

- For this validation, exact-name presence matters because the MVP question set in `docs/PRODUCT_REQUIREMENTS.md` is phrased around highlighted spirits, teams, and counter questions.
- `恶魔狼` may be the current concrete database entity behind the handoff shorthand `狼王`, but that is an interpretation, not an exact-name match.
- `高速压制队` may be the closest current database substitute for `高速闪击队`, but that is also an interpretation, not an exact-name match.

### Inferences

- The database is structurally usable for a first MVP that answers profile/build questions on the currently present highlighted entities.
- The database is not yet cleanly ready for a matchup-focused MVP answer path about all highlighted hot cores/teams, because exact matchup-note coverage is incomplete.
- The highest-risk MVP-critical records are present but still not hard-confirmed as facts:
  - `伊兰亚龙 -> 叶绿光束`
  - `黑猫巫师 -> 魔能爆`
  Both relations exist in `spirit_skill_access`, but only as `source_type='recommendation'`.

## Comparison To Handoff And Product Requirements

### Matches

- The handoff count brief is accurate for the current snapshot.
- The documented schema surface used by the MVP exists in the live database.
- The highlighted custom counter team `伊兰黑猫爆杀反热门队` is queryable as expected.

### Exact Mismatches

- Handoff-highlighted spirit names missing as exact `spirits.name` values: `狼王`, `岚鸟`
- Handoff-highlighted team name missing as exact `teams.name` value: `高速闪击队`
- MVP-critical matchup entities missing from current `matchup_notes` text hits: `白金独角兽`, `恶魔狼`, `岚鸟`, `圣羽翼王`, `高速闪击队`

### Uncertain But Present

- `狼王` may currently be represented by `恶魔狼` or by `星陨狼王队` references, but the database does not prove that equivalence directly.
- `高速闪击队` may currently be approximated by `高速压制队` and generic `怎么打高速队` notes, but the database does not label it that way directly.
- `伊兰亚龙 -> 叶绿光束` and `黑猫巫师 -> 魔能爆` are present as recommendation-layer skill-access records, not verified fact-layer records.

## Exact Commands And Outputs

### 1. Core count validation

Command:

```bash
sqlite3 roco_pvp.db <<'SQL'
.headers on
.mode box
SELECT 'spirits' AS item, COUNT(*) AS count FROM spirits
UNION ALL SELECT 'skills', COUNT(*) FROM skills
UNION ALL SELECT 'teams', COUNT(*) FROM teams
UNION ALL SELECT 'build_recommendations', COUNT(*) FROM build_recommendations
UNION ALL SELECT 'type_matchups', COUNT(*) FROM type_matchups
UNION ALL SELECT 'team_members', COUNT(*) FROM team_members
UNION ALL SELECT 'matchup_notes', COUNT(*) FROM matchup_notes
UNION ALL SELECT 'spirit_skill_access', COUNT(*) FROM spirit_skill_access;
SQL
```

Output:

```text
┌───────────────────────┬───────┐
│         item          │ count │
├───────────────────────┼───────┤
│ spirits               │ 75    │
│ skills                │ 245   │
│ teams                 │ 25    │
│ build_recommendations │ 97    │
│ type_matchups         │ 324   │
│ team_members          │ 150   │
│ matchup_notes         │ 12    │
│ spirit_skill_access   │ 1245  │
└───────────────────────┴───────┘
```

### 2. Key tables and views

Command:

```bash
sqlite3 roco_pvp.db <<'SQL'
.headers on
.mode box
SELECT name, type, tbl_name
FROM sqlite_master
WHERE name IN ('skills_fts','spirits_fts','matchup_fts','v_spirit_full_profile','v_team_build_sheet','v_type_weaknesses','v_skill_options_by_type_change')
ORDER BY type, name;
SQL
```

Output:

```text
┌────────────────────────────────┬───────┬────────────────────────────────┐
│              name              │ type  │            tbl_name            │
├────────────────────────────────┼───────┼────────────────────────────────┤
│ matchup_fts                    │ table │ matchup_fts                    │
│ skills_fts                     │ table │ skills_fts                     │
│ spirits_fts                    │ table │ spirits_fts                    │
│ v_skill_options_by_type_change │ view  │ v_skill_options_by_type_change │
│ v_spirit_full_profile          │ view  │ v_spirit_full_profile          │
│ v_team_build_sheet             │ view  │ v_team_build_sheet             │
│ v_type_weaknesses              │ view  │ v_type_weaknesses              │
└────────────────────────────────┴───────┴────────────────────────────────┘
```

### 3. Highlighted spirit coverage

Command:

```bash
sqlite3 roco_pvp.db <<'SQL'
.headers on
.mode box
WITH wanted(ord, name) AS (
  VALUES (1,'白金独角兽'),(2,'恶魔狼'),(3,'狼王'),(4,'岚鸟'),(5,'圣羽翼王'),(6,'伊兰亚龙'),(7,'黑猫巫师'),(8,'圣剑-X'),(9,'音速犬'),(10,'绒光优优'),(11,'魔力猫')
)
SELECT wanted.name,
       CASE WHEN spirits.name IS NOT NULL THEN 'present' ELSE 'missing' END AS status,
       COALESCE(spirits.type1 || COALESCE('/' || spirits.type2,''), '') AS types,
       COALESCE(CAST(spirits.needs_verification AS TEXT), '') AS needs_verification
FROM wanted
LEFT JOIN spirits ON spirits.name = wanted.name
ORDER BY wanted.ord;
SQL
```

Output:

```text
┌────────────┬─────────┬─────────┬────────────────────┐
│    name    │ status  │  types  │ needs_verification │
├────────────┼─────────┼─────────┼────────────────────┤
│ 白金独角兽 │ present │ 光/幽   │ 0                  │
│ 恶魔狼     │ present │ 恶/毒   │ 0                  │
│ 狼王       │ missing │         │                    │
│ 岚鸟       │ missing │         │                    │
│ 圣羽翼王   │ present │ 翼/草   │ 0                  │
│ 伊兰亚龙   │ present │ 龙/冰   │ 0                  │
│ 黑猫巫师   │ present │ 普通/武 │ 0                  │
│ 圣剑-X     │ present │ 机械/冰 │ 0                  │
│ 音速犬     │ present │ 火/草   │ 0                  │
│ 绒光优优   │ present │ 地/光   │ 0                  │
│ 魔力猫     │ present │ 草/光   │ 0                  │
└────────────┴─────────┴─────────┴────────────────────┘
```

### 4. Highlighted team coverage

Command:

```bash
sqlite3 roco_pvp.db <<'SQL'
.headers on
.mode box
WITH wanted(ord, name) AS (
  VALUES (1,'伊兰黑猫爆杀反热门队'),(2,'伊兰黑猫高攻反热门队'),(3,'独角兽进攻修正版（临时）'),(4,'雷暴折射独角兽队'),(5,'洛神杯宝马队'),(6,'高速闪击队'),(7,'高速压制队')
)
SELECT wanted.name,
       CASE WHEN teams.name IS NOT NULL THEN 'present' ELSE 'missing' END AS status,
       COALESCE(teams.source_type,'') AS source_type
FROM wanted
LEFT JOIN teams ON teams.name = wanted.name
ORDER BY wanted.ord;
SQL
```

Output:

```text
┌──────────────────────────┬─────────┬────────────────┐
│           name           │ status  │  source_type   │
├──────────────────────────┼─────────┼────────────────┤
│ 伊兰黑猫爆杀反热门队     │ present │ recommendation │
│ 伊兰黑猫高攻反热门队     │ present │ inference      │
│ 独角兽进攻修正版（临时） │ present │ inference      │
│ 雷暴折射独角兽队         │ present │ recommendation │
│ 洛神杯宝马队             │ present │ recommendation │
│ 高速闪击队               │ missing │                │
│ 高速压制队               │ present │ fact           │
└──────────────────────────┴─────────┴────────────────┘
```

### 5. Matchup entity coverage

Command:

```bash
sqlite3 roco_pvp.db <<'SQL'
.headers on
.mode box
WITH wanted(name) AS (
  VALUES ('白金独角兽'),('恶魔狼'),('狼王'),('岚鸟'),('圣羽翼王'),('高速闪击队'),('高速队')
)
SELECT wanted.name,
       CASE WHEN EXISTS (
         SELECT 1 FROM matchup_notes mn
         WHERE mn.topic LIKE '%' || wanted.name || '%'
            OR mn.representative_teams LIKE '%' || wanted.name || '%'
            OR mn.counterplay LIKE '%' || wanted.name || '%'
            OR mn.main_win_plan LIKE '%' || wanted.name || '%'
            OR mn.main_risk LIKE '%' || wanted.name || '%'
       ) THEN 'present' ELSE 'missing' END AS status
FROM wanted;
SQL
```

Output:

```text
┌────────────┬─────────┐
│    name    │ status  │
├────────────┼─────────┤
│ 白金独角兽 │ missing │
│ 恶魔狼     │ missing │
│ 狼王       │ present │
│ 岚鸟       │ missing │
│ 圣羽翼王   │ missing │
│ 高速闪击队 │ missing │
│ 高速队     │ present │
└────────────┴─────────┘
```

### 6. Team-build view validation

Command:

```bash
sqlite3 roco_pvp.db <<'SQL'
.headers on
.mode box
SELECT slot, spirit_name, role_in_team, nature_primary, aptitude_priority, dump_stats, recommended_skills
FROM v_team_build_sheet
WHERE team_name='伊兰黑猫爆杀反热门队'
ORDER BY slot;
SQL
```

Output:

```text
┌──────┬─────────────┬─────────────────────────────┬────────────────┬─────────────────────────┬────────────┬───────────────────────────────────────────┐
│ slot │ spirit_name │        role_in_team         │ nature_primary │    aptitude_priority    │ dump_stats │            recommended_skills             │
├──────┼─────────────┼─────────────────────────────┼────────────────┼─────────────────────────┼────────────┼───────────────────────────────────────────┤
│ 1    │ 伊兰亚龙    │ 叶绿光束反首领白金/魔攻清场 │ 保守           │ 魔攻 > 速度 > 生命      │ 物攻       │ 叶绿光束 / 龙吟 / 升龙咆哮 / 湮灭         │
│ 2    │ 黑猫巫师    │ 魔能爆彗星换命核心          │ 保守           │ 魔攻 > 生命 > 速度      │ 物攻       │ 魔能爆 / 彗星 / 嗜痛 / 音爆               │
│ 3    │ 圣剑-X      │ 厚攻物理收割                │ 固执           │ 物攻 > 生命 > 物防/魔防 │ 魔攻       │ 齿轮切开 / 力量增效 / 啮合传递 / 先发制人 │
│ 4    │ 音速犬      │ 高速物攻爆破                │ 开朗           │ 速度 > 物攻 > 生命      │ 魔攻       │ 力量增效 / 热身 / 火云车 / 当头棒喝       │
│ 5    │ 绒光优优    │ 光地反狼王/限制换人         │ 胆小           │ 速度 > 魔攻 > 生命      │ 物攻       │ 放晴 / 天光 / 热砂 / 流沙                 │
│ 6    │ 魔力猫      │ 草光补盲/反独角兽狼王       │ 保守           │ 魔攻 > 魔防 > 生命      │ 物攻       │ 叶绿光束 / 光能聚集 / 徒长 / 丰饶         │
└──────┴─────────────┴─────────────────────────────┴────────────────┴─────────────────────────┴────────────┴───────────────────────────────────────────┘
```

### 7. Weakness view validation

Command:

```bash
sqlite3 roco_pvp.db <<'SQL'
.headers on
.mode box
SELECT attacking_type, received_multiplier
FROM v_type_weaknesses
WHERE spirit_name='白金独角兽' AND received_multiplier > 1
ORDER BY received_multiplier DESC, attacking_type;
SQL
```

Output:

```text
┌────────────────┬─────────────────────┐
│ attacking_type │ received_multiplier │
├────────────────┼─────────────────────┤
│ 幽             │ 3.0                 │
│ 光             │ 2.0                 │
│ 草             │ 2.0                 │
└────────────────┴─────────────────────┘
```

### 8. FTS validation

Command:

```bash
sqlite3 roco_pvp.db <<'SQL'
.headers on
.mode box
SELECT skills.name, skills.effect_text
FROM skills_fts
JOIN skills ON skills_fts.rowid = skills.id
WHERE skills_fts MATCH '驱散';
SQL
```

Output:

```text
┌──────────┬────────────────────────────────────────────────────────────┐
│   name   │                        effect_text                         │
├──────────┼────────────────────────────────────────────────────────────┤
│ 晒太阳   │ 驱散敌方所有增益。                                         │
│ 焚毁     │ 造成魔伤，驱散敌方所有印记。                               │
│ 飞羽     │ 迅捷，驱散敌方1种增益。                                    │
│ 洗礼     │ 驱散自己的减益，并获得全技能能耗-1。                       │
│ 焚烧烙印 │ 驱散双方所有印记，每驱散1层，敌方获得5层灼烧。             │
│ 生日蛋糕 │ 驱散自己的减益，自己的增益翻倍。                           │
│ 食腐     │ 驱散敌方印记，每层印记回复自己10%生命。                    │
│ 倾泻     │ 造成魔伤，若本次攻击未被防御技能应对，则驱散双方所有印记。 │
└──────────┴────────────────────────────────────────────────────────────┘
```

### 9. High-risk skill-access validation

Command:

```bash
sqlite3 roco_pvp.db <<'SQL'
.headers on
.mode box
SELECT s.name AS spirit_name, sk.name AS skill_name, ssa.source_kind, COALESCE(ssa.required_type,'') AS required_type,
       COALESCE(ssa.required_bloodline,'') AS required_bloodline, COALESCE(ssa.required_form,'') AS required_form,
       ssa.source_type
FROM spirit_skill_access ssa
JOIN spirits s ON s.id = ssa.spirit_id
JOIN skills sk ON sk.id = ssa.skill_id
WHERE (s.name='伊兰亚龙' AND sk.name='叶绿光束')
   OR (s.name='黑猫巫师' AND sk.name='魔能爆')
ORDER BY spirit_name, skill_name, source_kind;
SQL
```

Output:

```text
┌─────────────┬────────────┬─────────────────────────────┬───────────────┬────────────────────┬───────────────┬────────────────┐
│ spirit_name │ skill_name │         source_kind         │ required_type │ required_bloodline │ required_form │  source_type   │
├─────────────┼────────────┼─────────────────────────────┼───────────────┼────────────────────┼───────────────┼────────────────┤
│ 伊兰亚龙    │ 叶绿光束   │ type_change_or_pvp_build    │ 草            │                    │               │ recommendation │
│ 黑猫巫师    │ 魔能爆     │ boss_bloodline_or_pvp_build │ 普通          │ 首领血脉           │               │ recommendation │
└─────────────┴────────────┴─────────────────────────────┴───────────────┴────────────────────┴───────────────┴────────────────┘
```

## Smallest Concrete Next Fix Tasks

1. Create the source-confidence audit requested by `.ai-harness/tasks/004-audit-source-confidence.md`, starting with `白金独角兽`, `恶魔狼/狼王`, `伊兰黑猫爆杀反热门队`, `伊兰亚龙 -> 叶绿光束`, and `黑猫巫师 -> 魔能爆`.
2. Add or normalize exact-name entity coverage for `狼王`, `岚鸟`, and `高速闪击队`, or explicitly document the alias mapping if `恶魔狼` and `高速压制队` are intended stand-ins.
3. Add MVP-critical `matchup_notes` coverage for `白金独角兽`, `恶魔狼/狼王`, `岚鸟`, `圣羽翼王`, and the intended fast-offense team label so matchup answers can be grounded locally.
4. Preserve the existing read-only path and do not regenerate `roco_pvp.db` until the above entity and source-confidence gaps are documented, because the current task goal was validation, not rebuild.
