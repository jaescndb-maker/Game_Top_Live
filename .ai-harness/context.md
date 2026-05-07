# Game 项目交接摘要

## 项目目标

目标是构建一个可供 AI agent / 主播检索和推理的《洛克王国世界》PVP知识库，支持：

- 查询精灵六维、属性、特性、技能池。
- 查询队伍构筑、性格、个体资质、技能搭配。
- 查询系别克制与双系弱点。
- 针对热门队/热门核心，例如白金独角兽、恶魔狼/狼王、岚鸟、圣羽翼王、高速闪击队，生成对策。
- 形成“主播式”高观赏度 PVP 理解，而不是只复述攻略。

## 事实

### 当前工作区

根目录：`/Users/bendong/Documents/CodeX/Game`

主要文件：

- `roco_pvp.db`  
  当前主数据库，SQLite 格式。
- `pvp_hot_team_spirit_stats.csv`  
  最初整理的热门队精灵六维 CSV。
- `pvp_knowledge/README.md`
- `pvp_knowledge/spirits.md`
- `pvp_knowledge/teams.md`
- `pvp_knowledge/matchups.md`
- `pvp_database/schema.sql`
- `pvp_database/seed_core_rules.sql`
- `pvp_database/import_from_markdown.js`
- `pvp_database/supplement_unicorn_thunder.js`
- `pvp_database/supplement_custom_team.js`
- `pvp_database/README.md`

当前数据库规模：

```text
spirits       75
skills        245
teams         25
builds        97
type_matchups 324
```

已安装可视化工具：

```text
/Applications/DB Browser for SQLite.app
```

### 数据库设计事实

数据库为单文件 SQLite：

```text
roco_pvp.db
```

核心表包括：

- `sources`
- `core_rules`
- `element_types`
- `type_matchups`
- `spirits`
- `skills`
- `spirit_skill_access`
- `teams`
- `team_members`
- `build_recommendations`
- `matchup_notes`

视图包括：

- `v_spirit_full_profile`
- `v_team_build_sheet`
- `v_type_weaknesses`
- `v_skill_options_by_type_change`

FTS 表包括：

- `skills_fts`
- `spirits_fts`
- `matchup_fts`

### 已入库基础规则

已入库 18 系：

```text
普通、草、火、水、光、地、冰、龙、电、毒、虫、武、翼、萌、幽、恶、幻、机械
```

已入库 18x18 克制矩阵，共 324 条。

已入库核心规则：

- 单系克制 2 倍，抵抗 0.5 倍。
- 双系按组合计算；当前数据库对双重克制采用 3 倍口径。
- 技能需要手动调整，已学技能不会自动覆盖。
- 性格影响属性，性格减益项可调整。
- 资质培养逻辑：输出堆主攻/速度，防御轮转堆生命/双防，功能位先保证能活着放关键技能。
- 精灵可通过系别、血脉、形态、技能石等条件获得技能，数据库通过 `spirit_skill_access` 表记录来源条件。

### 已补充的重要队伍

数据库中近期新增/修正的队伍包括：

- `独角兽进攻修正版（临时）`
- `雷暴折射独角兽队`
- `伊兰黑猫高攻反热门队`
- `伊兰黑猫爆杀反热门队`

最后一次重点队伍是：

```text
伊兰黑猫爆杀反热门队
```

其配置为：

| 精灵 | 定位 | 推荐技能 |
|---|---|---|
| 伊兰亚龙 | 叶绿光束反首领白金 / 魔攻清场 | 叶绿光束 / 龙吟 / 升龙咆哮 / 湮灭 |
| 黑猫巫师 | 魔能爆彗星换命核心 | 魔能爆 / 彗星 / 嗜痛 / 音爆 |
| 圣剑-X | 厚攻物理收割 | 齿轮切开 / 力量增效 / 啮合传递 / 先发制人 |
| 音速犬 | 高速物攻爆破 | 力量增效 / 热身 / 火云车 / 当头棒喝 |
| 绒光优优 | 光地反狼王 / 限制换人 | 放晴 / 天光 / 热砂 / 流沙 |
| 魔力猫 | 草光补盲 / 反独角兽狼王 | 叶绿光束 / 光能聚集 / 徒长 / 丰饶 |

## 假设

- “首领白金独角兽”是当前需要重点反制的热门核心之一。
- “狼王”在当前对话中主要按恶/毒核心或类似恶魔狼方向理解。
- 用户更重视直播观感、爆点和高攻博弈，而不是保守稳定轮转。
- `魔能爆 + 彗星` 的黑猫巫师打法被用户认可，优先级高于常规保守魔攻表。
- `伊兰亚龙 + 叶绿光束` 是用户认可的反首领白金独角兽打法，虽然这依赖技能来源/系别变更机制，需要继续用硬源补强。

## 推断

- 旧的 `洛神杯宝马队` 不适合作为直接上分推荐。用户反馈按此前推荐连输 3 把，问题是输出端不足、白金独角兽缺能量、全队偏防。
- “高速闪击队”不是岚鸟单点问题，而是包含岚鸟、圣羽翼王、皇家狮鹫、音速犬等高速度/先手链的体系问题。
- 反高速闪击队不能只靠小皮球；更体系化的答案是高速冰系刹车位，例如卡瓦重，用 `冰捆缚 / 暴风雪 / 速冻 / 丰饶` 拆翼系高速链。
- 对于主播内容，技能表不能只追求安全，还要突出读换、秒杀、换命、一换二等高观赏度博弈点。
- 当前数据库对技能“系别来源”的建模还不够精确，部分推荐依赖用户实战思路和攻略观点。

## 已完成内容

1. 建立 Markdown 知识库：
   - 精灵档案
   - 阵容运营
   - 对位笔记
   - 早期热门队 CSV

2. 建立 SQLite 数据库：
   - schema
   - 基础规则
   - 系别克制矩阵
   - 精灵、技能、队伍、配招、对位笔记
   - FTS 全文检索

3. 补充雷暴/折射独角兽相关数据：
   - 迪莫
   - 水灵
   - 闪电鳗鱼
   - 星光狮
   - 号子鱼/圆号鱼
   - 魔力猫

4. 补充用户自定义队相关数据：
   - 伊兰亚龙
   - 黑猫巫师完整技能池
   - 圣剑-X完整技能池
   - 音速犬完整技能池
   - 绒光优优完整技能池
   - 落陨星兔完整技能池

5. 写入多版队伍推荐与复盘：
   - 防守宝马队失败复盘
   - 独角兽进攻修正版
   - 雷暴折射独角兽队
   - 伊兰黑猫高攻反热门队
   - 伊兰黑猫爆杀反热门队

6. 重要查询已验证：
   - 白金独角兽队一图表
   - 火系攻击水/草/机械倍率
   - 白金独角兽被克制系别
   - 技能 FTS 检索“驱散”
   - 推荐技能是否存在于技能来源表

## 未完成任务

1. 数据可重建性不足  
   部分后期修正是直接写入 `roco_pvp.db` 的 SQL，不完全由脚本重建。尤其是：
   - `伊兰黑猫高攻反热门队`
   - `伊兰黑猫爆杀反热门队`
   - 用户反馈复盘数据
   - `魔能爆`、`叶绿光束` 特定来源关系

2. 技能系别解析不完整  
   当前 `skills.element_type` 不一定完整。很多技能只存了名称、能耗、类型、威力、效果，但未准确解析技能所属系别。

3. 机制验证不足  
   例如：
   - 伊兰亚龙如何合法获得 `叶绿光束`
   - 黑猫巫师 `魔能爆` 与首领血脉/技能来源的准确关系
   - 系别变更如何影响技能池
   - “首领化白金独角兽”具体属性、血脉、抗性、常见配置

4. 高速闪击队仍需正式建模  
   已讨论岚鸟、圣羽翼王、皇家狮鹫、音速犬，但数据库里未必完整补齐岚鸟数据。

5. 数据来源可信度需要再审计  
   当前部分来源为攻略站、用户实战反馈、推断，不应混同为 BWiki 硬事实。

## 风险

- **攻略污染风险**：部分推荐来自攻略或用户实战，不能当作官方硬数据。
- **技能合法性风险**：部分“通过系别变化获得技能”的推荐需要继续验证。
- **版本变化风险**：《洛克王国世界》PVP环境、热门队和技能数值可能随版本变化。
- **数据库不可重建风险**：直接 SQL 写入的变更若不固化成脚本，重新运行 `import_from_markdown.js` 可能丢失后续修正。
- **系别克制倍率风险**：双重克制当前采用 3 倍口径，需确认游戏真实计算是否如此。
- **主播策略风险**：高爆队观感强，但稳定性可能低于保守队；需要用实战胜率和对局录像反馈修正。

## 约束

- 当前工作区可写路径：`/Users/bendong/Documents/CodeX/Game`
- 网络访问受限，抓 BWiki/攻略页需要审批或使用已批准脚本：
  - `node pvp_database/supplement_custom_team.js`
  - `node pvp_database/supplement_unicorn_thunder.js`
- 不应把未经验证的技能来源标记为 `fact`。
- 不应把“推荐队”当作唯一最优解，应保留 `source_type`：
  - `fact`
  - `recommendation`
  - `inference`
- 用户偏好已经很明确：少防御、多输出、重视博弈技能和直播观感。

## 验收方式

### 数据库结构验收

运行：

```bash
sqlite3 roco_pvp.db "SELECT 'spirits', count(*) FROM spirits UNION ALL SELECT 'skills', count(*) FROM skills UNION ALL SELECT 'teams', count(*) FROM teams UNION ALL SELECT 'builds', count(*) FROM build_recommendations UNION ALL SELECT 'type_matchups', count(*) FROM type_matchups;"
```

当前应接近：

```text
spirits|75
skills|245
teams|25
builds|97
type_matchups|324
```

### 队伍一图表验收

运行：

```sql
SELECT slot, spirit_name, role_in_team, nature_primary, nature_alternative,
       aptitude_priority, dump_stats, recommended_skills
FROM v_team_build_sheet
WHERE team_name='伊兰黑猫爆杀反热门队'
ORDER BY slot;
```

应返回 6 只：

```text
伊兰亚龙、黑猫巫师、圣剑-X、音速犬、绒光优优、魔力猫
```

### 推荐技能合法性验收

对某队所有 `recommended_skills` 拆分后，确认每个技能都能在：

```text
skills
spirit_skill_access
```

中查到。

之前已对 `伊兰黑猫爆杀反热门队` 做过检查，结果为：

```json
{
  "checked": 6,
  "missing": []
}
```

### 系别克制验收

示例：

```sql
SELECT attacking_type, received_multiplier
FROM v_type_weaknesses
WHERE spirit_name='白金独角兽' AND received_multiplier > 1;
```

应能返回白金独角兽被克制系别。

### FTS 检索验收

示例：

```sql
SELECT skills.name, skills.effect_text
FROM skills_fts
JOIN skills ON skills_fts.rowid = skills.id
WHERE skills_fts MATCH '驱散';
```

应能返回 `晒太阳`、`飞羽`、`倾泻` 等相关技能。

## 3-5 个最小可验证下一步

1. **把后期直接 SQL 修正固化成脚本**  
   新增脚本，例如：
   `pvp_database/supplement_user_feedback_builds.js`  
   把 `伊兰黑猫爆杀反热门队`、`魔能爆`、`叶绿光束` 等写入逻辑脚本化。  
   验收：删除并重建 `roco_pvp.db` 后，这些队伍仍存在。

2. **补齐岚鸟数据**  
   当前对高速闪击队有推断，但岚鸟未正式入库。  
   验收：`SELECT * FROM spirits WHERE name='岚鸟';` 能返回属性、六维、特性、技能。

3. **补齐技能系别解析**  
   更新抓取脚本，从 BWiki 技能图标或页面结构提取 `skills.element_type`。  
   验收：核心推荐技能如 `叶绿光束`、`魔能爆`、`天光`、`热砂`、`齿轮切开` 都有明确 `element_type`。

4. **验证系别变更获得技能的合法路径**  
   为 `伊兰亚龙 -> 叶绿光束`、`黑猫巫师 -> 魔能爆` 这类推荐补 `source_kind`、`required_type`、`required_bloodline` 的硬源。  
   验收：`spirit_skill_access` 中这些关系不是空泛 `recommendation`，而是有明确条件和来源。

5. **建立实战反馈表或日志**  
   新增 `battle_feedback` 表，记录：
   - 队伍
   - 对手体系
   - 胜负
   - 输点
   - 需修改技能
   - 用户反馈  
   验收：能查询“为什么旧宝马队被废弃”“高速闪击队怎么修正”“伊兰黑猫爆杀队当前风险”。
