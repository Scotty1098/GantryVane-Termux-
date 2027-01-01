const { queryAll } = require("./query");

const CAPABILITIES = [
  { id: "browser.read", name: "Read websites", category: "browser", risk: "low", description: "Open and read public web pages." },
  { id: "browser.interact", name: "Interact with websites", category: "browser", risk: "medium", description: "Navigate pages, click controls, and fill non-sensitive forms." },
  { id: "files.read", name: "Read approved files", category: "files", risk: "low", description: "Read files and folders the user explicitly makes available." },
  { id: "files.write", name: "Create and edit files", category: "files", risk: "medium", description: "Create, edit, organize, and convert approved files." },
  { id: "apps.use", name: "Use connected applications", category: "apps", risk: "medium", description: "Operate applications through supported integrations." },
  { id: "computer.observe", name: "View connected screen", category: "computer", risk: "high", description: "View a connected computer screen during an active user-approved session." },
  { id: "computer.control", name: "Control connected computer", category: "computer", risk: "high", description: "Use mouse and keyboard on a connected computer during an active session." },
  { id: "communication.draft", name: "Draft communications", category: "communication", risk: "low", description: "Prepare messages without sending them." },
  { id: "communication.send", name: "Send communications", category: "communication", risk: "critical", description: "Send messages only after a separate confirmation for each send." },
  { id: "commerce.purchase", name: "Make purchases", category: "commerce", risk: "critical", description: "Prepare purchases; each transaction requires explicit confirmation." },
  { id: "finance.transact", name: "Financial transactions", category: "finance", risk: "critical", description: "Prepare financial actions; each transaction requires explicit confirmation." },
  { id: "security.change", name: "Change security settings", category: "security", risk: "critical", description: "Prepare security changes; each change requires explicit confirmation." }
];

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
      plan_json TEXT NOT NULL DEFAULT '[]',
      result_text TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_nexus_tasks_user
      ON nexus_tasks(user_id, updated_at);
  `);
  save();
}

function registerNexusRoutes(app, { db, save, queryOne, authenticate }) {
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
        available: false,
        availability: "A secure connected runtime or application integration is required before this capability can execute."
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
    res.json({ success: true, capabilityId: capability.id, enabled: req.body.enabled });
  });

  app.post("/api/nexus/tasks", authenticate, (req, res) => {
    const request = typeof req.body.request === "string" ? req.body.request.trim() : "";
    if (!request || request.length > 4000) {
      return res.status(400).json({ success: false, error: "A task request up to 4000 characters is required" });
    }
    db.run(
      "INSERT INTO nexus_tasks (user_id, request, status) VALUES (?, ?, 'queued')",
      [req.user.id, request]
    );
    save();
    const task = queryOne(
      "SELECT id, request, status, plan_json, result_text, created_at, updated_at FROM nexus_tasks WHERE user_id = ? ORDER BY id DESC LIMIT 1",
      [req.user.id]
    );
    res.status(201).json({
      success: true,
      task: { ...task, plan: JSON.parse(task.plan_json), execution: "not_started" },
      message: "Task saved to the NEXUS queue. Execution requires a connected and authorized tool runtime."
    });
  });

  app.get("/api/nexus/tasks", authenticate, (req, res) => {
    const tasks = queryAll(db, `
      SELECT id, request, status, plan_json, result_text, created_at, updated_at
      FROM nexus_tasks WHERE user_id = ? ORDER BY updated_at DESC LIMIT 100
    `, [req.user.id]);
    res.json({
      success: true,
      tasks: tasks.map(task => ({ ...task, plan: JSON.parse(task.plan_json) }))
    });
  });
}

module.exports = { ensureNexusSchema, registerNexusRoutes, CAPABILITIES };
