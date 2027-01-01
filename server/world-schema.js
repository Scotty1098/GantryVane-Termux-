function ensureWorldSchema(db, save) {
  db.run(`
    CREATE TABLE IF NOT EXISTS world_notes (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      category TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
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

    CREATE TABLE IF NOT EXISTS world_research_records (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      record_type TEXT NOT NULL,
      title TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_world_research_user_updated
      ON world_research_records(user_id, updated_at DESC);
    CREATE TABLE IF NOT EXISTS world_research_versions (
      id TEXT PRIMARY KEY,
      record_id TEXT NOT NULL,
      user_id INTEGER NOT NULL,
      version_number INTEGER NOT NULL,
      title TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      change_note TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL,
      UNIQUE(record_id, version_number),
      FOREIGN KEY (record_id) REFERENCES world_research_records(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_research_versions_owner_record
      ON world_research_versions(user_id, record_id, version_number DESC);
    CREATE TABLE IF NOT EXISTS world_ai_assignments (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      agent_name TEXT NOT NULL,
      country TEXT NOT NULL,
      focus TEXT NOT NULL,
      status TEXT NOT NULL,
      report_text TEXT NOT NULL DEFAULT '',
      error_text TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_world_ai_assignments_owner_updated
      ON world_ai_assignments(user_id, updated_at DESC);
    CREATE TABLE IF NOT EXISTS world_travel_profiles (
      user_id INTEGER PRIMARY KEY,
      display_name TEXT NOT NULL DEFAULT '',
      avatar_data_url TEXT NOT NULL DEFAULT '',
      current_country TEXT NOT NULL DEFAULT '',
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS world_devices (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      device_type TEXT NOT NULL,
      manufacturer TEXT NOT NULL DEFAULT '',
      model TEXT NOT NULL DEFAULT '',
      location TEXT NOT NULL DEFAULT '',
      protocol TEXT NOT NULL DEFAULT 'manual',
      connection_state TEXT NOT NULL DEFAULT 'unconfigured',
      safety_class TEXT NOT NULL DEFAULT 'review_required',
      metadata_json TEXT NOT NULL DEFAULT '{}',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_world_devices_owner_updated
      ON world_devices(user_id, updated_at DESC);
    CREATE TABLE IF NOT EXISTS world_device_work_orders (
      id TEXT PRIMARY KEY,
      device_id TEXT NOT NULL,
      user_id INTEGER NOT NULL,
      kind TEXT NOT NULL,
      symptom TEXT NOT NULL,
      status TEXT NOT NULL,
      diagnosis TEXT NOT NULL DEFAULT '',
      proposed_code TEXT NOT NULL DEFAULT '',
      approval_state TEXT NOT NULL DEFAULT 'not_requested',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (device_id) REFERENCES world_devices(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_world_device_work_owner
      ON world_device_work_orders(user_id, updated_at DESC);

    CREATE TABLE IF NOT EXISTS world_prefs (
      user_id INTEGER PRIMARY KEY,
      prefs_json TEXT NOT NULL DEFAULT '{}',
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);
  save();
}

module.exports = { ensureWorldSchema };
