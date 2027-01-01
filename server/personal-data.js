const { queryAll } = require("./query");

const ALLOWED_MIME = new Set([
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/json",
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp"
]);

function registerPersonalDataRoutes(app, { db, save, queryOne, authenticate }) {
  app.get("/api/personal-ai/notes", authenticate, (req, res) => {
    const notes = queryAll(db, `
      SELECT id, title, body, created_at, updated_at
      FROM personal_notes
      WHERE user_id = ?
      ORDER BY updated_at DESC
    `, [req.user.id]);
    res.json({ success: true, notes });
  });

  app.post("/api/personal-ai/notes", authenticate, (req, res) => {
    const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
    const body = typeof req.body.body === "string" ? req.body.body.trim() : "";

    if (!title || title.length > 120 || !body || body.length > 8000) {
      return res.status(400).json({
        success: false,
        error: "A note title up to 120 characters and body up to 8000 characters are required"
      });
    }

    db.run(
      "INSERT INTO personal_notes (user_id, title, body) VALUES (?, ?, ?)",
      [req.user.id, title, body]
    );
    save();

    const note = queryOne(
      "SELECT id, title, body, created_at, updated_at FROM personal_notes WHERE user_id = ? ORDER BY id DESC LIMIT 1",
      [req.user.id]
    );
    res.status(201).json({ success: true, note });
  });

  app.delete("/api/personal-ai/notes/:id", authenticate, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(400).json({ success: false, error: "Invalid note ID" });
    }

    const note = queryOne(
      "SELECT id FROM personal_notes WHERE id = ? AND user_id = ?",
      [id, req.user.id]
    );
    if (!note) {
      return res.status(404).json({ success: false, error: "Note not found" });
    }

    db.run("DELETE FROM personal_notes WHERE id = ? AND user_id = ?", [id, req.user.id]);
    save();
    res.json({ success: true, deleted: true });
  });

  app.get("/api/personal-ai/files", authenticate, (req, res) => {
    const files = queryAll(db, `
      SELECT id, filename, mime_type, size_bytes, created_at
      FROM personal_files
      WHERE user_id = ?
      ORDER BY created_at DESC
    `, [req.user.id]);
    res.json({ success: true, files });
  });

  app.post("/api/personal-ai/files", authenticate, (req, res) => {
    const filename = typeof req.body.filename === "string"
      ? req.body.filename.trim().replace(/[/\\]/g, "").slice(0, 120)
      : "";
    const mimeType = typeof req.body.mimeType === "string"
      ? req.body.mimeType.trim().toLowerCase()
      : "";
    const contentBase64 = typeof req.body.contentBase64 === "string"
      ? req.body.contentBase64.trim()
      : "";

    if (!filename || !ALLOWED_MIME.has(mimeType) || !contentBase64) {
      return res.status(400).json({
        success: false,
        error: "A filename, supported file type, and file content are required"
      });
    }

    let buffer;
    try {
      buffer = Buffer.from(contentBase64, "base64");
    } catch {
      return res.status(400).json({ success: false, error: "File content must be valid base64" });
    }

    if (!buffer.length || buffer.length > 400 * 1024) {
      return res.status(400).json({
        success: false,
        error: "Files must be between 1 byte and 400 KB"
      });
    }

    db.run(
      `INSERT INTO personal_files
        (user_id, filename, mime_type, size_bytes, content_base64)
       VALUES (?, ?, ?, ?, ?)`,
      [req.user.id, filename, mimeType, buffer.length, buffer.toString("base64")]
    );
    save();

    const file = queryOne(
      `SELECT id, filename, mime_type, size_bytes, created_at
       FROM personal_files WHERE user_id = ? ORDER BY id DESC LIMIT 1`,
      [req.user.id]
    );
    res.status(201).json({ success: true, file });
  });

  app.get("/api/personal-ai/files/:id", authenticate, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(400).json({ success: false, error: "Invalid file ID" });
    }

    const file = queryOne(
      `SELECT id, filename, mime_type, size_bytes, content_base64, created_at
       FROM personal_files WHERE id = ? AND user_id = ?`,
      [id, req.user.id]
    );
    if (!file) {
      return res.status(404).json({ success: false, error: "File not found" });
    }

    res.json({ success: true, file });
  });

  app.delete("/api/personal-ai/files/:id", authenticate, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(400).json({ success: false, error: "Invalid file ID" });
    }

    const file = queryOne(
      "SELECT id FROM personal_files WHERE id = ? AND user_id = ?",
      [id, req.user.id]
    );
    if (!file) {
      return res.status(404).json({ success: false, error: "File not found" });
    }

    db.run("DELETE FROM personal_files WHERE id = ? AND user_id = ?", [id, req.user.id]);
    save();
    res.json({ success: true, deleted: true });
  });

  app.get("/api/personal-ai/goals", authenticate, (req, res) => {
    const goals = queryAll(db, `
      SELECT id, title, details, status, created_at, updated_at
      FROM personal_goals
      WHERE user_id = ?
      ORDER BY updated_at DESC
    `, [req.user.id]);

    const withProgress = goals.map(goal => {
      const latest = queryOne(
        `SELECT progress, note, created_at
         FROM personal_goal_checkins
         WHERE goal_id = ? AND user_id = ?
         ORDER BY id DESC LIMIT 1`,
        [goal.id, req.user.id]
      );
      const checkins = queryAll(db, `
        SELECT id, note, progress, created_at
        FROM personal_goal_checkins
        WHERE goal_id = ? AND user_id = ?
        ORDER BY id DESC
        LIMIT 20
      `, [goal.id, req.user.id]);

      return {
        ...goal,
        progress: latest ? latest.progress : 0,
        latestCheckin: latest || null,
        checkins
      };
    });

    res.json({ success: true, goals: withProgress });
  });

  app.post("/api/personal-ai/goals", authenticate, (req, res) => {
    const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
    const details = typeof req.body.details === "string" ? req.body.details.trim() : "";

    if (!title || title.length > 120 || details.length > 1000) {
      return res.status(400).json({
        success: false,
        error: "A goal title up to 120 characters is required"
      });
    }

    db.run(
      "INSERT INTO personal_goals (user_id, title, details) VALUES (?, ?, ?)",
      [req.user.id, title, details || null]
    );
    save();

    const goal = queryOne(
      "SELECT id, title, details, status, created_at, updated_at FROM personal_goals WHERE user_id = ? ORDER BY id DESC LIMIT 1",
      [req.user.id]
    );
    res.status(201).json({ success: true, goal: { ...goal, progress: 0, checkins: [] } });
  });

  app.post("/api/personal-ai/goals/:id/checkins", authenticate, (req, res) => {
    const id = Number(req.params.id);
    const progress = Number(req.body.progress);
    const note = typeof req.body.note === "string" ? req.body.note.trim() : "";

    if (!Number.isSafeInteger(id) || id < 1 ||
        !Number.isInteger(progress) || progress < 0 || progress > 100 ||
        note.length > 500) {
      return res.status(400).json({
        success: false,
        error: "A valid goal, progress from 0 to 100, and an optional note are required"
      });
    }

    const goal = queryOne(
      "SELECT id, status FROM personal_goals WHERE id = ? AND user_id = ?",
      [id, req.user.id]
    );
    if (!goal) {
      return res.status(404).json({ success: false, error: "Goal not found" });
    }

    db.run(
      "INSERT INTO personal_goal_checkins (goal_id, user_id, note, progress) VALUES (?, ?, ?, ?)",
      [id, req.user.id, note || null, progress]
    );
    db.run(
      "UPDATE personal_goals SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?",
      [progress >= 100 ? "completed" : "active", id, req.user.id]
    );
    save();

    res.status(201).json({ success: true, progress });
  });

  app.delete("/api/personal-ai/goals/:id", authenticate, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(400).json({ success: false, error: "Invalid goal ID" });
    }

    const goal = queryOne(
      "SELECT id FROM personal_goals WHERE id = ? AND user_id = ?",
      [id, req.user.id]
    );
    if (!goal) {
      return res.status(404).json({ success: false, error: "Goal not found" });
    }

    db.run("DELETE FROM personal_goal_checkins WHERE goal_id = ? AND user_id = ?", [id, req.user.id]);
    db.run("DELETE FROM personal_goals WHERE id = ? AND user_id = ?", [id, req.user.id]);
    save();
    res.json({ success: true, deleted: true });
  });


  // Tasks and reminders are user-scoped records. Reminder delivery is handled
  // by the client/OS notification layer; these endpoints only persist schedules.
  function normalizeDate(value) {
    if (value === null || value === "") return null;
    if (typeof value !== "string" || value.length > 40) return undefined;
    const timestamp = Date.parse(value);
    return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : undefined;
  }

  app.get("/api/personal-ai/tasks", authenticate, (req, res) => {
    const tasks = queryAll(db, `
      SELECT id, title, details, status, priority, due_at, created_at, updated_at
      FROM personal_tasks WHERE user_id = ?
      ORDER BY CASE WHEN due_at IS NULL THEN 1 ELSE 0 END, due_at ASC, updated_at DESC
    `, [req.user.id]);
    res.json({ success: true, tasks });
  });

  app.post("/api/personal-ai/tasks", authenticate, (req, res) => {
    const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
    const details = typeof req.body.details === "string" ? req.body.details.trim() : "";
    const priority = req.body.priority === undefined ? "normal" : req.body.priority;
    const dueAt = req.body.dueAt === undefined ? null : normalizeDate(req.body.dueAt);
    if (!title || title.length > 160 || details.length > 2000 ||
        !["low", "normal", "high"].includes(priority) || dueAt === undefined) {
      return res.status(400).json({ success: false, error: "Provide a task title (1-160 characters), optional details (up to 2000 characters), valid priority, and valid due date" });
    }
    const inserted = db.exec(
      "INSERT INTO personal_tasks (user_id, title, details, priority, due_at) VALUES (?, ?, ?, ?, ?) RETURNING id",
      [req.user.id, title, details || null, priority, dueAt]
    );
    const taskId = inserted?.[0]?.values?.[0]?.[0];
    if (!Number.isSafeInteger(taskId) || taskId < 1) {
      return res.status(500).json({ success: false, error: "Could not create task" });
    }
    save();
    const task = queryOne("SELECT id, title, details, status, priority, due_at, created_at, updated_at FROM personal_tasks WHERE id = ? AND user_id = ?", [taskId, req.user.id]);
    res.status(201).json({ success: true, task });
  });

  app.patch("/api/personal-ai/tasks/:id", authenticate, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ success: false, error: "Invalid task ID" });
    const current = queryOne("SELECT * FROM personal_tasks WHERE id = ? AND user_id = ?", [id, req.user.id]);
    if (!current) return res.status(404).json({ success: false, error: "Task not found" });
    const title = req.body.title === undefined ? current.title : (typeof req.body.title === "string" ? req.body.title.trim() : "");
    const details = req.body.details === undefined ? current.details : (typeof req.body.details === "string" ? req.body.details.trim() : "");
    const status = req.body.status === undefined ? current.status : req.body.status;
    const priority = req.body.priority === undefined ? current.priority : req.body.priority;
    const dueAt = req.body.dueAt === undefined ? current.due_at : normalizeDate(req.body.dueAt);
    if (!title || title.length > 160 || (details || "").length > 2000 ||
        !["todo", "in_progress", "completed", "archived"].includes(status) ||
        !["low", "normal", "high"].includes(priority) || dueAt === undefined) {
      return res.status(400).json({ success: false, error: "Task fields are invalid" });
    }
    db.run("UPDATE personal_tasks SET title = ?, details = ?, status = ?, priority = ?, due_at = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?",
      [title, details || null, status, priority, dueAt, id, req.user.id]);
    save();
    const task = queryOne("SELECT id, title, details, status, priority, due_at, created_at, updated_at FROM personal_tasks WHERE id = ? AND user_id = ?", [id, req.user.id]);
    res.json({ success: true, task });
  });

  app.delete("/api/personal-ai/tasks/:id", authenticate, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ success: false, error: "Invalid task ID" });
    const task = queryOne("SELECT id FROM personal_tasks WHERE id = ? AND user_id = ?", [id, req.user.id]);
    if (!task) return res.status(404).json({ success: false, error: "Task not found" });
    db.run("DELETE FROM personal_reminders WHERE task_id = ? AND user_id = ?", [id, req.user.id]);
    db.run("DELETE FROM personal_tasks WHERE id = ? AND user_id = ?", [id, req.user.id]);
    save();
    res.json({ success: true, deleted: true });
  });

  app.get("/api/personal-ai/reminders", authenticate, (req, res) => {
    const reminders = queryAll(db, `
      SELECT id, task_id, title, remind_at, status, created_at, updated_at
      FROM personal_reminders WHERE user_id = ?
      ORDER BY remind_at ASC, id ASC
    `, [req.user.id]);
    res.json({ success: true, reminders, delivery: "scheduled-record-only" });
  });

  app.post("/api/personal-ai/reminders", authenticate, (req, res) => {
    const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
    const remindAt = normalizeDate(req.body.remindAt);
    const taskId = req.body.taskId == null ? null : Number(req.body.taskId);
    if (!title || title.length > 160 || remindAt === undefined || remindAt === null ||
        (taskId !== null && (!Number.isSafeInteger(taskId) || taskId < 1))) {
      return res.status(400).json({ success: false, error: "A reminder title, valid reminder date, and optional valid task ID are required" });
    }
    if (taskId !== null && !queryOne("SELECT id FROM personal_tasks WHERE id = ? AND user_id = ?", [taskId, req.user.id])) {
      return res.status(404).json({ success: false, error: "Task not found" });
    }
    const inserted = db.exec(
      "INSERT INTO personal_reminders (user_id, task_id, title, remind_at) VALUES (?, ?, ?, ?) RETURNING id",
      [req.user.id, taskId, title, remindAt]
    );
    const reminderId = inserted?.[0]?.values?.[0]?.[0];
    if (!Number.isSafeInteger(reminderId) || reminderId < 1) {
      return res.status(500).json({ success: false, error: "Could not create reminder" });
    }
    save();
    const reminder = queryOne("SELECT id, task_id, title, remind_at, status, created_at, updated_at FROM personal_reminders WHERE id = ? AND user_id = ?", [reminderId, req.user.id]);
    res.status(201).json({ success: true, reminder, delivery: "scheduled-record-only" });
  });

  app.patch("/api/personal-ai/reminders/:id", authenticate, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ success: false, error: "Invalid reminder ID" });
    const current = queryOne("SELECT * FROM personal_reminders WHERE id = ? AND user_id = ?", [id, req.user.id]);
    if (!current) return res.status(404).json({ success: false, error: "Reminder not found" });
    const title = req.body.title === undefined ? current.title : (typeof req.body.title === "string" ? req.body.title.trim() : "");
    const remindAt = req.body.remindAt === undefined ? current.remind_at : normalizeDate(req.body.remindAt);
    const status = req.body.status === undefined ? current.status : req.body.status;
    if (!title || title.length > 160 || remindAt === undefined || remindAt === null ||
        !["scheduled", "completed", "dismissed"].includes(status)) {
      return res.status(400).json({ success: false, error: "Reminder fields are invalid" });
    }
    db.run("UPDATE personal_reminders SET title = ?, remind_at = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?",
      [title, remindAt, status, id, req.user.id]);
    save();
    const reminder = queryOne("SELECT id, task_id, title, remind_at, status, created_at, updated_at FROM personal_reminders WHERE id = ? AND user_id = ?", [id, req.user.id]);
    res.json({ success: true, reminder });
  });

  app.delete("/api/personal-ai/reminders/:id", authenticate, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ success: false, error: "Invalid reminder ID" });
    const reminder = queryOne("SELECT id FROM personal_reminders WHERE id = ? AND user_id = ?", [id, req.user.id]);
    if (!reminder) return res.status(404).json({ success: false, error: "Reminder not found" });
    db.run("DELETE FROM personal_reminders WHERE id = ? AND user_id = ?", [id, req.user.id]);
    save();
    res.json({ success: true, deleted: true });
  });

  app.get("/api/personal-ai/export", authenticate, (req, res) => {
    const payload = {
      exportedAt: new Date().toISOString(),
      application: "GANTRY Personal AI",
      free: true,
      account: { email: req.user.email },
      memories: queryAll(db, "SELECT category, content, created_at, updated_at FROM personal_ai_memories WHERE user_id = ?", [req.user.id]),
      conversations: queryAll(db, "SELECT id, title, created_at, updated_at FROM personal_ai_conversations WHERE user_id = ?", [req.user.id]),
      messages: queryAll(db, "SELECT conversation_id, role, content, created_at FROM personal_ai_messages WHERE user_id = ? ORDER BY id ASC", [req.user.id]),
      notes: queryAll(db, "SELECT title, body, created_at, updated_at FROM personal_notes WHERE user_id = ?", [req.user.id]),
      files: queryAll(db, "SELECT filename, mime_type, size_bytes, content_base64, created_at FROM personal_files WHERE user_id = ?", [req.user.id]),
      goals: queryAll(db, "SELECT id, title, details, status, created_at, updated_at FROM personal_goals WHERE user_id = ?", [req.user.id]),
      checkins: queryAll(db, "SELECT goal_id, note, progress, created_at FROM personal_goal_checkins WHERE user_id = ?", [req.user.id]),
      tasks: queryAll(db, "SELECT title, details, status, priority, due_at, created_at, updated_at FROM personal_tasks WHERE user_id = ?", [req.user.id]),
      reminders: queryAll(db, "SELECT title, remind_at, status, created_at, updated_at FROM personal_reminders WHERE user_id = ?", [req.user.id])
    };

    res.json({ success: true, data: payload });
  });

  app.post("/api/personal-ai/import", authenticate, (req, res) => {
    const data = req.body && req.body.data && typeof req.body.data === "object"
      ? req.body.data
      : req.body;

    if (!data || typeof data !== "object") {
      return res.status(400).json({ success: false, error: "A JSON export object is required" });
    }

    let imported = { memories: 0, notes: 0, goals: 0, tasks: 0, reminders: 0 };

    try {
      db.run("BEGIN TRANSACTION");

      for (const memory of Array.isArray(data.memories) ? data.memories.slice(0, 50) : []) {
        const content = typeof memory.content === "string" ? memory.content.trim() : "";
        const category = typeof memory.category === "string" ? memory.category.trim().toLowerCase() : "general";
        if (!content || content.length > 1000 || !/^[a-z0-9_-]{1,30}$/.test(category)) continue;
        db.run(
          "INSERT INTO personal_ai_memories (user_id, category, content) VALUES (?, ?, ?)",
          [req.user.id, category, content]
        );
        imported.memories += 1;
      }

      for (const note of Array.isArray(data.notes) ? data.notes.slice(0, 100) : []) {
        const title = typeof note.title === "string" ? note.title.trim() : "";
        const body = typeof note.body === "string" ? note.body.trim() : "";
        if (!title || !body || title.length > 120 || body.length > 8000) continue;
        db.run(
          "INSERT INTO personal_notes (user_id, title, body) VALUES (?, ?, ?)",
          [req.user.id, title, body]
        );
        imported.notes += 1;
      }

      for (const goal of Array.isArray(data.goals) ? data.goals.slice(0, 50) : []) {
        const title = typeof goal.title === "string" ? goal.title.trim() : "";
        const details = typeof goal.details === "string" ? goal.details.trim() : "";
        if (!title || title.length > 120) continue;
        db.run(
          "INSERT INTO personal_goals (user_id, title, details) VALUES (?, ?, ?)",
          [req.user.id, title, details || null]
        );
        imported.goals += 1;
      }

      for (const task of Array.isArray(data.tasks) ? data.tasks.slice(0, 100) : []) {
        const title = typeof task.title === "string" ? task.title.trim() : "";
        const details = typeof task.details === "string" ? task.details.trim() : "";
        const status = ["todo", "in_progress", "completed", "archived"].includes(task.status) ? task.status : "todo";
        const priority = ["low", "normal", "high"].includes(task.priority) ? task.priority : "normal";
        const dueAt = task.due_at == null ? null : normalizeDate(task.due_at);
        if (!title || title.length > 160 || details.length > 2000 || dueAt === undefined) continue;
        db.run("INSERT INTO personal_tasks (user_id, title, details, status, priority, due_at) VALUES (?, ?, ?, ?, ?, ?)",
          [req.user.id, title, details || null, status, priority, dueAt]);
        imported.tasks += 1;
      }

      for (const reminder of Array.isArray(data.reminders) ? data.reminders.slice(0, 100) : []) {
        const title = typeof reminder.title === "string" ? reminder.title.trim() : "";
        const remindAt = normalizeDate(reminder.remind_at);
        const status = ["scheduled", "completed", "dismissed"].includes(reminder.status) ? reminder.status : "scheduled";
        if (!title || title.length > 160 || remindAt === undefined || remindAt === null) continue;
        db.run("INSERT INTO personal_reminders (user_id, title, remind_at, status) VALUES (?, ?, ?, ?)",
          [req.user.id, title, remindAt, status]);
        imported.reminders += 1;
      }

      db.run("COMMIT");
      save();
      res.json({ success: true, imported });
    } catch (error) {
      try { db.run("ROLLBACK"); } catch {}
      console.error("Personal data import failed:", error.message);
      res.status(500).json({ success: false, error: "Could not import personal data" });
    }
  });
}

module.exports = { registerPersonalDataRoutes };
