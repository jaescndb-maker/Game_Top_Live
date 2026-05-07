PRAGMA foreign_keys = ON;

INSERT INTO sources (name, url, source_type, reliability, fetched_at, notes) VALUES
('BWiki 阵容与精灵图鉴', 'https://wiki.biligame.com/rocom/%E9%98%B5%E5%AE%B9%E4%B8%80%E8%A7%88', 'fact', 5, '2026-05-06', '精灵、技能、阵容硬数据优先来源。'),
('游侠手游 18系克制关系', 'https://m.ali213.net/news/gl2603/1757747.html', 'fact', 4, '2026-05-06', '用于基础系别克制表，和同类转载源交叉校验。'),
('PP助手 技能调整规则', 'https://wap.pp.cn/news/1058056.html', 'fact', 3, '2026-05-06', '技能栏需手动调整，已学技能不会覆盖。'),
('PP助手 性格修改规则', 'https://wap.pp.cn/news/993297.html', 'fact', 3, '2026-05-06', '相框残片只能修改减益项，不能重置增益项。'),
('biubiu 资质培养规则', 'https://www.biubiu001.com/news/176853.html', 'recommendation', 3, '2026-05-06', '资质培养思路参考，最终按PVP职责推断落库。'),
('本地 PVP 知识库', '../pvp_knowledge', 'inference', 3, '2026-05-06', '由本地Markdown提炼的阵容运营、培养推荐和对位推断。'),
('游民星空/NGA 阵容参考', 'https://www.gamersky.com/handbook/202604/2118830.shtml', 'recommendation', 3, '2026-05-06', '新热队与部分配队观点参考。'),
('琉璃水母毒队攻略参考', 'https://wap.pp.cn/news/1063663.html', 'recommendation', 3, '2026-05-06', '毒队配队观点参考。')
ON CONFLICT(name) DO NOTHING;

INSERT INTO core_rules (rule_key, category, rule_text, source_id, source_type) VALUES
('type_count', 'element', '每只精灵通常拥有1到2个系别；属性克制和抵抗会直接影响伤害倍率。', 2, 'fact'),
('type_multiplier_single', 'element', '单系克制造成2倍伤害，被抵抗造成0.5倍伤害，无关系为1倍。', 2, 'fact'),
('type_multiplier_dual', 'element', '双系精灵按两个防守系别分别计算；双重抵抗为0.25倍。若两个系别都被同一攻击系克制，按当前攻略口径记为3倍。', 2, 'fact'),
('skill_manual_adjustment', 'skill', '已学会的新技能不会自动进入战斗技能栏，玩家需要手动调整四格技能栏。', 3, 'fact'),
('skill_not_forgotten', 'skill', '精灵掌握新技能后，原有技能不会被覆盖或遗忘，可在技能调整界面自由编排。', 3, 'fact'),
('type_change_skill_access', 'skill', '精灵可以通过系别、血脉、形态、技能石等条件获得或适配技能；数据库必须记录技能来源条件，不能把技能池视为固定四招。', 6, 'inference'),
('nature_affects_stats', 'nature', '性格会影响属性加成和减益，是PVP培养的重要条件。', 4, 'fact'),
('nature_shard_limit', 'nature', '相框残片只能调整性格中的减益属性，不能随意生成新的增益属性。', 4, 'fact'),
('aptitude_output_rule', 'aptitude', '输出精灵优先主攻项和速度：物攻输出堆物攻/速度，魔攻输出堆魔攻/速度；速度天生太低时改堆生命和防御稳定出手。', 5, 'recommendation'),
('aptitude_defense_rule', 'aptitude', '防御轮转精灵优先生命、物防、魔防；输出项只保留足够威胁，不作为第一培养目标。', 5, 'recommendation'),
('aptitude_support_rule', 'aptitude', '功能精灵先保证能活着放出关键技能，再考虑速度或输出。', 6, 'inference')
ON CONFLICT(rule_key) DO NOTHING;

INSERT INTO element_types (name, sort_order) VALUES
('普通', 1), ('草', 2), ('火', 3), ('水', 4), ('光', 5), ('地', 6),
('冰', 7), ('龙', 8), ('电', 9), ('毒', 10), ('虫', 11), ('武', 12),
('翼', 13), ('萌', 14), ('幽', 15), ('恶', 16), ('幻', 17), ('机械', 18)
ON CONFLICT(name) DO NOTHING;

-- All neutral matchups are inserted first; explicit exceptions below overwrite to 0.5 or 2.0.
INSERT OR IGNORE INTO type_matchups (attacking_type, defending_type, multiplier, source_id, notes)
SELECT atk.name, def.name, 1.0, 2, 'neutral/default'
FROM element_types atk
CROSS JOIN element_types def;

-- 2x attacking relationships.
UPDATE type_matchups SET multiplier = 2.0, notes = '克制' WHERE attacking_type = '草' AND defending_type IN ('水','光','地');
UPDATE type_matchups SET multiplier = 2.0, notes = '克制' WHERE attacking_type = '火' AND defending_type IN ('草','冰','虫','机械');
UPDATE type_matchups SET multiplier = 2.0, notes = '克制' WHERE attacking_type = '水' AND defending_type IN ('火','地','机械');
UPDATE type_matchups SET multiplier = 2.0, notes = '克制' WHERE attacking_type = '光' AND defending_type IN ('幽','恶');
UPDATE type_matchups SET multiplier = 2.0, notes = '克制' WHERE attacking_type = '地' AND defending_type IN ('火','冰','电','毒');
UPDATE type_matchups SET multiplier = 2.0, notes = '克制' WHERE attacking_type = '冰' AND defending_type IN ('草','地','龙','翼');
UPDATE type_matchups SET multiplier = 2.0, notes = '克制' WHERE attacking_type = '龙' AND defending_type IN ('龙');
UPDATE type_matchups SET multiplier = 2.0, notes = '克制' WHERE attacking_type = '电' AND defending_type IN ('水','翼');
UPDATE type_matchups SET multiplier = 2.0, notes = '克制' WHERE attacking_type = '毒' AND defending_type IN ('草','萌');
UPDATE type_matchups SET multiplier = 2.0, notes = '克制' WHERE attacking_type = '虫' AND defending_type IN ('草','恶','幻');
UPDATE type_matchups SET multiplier = 2.0, notes = '克制' WHERE attacking_type = '武' AND defending_type IN ('普通','地','冰','恶','机械');
UPDATE type_matchups SET multiplier = 2.0, notes = '克制' WHERE attacking_type = '翼' AND defending_type IN ('草','虫','武');
UPDATE type_matchups SET multiplier = 2.0, notes = '克制' WHERE attacking_type = '萌' AND defending_type IN ('龙','武','恶');
UPDATE type_matchups SET multiplier = 2.0, notes = '克制' WHERE attacking_type = '幽' AND defending_type IN ('光','幽','幻');
UPDATE type_matchups SET multiplier = 2.0, notes = '克制' WHERE attacking_type = '恶' AND defending_type IN ('毒','萌','幽');
UPDATE type_matchups SET multiplier = 2.0, notes = '克制' WHERE attacking_type = '机械' AND defending_type IN ('地','冰','萌');
UPDATE type_matchups SET multiplier = 2.0, notes = '克制' WHERE attacking_type = '幻' AND defending_type IN ('毒','武');

-- 0.5 attacking relationships.
UPDATE type_matchups SET multiplier = 0.5, notes = '被抵抗' WHERE attacking_type = '普通' AND defending_type IN ('地','幽','机械');
UPDATE type_matchups SET multiplier = 0.5, notes = '被抵抗' WHERE attacking_type = '草' AND defending_type IN ('火','龙','毒','虫','翼','机械');
UPDATE type_matchups SET multiplier = 0.5, notes = '被抵抗' WHERE attacking_type = '火' AND defending_type IN ('水','地','龙');
UPDATE type_matchups SET multiplier = 0.5, notes = '被抵抗' WHERE attacking_type = '水' AND defending_type IN ('草','冰','龙');
UPDATE type_matchups SET multiplier = 0.5, notes = '被抵抗' WHERE attacking_type = '光' AND defending_type IN ('草','冰');
UPDATE type_matchups SET multiplier = 0.5, notes = '被抵抗' WHERE attacking_type = '地' AND defending_type IN ('草','武');
UPDATE type_matchups SET multiplier = 0.5, notes = '被抵抗' WHERE attacking_type = '冰' AND defending_type IN ('火','冰','机械');
UPDATE type_matchups SET multiplier = 0.5, notes = '被抵抗' WHERE attacking_type = '龙' AND defending_type IN ('机械');
UPDATE type_matchups SET multiplier = 0.5, notes = '被抵抗' WHERE attacking_type = '电' AND defending_type IN ('草','地','龙','电');
UPDATE type_matchups SET multiplier = 0.5, notes = '被抵抗' WHERE attacking_type = '毒' AND defending_type IN ('地','毒','幽','机械');
UPDATE type_matchups SET multiplier = 0.5, notes = '被抵抗' WHERE attacking_type = '虫' AND defending_type IN ('火','毒','武','翼','萌','幽','机械');
UPDATE type_matchups SET multiplier = 0.5, notes = '被抵抗' WHERE attacking_type = '武' AND defending_type IN ('毒','虫','翼','萌','幽','幻');
UPDATE type_matchups SET multiplier = 0.5, notes = '被抵抗' WHERE attacking_type = '翼' AND defending_type IN ('地','龙','电','机械');
UPDATE type_matchups SET multiplier = 0.5, notes = '被抵抗' WHERE attacking_type = '萌' AND defending_type IN ('火','毒','机械');
UPDATE type_matchups SET multiplier = 0.5, notes = '被抵抗' WHERE attacking_type = '幽' AND defending_type IN ('普通','恶');
UPDATE type_matchups SET multiplier = 0.5, notes = '被抵抗' WHERE attacking_type = '恶' AND defending_type IN ('光','武','恶');
UPDATE type_matchups SET multiplier = 0.5, notes = '被抵抗' WHERE attacking_type = '机械' AND defending_type IN ('火','水','电','机械');
UPDATE type_matchups SET multiplier = 0.5, notes = '被抵抗' WHERE attacking_type = '幻' AND defending_type IN ('光','机械','幻');
