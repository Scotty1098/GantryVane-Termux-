function ensureWorldCivilizationSchema(db, save) {
  db.run(`
    CREATE TABLE IF NOT EXISTS world_ai_inhabitants (
      id TEXT PRIMARY KEY,
      owner_user_id INTEGER NOT NULL,
      shard_id TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'idle',
      profile_json TEXT NOT NULL DEFAULT '{}',
      memory_json TEXT NOT NULL DEFAULT '{}',
      permissions_json TEXT NOT NULL DEFAULT '[]',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (owner_user_id) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_world_ai_inhabitants_owner_shard
      ON world_ai_inhabitants (owner_user_id, shard_id, updated_at);

    CREATE TABLE IF NOT EXISTS world_ai_activity_events (
      id TEXT PRIMARY KEY,
      inhabitant_id TEXT NOT NULL,
      owner_user_id INTEGER NOT NULL,
      shard_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      summary TEXT NOT NULL,
      payload_json TEXT NOT NULL DEFAULT '{}',
      created_at INTEGER NOT NULL,
      FOREIGN KEY (inhabitant_id) REFERENCES world_ai_inhabitants(id),
      FOREIGN KEY (owner_user_id) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_world_ai_activity_owner_inhabitant
      ON world_ai_activity_events (owner_user_id, inhabitant_id, created_at);
  `);
  save();
}

module.exports = { ensureWorldCivilizationSchema };
