const { seedEvents } = require("./timeline-seed");

function ensureWorldKnowledgeSchema(db, save) {
  db.run(`
    CREATE TABLE IF NOT EXISTS world_timeline (
      id TEXT PRIMARY KEY,
      year REAL NOT NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      domain TEXT NOT NULL,
      location TEXT NOT NULL DEFAULT '',
      era TEXT NOT NULL,
      source_hint TEXT NOT NULL DEFAULT '',
      created_by TEXT NOT NULL,
      status TEXT NOT NULL,
      citations_json TEXT NOT NULL DEFAULT '[]',
      snippet TEXT NOT NULL DEFAULT '',
      confidence REAL NOT NULL DEFAULT 0.5,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS world_knowledge_notes (
      id TEXT PRIMARY KEY,
      domain TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      citations_json TEXT NOT NULL DEFAULT '[]',
      created_by TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS world_learned_feed (
      id TEXT PRIMARY KEY,
      resident_id TEXT NOT NULL,
      kind TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      ref_id TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS world_resident_memory (
      id TEXT PRIMARY KEY,
      resident_id TEXT NOT NULL,
      user_id INTEGER,
      kind TEXT NOT NULL,
      content TEXT NOT NULL,
      importance REAL NOT NULL DEFAULT 0.5,
      era TEXT NOT NULL DEFAULT 'present',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS world_resident_state (
      resident_id TEXT PRIMARY KEY,
      beliefs_json TEXT NOT NULL DEFAULT '[]',
      goals_json TEXT NOT NULL DEFAULT '[]',
      mood TEXT NOT NULL DEFAULT 'calm',
      energy REAL NOT NULL DEFAULT 0.7,
      reflection TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS world_user_consent (
      user_id INTEGER PRIMARY KEY,
      memory_consent INTEGER NOT NULL DEFAULT 0,
      live_notes_opt_in INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS world_visits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      event_id TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS ai_reply_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      source TEXT NOT NULL,
      message_id TEXT,
      reply_excerpt TEXT NOT NULL,
      reason TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS world_usage_budget (
      day TEXT PRIMARY KEY,
      web_searches INTEGER NOT NULL DEFAULT 0,
      tokens INTEGER NOT NULL DEFAULT 0,
      research_jobs INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS world_projects (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      field TEXT NOT NULL,
      stage TEXT NOT NULL,
      body TEXT NOT NULL DEFAULT '',
      speculative INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS world_languages (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      grammar TEXT NOT NULL,
      docs TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const count = db.exec("SELECT COUNT(*) AS n FROM world_timeline");
  const existing = count[0] && count[0].values[0] ? Number(count[0].values[0][0]) : 0;
  if (existing === 0) {
    for (const event of seedEvents()) {
      db.run(
        `INSERT INTO world_timeline
          (id, year, title, summary, domain, location, era, source_hint, created_by, status, citations_json, snippet, confidence)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          event.id,
          event.year,
          event.title,
          event.summary,
          event.domain,
          event.location,
          event.era,
          event.source_hint,
          event.created_by,
          event.status,
          JSON.stringify(event.citations),
          event.snippet,
          event.confidence
        ]
      );
    }
  }

  save();
}

module.exports = { ensureWorldKnowledgeSchema };
