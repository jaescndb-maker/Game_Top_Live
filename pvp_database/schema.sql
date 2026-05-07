PRAGMA foreign_keys = ON;

DROP TABLE IF EXISTS matchup_fts;
DROP TABLE IF EXISTS spirits_fts;
DROP TABLE IF EXISTS skills_fts;
DROP VIEW IF EXISTS v_skill_options_by_type_change;
DROP VIEW IF EXISTS v_type_weaknesses;
DROP VIEW IF EXISTS v_team_build_sheet;
DROP VIEW IF EXISTS v_spirit_full_profile;
DROP TABLE IF EXISTS matchup_notes;
DROP TABLE IF EXISTS build_recommendations;
DROP TABLE IF EXISTS team_members;
DROP TABLE IF EXISTS teams;
DROP TABLE IF EXISTS spirit_skill_access;
DROP TABLE IF EXISTS skills;
DROP TABLE IF EXISTS spirits;
DROP TABLE IF EXISTS type_matchups;
DROP TABLE IF EXISTS element_types;
DROP TABLE IF EXISTS core_rules;
DROP TABLE IF EXISTS sources;

CREATE TABLE sources (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  url TEXT,
  source_type TEXT NOT NULL CHECK (source_type IN ('fact','recommendation','inference')),
  reliability INTEGER NOT NULL DEFAULT 3 CHECK (reliability BETWEEN 1 AND 5),
  fetched_at TEXT,
  notes TEXT
);

CREATE TABLE core_rules (
  id INTEGER PRIMARY KEY,
  rule_key TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  rule_text TEXT NOT NULL,
  source_id INTEGER REFERENCES sources(id),
  source_type TEXT NOT NULL CHECK (source_type IN ('fact','recommendation','inference'))
);

CREATE TABLE element_types (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL UNIQUE
);

CREATE TABLE type_matchups (
  attacking_type TEXT NOT NULL REFERENCES element_types(name),
  defending_type TEXT NOT NULL REFERENCES element_types(name),
  multiplier REAL NOT NULL CHECK (multiplier IN (0.5, 1.0, 2.0)),
  source_id INTEGER REFERENCES sources(id),
  notes TEXT,
  PRIMARY KEY (attacking_type, defending_type)
);

CREATE TABLE spirits (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  official_name TEXT,
  form_name TEXT,
  type1 TEXT REFERENCES element_types(name),
  type2 TEXT REFERENCES element_types(name),
  hp INTEGER,
  physical_attack INTEGER,
  magical_attack INTEGER,
  physical_defense INTEGER,
  magical_defense INTEGER,
  speed INTEGER,
  feature_name TEXT,
  feature_desc TEXT,
  role_tags TEXT,
  mechanism_tags TEXT,
  needs_verification INTEGER NOT NULL DEFAULT 0,
  source_id INTEGER REFERENCES sources(id)
);

CREATE TABLE skills (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  element_type TEXT REFERENCES element_types(name),
  skill_kind TEXT,
  energy_cost INTEGER,
  power INTEGER,
  effect_text TEXT,
  mechanism_tags TEXT,
  source_id INTEGER REFERENCES sources(id)
);

CREATE TABLE spirit_skill_access (
  id INTEGER PRIMARY KEY,
  spirit_id INTEGER NOT NULL REFERENCES spirits(id) ON DELETE CASCADE,
  skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  learn_level TEXT,
  source_kind TEXT NOT NULL,
  required_type TEXT REFERENCES element_types(name),
  required_bloodline TEXT,
  required_form TEXT,
  is_pvp_relevant INTEGER NOT NULL DEFAULT 0,
  source_type TEXT NOT NULL CHECK (source_type IN ('fact','recommendation','inference')),
  source_id INTEGER REFERENCES sources(id)
);

CREATE TABLE teams (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  archetype TEXT,
  win_condition TEXT,
  opener_plan TEXT,
  midgame_plan TEXT,
  endgame_plan TEXT,
  source_type TEXT NOT NULL CHECK (source_type IN ('fact','recommendation','inference')),
  source_id INTEGER REFERENCES sources(id),
  notes TEXT
);

CREATE TABLE team_members (
  team_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  spirit_id INTEGER NOT NULL REFERENCES spirits(id),
  slot INTEGER NOT NULL,
  role_in_team TEXT,
  magic TEXT,
  bloodline TEXT,
  form_note TEXT,
  PRIMARY KEY (team_id, slot)
);

CREATE TABLE build_recommendations (
  id INTEGER PRIMARY KEY,
  spirit_id INTEGER NOT NULL REFERENCES spirits(id) ON DELETE CASCADE,
  team_id INTEGER REFERENCES teams(id) ON DELETE CASCADE,
  nature_primary TEXT,
  nature_alternative TEXT,
  aptitude_priority TEXT,
  dump_stats TEXT,
  recommended_skills TEXT,
  scenario TEXT,
  rationale TEXT,
  source_type TEXT NOT NULL CHECK (source_type IN ('fact','recommendation','inference')),
  source_id INTEGER REFERENCES sources(id)
);

CREATE UNIQUE INDEX idx_spirit_skill_access_unique
ON spirit_skill_access (
  spirit_id,
  skill_id,
  source_kind,
  COALESCE(required_type,''),
  COALESCE(required_bloodline,''),
  COALESCE(required_form,'')
);

CREATE UNIQUE INDEX idx_build_recommendations_unique
ON build_recommendations (spirit_id, COALESCE(team_id,0), scenario);

CREATE TABLE matchup_notes (
  id INTEGER PRIMARY KEY,
  topic TEXT NOT NULL,
  representative_teams TEXT,
  main_win_plan TEXT,
  main_risk TEXT,
  counterplay TEXT,
  source_type TEXT NOT NULL CHECK (source_type IN ('fact','recommendation','inference')),
  source_id INTEGER REFERENCES sources(id)
);

CREATE VIEW v_spirit_full_profile AS
SELECT
  s.name,
  s.official_name,
  TRIM(s.type1 || COALESCE('/' || s.type2, '')) AS types,
  s.hp, s.physical_attack, s.magical_attack, s.physical_defense, s.magical_defense, s.speed,
  s.feature_name, s.feature_desc, s.role_tags, s.mechanism_tags, s.needs_verification,
  br.nature_primary, br.nature_alternative, br.aptitude_priority, br.dump_stats, br.recommended_skills
FROM spirits s
LEFT JOIN build_recommendations br
  ON br.spirit_id = s.id AND br.team_id IS NULL AND br.scenario = 'default';

CREATE VIEW v_team_build_sheet AS
SELECT
  t.name AS team_name,
  tm.slot,
  s.name AS spirit_name,
  tm.role_in_team,
  TRIM(s.type1 || COALESCE('/' || s.type2, '')) AS types,
  s.hp || '/' || s.physical_attack || '/' || s.magical_attack || '/' || s.physical_defense || '/' || s.magical_defense || '/' || s.speed AS base_stats,
  COALESCE(team_br.nature_primary, default_br.nature_primary) AS nature_primary,
  COALESCE(team_br.nature_alternative, default_br.nature_alternative) AS nature_alternative,
  COALESCE(team_br.aptitude_priority, default_br.aptitude_priority) AS aptitude_priority,
  COALESCE(team_br.dump_stats, default_br.dump_stats) AS dump_stats,
  COALESCE(team_br.recommended_skills, default_br.recommended_skills) AS recommended_skills,
  COALESCE(team_br.rationale, default_br.rationale) AS rationale
FROM teams t
JOIN team_members tm ON tm.team_id = t.id
JOIN spirits s ON s.id = tm.spirit_id
LEFT JOIN build_recommendations team_br
  ON team_br.spirit_id = s.id AND team_br.team_id = t.id
LEFT JOIN build_recommendations default_br
  ON default_br.spirit_id = s.id AND default_br.team_id IS NULL AND default_br.scenario = 'default';

CREATE VIEW v_type_weaknesses AS
SELECT
  s.name AS spirit_name,
  et.name AS attacking_type,
  tm1.multiplier AS type1_multiplier,
  COALESCE(tm2.multiplier, 1.0) AS type2_multiplier,
  CASE
    WHEN s.type2 IS NOT NULL AND tm1.multiplier = 2.0 AND COALESCE(tm2.multiplier, 1.0) = 2.0 THEN 3.0
    ELSE tm1.multiplier * COALESCE(tm2.multiplier, 1.0)
  END AS received_multiplier
FROM spirits s
JOIN element_types et
JOIN type_matchups tm1 ON tm1.attacking_type = et.name AND tm1.defending_type = s.type1
LEFT JOIN type_matchups tm2 ON tm2.attacking_type = et.name AND tm2.defending_type = s.type2;

CREATE VIEW v_skill_options_by_type_change AS
SELECT
  s.name AS spirit_name,
  et.name AS target_type,
  sk.name AS skill_name,
  sk.element_type AS skill_type,
  sk.skill_kind,
  sk.energy_cost,
  sk.power,
  sk.effect_text,
  ssa.source_kind,
  ssa.required_type,
  ssa.required_bloodline,
  ssa.required_form,
  ssa.is_pvp_relevant
FROM spirits s
JOIN spirit_skill_access ssa ON ssa.spirit_id = s.id
JOIN skills sk ON sk.id = ssa.skill_id
JOIN element_types et
WHERE sk.element_type = et.name
   OR ssa.required_type = et.name
   OR ssa.required_bloodline = et.name;

CREATE VIRTUAL TABLE skills_fts USING fts5(name, effect_text, mechanism_tags, content='skills', content_rowid='id');
CREATE VIRTUAL TABLE spirits_fts USING fts5(name, feature_name, feature_desc, role_tags, mechanism_tags, content='spirits', content_rowid='id');
CREATE VIRTUAL TABLE matchup_fts USING fts5(topic, representative_teams, main_win_plan, main_risk, counterplay, content='matchup_notes', content_rowid='id');
