function registerAnnouncementRoutes(app, { db, save, queryOne, authenticate }) {
  db.run(`
    CREATE TABLE IF NOT EXISTS founder_announcements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'published',
      created_by INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      published_at TEXT
    )
  `);
  save();

  function founderOnly(req, res, next) {
    if (req.user.role !== "founder") {
      return res.status(403).json({
        success: false,
        error: "Founder authorization required."
      });
    }
    next();
  }

  function readAll(sql, params = []) {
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

  app.get("/api/announcements", (req, res) => {
    res.json({
      success: true,
      announcements: readAll(`
        SELECT id, title, body, published_at
        FROM founder_announcements
        WHERE status = 'published'
        ORDER BY published_at DESC, id DESC
      `)
    });
  });

  app.get("/api/founder/announcements", authenticate, founderOnly, (req, res) => {
    res.json({
      success: true,
      announcements: readAll(`
        SELECT id, title, body, status, created_at, updated_at, published_at
        FROM founder_announcements
        ORDER BY id DESC
      `)
    });
  });

  app.post("/api/founder/announcements", authenticate, founderOnly, (req, res) => {
    const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
    const body = typeof req.body.body === "string" ? req.body.body.trim() : "";

    if (!title || title.length > 160 || !body || body.length > 12000) {
      return res.status(400).json({
        success: false,
        error: "A title (1–160 characters) and message (1–12,000 characters) are required."
      });
    }

    const now = new Date().toISOString();
    db.run(`
      INSERT INTO founder_announcements
        (title, body, status, created_by, published_at)
      VALUES (?, ?, 'published', ?, ?)
    `, [title, body, req.user.id, now]);

    save();

    res.status(201).json({
      success: true,
      announcement: queryOne(
        "SELECT id, title, body, status, published_at FROM founder_announcements WHERE id = last_insert_rowid()"
      )
    });
  });

  app.put("/api/founder/announcements/:id", authenticate, founderOnly, (req, res) => {
    const id = Number(req.params.id);
    const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
    const body = typeof req.body.body === "string" ? req.body.body.trim() : "";

    if (!Number.isSafeInteger(id) || id < 1 || !title || title.length > 160 || !body || body.length > 12000) {
      return res.status(400).json({ success: false, error: "Invalid announcement details." });
    }

    const existing = queryOne(
      "SELECT id FROM founder_announcements WHERE id = ?",
      [id]
    );
    if (!existing) {
      return res.status(404).json({ success: false, error: "Announcement not found." });
    }

    db.run(`
      UPDATE founder_announcements
      SET title = ?, body = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [title, body, id]);
    save();

    res.json({ success: true });
  });

  app.delete("/api/founder/announcements/:id", authenticate, founderOnly, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(400).json({ success: false, error: "Invalid announcement ID." });
    }

    const existing = queryOne(
      "SELECT id FROM founder_announcements WHERE id = ?",
      [id]
    );
    if (!existing) {
      return res.status(404).json({ success: false, error: "Announcement not found." });
    }

    db.run(
      "UPDATE founder_announcements SET status = 'withdrawn', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [id]
    );
    save();

    res.json({ success: true });
  });
}

module.exports = { registerAnnouncementRoutes };
