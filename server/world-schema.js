function ensureWorldSchema(db, save) {
  db.run(`
    CREATE TABLE IF NOT EXISTS world_notes (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      category TEXT,
      created_at BIGINT NOT NULL,
      updated_at BIGINT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS world_files (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      extension TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      category TEXT NOT NULL,
      visibility TEXT NOT NULL DEFAULT 'private',
      tags_json TEXT NOT NULL DEFAULT '[]',
      content_text TEXT,
      size_bytes INTEGER NOT NULL,
      sha256 TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS world_prefs (
      user_id INTEGER PRIMARY KEY,
      prefs_json TEXT NOT NULL DEFAULT '{}',
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS ai_world_entitlements (
      user_id INTEGER PRIMARY KEY,
      plan_code TEXT NOT NULL DEFAULT 'world_free',
      status TEXT NOT NULL DEFAULT 'free',
      billing_provider TEXT,
      provider_customer_id TEXT,
      provider_subscription_id TEXT,
      current_period_end BIGINT,
      updated_at BIGINT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS civilization_projects (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      project_json TEXT NOT NULL,
      created_at BIGINT NOT NULL,
      updated_at BIGINT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);
  save();
}

module.exports = { ensureWorldSchema };
