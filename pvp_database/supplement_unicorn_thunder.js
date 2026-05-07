#!/usr/bin/env node
const https = require('https');
const cp = require('child_process');
const path = require('path');

const root = path.resolve(__dirname, '..');
const dbPath = path.join(root, 'roco_pvp.db');

const pages = [
  { name: '迪莫', officialName: '迪莫' },
  { name: '水灵', officialName: '水灵' },
  { name: '闪电鳗鱼', officialName: '闪电鳗鱼' },
  { name: '星光狮', officialName: '星光狮（月光能量的样子）', formName: '月光能量的样子' },
  { name: '号子鱼', officialName: '圆号鱼' },
  { name: '魔力猫', officialName: '魔力猫' },
];

function fetchPage(title) {
  const url = `https://wiki.biligame.com/rocom/${encodeURIComponent(title)}`;
  return new Promise(resolve => {
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 Codex' } }, res => {
      let html = '';
      res.on('data', c => html += c);
      res.on('end', () => resolve({ status: res.statusCode, url, html }));
    }).on('error', err => resolve({ status: 0, url, html: '', error: err.message }));
  });
}

function clean(s) {
  return (s || '')
    .replace(/&#160;/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .trim();
}

function textLines(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<[^>]+>/g, '\n')
    .split(/\n+/)
    .map(clean)
    .filter(Boolean);
}

function attrs(html) {
  const matches = [...html.matchAll(/图标[ _]宠物[ _]属性[ _]([^\.\"'>\s]+)\.png/g)]
    .map(m => decodeURIComponent(m[1]));
  return [...new Set(matches)].filter(x => !['生命', '速度', '物攻', '魔攻', '物防', '魔防'].includes(x)).slice(0, 2);
}

function parseSpirit(meta, result) {
  const html = result.html;
  const lines = textLines(html);
  const stat = {};
  for (const key of ['生命', '物攻', '魔攻', '物防', '魔防', '速度']) {
    const idx = lines.indexOf(key);
    if (idx >= 0 && /^\d+$/.test(lines[idx + 1] || '')) stat[key] = Number(lines[idx + 1]);
  }
  const fIdx = lines.indexOf('特性');
  const featureName = fIdx >= 0 ? lines[fIdx + 1] : null;
  const featureDesc = fIdx >= 0 ? lines[fIdx + 2] : null;

  const skills = [];
  const k = lines.indexOf('克制表');
  if (k >= 0) {
    let i = lines.findIndex((x, idx) => idx > k && /^LV\d+/.test(x));
    while (i >= 0 && i < lines.length) {
      let learnLevel = '技能石';
      if (/^LV\d+/.test(lines[i])) {
        learnLevel = lines[i].replace(/\s+/g, '');
        i++;
      }
      const skillName = lines[i++];
      const energy = lines[i++];
      const kind = lines[i++];
      const power = lines[i++];
      const desc = lines[i++];
      if (!skillName || !/^\d+$/.test(String(energy || '')) || !['物攻', '魔攻', '状态', '防御'].includes(kind) || !/^\d+$/.test(String(power || ''))) break;
      skills.push({ learnLevel, name: skillName, energy: Number(energy), kind, power: Number(power), desc: (desc || '').replace(/^✦/, '') });
      if (skills.length >= 18) break;
    }
  }

  return {
    name: meta.name,
    officialName: meta.officialName,
    formName: meta.formName || null,
    sourceUrl: result.url,
    status: result.status,
    attrs: attrs(html),
    stats: stat,
    featureName,
    featureDesc,
    skills,
  };
}

function q(v) {
  if (v === undefined || v === null || v === '') return 'NULL';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'NULL';
  return `'${String(v).replace(/'/g, "''")}'`;
}

function runSql(sql) {
  cp.execFileSync('sqlite3', [dbPath], { input: sql, stdio: ['pipe', 'inherit', 'inherit'] });
}

function tags(text) {
  const out = [];
  for (const [tag, re] of [
    ['雷暴', /雷暴|迸发|闪电|电/],
    ['折射', /折射/],
    ['回能', /能量|能耗|回复\d?能/],
    ['速度', /速度|迅捷/],
    ['换人', /返场|脱离|更换/],
    ['防御', /减伤|防御/],
    ['回复', /回复|吸血/],
    ['控制', /冻结|冰冻|星陨|灼烧|中毒|返场/],
    ['增益', /\+|获得|威力/],
  ]) if (re.test(text)) out.push(tag);
  return [...new Set(out)].join('、') || null;
}

function roleFor(s) {
  const pa = s.stats['物攻'] || 0;
  const ma = s.stats['魔攻'] || 0;
  const hp = s.stats['生命'] || 0;
  const spd = s.stats['速度'] || 0;
  const pdf = s.stats['物防'] || 0;
  const mdf = s.stats['魔防'] || 0;
  const roles = [];
  if (spd >= 110) roles.push('高速节奏');
  if (ma >= 120) roles.push('魔攻主C');
  if (pa >= 120) roles.push('物攻主C');
  if (hp >= 120 || pdf >= 120 || mdf >= 120) roles.push('联防/承伤');
  if (/能耗|能量|折射|返场|回复/.test([s.featureDesc, ...s.skills.map(x => x.desc)].join(' '))) roles.push('功能运营');
  return roles.join('、') || '补位';
}

function defaultBuild(s) {
  const pa = s.stats['物攻'] || 0;
  const ma = s.stats['魔攻'] || 0;
  const spd = s.stats['速度'] || 0;
  const skillNames = s.skills.map(x => x.name);
  const pick = (names, fill = true) => {
    const selected = [];
    for (const name of names) if (skillNames.includes(name) && !selected.includes(name)) selected.push(name);
    if (fill) for (const name of skillNames) if (selected.length < 4 && !selected.includes(name)) selected.push(name);
    return selected.slice(0, 4).join(' / ');
  };
  if (s.name === '白金独角兽') return null;
  if (s.name === '闪电鳗鱼') return ['开朗', '固执/胆小', '速度 > 物攻/魔攻 > 生命', '低价值防御项', '雷暴 / 电弧 / 蓄水 / 电磁偏转', '雷暴队关键电系启动和迸发收益位，优先速度确保先压节奏。'];
  if (s.name === '星光狮') return ['胆小', '保守/沉着', '速度 > 魔攻 > 生命', '物攻', '雷暴 / 超导 / 魔法增效 / 加大功率', '电光双系辅助/节奏位，雷暴和超导提供电系压力，加大功率负责脱离回能。'];
  if (s.name === '卡瓦重') return ['开朗', '固执', '速度 > 生命 > 物攻', '魔攻', '冰捆缚 / 暴风雪 / 速冻 / 丰饶', '草冰高速控制位，用冰系控制和高速压力给独角兽创造折射启动窗口。'];
  if (s.name === '号子鱼') return ['沉着', '胆小/保守', '生命 > 魔防 > 速度/魔攻', '物攻', '激怒 / 盐水浴 / 泡沫幻影 / 甩水', '圆号鱼靠状态技能触发泛音列干扰，盐水浴降自身能耗，泡沫幻影负责脱离保节奏。'];
  if (s.name === '魔力猫') return ['沉着', '保守/大胆', '生命 > 魔防 > 魔攻', '低价值物攻或速度', '徒长 / 丰饶 / 棘突 / 防御', '胖猫是草系回复/续航组件，徒长回能、丰饶增益、棘突补输出。'];
  if (s.name === '迪莫') return ['保守', '胆小/坦度向', '魔攻 > 速度 > 生命', '物攻', pick(['折射', '离子震荡', '棘突', '潮涌'], true), '机械流迪莫常用于折射双防和机械/光系联动，是后续可替换组件。'];
  if (ma >= pa) return ['保守', spd >= 100 ? '胆小' : '沉着', spd >= 100 ? '魔攻 > 速度 > 生命' : '魔攻 > 生命 > 魔防', '物攻', pick(['魔法增效', '防御', '快速移动'], true), '按魔攻输出/功能位培养。'];
  return ['固执', spd >= 100 ? '开朗' : '慎重', spd >= 100 ? '物攻 > 速度 > 生命' : '物攻 > 生命 > 物防', '魔攻', pick(['力量增效', '防御', '先发制人'], true), '按物攻输出/功能位培养。'];
}

function insertSpiritSql(s, sourceIdExpr = "(SELECT id FROM sources WHERE name='BWiki 补充：雷暴独角兽组件')") {
  const st = s.stats;
  const role = roleFor(s);
  const mech = tags([s.featureDesc, ...s.skills.map(x => x.name + x.desc)].join(' '));
  const out = [];
  out.push(`INSERT INTO spirits (name, official_name, form_name, type1, type2, hp, physical_attack, magical_attack, physical_defense, magical_defense, speed, feature_name, feature_desc, role_tags, mechanism_tags, needs_verification, source_id)
VALUES (${q(s.name)}, ${q(s.officialName)}, ${q(s.formName)}, ${q(s.attrs[0])}, ${q(s.attrs[1])}, ${q(st['生命'])}, ${q(st['物攻'])}, ${q(st['魔攻'])}, ${q(st['物防'])}, ${q(st['魔防'])}, ${q(st['速度'])}, ${q(s.featureName)}, ${q(s.featureDesc)}, ${q(role)}, ${q(mech)}, ${s.status === 200 ? 0 : 1}, ${sourceIdExpr})
ON CONFLICT(name) DO UPDATE SET official_name=excluded.official_name, form_name=excluded.form_name, type1=excluded.type1, type2=excluded.type2, hp=excluded.hp, physical_attack=excluded.physical_attack, magical_attack=excluded.magical_attack, physical_defense=excluded.physical_defense, magical_defense=excluded.magical_defense, speed=excluded.speed, feature_name=excluded.feature_name, feature_desc=excluded.feature_desc, role_tags=excluded.role_tags, mechanism_tags=excluded.mechanism_tags, needs_verification=excluded.needs_verification, source_id=excluded.source_id;`);
  for (const sk of s.skills) {
    out.push(`INSERT INTO skills (name, skill_kind, energy_cost, power, effect_text, mechanism_tags, source_id)
VALUES (${q(sk.name)}, ${q(sk.kind)}, ${q(sk.energy)}, ${q(sk.power)}, ${q(sk.desc)}, ${q(tags(sk.name + sk.desc))}, ${sourceIdExpr})
ON CONFLICT(name) DO UPDATE SET skill_kind=COALESCE(skills.skill_kind, excluded.skill_kind), energy_cost=COALESCE(skills.energy_cost, excluded.energy_cost), power=COALESCE(skills.power, excluded.power), effect_text=COALESCE(skills.effect_text, excluded.effect_text), mechanism_tags=COALESCE(skills.mechanism_tags, excluded.mechanism_tags);`);
    out.push(`INSERT OR IGNORE INTO spirit_skill_access (spirit_id, skill_id, learn_level, source_kind, required_type, required_bloodline, required_form, is_pvp_relevant, source_type, source_id)
SELECT sp.id, sk.id, ${q(sk.learnLevel)}, 'bwiki_or_current_pool', sp.type1, NULL, sp.form_name, 1, 'fact', ${sourceIdExpr}
FROM spirits sp, skills sk WHERE sp.name=${q(s.name)} AND sk.name=${q(sk.name)};`);
  }
  const b = defaultBuild(s);
  if (b) {
    out.push(`INSERT INTO build_recommendations (spirit_id, team_id, nature_primary, nature_alternative, aptitude_priority, dump_stats, recommended_skills, scenario, rationale, source_type, source_id)
SELECT sp.id, NULL, ${q(b[0])}, ${q(b[1])}, ${q(b[2])}, ${q(b[3])}, ${q(b[4])}, 'default', ${q(b[5])}, 'inference', (SELECT id FROM sources WHERE name='本地 PVP 知识库')
FROM spirits sp WHERE sp.name=${q(s.name)};`);
  }
  return out;
}

async function main() {
  const parsed = [];
  for (const p of pages) {
    const result = await fetchPage(p.officialName);
    const spirit = parseSpirit(p, result);
    parsed.push(spirit);
    console.error(`${p.name} <= ${p.officialName}: status=${result.status}, skills=${spirit.skills.length}`);
    await new Promise(r => setTimeout(r, 450));
  }

  const sql = [];
  sql.push('PRAGMA foreign_keys=ON;');
  sql.push('BEGIN;');
  sql.push(`INSERT INTO sources (name, url, source_type, reliability, fetched_at, notes)
VALUES ('BWiki 补充：雷暴独角兽组件', 'https://wiki.biligame.com/rocom/', 'fact', 5, '2026-05-06', '补充迪莫、水灵、闪电鳗鱼、星光狮、魔力猫等雷暴/折射独角兽组件硬数据。')
ON CONFLICT(name) DO UPDATE SET fetched_at=excluded.fetched_at, notes=excluded.notes;`);
  sql.push(`INSERT INTO sources (name, url, source_type, reliability, fetched_at, notes)
VALUES ('游民星空 雷暴独角兽队推荐', 'https://www.gamersky.com/handbook/202604/2117666.shtml', 'recommendation', 4, '2026-05-06', '雷暴独角兽队成员与折射属性效果来源。')
ON CONFLICT(name) DO UPDATE SET fetched_at=excluded.fetched_at, notes=excluded.notes;`);
  const pageNames = pages.map(p => q(p.name)).join(',');
  sql.push(`DELETE FROM build_recommendations WHERE team_id IS NULL AND spirit_id IN (SELECT id FROM spirits WHERE name IN (${pageNames}));`);
  sql.push(`DELETE FROM build_recommendations WHERE team_id = (SELECT id FROM teams WHERE name='雷暴折射独角兽队');`);

  for (const s of parsed) sql.push(...insertSpiritSql(s));

  // Add/refresh折射 core skill on 白金独角兽 with verified effect table from 雷暴独角兽攻略.
  sql.push(`INSERT INTO skills (name, element_type, skill_kind, effect_text, mechanism_tags, source_id)
VALUES ('折射', '光', '状态', '折射按技能/系别获得附加收益：水系能耗-1，电系速度+50，草系回血，火系4层灼烧，普通系威力+20，幻系星陨1层，恶系30%吸血，冰系2层冰冻，翼系连击+1，武系物攻+40%，虫系降低敌方物防40%，龙系降低敌方魔防40%，光系魔攻+40%，幽系减少自身2点能量，机械系双防+30%，萌系降低敌方双攻30%，毒系2层中毒，地面系速度-40且连击-2。', '折射、增益、能量、速度、异常、系别联动', (SELECT id FROM sources WHERE name='游民星空 雷暴独角兽队推荐'))
ON CONFLICT(name) DO UPDATE SET effect_text=excluded.effect_text, mechanism_tags=excluded.mechanism_tags, source_id=excluded.source_id;`);
  sql.push(`INSERT OR IGNORE INTO spirit_skill_access (spirit_id, skill_id, source_kind, required_type, is_pvp_relevant, source_type, source_id)
SELECT sp.id, sk.id, 'pvp_core_or_skill_stone', sp.type1, 1, 'recommendation', src.id
FROM spirits sp, skills sk, sources src WHERE sp.name='白金独角兽' AND sk.name='折射' AND src.name='游民星空 雷暴独角兽队推荐';`);

  sql.push(`INSERT INTO core_rules (rule_key, category, rule_text, source_id, source_type)
SELECT 'refraction_type_effects', 'skill', '折射存在明显系别联动收益：水减能耗、电加速度、光加魔攻、机械加双防等；雷暴独角兽队需要围绕折射触发不同属性收益，而不是只堆防御。', id, 'recommendation'
FROM sources WHERE name='游民星空 雷暴独角兽队推荐'
ON CONFLICT(rule_key) DO UPDATE SET rule_text=excluded.rule_text, source_id=excluded.source_id;`);

  sql.push(`INSERT INTO teams (name, archetype, win_condition, opener_plan, midgame_plan, endgame_plan, source_type, source_id, notes)
SELECT '雷暴折射独角兽队', '雷暴/折射/多输出', '白金独角兽靠折射获得光/电/水等关键收益，闪电鳗鱼提供雷暴与电系速度压力，星光狮和圆号鱼提供节奏/回能，卡瓦重和魔力猫补控制与续航。', '不要再用白金裸探路。常规用闪电鳗鱼或星光狮抢节奏，确认对手防御/能量后让白金折射启动；遇到高速爆发先用卡瓦重或圆号鱼缓冲。', '中盘保持白金、闪电鳗鱼、卡瓦重至少两个进攻点可用；圆号鱼处理回能/天气，魔力猫提供草系回复和续航容错。', '残局优先由白金或闪电鳗鱼收割；若白金能量断档，不硬保单核，转卡瓦重控制或鳗鱼雷暴压线。', 'recommendation', id, '根据雷暴独角兽队公开攻略和本地硬数据重构，替代此前防守宝马队。'
FROM sources WHERE name='游民星空 雷暴独角兽队推荐'
ON CONFLICT(name) DO UPDATE SET win_condition=excluded.win_condition, opener_plan=excluded.opener_plan, midgame_plan=excluded.midgame_plan, endgame_plan=excluded.endgame_plan, notes=excluded.notes;`);

  sql.push(`DELETE FROM team_members WHERE team_id=(SELECT id FROM teams WHERE name='雷暴折射独角兽队');`);
  const members = [
    ['白金独角兽', '核心魔攻/折射启动'],
    ['闪电鳗鱼', '雷暴输出/电系提速'],
    ['卡瓦重', '草冰高速控制'],
    ['星光狮', '电光节奏/辅助'],
    ['号子鱼', '回能/天气/补盲'],
    ['魔力猫', '草系续航/容错'],
  ];
  members.forEach(([name, role], idx) => {
    sql.push(`INSERT INTO team_members (team_id, spirit_id, slot, role_in_team)
SELECT t.id, s.id, ${idx + 1}, ${q(role)} FROM teams t JOIN spirits s ON s.name=${q(name)} WHERE t.name='雷暴折射独角兽队';`);
  });

  const builds = [
    ['白金独角兽', '保守', '胆小', '魔攻 > 速度 > 生命', '物攻', '折射 / 魔法增效 / 快速移动 / 晒太阳', '白金必须走折射+魔攻启动，不再承担防守探路。'],
    ['闪电鳗鱼', '开朗', '固执/胆小', '速度 > 物攻/魔攻 > 生命', '低价值防御项', '雷暴 / 电弧 / 蓄水 / 电磁偏转', '电系速度收益和雷暴输出是这队的第二输出端。'],
    ['卡瓦重', '开朗', '固执', '速度 > 生命 > 物攻', '魔攻', '冰捆缚 / 暴风雪 / 速冻 / 丰饶', '负责草冰控制和高速压制，给白金创造折射窗口。'],
    ['星光狮', '胆小', '保守/沉着', '速度 > 魔攻 > 生命', '物攻', '雷暴 / 超导 / 魔法增效 / 加大功率', '电光节奏位，优先速度服务电/光折射收益；加大功率可脱离并给后入场精灵回能。'],
    ['号子鱼', '沉着', '胆小/保守', '生命 > 魔防 > 速度/魔攻', '物攻', '激怒 / 盐水浴 / 泡沫幻影 / 甩水', '状态技能触发泛音列干扰，盐水浴降低自身能耗，泡沫幻影脱离保节奏。'],
    ['魔力猫', '沉着', '保守/大胆', '生命 > 魔防 > 魔攻', '低价值物攻或速度', '徒长 / 丰饶 / 棘突 / 防御', '草系续航位：徒长回能，丰饶增益，棘突补输出，防御保命。'],
  ];
  for (const b of builds) {
    sql.push(`INSERT INTO build_recommendations (spirit_id, team_id, nature_primary, nature_alternative, aptitude_priority, dump_stats, recommended_skills, scenario, rationale, source_type, source_id)
SELECT sp.id, tm.id, ${q(b[1])}, ${q(b[2])}, ${q(b[3])}, ${q(b[4])}, ${q(b[5])}, '雷暴折射独角兽队', ${q(b[6])}, 'recommendation', src.id
FROM spirits sp, teams tm, sources src
WHERE sp.name=${q(b[0])} AND tm.name='雷暴折射独角兽队' AND src.name='游民星空 雷暴独角兽队推荐';`);
  }

  sql.push('COMMIT;');
  // FTS tables are external-content; rebuild to include supplements.
  sql.push("INSERT INTO skills_fts(skills_fts) VALUES('rebuild');");
  sql.push("INSERT INTO spirits_fts(spirits_fts) VALUES('rebuild');");
  sql.push("INSERT INTO matchup_fts(matchup_fts) VALUES('rebuild');");

  runSql(sql.join('\n'));
  console.log('Supplemented 雷暴折射独角兽队 data.');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
