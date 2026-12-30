function tableColumns(db, table) {
  const result = db.exec("PRAGMA table_info(" + table + ")");
  if (!result.length) return [];
  return result[0].values.map(row => row[1]);
}

function addColumnIfMissing(db, table, column, definition) {
  const columns = tableColumns(db, table);
  if (!columns.length || columns.includes(column)) return false;
  db.run("ALTER TABLE " + table + " ADD COLUMN " + column + " " + definition);
  return true;
}

function ensureAppSecretsSchema(db, save) {
  db.run(`
    CREATE TABLE IF NOT EXISTS app_secrets (
      name TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  save();
}

function ensureSessionSchema(db, save) {
  addColumnIfMissing(db, "sessions", "refresh_token_hash", "TEXT");
  addColumnIfMissing(db, "sessions", "refresh_expires_at", "TEXT");
  save();
}

module.exports = {
  tableColumns,
  addColumnIfMissing,
  ensureAppSecretsSchema,
  ensureSessionSchema
};
