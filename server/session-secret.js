const crypto = require("crypto");

let activeSecret = "";

function setSessionSecret(secret) {
  activeSecret = typeof secret === "string" ? secret : "";
}

function getSessionSecret() {
  return activeSecret;
}

function loadOrCreateSessionSecret(db, save) {
  const fromEnv = typeof process.env.SESSION_SECRET === "string"
    ? process.env.SESSION_SECRET.trim()
    : "";
  if (fromEnv) {
    setSessionSecret(fromEnv);
    return fromEnv;
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS app_secrets (
      name TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const statement = db.prepare("SELECT value FROM app_secrets WHERE name = ?");
  let existing = null;
  try {
    statement.bind(["session_secret"]);
    existing = statement.step() ? statement.getAsObject() : null;
  } finally {
    statement.free();
  }

  if (existing && existing.value) {
    setSessionSecret(existing.value);
    return existing.value;
  }

  const created = crypto.randomBytes(32).toString("hex");
  db.run(
    "INSERT INTO app_secrets (name, value) VALUES (?, ?)",
    ["session_secret", created]
  );
  save();
  setSessionSecret(created);
  return created;
}

module.exports = {
  setSessionSecret,
  getSessionSecret,
  loadOrCreateSessionSecret
};
