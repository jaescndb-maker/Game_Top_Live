#!/usr/bin/env node
const https = require('https');
const cp = require('child_process');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'roco_pvp.db');

function q(v) {
  if (v === undefined || v === null || v === '') return 'NULL';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'NULL';
  return `'${String(v).replace(/'/g, "''")}'`;
}
function fetchPage(title) {
  const url = `https://wiki.biligame.com/rocom/${encodeURIComponent(title)}`;
  return new Promise(resolve => {
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 Codex' } }, res => {
      let html = '';
      res.on('data', c => html += c);
      res.on('end', () => resolve({ status: res.statusCode, url, html }));
    }).on('error', e => resolve({ status: 0, url, html: '', error: e.message }));
  });
}
function clean(s) {
  return (s || '').replace(/&#160;/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim();
}
function lines(html) {
  return html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, '\n').split(/\n+/).map(clean).filter(Boolean);
}
function attrs(html) {
  const a = [...html.matchAll(/图标[ _]宠物[ _]属性[ _]([^\.\"'>\s]+)\.png/g)].map(m => decodeURIComponent(m[1]));
  return [...new Set(a)].filter(x => !['生命', '速度', '物攻', '魔攻', '物防', '魔防'].includes(x)).slice(0, 2);
}
function tags(text) {
  const out = [];
  for (const [tag, re] of [['蓄力', /蓄力/], ['回能', /能量|能耗/], ['防御', /减伤|防御/], ['增益', /\+|获得|威力/], ['速度', /速度|迅捷/], ['换人', /返场|脱离|更换/], ['控制', /打断|冻结|减速/], ['回复', /回复|吸血/]]) if (re.test(text)) out.push(tag);
  return out.join('、') || null;
}
function parse(title, name = title) {
  return fetchPage(title).then(r => {
    const ls = lines(r.html);
    const st = {};
    for (const key of ['生命', '物攻', '魔攻', '物防', '魔防', '速度']) {
      const i = ls.indexOf(key);
      if (i >= 0 && /^\d+$/.test(ls[i + 1] || '')) st[key] = Number(ls[i + 1]);
    }
    const f = ls.indexOf('特性');
    const skills = [];
    const k = ls.indexOf('克制表');
    let i = ls.findIndex((x, idx) => idx > k && /^LV\d+/.test(x));
    while (i >= 0 && i < ls.length) {
      let level = '技能石';
      if (/^LV\d+/.test(ls[i])) { level = ls[i].replace(/\s+/g, ''); i++; }
      const skill = ls[i++], energy = ls[i++], kind = ls[i++], power = ls[i++], desc = ls[i++];
      if (!skill || !/^\d+$/.test(String(energy || '')) || !['物攻', '魔攻', '状态', '防御'].includes(kind) || !/^\d+$/.test(String(power || ''))) break;
      skills.push({ level, skill, energy: Number(energy), kind, power: Number(power), desc: (desc || '').replace(/^✦/, '') });
      if (skills.length >= 18) break;
    }
    return { name, officialName: title, status: r.status, url: r.url, attrs: attrs(r.html), stats: st, featureName: f >= 0 ? ls[f + 1] : null, featureDesc: f >= 0 ? ls[f + 2] : null, skills };
  });
}
function role(s) {
  const st = s.stats;
  const roles = [];
  if ((st['速度'] || 0) >= 110) roles.push('高速节奏');
  if ((st['魔攻'] || 0) >= 130) roles.push('魔攻主C');
  if ((st['物攻'] || 0) >= 130) roles.push('物攻主C');
  if ((st['生命'] || 0) >= 120 || (st['物防'] || 0) >= 120 || (st['魔防'] || 0) >= 120) roles.push('联防/承伤');
  if (/蓄力|能量|返场|打断|回复/.test([s.featureDesc, ...s.skills.map(x => x.desc)].join(' '))) roles.push('功能运营');
  return roles.join('、') || '补位';
}
function upsertSpirit(s) {
  const sql = [];
  sql.push(`INSERT INTO sources (name, url, source_type, reliability, fetched_at, notes) VALUES ('BWiki 补充：自定义队', 'https://wiki.biligame.com/rocom/', 'fact', 5, '2026-05-06', '补充用户自定义队缺失精灵。') ON CONFLICT(name) DO NOTHING;`);
  sql.push(`INSERT INTO spirits (name, official_name, type1, type2, hp, physical_attack, magical_attack, physical_defense, magical_defense, speed, feature_name, feature_desc, role_tags, mechanism_tags, needs_verification, source_id)
VALUES (${q(s.name)}, ${q(s.officialName)}, ${q(s.attrs[0])}, ${q(s.attrs[1])}, ${q(s.stats['生命'])}, ${q(s.stats['物攻'])}, ${q(s.stats['魔攻'])}, ${q(s.stats['物防'])}, ${q(s.stats['魔防'])}, ${q(s.stats['速度'])}, ${q(s.featureName)}, ${q(s.featureDesc)}, ${q(role(s))}, ${q(tags([s.featureDesc, ...s.skills.map(x => x.skill + x.desc)].join(' ')))}, ${s.status === 200 ? 0 : 1}, (SELECT id FROM sources WHERE name='BWiki 补充：自定义队'))
ON CONFLICT(name) DO UPDATE SET official_name=excluded.official_name,type1=excluded.type1,type2=excluded.type2,hp=excluded.hp,physical_attack=excluded.physical_attack,magical_attack=excluded.magical_attack,physical_defense=excluded.physical_defense,magical_defense=excluded.magical_defense,speed=excluded.speed,feature_name=excluded.feature_name,feature_desc=excluded.feature_desc,role_tags=excluded.role_tags,mechanism_tags=excluded.mechanism_tags,needs_verification=excluded.needs_verification;`);
  for (const sk of s.skills) {
    sql.push(`INSERT INTO skills (name, skill_kind, energy_cost, power, effect_text, mechanism_tags, source_id) VALUES (${q(sk.skill)}, ${q(sk.kind)}, ${q(sk.energy)}, ${q(sk.power)}, ${q(sk.desc)}, ${q(tags(sk.skill + sk.desc))}, (SELECT id FROM sources WHERE name='BWiki 补充：自定义队')) ON CONFLICT(name) DO UPDATE SET skill_kind=COALESCE(skills.skill_kind,excluded.skill_kind), energy_cost=COALESCE(skills.energy_cost,excluded.energy_cost), power=COALESCE(skills.power,excluded.power), effect_text=COALESCE(skills.effect_text,excluded.effect_text), mechanism_tags=COALESCE(skills.mechanism_tags,excluded.mechanism_tags);`);
    sql.push(`INSERT OR IGNORE INTO spirit_skill_access (spirit_id, skill_id, learn_level, source_kind, required_type, is_pvp_relevant, source_type, source_id) SELECT sp.id, sk.id, ${q(sk.level)}, 'bwiki_or_current_pool', sp.type1, 1, 'fact', (SELECT id FROM sources WHERE name='BWiki 补充：自定义队') FROM spirits sp, skills sk WHERE sp.name=${q(s.name)} AND sk.name=${q(sk.skill)};`);
  }
  return sql.join('\n');
}
async function main() {
  const yilan = await parse('伊兰亚龙');
  console.error(`伊兰亚龙 status=${yilan.status} skills=${yilan.skills.length}`);
  const sql = ['PRAGMA foreign_keys=ON;', 'BEGIN;', upsertSpirit(yilan), `DELETE FROM build_recommendations WHERE team_id IS NULL AND spirit_id=(SELECT id FROM spirits WHERE name='伊兰亚龙');`, `INSERT INTO build_recommendations (spirit_id, nature_primary, nature_alternative, aptitude_priority, dump_stats, recommended_skills, scenario, rationale, source_type, source_id) SELECT id, '保守', '冷静/胆小', '魔攻 > 生命 > 魔防/速度', '物攻', '魔法增效 / 龙吟 / 升龙咆哮 / 阻断', 'default', '魔攻190是绝对核心；速度90不够稳定抢速，优先魔攻和生存，靠蓄力特性与龙吟/阻断制造窗口。', 'inference', (SELECT id FROM sources WHERE name='本地 PVP 知识库') FROM spirits WHERE name='伊兰亚龙';`, 'COMMIT;', "INSERT INTO skills_fts(skills_fts) VALUES('rebuild');", "INSERT INTO spirits_fts(spirits_fts) VALUES('rebuild');"].join('\n');
  cp.execFileSync('sqlite3', [dbPath], { input: sql, stdio: ['pipe', 'inherit', 'inherit'] });
}
main().catch(e => { console.error(e); process.exit(1); });
