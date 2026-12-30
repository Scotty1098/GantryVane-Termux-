const crypto = require("crypto");
const { queryAll } = require("./query");

function founderEmails() {
  const raw = typeof process.env.FOUNDER_EMAILS === "string"
    ? process.env.FOUNDER_EMAILS
    : "";
  return new Set(
    raw
      .split(",")
      .map(email => email.trim().toLowerCase())
      .filter(Boolean)
  );
}

function isFounderEmail(email) {
  if (typeof email !== "string") return false;
  return founderEmails().has(email.trim().toLowerCase());
}

function ensureFounderSchema(db, save) {
  const { addColumnIfMissing } = require("./schema-migrate");
  addColumnIfMissing(db, "users", "email_verified", "INTEGER NOT NULL DEFAULT 0");

  db.run(`
    CREATE TABLE IF NOT EXISTS email_verifications (
      user_id INTEGER PRIMARY KEY,
      code_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);
  addColumnIfMissing(db, "email_verifications", "failed_attempts", "INTEGER NOT NULL DEFAULT 0");
  addColumnIfMissing(db, "email_verifications", "locked_until", "TEXT");
  save();
}

function hashCode(code) {
  return crypto.createHash("sha256").update(String(code)).digest("hex");
}

function issueEmailVerification(db, save, user) {
  if (!user || !isFounderEmail(user.email) || user.email_verified) return null;
  const code = String(crypto.randomInt(100000, 1000000));
  const expires = new Date(Date.now() + 30 * 60 * 1000).toISOString();
  db.run("DELETE FROM email_verifications WHERE user_id = ?", [user.id]);
  db.run(
    "INSERT INTO email_verifications (user_id, code_hash, expires_at) VALUES (?, ?, ?)",
    [user.id, hashCode(code), expires]
  );
  save();
  console.log("Issued founder email verification for user id " + user.id + ".");
  return code;
}

function publicUser(user, verificationCode) {
  const payload = {
    id: user.id,
    email: user.email,
    role: user.role,
    workspace: user.workspace,
    status: user.status,
    emailVerified: Boolean(user.email_verified)
  };
  if (isFounderEmail(user.email) && !user.email_verified) {
    payload.founderVerificationRequired = true;
    if (process.env.NODE_ENV === "test" && verificationCode) {
      payload.verificationCode = verificationCode;
    }
  }
  return payload;
}

function promoteUserIfFounder(db, save, user) {
  if (!user || user.status !== "active") return user;
  if (user.role === "founder") return user;
  if (!isFounderEmail(user.email)) return user;
  if (!user.email_verified) return user;

  db.run(
    "UPDATE users SET role = 'founder' WHERE id = ? AND status = 'active' AND role <> 'founder' AND email_verified = 1",
    [user.id]
  );
  save();
  console.log("Promoted user id " + user.id + " to founder.");
  return { ...user, role: "founder" };
}

function promoteFoundersOnBoot(db, save) {
  const emails = founderEmails();
  if (!emails.size) return 0;

  const users = queryAll(
    db,
    "SELECT id, email, role, status, email_verified FROM users WHERE status = 'active'"
  );

  let promoted = 0;
  for (const user of users) {
    if (!isFounderEmail(user.email)) continue;
    if (!user.email_verified) {
      issueEmailVerification(db, save, user);
      continue;
    }
    if (user.role === "founder") continue;
    db.run(
      "UPDATE users SET role = 'founder' WHERE id = ? AND status = 'active' AND role <> 'founder' AND email_verified = 1",
      [user.id]
    );
    console.log("Promoted user id " + user.id + " to founder.");
    promoted += 1;
  }

  if (promoted) save();
  return promoted;
}

function verifyEmailCode(db, save, user, code) {
  if (!user || typeof code !== "string" || !/^\d{6}$/.test(code.trim())) {
    return { ok: false, error: "A valid 6-digit verification code is required." };
  }
  const row = queryAll(
    db,
    "SELECT code_hash, expires_at, failed_attempts, locked_until FROM email_verifications WHERE user_id = ?",
    [user.id]
  )[0];
  if (row && row.locked_until && new Date(row.locked_until).getTime() > Date.now()) {
    return { ok: false, error: "Too many verification attempts. Try again later." };
  }
  const incoming = Buffer.from(hashCode(code.trim()));
  const stored = Buffer.from(String(row && row.code_hash || ""));
  const matches = Boolean(row) && incoming.length === stored.length && crypto.timingSafeEqual(incoming, stored);
  if (!row || !matches || new Date(row.expires_at).getTime() <= Date.now()) {
    if (row) {
      const attempts = Number(row.failed_attempts || 0) + 1;
      const lockedUntil = attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null;
      db.run(
        "UPDATE email_verifications SET failed_attempts = ?, locked_until = ? WHERE user_id = ?",
        [attempts, lockedUntil, user.id]
      );
      save();
    }
    return { ok: false, error: "The verification code is invalid or expired." };
  }
  db.run("UPDATE users SET email_verified = 1 WHERE id = ?", [user.id]);
  db.run("DELETE FROM email_verifications WHERE user_id = ?", [user.id]);
  save();
  const verified = { ...user, email_verified: 1 };
  return { ok: true, user: promoteUserIfFounder(db, save, verified) };
}

function approveFounderEmail(db, save, email) {
  const normalized = String(email || "").trim().toLowerCase();
  if (!isFounderEmail(normalized)) {
    return { ok: false, error: "That email is not listed in FOUNDER_EMAILS." };
  }
  const user = queryAll(
    db,
    "SELECT id, email, role, workspace, status, email_verified FROM users WHERE email = ?",
    [normalized]
  )[0];
  if (!user || user.status !== "active") {
    return { ok: false, error: "No active account exists for that founder email." };
  }
  db.run("UPDATE users SET email_verified = 1 WHERE id = ?", [user.id]);
  db.run("DELETE FROM email_verifications WHERE user_id = ?", [user.id]);
  save();
  return { ok: true, user: promoteUserIfFounder(db, save, { ...user, email_verified: 1 }) };
}

module.exports = {
  founderEmails,
  isFounderEmail,
  ensureFounderSchema,
  issueEmailVerification,
  publicUser,
  promoteUserIfFounder,
  promoteFoundersOnBoot,
  verifyEmailCode,
  approveFounderEmail
};
