const crypto = require("crypto");

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const TOKEN_RE = /\b(?:bearer\s+)?[a-f0-9]{32,}\b/gi;
const ADDRESS_RE = /\b\d{1,5}\s+[A-Za-z0-9.'-]+\s+(?:street|st|avenue|ave|road|rd|boulevard|blvd|lane|ln|drive|dr)\b/gi;

function scrubText(value, max = 2000) {
  return String(value || "")
    .replace(EMAIL_RE, "[redacted-email]")
    .replace(TOKEN_RE, "[redacted-token]")
    .replace(ADDRESS_RE, "[redacted-address]")
    .slice(0, max);
}

function stackHash(message, stack) {
  return crypto.createHash("sha256")
    .update(scrubText(message, 400) + "\n" + scrubText(stack, 2000))
    .digest("hex");
}

function timingSafeEqualText(left, right) {
  const a = Buffer.from(String(left || ""));
  const b = Buffer.from(String(right || ""));
  if (a.length !== b.length) {
    crypto.timingSafeEqual(a, a);
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

function bugReportsToken() {
  return typeof process.env.BUG_REPORTS_TOKEN === "string"
    ? process.env.BUG_REPORTS_TOKEN.trim()
    : "";
}

function requireBugToken(req, res) {
  const expected = bugReportsToken();
  if (!expected) {
    res.status(404).json({ success: false, error: "Not found" });
    return false;
  }
  const header = String(req.headers.authorization || "");
  const match = header.match(/^Bearer\s+(.+)$/i);
  const provided = match ? match[1].trim() : "";
  if (!provided || !timingSafeEqualText(provided, expected)) {
    res.status(404).json({ success: false, error: "Not found" });
    return false;
  }
  return true;
}

function ensureBugsSchema(db, save) {
  db.run(`
    CREATE TABLE IF NOT EXISTS bugs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source TEXT NOT NULL,
      message TEXT NOT NULL,
      stack TEXT NOT NULL DEFAULT '',
      stack_hash TEXT NOT NULL,
      route TEXT NOT NULL DEFAULT '',
      app_version TEXT NOT NULL DEFAULT '',
      version_code INTEGER,
      platform TEXT NOT NULL DEFAULT '',
      device_id TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      screenshot TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'open',
      count INTEGER NOT NULL DEFAULT 1,
      fixed_in TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  db.run("CREATE INDEX IF NOT EXISTS idx_bugs_hash ON bugs(stack_hash)");
  db.run("CREATE INDEX IF NOT EXISTS idx_bugs_status ON bugs(status)");
  save();
}

function queryOne(db, sql, params = []) {
  const statement = db.prepare(sql);
  try {
    statement.bind(params);
    return statement.step() ? statement.getAsObject() : null;
  } finally {
    statement.free();
  }
}

function queryAll(db, sql, params = []) {
  const statement = db.prepare(sql);
  const rows = [];
  try {
    statement.bind(params);
    while (statement.step()) rows.push(statement.getAsObject());
  } finally {
    statement.free();
  }
  return rows;
}

function upsertBug(db, save, payload) {
  const message = scrubText(payload.message, 500) || "Unknown error";
  const stack = scrubText(payload.stack, 4000);
  const hash = stackHash(message, stack);
  const existing = queryOne(
    db,
    "SELECT id, count FROM bugs WHERE stack_hash = ? AND status = 'open' ORDER BY id DESC",
    [hash]
  );
  const now = new Date().toISOString();
  if (existing) {
    db.run(
      "UPDATE bugs SET count = ?, updated_at = ?, route = ?, platform = ? WHERE id = ?",
      [Number(existing.count || 1) + 1, now, scrubText(payload.route, 200), scrubText(payload.platform, 40), existing.id]
    );
    save();
    return { id: existing.id, deduped: true, count: Number(existing.count || 1) + 1 };
  }

  db.run(
    `INSERT INTO bugs
      (source, message, stack, stack_hash, route, app_version, version_code, platform, device_id, description, screenshot, status, count, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', 1, ?, ?)`,
    [
      scrubText(payload.source, 20) || "client",
      message,
      stack,
      hash,
      scrubText(payload.route, 200),
      scrubText(payload.appVersion, 40),
      Number.isFinite(Number(payload.versionCode)) ? Number(payload.versionCode) : null,
      scrubText(payload.platform, 40),
      scrubText(payload.deviceId, 80),
      scrubText(payload.description, 2000),
      typeof payload.screenshot === "string" ? payload.screenshot.slice(0, 400000) : "",
      now,
      now
    ]
  );
  save();
  const created = queryOne(db, "SELECT id FROM bugs WHERE stack_hash = ? ORDER BY id DESC", [hash]);
  return { id: created && created.id, deduped: false, count: 1 };
}

const deviceHits = new Map();

function allowDevice(deviceId) {
  const key = deviceId || "anonymous";
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const hits = (deviceHits.get(key) || []).filter(stamp => now - stamp < windowMs);
  if (hits.length >= 20) {
    deviceHits.set(key, hits);
    return false;
  }
  hits.push(now);
  deviceHits.set(key, hits);
  return true;
}

function registerBugRoutes(app, { db, save, rateLimit }) {
  ensureBugsSchema(db, save);

  const bugLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false
  });

  app.post("/api/bugs/auto", bugLimiter, (req, res) => {
    const deviceId = scrubText(req.body && req.body.deviceId, 80);
    if (!allowDevice(deviceId)) {
      return res.status(429).json({ success: false, error: "Too many bug reports from this device." });
    }
    const result = upsertBug(db, save, {
      ...(req.body || {}),
      source: "client",
      deviceId
    });
    res.status(201).json({ success: true, ...result });
  });

  app.post("/api/bugs", bugLimiter, (req, res) => {
    const description = scrubText(req.body && req.body.description, 2000);
    if (!description) {
      return res.status(400).json({ success: false, error: "A bug description is required." });
    }
    const deviceId = scrubText(req.body && req.body.deviceId, 80);
    if (!allowDevice(deviceId)) {
      return res.status(429).json({ success: false, error: "Too many bug reports from this device." });
    }
    const result = upsertBug(db, save, {
      ...(req.body || {}),
      source: "user",
      message: description,
      description,
      deviceId
    });
    res.status(201).json({ success: true, ...result });
  });

  app.get("/api/bugs", (req, res) => {
    if (!requireBugToken(req, res)) return;
    const since = typeof req.query.since === "string" ? req.query.since : "";
    const status = typeof req.query.status === "string" ? req.query.status : "open";
    const rows = queryAll(
      db,
      `SELECT id, source, message, stack, stack_hash, route, app_version, version_code, platform,
              description, status, count, fixed_in, created_at, updated_at
       FROM bugs
       WHERE (? = '' OR created_at >= ? OR updated_at >= ?)
         AND (? = '' OR status = ?)
       ORDER BY updated_at DESC
       LIMIT 200`,
      [since, since, since, status, status]
    );
    res.json({ success: true, bugs: rows });
  });

  app.patch("/api/bugs/:id", (req, res) => {
    if (!requireBugToken(req, res)) return;
    const id = Number(req.params.id);
    const status = typeof req.body.status === "string" ? req.body.status.trim() : "";
    const fixedIn = typeof req.body.fixedIn === "string" ? req.body.fixedIn.trim().slice(0, 40) : "";
    if (!Number.isSafeInteger(id) || id < 1 || status !== "fixed") {
      return res.status(400).json({ success: false, error: "A valid bug id and status=fixed are required." });
    }
    const existing = queryOne(db, "SELECT id FROM bugs WHERE id = ?", [id]);
    if (!existing) return res.status(404).json({ success: false, error: "Bug not found." });
    db.run(
      "UPDATE bugs SET status = 'fixed', fixed_in = ?, updated_at = ? WHERE id = ?",
      [fixedIn, new Date().toISOString(), id]
    );
    save();
    res.json({ success: true, id, status: "fixed", fixedIn });
  });
}

function bugErrorMiddleware(db, save) {
  return function bugErrorHandler(err, req, res, next) {
    try {
      upsertBug(db, save, {
        source: "server",
        message: err && err.message ? err.message : "Server error",
        stack: err && err.stack ? err.stack : "",
        route: req.originalUrl || req.path || "",
        platform: "server"
      });
    } catch (logError) {
      console.error("Could not store server bug:", logError.message);
    }
    if (res.headersSent) return next(err);
    res.status(err.status || 500).json({
      success: false,
      error: "The server hit an unexpected error."
    });
  };
}

module.exports = {
  scrubText,
  stackHash,
  ensureBugsSchema,
  registerBugRoutes,
  bugErrorMiddleware,
  upsertBug
};
