const crypto = require("crypto");
const { queryAll } = require("./query");
const { isAIConfigured, resolveAIConfig, completeChat } = require("./ai-provider");
const { logAIError } = require("./ai-errors");
const { getAIWorldPlan } = require("./ai-world-plans");

function newId(prefix) {
  return prefix + "_" + crypto.randomBytes(8).toString("hex");
}

function now() {
  return Date.now();
}

function registerWorldApi(app, { db, save, queryOne, authenticate }) {
  // Read-only entitlement lookup. Paid access can only be written by a future
  // verified billing webhook; this endpoint never trusts client-supplied plans.
  app.get("/api/ai-world/access", authenticate, (req, res) => {
    const row = queryOne(
      "SELECT plan_code, status, current_period_end, updated_at FROM ai_world_entitlements WHERE user_id = ?",
      [req.user.id]
    );
    const nowMs = Date.now();
    const isFree = !row || row.plan_code === "world_free";
    const storedPlan = row ? getAIWorldPlan(row.plan_code) : null;
    const periodValid = !row || row.current_period_end == null || Number(row.current_period_end) > nowMs;
    const statusValid = isFree || (Boolean(storedPlan) && (row.status === "active" || row.status === "trialing"));
    const effectivePlan = isFree || !periodValid || !statusValid
      ? getAIWorldPlan("world_free")
      : storedPlan;
    const plan = effectivePlan || getAIWorldPlan("world_free");

    res.json({
      success: true,
      product: "ai-world",
      planCode: plan.code,
      planName: plan.name,
      entitlementStatus: !row ? "free" : (periodValid && statusValid ? row.status : "inactive"),
      features: [...plan.features],
      devices: [...plan.devices],
      paidAccessEnabled: plan.code !== "world_free"
    });
  });
  app.get("/api/ai/status", (req, res) => {
    const config = resolveAIConfig();
    const live = Boolean(config);
    res.json({
      mode: live ? config.provider : "local",
      liveExternalLlm: live,
      llmProvider: live ? config.provider : null,
      availableProviders: live ? [config.provider] : [],
      forwardingNotice: live
        ? "Studio chat can use the server-side AI key. The browser never receives the key."
        : "No server AI key is configured. Studio chat stays on built-in local replies.",
      ttsConfigured: false,
      lessonsIndexed: 0,
      domains: 0,
      dbReady: true
    });
  });

  app.post("/api/ai/chat", authenticate, async (req, res) => {
    const message = typeof req.body.message === "string" ? req.body.message.trim() : "";
    if (!message || message.length > 4000) {
      return res.status(400).json({ error: "A message of up to 4000 characters is required." });
    }

    if (!isAIConfigured()) {
      return res.json({
        reply: "Live AI replies are temporarily unavailable because the AI service is not configured or needs credits. You can still explore AI World, use the math engine, and open saved notes."
      });
    }

    try {
      const reply = await completeChat({
        instructions:
          "You are the GantryVane studio assistant inside GANTRY Personal AI. " +
          "Keep defensive-security, sample-finance, educational-health, and science-versus-fiction labels intact. " +
          "Do not impersonate real people, companies, or agencies. Do not claim real banking, brokerage, or emergency dispatch.",
        input: [{ role: "user", content: message }]
      });
      if (!reply) throw new Error("The AI returned an empty response");
      res.json({ reply });
    } catch (error) {
      const classified = logAIError("World studio AI diagnostic:", error);
      res.json({
        reply: classified.userMessage + " You can still explore AI World and use the math engine."
      });
    }
  });

  app.get("/api/notes", authenticate, (req, res) => {
    const notes = queryAll(db, `
      SELECT id, title, body, category, created_at, updated_at
      FROM world_notes WHERE user_id = ? ORDER BY updated_at DESC
    `, [req.user.id]);
    res.json({ notes });
  });

  app.post("/api/notes", authenticate, (req, res) => {
    const title = typeof req.body.title === "string" ? req.body.title.trim().slice(0, 120) : "";
    const body = typeof req.body.body === "string" ? req.body.body.trim().slice(0, 8000) : "";
    const category = typeof req.body.category === "string" ? req.body.category.trim().slice(0, 40) : "note";
    if (!title || !body) return res.status(400).json({ error: "Title and body are required." });
    const id = newId("note");
    const stamp = now();
    db.run(
      "INSERT INTO world_notes (id, user_id, title, body, category, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [id, req.user.id, title, body, category, stamp, stamp]
    );
    save();
    res.status(201).json({ id, title, body, category });
  });

  app.patch("/api/notes/:id", authenticate, (req, res) => {
    const note = queryOne("SELECT id FROM world_notes WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
    if (!note) return res.status(404).json({ error: "Note not found." });
    const title = typeof req.body.title === "string" ? req.body.title.trim().slice(0, 120) : "";
    const body = typeof req.body.body === "string" ? req.body.body.trim().slice(0, 8000) : "";
    if (!title || !body) return res.status(400).json({ error: "Title and body are required." });
    db.run(
      "UPDATE world_notes SET title = ?, body = ?, updated_at = ? WHERE id = ? AND user_id = ?",
      [title, body, now(), req.params.id, req.user.id]
    );
    save();
    res.json({ id: req.params.id, title, body });
  });

  app.get("/api/notes/:id/versions", authenticate, (req, res) => {
    res.json({ versions: [] });
  });

  app.post("/api/notes/:id/versions/:versionId/restore", authenticate, (req, res) => {
    res.status(404).json({ error: "Note version history is not stored separately in this build." });
  });

  function publicFile(row) {
    return {
      id: row.id,
      name: row.name,
      extension: row.extension,
      category: row.category,
      visibility: row.visibility,
      tags: JSON.parse(row.tags_json || "[]"),
      sizeBytes: row.size_bytes,
      sha256: row.sha256
    };
  }

  app.get("/api/files", authenticate, (req, res) => {
    const files = queryAll(db, `
      SELECT id, name, extension, mime_type, category, visibility, tags_json, size_bytes, sha256
      FROM world_files WHERE user_id = ? ORDER BY updated_at DESC
    `, [req.user.id]).map(publicFile);
    res.json({ files });
  });

  app.post("/api/files", authenticate, (req, res) => {
    const name = typeof req.body.name === "string" ? req.body.name.trim().slice(0, 80) : "";
    const contentText = typeof req.body.contentText === "string" ? req.body.contentText : "";
    if (!name || !contentText) return res.status(400).json({ error: "A file name and text content are required." });
    const extension = (name.split(".").pop() || "txt").toLowerCase();
    const id = newId("file");
    const stamp = now();
    const sha256 = crypto.createHash("sha256").update(contentText).digest("hex");
    db.run(
      `INSERT INTO world_files
        (id, user_id, name, extension, mime_type, category, visibility, tags_json, content_text, size_bytes, sha256, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id, req.user.id, name, extension, "text/plain",
        typeof req.body.category === "string" ? req.body.category : "document",
        "private",
        JSON.stringify(Array.isArray(req.body.tags) ? req.body.tags.slice(0, 12) : []),
        contentText, Buffer.byteLength(contentText), sha256, stamp, stamp
      ]
    );
    save();
    const file = queryOne("SELECT * FROM world_files WHERE id = ?", [id]);
    res.status(201).json({ file: publicFile(file) });
  });

  app.get("/api/files/export/workspace", authenticate, (req, res) => {
    const notes = queryAll(db, "SELECT title, body, category FROM world_notes WHERE user_id = ?", [req.user.id]);
    const files = queryAll(db, "SELECT name, content_text AS contentText, category FROM world_files WHERE user_id = ?", [req.user.id]);
    res.json({ notes, files, lessons: [] });
  });

  app.post("/api/files/import/workspace", authenticate, (req, res) => {
    res.json({ imported: 0, preview: { notes: 0, lessons: 0, files: 0 } });
  });

  app.get("/api/files/:id", authenticate, (req, res) => {
    const file = queryOne("SELECT * FROM world_files WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
    if (!file) return res.status(404).json({ error: "File not found." });
    res.json({
      file: publicFile(file),
      preview: file.content_text || "",
      notice: "Preview only. This file stays private to your GANTRY account."
    });
  });

  app.get("/api/files/:id/download", authenticate, (req, res) => {
    const file = queryOne("SELECT * FROM world_files WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
    if (!file) return res.status(404).json({ error: "File not found." });
    res.setHeader("Content-Type", "application/octet-stream");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Disposition", "attachment; filename=\"" + file.name.replace(/"/g, "") + "\"");
    res.send(file.content_text || "");
  });

  app.patch("/api/files/:id", authenticate, (req, res) => {
    const file = queryOne("SELECT * FROM world_files WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
    if (!file) return res.status(404).json({ error: "File not found." });
    const name = typeof req.body.name === "string" ? req.body.name.trim().slice(0, 80) : file.name;
    const content = typeof req.body.contentText === "string" ? req.body.contentText : file.content_text;
    if (!name) return res.status(400).json({ error: "A file name is required." });
    const sha256 = crypto.createHash("sha256").update(content || "").digest("hex");
    db.run(
      "UPDATE world_files SET name = ?, content_text = ?, size_bytes = ?, sha256 = ?, updated_at = ? WHERE id = ? AND user_id = ?",
      [name, content, Buffer.byteLength(content || ""), sha256, now(), req.params.id, req.user.id]
    );
    save();
    res.json({ success: true });
  });

  app.delete("/api/files/:id", authenticate, (req, res) => {
    db.run("DELETE FROM world_files WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
    save();
    res.json({ success: true });
  });

  app.get("/api/files/:id/versions", authenticate, (req, res) => {
    res.json({ versions: [] });
  });

  app.get("/api/prefs", authenticate, (req, res) => {
    const row = queryOne("SELECT prefs_json FROM world_prefs WHERE user_id = ?", [req.user.id]);
    const prefs = row ? JSON.parse(row.prefs_json || "{}") : {};
    res.json({ homePins: prefs.homePins || null, onboarding: prefs.onboarding || null });
  });

  app.patch("/api/prefs", authenticate, (req, res) => {
    const row = queryOne("SELECT prefs_json FROM world_prefs WHERE user_id = ?", [req.user.id]);
    const prefs = row ? JSON.parse(row.prefs_json || "{}") : {};
    if (req.body.homePins) prefs.homePins = req.body.homePins;
    if (req.body.onboarding) prefs.onboarding = req.body.onboarding;
    db.run(
      "INSERT INTO world_prefs (user_id, prefs_json) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET prefs_json = excluded.prefs_json",
      [req.user.id, JSON.stringify(prefs)]
    );
    save();
    res.json(prefs);
  });

  app.get("/api/notifications", authenticate, (req, res) => {
    res.json({ notifications: [], unread: 0, delivery: "in-app" });
  });
  app.post("/api/notifications/read-all", authenticate, (req, res) => res.json({ success: true }));
  app.post("/api/notifications/:id/read", authenticate, (req, res) => res.json({ success: true }));
  app.get("/api/projects", authenticate, (req, res) => res.json({ projects: [] }));
  app.get("/api/civilization/projects", authenticate, (req, res) => {
    const projects = queryAll(db, `
      SELECT id, project_json, created_at, updated_at
      FROM civilization_projects
      WHERE user_id = ?
      ORDER BY updated_at DESC
    `, [req.user.id]).map((row) => ({
      id: row.id,
      ...JSON.parse(row.project_json),
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }));
    res.json({ projects });
  });

  app.post("/api/civilization/projects", authenticate, (req, res) => {
    const { validateCivilizationProject } = require("./civilization-schema");
    const result = validateCivilizationProject(req.body);
    if (!result.ok) return res.status(400).json({ error: result.error });
    const id = newId("civilization");
    const stamp = now();
    db.run(
      "INSERT INTO civilization_projects (id, user_id, project_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
      [id, req.user.id, JSON.stringify(result.project), stamp, stamp]
    );
    save();
    res.status(201).json({ project: { id, ...result.project, createdAt: stamp, updatedAt: stamp } });
  });

  app.patch("/api/civilization/projects/:id", authenticate, (req, res) => {
    const existing = queryOne(
      "SELECT id, project_json, created_at FROM civilization_projects WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );
    if (!existing) return res.status(404).json({ error: "Civilization project not found." });

    const current = JSON.parse(existing.project_json);
    const { validateCivilizationProject } = require("./civilization-schema");
    const result = validateCivilizationProject({
      ...current,
      simulationProgress: req.body.simulationProgress
    });
    if (!result.ok) return res.status(400).json({ error: result.error });

    const stamp = now();
    db.run(
      "UPDATE civilization_projects SET project_json = ?, updated_at = ? WHERE id = ? AND user_id = ?",
      [JSON.stringify(result.project), stamp, req.params.id, req.user.id]
    );
    save();
    res.json({
      project: {
        id: req.params.id,
        ...result.project,
        createdAt: existing.created_at,
        updatedAt: stamp
      }
    });
  });

  app.get("/api/presets", authenticate, (req, res) => res.json({ presets: [] }));
  app.get("/api/reports", authenticate, (req, res) => res.json({ reports: [] }));
  app.get("/api/lessons", authenticate, (req, res) => res.json({ lessons: [] }));
  app.post("/api/lessons", authenticate, (req, res) => res.status(201).json({ id: newId("lesson") }));
  app.post("/api/lessons/install-pack", authenticate, (req, res) => res.json({ installed: true }));
  app.get("/api/messages", authenticate, (req, res) => res.json({ messages: [] }));
  app.post("/api/messages", authenticate, (req, res) => res.status(201).json({ id: newId("msg") }));
  app.get("/api/search", authenticate, (req, res) => res.json({ results: [] }));
  app.get("/api/orgs", authenticate, (req, res) => res.json({ orgs: [], orgCount: 0, memberCount: 0 }));
  app.get("/api/ai/usage", authenticate, (req, res) => res.json({ rows: [], dailyLimit: null }));
  app.get("/api/audit", authenticate, (req, res) => res.json({ logs: [] }));
}

module.exports = { registerWorldApi };
