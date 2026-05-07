# PVP Asset Audit

日期：2026-05-07

## 目标

盘点当前仓库内已有的 PVP 知识库资产，并区分：

- 哪些文件是当前数据库的直接输入或基础规则载体。
- 哪些文件是数据库或策略内容的派生结果。
- 哪些文件只是脚本或说明文档。
- 哪些内容可以视为“仓库内当前最接近权威的本地源”，哪些只能视为派生或辅助材料。

## 已确认事实

- 仓库当前主要资产包括 `roco_pvp.db`、`pvp_knowledge/`、`pvp_database/`、`pvp_hot_team_spirit_stats.csv`、`docs/PROJECT_BRIEF.md`。
- `pvp_database/import_from_markdown.js` 会读取 `pvp_knowledge/spirits.md`、`pvp_knowledge/teams.md`、`pvp_knowledge/matchups.md` 和 `pvp_hot_team_spirit_stats.csv`，并写入 `roco_pvp.db`。
- `pvp_database/seed_core_rules.sql` 定义并写入 `sources`、`core_rules`、18 系别以及 18x18 克制矩阵。
- `roco_pvp.db` 当前只读核验结果与 handoff 一致：`spirits=75`、`skills=245`、`teams=25`、`build_recommendations=97`、`type_matchups=324`。
- `teams` 中的 `source_type` 分布为：`fact=15`、`recommendation=8`、`inference=2`。
- `build_recommendations` 中的 `source_type` 分布为：`inference=83`、`recommendation=14`。
- `matchup_notes` 中的 `source_type` 分布为：`inference=11`、`recommendation=1`。
- `spirits.needs_verification = 1` 的记录数为 `3`。

## 资产清单

| 路径 | 标签 | 当前角色 | 权威性判断 | 依据 |
|---|---|---|---|---|
| `roco_pvp.db` | derived data | 当前可查询成品数据库；承载表、视图、FTS 索引和后续补丁结果。 | 非原始权威源；它是多个输入和脚本执行后的聚合结果。 | schema、seed、import、supplement 脚本都以它为输出或写入目标。 |
| `pvp_knowledge/spirits.md` | source data | 精灵属性、六维、特性、技能摘录的本地事实底表，同时混有定位/机制标签。 | 混合型；硬数据段接近本地权威源，定位和机制标签是派生整理。 | README 明确“精灵六维、特性、技能来自 BWiki”，同时表内存在“定位”“关键机制”等整理字段。 |
| `pvp_knowledge/teams.md` | source data | 队伍名单、运营模板、推荐配招与对局描述的主输入。 | 混合型；队伍成员表可视为本地源输入，运营文字和推荐大多不是硬事实。 | README 明确成员优先来自 BWiki/热门队整理，运营思路来自结构推断和攻略参考。 |
| `pvp_knowledge/matchups.md` | source data | 常见体系对位、克制链、换人节点的主输入。 | 非权威硬源；主要是推断和复盘辅助材料。 | 文件内容本身是“应对要点”和问答样例，数据库中对应 `matchup_notes` 也几乎全是 `inference`。 |
| `pvp_hot_team_spirit_stats.csv` | source data | 最早一批热门队精灵六维底表；导入链路的直接输入之一。 | 有限权威；它是本地静态摘录，不等于外部官方原始源。 | `pvp_knowledge/README.md` 将其定义为“最初 38 只热门队精灵六维底表”。 |
| `pvp_database/schema.sql` | script | 数据库结构定义：表、视图、唯一索引、FTS。 | 权威结构定义，但不是业务数据源。 | 直接定义所有 SQLite 对象。 |
| `pvp_database/seed_core_rules.sql` | script | 基础规则、来源、18 系别、克制矩阵的写入脚本。 | 对“本仓库如何落库这些规则”是权威脚本；对外部事实本身仍是转录。 | 文件直接插入 `sources`、`core_rules`、`element_types`、`type_matchups`。 |
| `pvp_database/import_from_markdown.js` | script | 从 Markdown/CSV 派生结构化记录并重建数据库主体。 | 非数据源；它定义的是派生逻辑。 | 代码读取 Markdown/CSV 后写入 `spirits`、`skills`、`teams`、`build_recommendations`、`matchup_notes`。 |
| `pvp_database/supplement_unicorn_thunder.js` | script | 通过抓取外部页面并直接写库，补充雷暴独角兽相关组件。 | 非权威数据源；是后补脚本，且依赖外部抓取与本地推断。 | 脚本内含网络抓取、技能/角色标签推断、`build_recommendations` 写入。 |
| `pvp_database/supplement_custom_team.js` | script | 通过抓取外部页面并直接写库，补充自定义队相关精灵与默认配招。 | 非权威数据源；是后补脚本，且混合事实抓取与推断配招。 | 脚本直接 upsert `spirits`、`skills`、`spirit_skill_access`、`build_recommendations`。 |
| `pvp_knowledge/README.md` | documentation | 说明知识库边界、来源和“事实/观点/推断”使用原则。 | 权威说明文档，不是业务数据。 | 明确写出来源分层与待核清单。 |
| `pvp_database/README.md` | documentation | 说明数据库目标、构建方式、查询示例和 `source_type` 边界。 | 权威说明文档，不是业务数据。 | 明确写出 `fact / recommendation / inference` 的落库边界。 |
| `docs/PROJECT_BRIEF.md` | documentation | 当前项目状态、风险和下一步摘要。 | 辅助文档；不是源数据。 | 内容是项目 briefing，不参与导入。 |
| `.ai-harness/context.md` | documentation | 本地 handoff 状态说明，记录规模、风险和历史补充。 | 辅助文档；可作为交接事实来源，不是知识库输入。 | 文件描述当前库规模与已完成工作，但不参与构建。 |

## 权威性结论

### 1. 当前仓库里最接近“本地权威源”的资产

- `pvp_knowledge/spirits.md`
- `pvp_knowledge/teams.md`
- `pvp_knowledge/matchups.md`
- `pvp_hot_team_spirit_stats.csv`
- `pvp_database/seed_core_rules.sql`

这些文件的共同点是：它们要么被导入脚本直接读取，要么直接定义基础规则并落库。它们是“当前仓库内部可追溯输入”，但不等于外部官方原始来源。

### 2. 明确属于派生或支持材料的资产

- `roco_pvp.db`
- `pvp_database/import_from_markdown.js`
- `pvp_database/supplement_unicorn_thunder.js`
- `pvp_database/supplement_custom_team.js`
- 所有 `README` / brief / handoff 文档

原因：

- `roco_pvp.db` 是聚合结果，不是单一原始源。
- 三个脚本定义的是“如何生成/补充数据”，不是事实本身。
- 文档解释边界和状态，但不直接构成数据库内容。

### 3. 哪些内容不能当作硬事实

- `teams.md` 中的运营模板、优势/劣势对局、读换节点。
- `matchups.md` 的大部分内容。
- 大多数 `build_recommendations`。
- supplement 脚本里按统计和技能文本自动推导出的角色标签、机制标签、默认配招。

原因是这些内容要么已经在库里标记为 `recommendation` / `inference`，要么从文件结构上就属于推断整理。

## 最小只读校验命令集

下面这组命令足以在不改库的前提下确认“当前数据库内容是否与仓库描述一致”。

### 1. 确认数据库对象存在

```bash
sqlite3 -readonly roco_pvp.db ".tables"
```

验证目标：确认核心表、视图、FTS 表确实存在。

### 2. 确认核心规模

```bash
sqlite3 -readonly roco_pvp.db "
SELECT 'spirits', COUNT(*) FROM spirits
UNION ALL SELECT 'skills', COUNT(*) FROM skills
UNION ALL SELECT 'teams', COUNT(*) FROM teams
UNION ALL SELECT 'build_recommendations', COUNT(*) FROM build_recommendations
UNION ALL SELECT 'type_matchups', COUNT(*) FROM type_matchups
UNION ALL SELECT 'matchup_notes', COUNT(*) FROM matchup_notes
UNION ALL SELECT 'sources', COUNT(*) FROM sources;
"
```

验证目标：确认当前库规模，尤其是 `75 / 245 / 25 / 97 / 324` 这些关键计数。

### 3. 确认事实、推荐、推断的落库分布

```bash
sqlite3 -readonly roco_pvp.db "
SELECT source_type, COUNT(*) FROM teams GROUP BY source_type
UNION ALL
SELECT 'build:' || source_type, COUNT(*) FROM build_recommendations GROUP BY source_type
UNION ALL
SELECT 'matchup:' || source_type, COUNT(*) FROM matchup_notes GROUP BY source_type;
"
```

验证目标：确认数据库确实把“事实”和“推断/推荐”分开存储，而不是全部混成硬源。

### 4. 确认待核数据仍被标记

```bash
sqlite3 -readonly roco_pvp.db "
SELECT COUNT(*) AS needs_verification
FROM spirits
WHERE needs_verification = 1;
"
```

验证目标：确认未核实精灵没有被伪装成确定数据。

### 5. 确认来源表当前内容

```bash
sqlite3 -readonly roco_pvp.db "
SELECT name, source_type, reliability
FROM sources
ORDER BY id;
"
```

验证目标：确认当前库里登记了哪些事实源、攻略源和本地推断源。

## 已核验结果

- `.tables` 可见核心表、视图和 FTS 表。
- `spirits=75`
- `skills=245`
- `teams=25`
- `build_recommendations=97`
- `type_matchups=324`
- `matchup_notes=12`
- `sources=15`
- `teams` 分布：`fact=15`、`recommendation=8`、`inference=2`
- `build_recommendations` 分布：`inference=83`、`recommendation=14`
- `matchup_notes` 分布：`inference=11`、`recommendation=1`
- `spirits.needs_verification=3`

## 假设与未知项

### 假设

- 本审计把“是否为数据库直接输入或基础规则载体”作为“source data”的判断标准，而不是把“是否来自外部官网”作为唯一标准。
- `.ai-harness/context.md` 虽然不是 `rg --files` 默认清单的一部分，但它属于当前工作区可读取文件，因此纳入 handoff 资产说明。

### 未知

- 仓库内无法仅凭现有文件精确还原：哪些具体记录是“后来直接写入 `roco_pvp.db`”而未完整沉淀回脚本。
- `pvp_hot_team_spirit_stats.csv` 每一行是否都仍与外部最新来源一致，当前仓库内没有二次校验材料。
- `teams.md` 与 supplement 脚本生成的推荐内容中，哪些条目已经被用户实战修正但尚未回写文档，现有文件无法完全证明。

## 审计结论

当前仓库的 PVP 资产分成四层最清楚：

1. 本地输入源：`pvp_knowledge/*.md`、`pvp_hot_team_spirit_stats.csv`、`pvp_database/seed_core_rules.sql`
2. 派生逻辑：`schema.sql`、`import_from_markdown.js`、两个 supplement 脚本
3. 派生成果：`roco_pvp.db`
4. 说明与交接：两个 `README`、`PROJECT_BRIEF.md`、`.ai-harness/context.md`

其中真正需要谨慎对待的是第二层和第三层：它们把硬事实、攻略建议和推断一起组织成可查询结果，因此查询数据库时必须继续依赖 `source_type` 和 `needs_verification` 来区分可信边界。
