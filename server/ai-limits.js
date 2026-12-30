function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function ensureAiUsageSchema(db, save) {
  db.run(`
    CREATE TABLE IF NOT EXISTS ai_usage_daily (
      user_id INTEGER NOT NULL,
      day TEXT NOT NULL,
      request_count INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (user_id, day)
    )
  `);
  save();
}

function createAiGuards({ db, save, queryOne, rateLimit }) {
  ensureAiUsageSchema(db, save);
  const dailyCap = Number(process.env.AI_DAILY_CAP || 200);

  const minuteLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false
  });

  function dailyCapGuard(req, res, next) {
    if (!req.user || !req.user.id) return next();
    const day = todayKey();
    const row = queryOne(
      "SELECT request_count FROM ai_usage_daily WHERE user_id = ? AND day = ?",
      [req.user.id, day]
    );
    const used = row ? Number(row.request_count || 0) : 0;
    if (used >= dailyCap) {
      return res.status(429).json({
        success: false,
        error: "Daily AI limit reached. Try again tomorrow."
      });
    }
    if (row) {
      db.run(
        "UPDATE ai_usage_daily SET request_count = request_count + 1 WHERE user_id = ? AND day = ?",
        [req.user.id, day]
      );
    } else {
      db.run(
        "INSERT INTO ai_usage_daily (user_id, day, request_count) VALUES (?, ?, 1)",
        [req.user.id, day]
      );
    }
    save();
    next();
  }

  return { minuteLimiter, dailyCapGuard, dailyCap };
}

module.exports = { ensureAiUsageSchema, createAiGuards };
