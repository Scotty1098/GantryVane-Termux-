function tableColumns(db, table) {
  const info = db.exec("PRAGMA table_info(" + table + ")");
  if (!info.length) return [];
  return info[0].values.map(row => row[1]);
}

function ensureEntitlementSchema(db, save) {
  db.run(`
    CREATE TABLE IF NOT EXISTS user_entitlements (
      user_id INTEGER PRIMARY KEY,
      world_pass INTEGER NOT NULL DEFAULT 0,
      world_company INTEGER NOT NULL DEFAULT 0,
      plan TEXT NOT NULL DEFAULT 'visitor',
      expires_at TEXT,
      source TEXT NOT NULL DEFAULT '',
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS world_time_travel_taste (
      user_id INTEGER NOT NULL,
      day TEXT NOT NULL,
      started_at TEXT NOT NULL,
      seconds_used INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (user_id, day)
    );

    CREATE TABLE IF NOT EXISTS world_company_orgs (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      owner_user_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS world_company_members (
      org_id TEXT NOT NULL,
      user_id INTEGER NOT NULL,
      role TEXT NOT NULL DEFAULT 'member',
      PRIMARY KEY (org_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS world_company_state (
      org_id TEXT PRIMARY KEY,
      state_json TEXT NOT NULL DEFAULT '{}',
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS ai_usage_meter (
      user_id INTEGER NOT NULL,
      day TEXT NOT NULL,
      tier TEXT NOT NULL,
      calls INTEGER NOT NULL DEFAULT 0,
      tokens INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (user_id, day, tier)
    );
  `);

  const columns = tableColumns(db, "user_entitlements");
  const needed = [
    ["world_pass", "INTEGER NOT NULL DEFAULT 0"],
    ["world_company", "INTEGER NOT NULL DEFAULT 0"],
    ["plan", "TEXT NOT NULL DEFAULT 'visitor'"],
    ["expires_at", "TEXT"],
    ["source", "TEXT NOT NULL DEFAULT ''"]
  ];
  for (const [name, type] of needed) {
    if (columns.length && !columns.includes(name)) {
      db.run("ALTER TABLE user_entitlements ADD COLUMN " + name + " " + type);
    }
  }

  const consentColumns = tableColumns(db, "world_user_consent");
  if (consentColumns.length && !consentColumns.includes("live_notes_opt_in")) {
    db.run("ALTER TABLE world_user_consent ADD COLUMN live_notes_opt_in INTEGER NOT NULL DEFAULT 0");
  }

  save();
}

module.exports = { ensureEntitlementSchema };
