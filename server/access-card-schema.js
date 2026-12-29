const crypto = require("crypto");

function ensureAccessCardSchema(db, save) {
  db.run(`
    CREATE TABLE IF NOT EXISTS access_cards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      card_number TEXT NOT NULL UNIQUE,
      access_level INTEGER NOT NULL DEFAULT 1
        CHECK (access_level BETWEEN 1 AND 5),
      status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'suspended', 'revoked')),
      public_code TEXT NOT NULL UNIQUE,
      issued_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS personal_ai_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      ai_name TEXT NOT NULL,
      avatar_key TEXT NOT NULL,
      preferences TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  const result = db.exec("PRAGMA table_info(access_cards)");
  const columns = result[0].values.map(row => row[1]);

  if (!columns.includes("credential_hash")) {
    db.run("ALTER TABLE access_cards ADD COLUMN credential_hash TEXT");
  }

  const oldCards = db.exec(
    "SELECT id, public_code FROM access_cards WHERE credential_hash IS NULL"
  );

  if (oldCards.length) {
    for (const [id, oldCode] of oldCards[0].values) {
      const hash = crypto.createHash("sha256")
        .update(String(oldCode))
        .digest("hex");

      db.run(
        "UPDATE access_cards SET credential_hash = ? WHERE id = ?",
        [hash, id]
      );
    }
  }

  save();
}

function createAccessCard(db, save, userId, accessLevel = 1) {
  if (!Number.isInteger(accessLevel) || accessLevel < 1 || accessLevel > 5) {
    throw new Error("Access level must be between 1 and 5.");
  }
  const existing = db.exec(
    "SELECT id FROM access_cards WHERE user_id = ?",
    [userId]
  );

  if (existing.length && existing[0].values.length) {
    return null;
  }

  const cardNumber =
    "GV-" + crypto.randomBytes(6).toString("hex").toUpperCase();

  const credential = crypto.randomBytes(24).toString("hex");

  const credentialHash = crypto.createHash("sha256")
    .update(credential)
    .digest("hex");

  const publicCode = crypto.randomBytes(24).toString("hex");

  const names = [
    "Astra", "Nova", "Orion", "Echo", "Vega",
    "Atlas", "Lyra", "Sol", "Aria", "Nexus"
  ];

  const aiName =
    names[crypto.randomInt(0, names.length)] +
    "-" + crypto.randomBytes(2).toString("hex").toUpperCase();

  const avatarKey = crypto.randomBytes(12).toString("hex");

  db.run(
    `INSERT INTO access_cards
      (user_id, card_number, access_level, status, public_code, credential_hash)
     VALUES (?, ?, ?, 'active', ?, ?)`,
    [userId, cardNumber, accessLevel, publicCode, credentialHash]
  );

  db.run(
    `INSERT INTO personal_ai_profiles
      (user_id, ai_name, avatar_key)
     VALUES (?, ?, ?)`,
    [userId, aiName, avatarKey]
  );

  save();

  return { cardNumber, credential };
}

module.exports = {
  ensureAccessCardSchema,
  createAccessCard
};
