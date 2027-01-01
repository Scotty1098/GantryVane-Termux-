const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { queryAll } = require("./query");

const CAPABILITIES = [
  { id: "browser.read", name: "Read websites", category: "browser", risk: "low", description: "Open and read public web pages." },
  { id: "browser.interact", name: "Interact with websites", category: "browser", risk: "medium", description: "Navigate pages, click controls, and fill non-sensitive forms." },
  { id: "files.read", name: "Read approved files", category: "files", risk: "low", description: "Read files and folders the user explicitly makes available." },
  { id: "files.write", name: "Create and edit files", category: "files", risk: "medium", description: "Create files in the user's private NEXUS workspace." },
  { id: "apps.use", name: "Use connected applications", category: "apps", risk: "medium", description: "Operate applications through supported integrations." },
  { id: "computer.observe", name: "View connected screen", category: "computer", risk: "high", description: "View a connected computer screen during an active user-approved session." },
  { id: "computer.control", name: "Control connected computer", category: "computer", risk: "high", description: "Use mouse and keyboard on a connected computer during an active session." },
  { id: "communication.draft", name: "Draft communications", category: "communication", risk: "low", description: "Prepare messages without sending them." },
  { id: "communication.send", name: "Send communications", category: "communication", risk: "critical", description: "Send messages only after a separate confirmation for each send." },
  { id: "commerce.purchase", name: "Make purchases", category: "commerce", risk: "critical", description: "Prepare purchases; each transaction requires explicit confirmation." },
  { id: "finance.transact", name: "Financial transactions", category: "finance", risk: "critical", description: "Prepare financial actions; each transaction requires explicit confirmation." },
  { id: "security.change", name: "Change security settings", category: "security", risk: "critical", description: "Prepare security changes; each change requires explicit confirmation." }
];

const TASK_STATES = new Set([
  "queued", "planning", "awaiting_approval", "ready", "running",
  "verifying", "succeeded", "failed", "cancelled", "needs_user"
]);

function ensureNexusSchema(db, save) {
  db.run(`
    CREATE TABLE IF NOT EXISTS nexus_permissions (
      user_id INTEGER NOT NULL,
      capability_id TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, capability_id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE TABLE IF NOT EXISTS nexus_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      request TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'queued',
      plan_json TEXT NOT NULL DEFAULT '{}',
      result_text TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_nexus_tasks_user ON nexus_tasks(user_id, updated_at);
    CREATE TABLE IF NOT EXISTS nexus_audit_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      task_id INTEGER,
      event_type TEXT NOT NULL,
      details_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_nexus_audit_user ON nexus_audit_events(user_id, id);
    CREATE TABLE IF NOT EXISTS nexus_approvals (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      task_id INTEGER NOT NULL,
      action_hash TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      expires_at TEXT NOT NULL,
      consumed_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (task_id) REFERENCES nexus_tasks(id)
    );
  `);
  save();
}

function workspaceRoot() {
  return path.resolve(process.env.DATA_DIR || path.join(__dirname, "..", "data"), "nexus-workspaces");
}

function resolveUserFile(userId, relativePath) {
  if (!Number.isSafeInteger(Number(userId)) || Number(userId) < 1) {
    throw new Error("Invalid user scope");
  }
  if (typeof relativePath !== "string" || !relativePath.trim() || relativePath.length > 240) {
    throw new Error("A valid relative file path is required");
  }
  const normalized = relativePath.replace(/\\/g, "/");
  if (normalized.startsWith("/") || /^[a-zA-Z]:/.test(normalized) ||
      normalized.split("/").some(part => !part || part === "." || part === "..")) {
    throw new Error("File path must stay inside the private workspace");
  }
  const root = path.resolve(workspaceRoot(), String(userId));
  const target = path.resolve(root, normalized);
  if (!target.startsWith(root + path.sep)) throw new Error("File path escapes the private workspace");
  return { root, target };
}

function createPrivateFile(userId, relativePath, content) {
  if (typeof content !== "string" || Buffer.byteLength(content, "utf8") > 1024 * 1024) {
    throw new Error("File content must be text up to 1 MB");
  }
  const { root, target } = resolveUserFile(userId, relativePath);
  fs.mkdirSync(root, { recursive: true, mode: 0o700 });
  const parent = path.dirname(target);
  fs.mkdirSync(parent, { recursive: true, mode: 0o700 });
  const realRoot = fs.realpathSync(root);
  const realParent = fs.realpathSync(parent);
  if (realParent !== realRoot && !realParent.startsWith(realRoot + path.sep)) {
    throw new Error("File path escapes the private workspace");
  }
  if (fs.existsSync(target)) throw new Error("File already exists; overwrite is not permitted");
  const temp = target + "." + crypto.randomBytes(8).toString("hex") + ".tmp";
  fs.writeFileSync(temp, content, { encoding: "utf8", flag: "wx", mode: 0o600 });
  try {
    fs.linkSync(temp, target);
  } finally {
    fs.rmSync(temp, { force: true });
  }
  return { path: relativePath.replace(/\\/g, "/"), bytes: Buffer.byteLength(content, "utf8") };
}

function registerNexusRoutes(app, { db, save, queryOne, authenticate }) {
  function audit(userId, taskId, eventType, details = {}) {
    db.run(
      "INSERT INTO nexus_audit_events (user_id, task_id, event_type, details_json) VALUES (?, ?, ?, ?)",
      [userId, taskId || null, eventType, JSON.stringify(details)]
    );
    save();
  }

  app.get("/api/nexus/capabilities", authenticate, (req, res) => {
    const permissions = queryAll(db,
      "SELECT capability_id, enabled, updated_at FROM nexus_permissions WHERE user_id = ?",
      [req.user.id]
    );
    const byId = new Map(permissions.map(row => [row.capability_id, row]));
    res.json({
      success: true,
      environment: "GANTRY NEXUS",
      capabilities: CAPABILITIES.map(item => ({
        ...item,
        enabled: Boolean(byId.get(item.id)?.enabled),
        available: item.id === "files.write",
        availability: item.id === "files.write"
          ? "Private per-user text-file workspace adapter is available."
          : "A secure connected runtime or application integration is required before this capability can execute."
      }))
    });
  });

  app.put("/api/nexus/permissions/:capabilityId", authenticate, (req, res) => {
    const capability = CAPABILITIES.find(item => item.id === req.params.capabilityId);
    if (!capability) return res.status(404).json({ success: false, error: "Unknown NEXUS capability" });
    if (typeof req.body.enabled !== "boolean") {
      return res.status(400).json({ success: false, error: "enabled must be true or false" });
    }
    if (capability.risk === "critical" && req.body.enabled) {
      return res.status(400).json({
        success: false,
        error: "This high-impact capability cannot receive standing permission. NEXUS must request confirmation for each action."
      });
    }
    db.run(`
      INSERT INTO nexus_permissions (user_id, capability_id, enabled, updated_at)
      VALUES (?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(user_id, capability_id)
      DO UPDATE SET enabled = excluded.enabled, updated_at = CURRENT_TIMESTAMP
    `, [req.user.id, capability.id, req.body.enabled ? 1 : 0]);
    save();
    audit(req.user.id, null, "permission.updated", { capabilityId: capability.id, enabled: req.body.enabled });
    res.json({ success: true, capabilityId: capability.id, enabled: req.body.enabled });
  });

  app.post("/api/nexus/tasks", authenticate, (req, res) => {
    const request = typeof req.body.request === "string" ? req.body.request.trim() : "";
    if (!request || request.length > 4000) {
      return res.status(400).json({ success: false, error: "A task request up to 4000 characters is required" });
    }
    const action = req.body.action;
    let plan = {};
    if (action !== undefined) {
      if (!action || action.type !== "file.create" ||
          typeof action.path !== "string" || typeof action.content !== "string") {
        return res.status(400).json({ success: false, error: "Only the validated file.create action is available in this runtime version" });
      }
      if (action.content.length > 1024 * 1024 || action.path.length > 240) {
        return res.status(400).json({ success: false, error: "File action exceeds the allowed size" });
      }
      try { resolveUserFile(req.user.id, action.path); }
      catch (error) { return res.status(400).json({ success: false, error: error.message }); }
      plan = { version: 1, adapter: "private-files-v1", action: { type: "file.create", path: action.path, content: action.content } };
    }
    db.run(
      "INSERT INTO nexus_tasks (user_id, request, status, plan_json) VALUES (?, ?, 'queued', ?)",
      [req.user.id, request, JSON.stringify(plan)]
    );
    const task = queryOne(
      "SELECT id, request, status, plan_json, result_text, created_at, updated_at FROM nexus_tasks WHERE user_id = ? ORDER BY id DESC LIMIT 1",
      [req.user.id]
    );
    audit(req.user.id, task.id, "task.queued", { actionType: plan.action?.type || "unassigned" });
    res.status(201).json({
      success: true,
      task: { ...task, plan: JSON.parse(task.plan_json), execution: "not_started" },
      message: action
        ? "Task queued. It can run after you enable the private file-writing capability."
        : "Task saved to the NEXUS queue. Add a supported action before execution."
    });
  });

  app.post("/api/nexus/tasks/:id/execute", authenticate, (req, res) => {
    const taskId = Number(req.params.id);
    if (!Number.isSafeInteger(taskId) || taskId < 1) {
      return res.status(400).json({ success: false, error: "Invalid task ID" });
    }
    const task = queryOne(
      "SELECT id, user_id, request, status, plan_json FROM nexus_tasks WHERE id = ? AND user_id = ?",
      [taskId, req.user.id]
    );
    if (!task) return res.status(404).json({ success: false, error: "Task not found" });
    if (task.status !== "queued" && task.status !== "failed") {
      return res.status(409).json({ success: false, error: "Task is not in an executable state" });
    }
    let plan;
    try { plan = JSON.parse(task.plan_json || "{}"); }
    catch { return res.status(500).json({ success: false, error: "Task plan is invalid" }); }
    if (plan.adapter !== "private-files-v1" || plan.action?.type !== "file.create") {
      return res.status(409).json({ success: false, error: "No supported executable action is attached to this task" });
    }
    const permission = queryOne(
      "SELECT enabled FROM nexus_permissions WHERE user_id = ? AND capability_id = 'files.write'",
      [req.user.id]
    );
    if (!permission?.enabled) {
      return res.status(403).json({ success: false, error: "Enable the private file-writing capability before executing this task" });
    }

    // Claim atomically so two concurrent requests cannot execute the same task.
    // RETURNING is supported by the SQLite and PostgreSQL versions used by this service.
    const claimed = queryAll(db,
      "UPDATE nexus_tasks SET status = 'running', updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ? AND status IN ('queued', 'failed') RETURNING id",
      [taskId, req.user.id]
    );
    if (claimed.length !== 1) {
      return res.status(409).json({ success: false, error: "Task was already claimed or is no longer executable" });
    }
    audit(req.user.id, taskId, "task.started", { adapter: plan.adapter });
    try {
      const result = createPrivateFile(req.user.id, plan.action.path, plan.action.content);
      db.run("UPDATE nexus_tasks SET status = 'verifying', updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?", [taskId, req.user.id]);
      const { target } = resolveUserFile(req.user.id, plan.action.path);
      const verified = fs.statSync(target).isFile() &&
        fs.readFileSync(target, "utf8") === plan.action.content;
      if (!verified) throw new Error("Created file could not be verified");
      db.run(
        "UPDATE nexus_tasks SET status = 'succeeded', result_text = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?",
        [JSON.stringify({ path: result.path, bytes: result.bytes, verified: true }), taskId, req.user.id]
      );
      audit(req.user.id, taskId, "task.verified", { path: result.path, bytes: result.bytes });
      const completed = queryOne(
        "SELECT id, request, status, result_text, updated_at FROM nexus_tasks WHERE id = ? AND user_id = ?",
        [taskId, req.user.id]
      );
      return res.json({ success: true, task: completed, verification: { passed: true, method: "read-after-write" } });
    } catch (error) {
      db.run("UPDATE nexus_tasks SET status = 'failed', result_text = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?",
        [error.message, taskId, req.user.id]);
      audit(req.user.id, taskId, "task.failed", { reason: error.message });
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  app.post("/api/nexus/tasks/:id/cancel", authenticate, (req, res) => {
    const taskId = Number(req.params.id);
    if (!Number.isSafeInteger(taskId) || taskId < 1) {
      return res.status(400).json({ success: false, error: "Invalid task ID" });
    }
    // The current adapter runs synchronously inside the request. Only queued work
    // can be cancelled; a claimed/running task needs a worker cancellation signal.
    const cancelled = queryAll(db,
      "UPDATE nexus_tasks SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ? AND status = 'queued' RETURNING id",
      [taskId, req.user.id]
    );
    if (cancelled.length !== 1) {
      const owned = queryOne("SELECT status FROM nexus_tasks WHERE id = ? AND user_id = ?", [taskId, req.user.id]);
      if (!owned) return res.status(404).json({ success: false, error: "Task not found" });
      return res.status(409).json({ success: false, error: "Only queued tasks can be cancelled in this runtime version" });
    }
    audit(req.user.id, taskId, "task.cancelled", { reason: "user_requested" });
    return res.json({ success: true, taskId, status: "cancelled" });
  });

  app.get("/api/nexus/tasks", authenticate, (req, res) => {
    const tasks = queryAll(db, `
      SELECT id, request, status, plan_json, result_text, created_at, updated_at
      FROM nexus_tasks WHERE user_id = ? ORDER BY updated_at DESC LIMIT 100
    `, [req.user.id]);
    res.json({
      success: true,
      tasks: tasks.map(task => ({ ...task, plan: JSON.parse(task.plan_json || "{}") }))
    });
  });

  app.get("/api/nexus/audit", authenticate, (req, res) => {
    const events = queryAll(db, `
      SELECT id, task_id, event_type, details_json, created_at
      FROM nexus_audit_events WHERE user_id = ? ORDER BY id DESC LIMIT 100
    `, [req.user.id]);
    res.json({ success: true, events: events.map(event => ({ ...event, details: JSON.parse(event.details_json || "{}") })) });
  });
}

module.exports = { ensureNexusSchema, registerNexusRoutes, CAPABILITIES, TASK_STATES, resolveUserFile, createPrivateFile };
