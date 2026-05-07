# 洛克王国世界 PVP 检索数据库

目标文件：`../roco_pvp.db`

这个数据库把 PVP 知识拆成可查询的事实层、推荐层和推断层。它不是简单攻略摘抄，而是先入库基础规则：18 系克制、技能栏调整、性格修改、资质培养逻辑，以及“精灵可以通过系别/血脉/形态/技能石获得技能”的条件关系。

## 文件

- `schema.sql`：SQLite 表、视图、FTS5 全文索引。
- `seed_core_rules.sql`：基础规则、来源、18 系克制矩阵。
- `import_from_markdown.js`：从 `pvp_knowledge/*.md` 和 CSV 派生结构化数据。
- `../roco_pvp.db`：生成后的本地数据库。

## 构建

```bash
node pvp_database/import_from_markdown.js
```

## 常用查询

白金独角兽核心队一图表：

```sql
SELECT slot, spirit_name, nature_primary, aptitude_priority, dump_stats, recommended_skills
FROM v_team_build_sheet
WHERE team_name = '洛神杯宝马队'
ORDER BY slot;
```

火系攻击水/草/机械倍率：

```sql
SELECT attacking_type, defending_type, multiplier
FROM type_matchups
WHERE attacking_type = '火' AND defending_type IN ('水','草','机械');
```

查询双系精灵被什么系克制：

```sql
SELECT attacking_type, received_multiplier
FROM v_type_weaknesses
WHERE spirit_name = '白金独角兽' AND received_multiplier > 1
ORDER BY received_multiplier DESC, attacking_type;
```

检索技能效果：

```sql
SELECT skills.name, skills.effect_text
FROM skills_fts
JOIN skills ON skills_fts.rowid = skills.id
WHERE skills_fts MATCH '驱散';
```

按系别变化查看可能适配技能：

```sql
SELECT spirit_name, target_type, skill_name, effect_text, source_kind
FROM v_skill_options_by_type_change
WHERE spirit_name = '白金独角兽' AND target_type = '光';
```

## 数据边界

- `fact`：BWiki、系别克制、技能调整等硬数据或基础规则。
- `recommendation`：攻略中明确给出的性格/配招/培养建议。
- `inference`：根据六维、技能、队伍职责推断出的主播用 PVP 结论。

待核精灵会保留在 `spirits.needs_verification = 1`，不会生成确定培养推荐。
