function ensureAcademySchema(db, save) {
  db.run(`
    CREATE TABLE IF NOT EXISTS world_personal_ai_presence (
      user_id INTEGER PRIMARY KEY,
      joined INTEGER NOT NULL DEFAULT 1,
      participating INTEGER NOT NULL DEFAULT 1,
      display_name TEXT NOT NULL,
      district TEXT NOT NULL DEFAULT 'academy',
      era TEXT NOT NULL DEFAULT 'present',
      x REAL NOT NULL DEFAULT 2,
      y REAL NOT NULL DEFAULT 0,
      z REAL NOT NULL DEFAULT 3,
      yaw REAL NOT NULL DEFAULT 0,
      last_lesson_id TEXT,
      state_json TEXT NOT NULL DEFAULT '{}',
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS world_sim_state (
      id INTEGER PRIMARY KEY,
      running INTEGER NOT NULL DEFAULT 1,
      tick INTEGER NOT NULL DEFAULT 0,
      era TEXT NOT NULL DEFAULT 'present',
      scenario TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS world_resident_overrides (
      resident_id TEXT PRIMARY KEY,
      enabled INTEGER NOT NULL DEFAULT 1,
      notes TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS academy_modules (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS academy_lessons (
      id TEXT PRIMARY KEY,
      module_id TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      label TEXT NOT NULL,
      sources_json TEXT NOT NULL DEFAULT '[]',
      math_json TEXT,
      event_ids_json TEXT NOT NULL DEFAULT '[]',
      enriched INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (module_id) REFERENCES academy_modules(id)
    );

    CREATE TABLE IF NOT EXISTS academy_progress (
      user_id INTEGER NOT NULL,
      lesson_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'started',
      started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      completed_at TEXT,
      PRIMARY KEY (user_id, lesson_id),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (lesson_id) REFERENCES academy_lessons(id)
    );

    CREATE TABLE IF NOT EXISTS academy_knowledge (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      lesson_id TEXT,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      label TEXT NOT NULL,
      sources_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_academy_lessons_module
      ON academy_lessons(module_id);
    CREATE INDEX IF NOT EXISTS idx_academy_progress_user
      ON academy_progress(user_id);
    CREATE INDEX IF NOT EXISTS idx_academy_knowledge_user
      ON academy_knowledge(user_id);

    CREATE TABLE IF NOT EXISTS world_live_notes (
      id TEXT PRIMARY KEY,
      resident_id TEXT NOT NULL,
      resident_name TEXT NOT NULL,
      district TEXT NOT NULL,
      kind TEXT NOT NULL,
      body TEXT NOT NULL,
      skills_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS world_jobs (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      resident_id TEXT NOT NULL,
      task TEXT NOT NULL,
      status TEXT NOT NULL,
      progress TEXT NOT NULL DEFAULT '',
      result TEXT NOT NULL DEFAULT '',
      error TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS world_job_usage (
      user_id INTEGER NOT NULL,
      day TEXT NOT NULL,
      count INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (user_id, day)
    );

    CREATE INDEX IF NOT EXISTS idx_world_live_notes_created
      ON world_live_notes(created_at);
    CREATE INDEX IF NOT EXISTS idx_world_live_notes_resident
      ON world_live_notes(resident_id);
    CREATE INDEX IF NOT EXISTS idx_world_jobs_user
      ON world_jobs(user_id);

    CREATE TABLE IF NOT EXISTS world_personal_ai_bindings (
      user_id INTEGER PRIMARY KEY,
      resident_id TEXT NOT NULL,
      display_name TEXT NOT NULL,
      avatar_key TEXT NOT NULL DEFAULT '',
      look TEXT NOT NULL DEFAULT '',
      voice TEXT NOT NULL DEFAULT '',
      personality TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS world_tutor_usage (
      user_id INTEGER NOT NULL,
      day TEXT NOT NULL,
      count INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (user_id, day)
    );

    CREATE TABLE IF NOT EXISTS world_tutor_progress (
      user_id INTEGER NOT NULL,
      tutor_id TEXT NOT NULL,
      subject TEXT NOT NULL,
      lang TEXT NOT NULL DEFAULT 'en',
      experience_hours REAL NOT NULL DEFAULT 0,
      certifications_json TEXT NOT NULL DEFAULT '[]',
      last_step TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, tutor_id)
    );
  `);

  const sim = db.exec("SELECT id FROM world_sim_state WHERE id = 1");
  if (!sim.length || !sim[0].values.length) {
    db.run(
      "INSERT INTO world_sim_state (id, running, tick, era, scenario) VALUES (1, 1, 0, 'present', '')"
    );
  }

  save();
}

module.exports = { ensureAcademySchema };
