#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const root = path.resolve(__dirname, '..');
const dbPath = path.join(root, 'roco_pvp.db');
const schemaPath = path.join(__dirname, 'schema.sql');
const seedPath = path.join(__dirname, 'seed_core_rules.sql');
const spiritsPath = path.join(root, 'pvp_knowledge', 'spirits.md');
const teamsPath = path.join(root, 'pvp_knowledge', 'teams.md');
const matchupsPath = path.join(root, 'pvp_knowledge', 'matchups.md');

function runSql(sql, opts = {}) {
  const input = opts.file ? fs.readFileSync(opts.file, 'utf8') : sql;
  cp.execFileSync('sqlite3', [dbPath], { input, stdio: ['pipe', 'inherit', 'inherit'] });
}

function q(value) {
  if (value === undefined || value === null || value === '') return 'NULL';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'NULL';
  return `'${String(value).replace(/'/g, "''")}'`;
}

function splitCells(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(s => s.trim());
}

function parseName(raw) {
  raw = raw.replace(/（BWiki:.+$/g, '').trim();
  const m = raw.match(/^(.+?)\((.+)\)$/);
  if (!m) return { name: raw, officialName: raw, formName: null };
  return { name: m[1], officialName: m[2], formName: m[2] };
}

function statObj(raw) {
  const nums = raw.split('/').map(x => x === '待核' ? null : Number(x));
  return {
    hp: nums[0], physical_attack: nums[1], magical_attack: nums[2],
    physical_defense: nums[3], magical_defense: nums[4], speed: nums[5],
  };
}

function parseSpirits() {
  const md = fs.readFileSync(spiritsPath, 'utf8');
  const lines = md.split(/\r?\n/);
  const spirits = new Map();
  let inTable = false;
  for (const line of lines) {
    if (line.startsWith('| 精灵 | 属性 | 六维 |')) { inTable = true; continue; }
    if (inTable && line.startsWith('|---')) continue;
    if (inTable && !line.startsWith('|')) break;
    if (!inTable || !line.startsWith('|')) continue;
    const [rawName, rawTypes, rawStats, feature, roles, mechanisms] = splitCells(line);
    const { name, officialName, formName } = parseName(rawName);
    const types = rawTypes === '待核' ? [] : rawTypes.split('/').filter(Boolean);
    spirits.set(name, {
      name, officialName, formName,
      type1: types[0] || null,
      type2: types[1] || null,
      ...statObj(rawStats),
      feature_name: feature === '待核' ? null : feature,
      feature_desc: null,
      role_tags: roles === '待核' ? null : roles,
      mechanism_tags: mechanisms === '常规攻防' ? mechanisms : mechanisms,
      needs_verification: rawStats.includes('待核') ? 1 : 0,
      skills: [],
    });
  }

  const sections = md.split(/^### /m).slice(1);
  for (const sec of sections) {
    const title = sec.split(/\r?\n/, 1)[0].trim();
    const { name } = parseName(title);
    const spirit = spirits.get(name);
    if (!spirit) continue;
    const featureLine = sec.match(/^- 特性：(.+)$/m)?.[1];
    if (featureLine && featureLine !== '待核') {
      const idx = featureLine.indexOf(':');
      if (idx >= 0) {
        spirit.feature_name = featureLine.slice(0, idx).trim();
        spirit.feature_desc = featureLine.slice(idx + 1).trim();
      }
    }
    const skillsText = sec.match(/^- 技能池摘录：(.+)$/m)?.[1] || '';
    const re = /([^；\[]+)\[(\d+)能\/([^\/]+)\/(\d+)\]:\s*([^；]+)/g;
    let m;
    while ((m = re.exec(skillsText))) {
      spirit.skills.push({
        name: m[1].trim(),
        energy_cost: Number(m[2]),
        skill_kind: m[3].trim(),
        power: Number(m[4]),
        effect_text: m[5].trim(),
      });
    }
  }
  return [...spirits.values()];
}

function parseTeams() {
  const md = fs.readFileSync(teamsPath, 'utf8');
  return md.split(/^## /m).slice(1).map(sec => {
    const name = sec.split(/\r?\n/, 1)[0].trim();
    const members = (sec.match(/^- 成员：(.+)$/m)?.[1] || '').split('/').map(s => s.trim()).filter(Boolean);
    const sourceLine = sec.match(/^- 来源与可信度：(.+)$/m)?.[1] || '';
    const srcType = sourceLine.startsWith('事实') ? 'fact' : sourceLine.startsWith('攻略观点') ? 'recommendation' : 'inference';
    return {
      name,
      members,
      source_type: srcType,
      archetype: inferArchetype(name, members),
      win_condition: sec.match(/^- 核心胜利条件：(.+)$/m)?.[1] || null,
      opener_plan: sec.match(/^- 常规首发与前三回合：(.+)$/m)?.[1] || null,
      midgame_plan: sec.match(/^- 中盘运营：(.+)$/m)?.[1] || null,
      endgame_plan: sec.match(/^- 残局收割：(.+)$/m)?.[1] || null,
      notes: sourceLine,
    };
  }).filter(t => t.name && t.members.length);
}

function parseMatchups() {
  const md = fs.readFileSync(matchupsPath, 'utf8');
  const rows = [];
  let inTable = false;
  for (const line of md.split(/\r?\n/)) {
    if (line.startsWith('| 体系 |')) { inTable = true; continue; }
    if (inTable && line.startsWith('|---')) continue;
    if (inTable && !line.startsWith('|')) break;
    if (!inTable || !line.startsWith('|')) continue;
    const [topic, representative_teams, main_win_plan, main_risk, counterplay] = splitCells(line);
    rows.push({ topic, representative_teams, main_win_plan, main_risk, counterplay });
  }
  const qa = [...md.matchAll(/^- (怎么打[^：]+)：(.+)$/gm)].map(m => ({
    topic: m[1],
    representative_teams: null,
    main_win_plan: m[2],
    main_risk: null,
    counterplay: m[2],
  }));
  return rows.concat(qa);
}

function inferArchetype(name, members) {
  const text = name + members.join('');
  if (/毒|水母|修萝|蹦蹦/.test(text)) return '毒耗轮转';
  if (/冰|雪/.test(text)) return '冰控冻结';
  if (/星陨|暮星|落陨/.test(text)) return '星陨干扰';
  if (/火|燃薪|烈火|炽心/.test(text)) return '火系推进';
  if (/高速|狮鹫|圣剑/.test(text)) return '高速压制';
  if (/地武|低速|平衡|瞌睡/.test(text)) return '低速防反';
  return '平衡轮转';
}

function defaultBuild(spirit) {
  const roles = spirit.role_tags || '';
  const pa = spirit.physical_attack || 0;
  const ma = spirit.magical_attack || 0;
  const spd = spirit.speed || 0;
  const hp = spirit.hp || 0;
  const pdf = spirit.physical_defense || 0;
  const mdf = spirit.magical_defense || 0;
  if (spirit.needs_verification) return null;

  if (roles.includes('魔攻主C') && ma >= pa) {
    const lowSpeed = spd < 85;
    return {
      nature_primary: lowSpeed ? '保守' : '保守',
      nature_alternative: spd >= 100 ? '胆小' : '沉着/大胆',
      aptitude_priority: lowSpeed ? '魔攻 > 生命 > 魔防/物防' : '魔攻 > 速度 > 生命/魔防',
      dump_stats: '物攻',
      recommended_skills: pickSkills(spirit, ['魔法增效', '伺机而动', '快速移动', '防御', '晒太阳'], 4),
      scenario: 'default',
      rationale: `魔攻${ma}高于物攻${pa}，按魔攻输出培养；速度${spd}${spd >= 100 ? '可参与抢速' : '偏慢，优先保证站场' }。`,
      source_type: 'inference',
    };
  }
  if (roles.includes('物攻主C') && pa >= ma) {
    return {
      nature_primary: '固执',
      nature_alternative: spd >= 110 ? '开朗' : '慎重/淘气',
      aptitude_priority: spd >= 100 ? '物攻 > 速度 > 生命' : '物攻 > 生命 > 物防/魔防',
      dump_stats: '魔攻',
      recommended_skills: pickSkills(spirit, ['力量增效', '先发制人', '防御', '休息回复', '架势'], 4),
      scenario: 'default',
      rationale: `物攻${pa}高于魔攻${ma}，按物攻输出或厚攻培养。`,
      source_type: 'inference',
    };
  }
  if (roles.includes('联防') || roles.includes('防反') || hp >= 130 || pdf >= 125 || mdf >= 125) {
    return {
      nature_primary: pdf >= mdf ? '淘气' : '慎重',
      nature_alternative: '大胆/沉着',
      aptitude_priority: '生命 > 物防 > 魔防',
      dump_stats: ma > pa ? '物攻' : '魔攻',
      recommended_skills: pickSkills(spirit, ['防御', '休息回复', '防反', '壁垒', '虚化', '洗礼', '泡沫幻影'], 4),
      scenario: 'default',
      rationale: `定位含联防/防反或耐久突出，优先生命和双防，先保证功能技能能放出来。`,
      source_type: 'inference',
    };
  }
  return {
    nature_primary: '慎重',
    nature_alternative: '淘气',
    aptitude_priority: '生命 > 速度 > 主功能相关防御',
    dump_stats: ma > pa ? '物攻' : '魔攻',
    recommended_skills: pickSkills(spirit, ['防御', '魔法增效', '力量增效', '先发制人'], 4),
    scenario: 'default',
    rationale: '功能或补位精灵，先保证能活着完成关键动作。',
    source_type: 'inference',
  };
}

function pickSkills(spirit, priority, n) {
  const names = [];
  for (const p of priority) {
    const found = spirit.skills.find(s => s.name === p);
    if (found && !names.includes(found.name)) names.push(found.name);
  }
  for (const s of spirit.skills) {
    if (names.length >= n) break;
    if (!names.includes(s.name)) names.push(s.name);
  }
  return names.slice(0, n).join(' / ');
}

function teamSpecificBuilds(spiritsByName) {
  const map = {
    '白金独角兽': ['保守', '胆小', '魔攻 > 速度 > 生命/魔防', '物攻', '虹光冲击 / 魔法增效 / 快速移动 / 晒太阳', '白金是队伍核心魔攻突破；保守稳伤害，环境高速时用胆小抢行动权。'],
    '蹦床松鼠': ['淘气', '慎重', '生命 > 物防 > 魔防', '魔攻', '防御 / 休息回复 / 耀眼 / 防反', '作为白金保险垫，第一职责是吃爆发、降连击、用防反逼退。'],
    '黑猫巫师': ['保守', '大胆', '魔攻 > 生命 > 魔防 > 速度', '物攻', '魔法增效 / 伺机而动 / 聒噪 / 乱打', '双魔攻副核，逼对手交魔防资源；速度偏慢，不强行堆高速。'],
    '寂灭骨龙': ['固执', '慎重', '物攻 > 生命 > 物防 > 魔防', '魔攻', '龙血 / 降灵 / 坟场搏击 / 架势', '不朽复活用于骗爆发；物攻和耐久共同决定资源交换质量。'],
    '利灯鱼': ['保守', '沉着', '魔攻 > 生命 > 魔防 > 速度', '物攻', '魔法增效 / 能量炮 / 倾泻 / 加大功率', '水电魔攻补盲，并用加大功率给白金或圣剑-X制造进场回能窗口。'],
    '圣剑-X': ['固执', '勇敢/冷静', '生命 > 物防 = 魔防 > 物攻', '速度', '械斗 / 啮合传递 / 先发制人 / 休息回复', '厚核压场优先耐久；特性要求重视1号位技能质量。'],
  };
  return Object.entries(map).filter(([name]) => spiritsByName.has(name)).map(([name, v]) => ({
    spirit: name,
    nature_primary: v[0],
    nature_alternative: v[1],
    aptitude_priority: v[2],
    dump_stats: v[3],
    recommended_skills: v[4],
    rationale: v[5],
    scenario: '洛神杯宝马队',
    source_type: name === '白金独角兽' ? 'recommendation' : 'inference',
  }));
}

function sqlForImport() {
  const spirits = parseSpirits();
  const spiritsByName = new Map(spirits.map(s => [s.name, s]));
  const teams = parseTeams();
  const matchups = parseMatchups();
  const statements = ['PRAGMA foreign_keys = ON;', 'BEGIN;'];

  for (const s of spirits) {
    statements.push(`INSERT INTO spirits (name, official_name, form_name, type1, type2, hp, physical_attack, magical_attack, physical_defense, magical_defense, speed, feature_name, feature_desc, role_tags, mechanism_tags, needs_verification, source_id)
VALUES (${q(s.name)}, ${q(s.officialName)}, ${q(s.formName)}, ${q(s.type1)}, ${q(s.type2)}, ${q(s.hp)}, ${q(s.physical_attack)}, ${q(s.magical_attack)}, ${q(s.physical_defense)}, ${q(s.magical_defense)}, ${q(s.speed)}, ${q(s.feature_name)}, ${q(s.feature_desc)}, ${q(s.role_tags)}, ${q(s.mechanism_tags)}, ${s.needs_verification}, 1);`);
    for (const sk of s.skills) {
      const tags = inferSkillTags(sk.effect_text + sk.name);
      statements.push(`INSERT INTO skills (name, skill_kind, energy_cost, power, effect_text, mechanism_tags, source_id)
VALUES (${q(sk.name)}, ${q(sk.skill_kind)}, ${q(sk.energy_cost)}, ${q(sk.power)}, ${q(sk.effect_text)}, ${q(tags)}, 1)
ON CONFLICT(name) DO UPDATE SET effect_text = COALESCE(skills.effect_text, excluded.effect_text);`);
      statements.push(`INSERT OR IGNORE INTO spirit_skill_access (spirit_id, skill_id, learn_level, source_kind, required_type, required_bloodline, required_form, is_pvp_relevant, source_type, source_id)
SELECT sp.id, sk.id, NULL, 'bwiki_or_current_pool', sp.type1, NULL, sp.form_name, 1, 'fact', 1
FROM spirits sp, skills sk WHERE sp.name = ${q(s.name)} AND sk.name = ${q(sk.name)};`);
      if (s.type2) {
        statements.push(`INSERT OR IGNORE INTO spirit_skill_access (spirit_id, skill_id, learn_level, source_kind, required_type, required_bloodline, required_form, is_pvp_relevant, source_type, source_id)
SELECT sp.id, sk.id, NULL, 'bwiki_or_current_pool', sp.type2, NULL, sp.form_name, 1, 'fact', 1
FROM spirits sp, skills sk WHERE sp.name = ${q(s.name)} AND sk.name = ${q(sk.name)};`);
      }
    }
  }

  for (const t of teams) {
    statements.push(`INSERT INTO teams (name, archetype, win_condition, opener_plan, midgame_plan, endgame_plan, source_type, source_id, notes)
VALUES (${q(t.name)}, ${q(t.archetype)}, ${q(t.win_condition)}, ${q(t.opener_plan)}, ${q(t.midgame_plan)}, ${q(t.endgame_plan)}, ${q(t.source_type)}, ${t.source_type === 'fact' ? 1 : 6}, ${q(t.notes)});`);
    t.members.forEach((name, idx) => {
      const role = roleInTeam(spiritsByName.get(name));
      statements.push(`INSERT OR IGNORE INTO team_members (team_id, spirit_id, slot, role_in_team)
SELECT teams.id, spirits.id, ${idx + 1}, ${q(role)}
FROM teams, spirits WHERE teams.name = ${q(t.name)} AND spirits.name = ${q(name)};`);
    });
  }

  const defaultRecs = [];
  for (const s of spirits) {
    const rec = defaultBuild(s);
    if (!rec) continue;
    defaultRecs.push({ spirit: s.name, team: null, rec });
    statements.push(...ensureRecommendedSkillAccessSql(s.name, rec));
    statements.push(insertBuildSql(s.name, null, rec));
  }

  for (const rec of teamSpecificBuilds(spiritsByName)) {
    statements.push(...ensureRecommendedSkillAccessSql(rec.spirit, rec));
    statements.push(insertBuildSql(rec.spirit, '洛神杯宝马队', rec));
  }

  for (const m of matchups) {
    statements.push(`INSERT INTO matchup_notes (topic, representative_teams, main_win_plan, main_risk, counterplay, source_type, source_id)
VALUES (${q(m.topic)}, ${q(m.representative_teams)}, ${q(m.main_win_plan)}, ${q(m.main_risk)}, ${q(m.counterplay)}, 'inference', 6);`);
  }

  statements.push(`INSERT INTO skills_fts(rowid, name, effect_text, mechanism_tags) SELECT id, name, effect_text, mechanism_tags FROM skills;`);
  statements.push(`INSERT INTO spirits_fts(rowid, name, feature_name, feature_desc, role_tags, mechanism_tags) SELECT id, name, feature_name, feature_desc, role_tags, mechanism_tags FROM spirits;`);
  statements.push(`INSERT INTO matchup_fts(rowid, topic, representative_teams, main_win_plan, main_risk, counterplay) SELECT id, topic, representative_teams, main_win_plan, main_risk, counterplay FROM matchup_notes;`);
  statements.push('COMMIT;');
  return statements.join('\n');
}

function insertBuildSql(spiritName, teamName, rec) {
  const teamExpr = teamName ? `(SELECT id FROM teams WHERE name = ${q(teamName)})` : 'NULL';
  return `INSERT INTO build_recommendations (spirit_id, team_id, nature_primary, nature_alternative, aptitude_priority, dump_stats, recommended_skills, scenario, rationale, source_type, source_id)
SELECT spirits.id, ${teamExpr}, ${q(rec.nature_primary)}, ${q(rec.nature_alternative)}, ${q(rec.aptitude_priority)}, ${q(rec.dump_stats)}, ${q(rec.recommended_skills)}, ${q(rec.scenario)}, ${q(rec.rationale)}, ${q(rec.source_type)}, ${rec.source_type === 'recommendation' ? 5 : 6}
FROM spirits WHERE spirits.name = ${q(spiritName)};`;
}

function ensureRecommendedSkillAccessSql(spiritName, rec) {
  return (rec.recommended_skills || '').split('/').map(s => s.trim()).filter(Boolean).flatMap(skillName => [
    `INSERT INTO skills (name, effect_text, mechanism_tags, source_id)
VALUES (${q(skillName)}, '推荐配招技能，效果待从硬源补全。', '推荐配招', 5)
ON CONFLICT(name) DO NOTHING;`,
    `INSERT OR IGNORE INTO spirit_skill_access (spirit_id, skill_id, learn_level, source_kind, required_type, required_bloodline, required_form, is_pvp_relevant, source_type, source_id)
SELECT sp.id, sk.id, NULL, 'recommended_build', NULL, NULL, sp.form_name, 1, ${q(rec.source_type)}, ${rec.source_type === 'recommendation' ? 5 : 6}
FROM spirits sp, skills sk WHERE sp.name = ${q(spiritName)} AND sk.name = ${q(skillName)};`
  ]);
}

function inferSkillTags(text) {
  const tags = [];
  for (const [tag, re] of [
    ['驱散', /驱散/], ['冻结', /冻结|冰冻/], ['中毒', /中毒/], ['灼烧', /灼烧/],
    ['防御', /减伤|防御/], ['先手', /先手|迅捷/], ['能量', /能量|能耗/],
    ['回复', /回复|吸血/], ['增益', /\+|增益|获得/], ['换人', /脱离|返场|更换/],
  ]) if (re.test(text)) tags.push(tag);
  return tags.join('、') || null;
}

function roleInTeam(spirit) {
  if (!spirit) return '待核';
  const roles = spirit.role_tags || '';
  if (roles.includes('主C')) return roles.includes('魔攻主C') ? '魔攻主C' : '物攻主C';
  if (roles.includes('联防')) return '联防承伤';
  if (roles.includes('防反')) return '防反轮转';
  if (roles.includes('高速')) return '高速节奏';
  if (roles.includes('状态')) return '状态运营';
  return '补位';
}

if (fs.existsSync(dbPath)) fs.unlinkSync(dbPath);
runSql(null, { file: schemaPath });
runSql(null, { file: seedPath });
runSql(sqlForImport());
console.log(`Built ${dbPath}`);
