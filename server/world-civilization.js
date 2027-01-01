const crypto = require("crypto");
const { queryAll } = require("./query");

const DEFAULT_SHARD = "earth-main";
const STATUSES = new Set(["idle", "active", "paused", "archived"]);

function newId(prefix) {
  return prefix + "_" + crypto.randomBytes(12).toString("hex");
}

function parseJson(value, fallback) {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function boundedObject(value, maxBytes, label) {
  if (value == null) return { value: {}, error: null };
  if (typeof value !== "object" || Array.isArray(value)) {
    return { value: null, error: label + " must be a JSON object." };
  }
  const encoded = JSON.stringify(value);
  if (Buffer.byteLength(encoded) > maxBytes) {
    return { value: null, error: label + " is too large." };
  }
  return { value, error: null };
}

function shardId(value) {
  const candidate = typeof value === "string" ? value.trim() : DEFAULT_SHARD;
  return /^[a-z0-9][a-z0-9:_-]{1,47}$/i.test(candidate) ? candidate : null;
}

function publicInhabitant(row) {
  return {
    id: row.id,
    shardId: row.shard_id,
    name: row.name,
    role: row.role,
    status: row.status,
    profile: parseJson(row.profile_json, {}),
    memory: parseJson(row.memory_json, {}),
    permissions: parseJson(row.permissions_json, []),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function registerWorldCivilizationApi(app, { db, save, queryOne, authenticate }) {
  app.get("/api/world/civilization/inhabitants", authenticate, (req, res) => {
    const shard = shardId(req.query.shard);
    if (!shard) return res.status(400).json({ error: "Invalid shard identifier." });
    const rows = queryAll(db, `
      SELECT * FROM world_ai_inhabitants
      WHERE owner_user_id = ? AND shard_id = ?
      ORDER BY updated_at DESC LIMIT 100
    `, [req.user.id, shard]);
    res.json({ inhabitants: rows.map(publicInhabitant), shardId: shard });
  });

  app.post("/api/world/civilization/inhabitants", authenticate, (req, res) => {
    const body = req.body || {};
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const role = typeof body.role === "string" ? body.role.trim() : "";
    const shard = shardId(body.shardId);
    if (name.length < 2 || name.length > 80) {
      return res.status(400).json({ error: "Inhabitant name must be 2 to 80 characters." });
    }
    if (role.length < 2 || role.length > 80) {
      return res.status(400).json({ error: "Inhabitant role must be 2 to 80 characters." });
    }
    if (!shard) return res.status(400).json({ error: "Invalid shard identifier." });

    const profile = boundedObject(body.profile, 8192, "Profile");
    const memory = boundedObject(body.memory, 8192, "Memory");
    if (profile.error || memory.error) {
      return res.status(400).json({ error: profile.error || memory.error });
    }
    const permissions = body.permissions == null ? [] : body.permissions;
    if (!Array.isArray(permissions) || permissions.length > 20 ||
      permissions.some(item => typeof item !== "string" || item.trim().length < 1 || item.trim().length > 80)) {
      return res.status(400).json({ error: "Permissions must be an array of up to 20 short labels." });
    }

    const id = newId("inh");
    const stamp = Date.now();
    db.run(`
      INSERT INTO world_ai_inhabitants
        (id, owner_user_id, shard_id, name, role, status, profile_json, memory_json, permissions_json, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, 'idle', ?, ?, ?, ?, ?)
    `, [
      id, req.user.id, shard, name, role,
      JSON.stringify(profile.value), JSON.stringify(memory.value),
      JSON.stringify(permissions.map(item => item.trim())), stamp, stamp
    ]);
    save();
    const row = queryOne("SELECT * FROM world_ai_inhabitants WHERE id = ? AND owner_user_id = ?", [id, req.user.id]);
    res.status(201).json({ inhabitant: publicInhabitant(row) });
  });

  app.get("/api/world/civilization/inhabitants/:id", authenticate, (req, res) => {
    const row = queryOne(
      "SELECT * FROM world_ai_inhabitants WHERE id = ? AND owner_user_id = ?",
      [req.params.id, req.user.id]
    );
    if (!row) return res.status(404).json({ error: "AI inhabitant not found." });
    res.json({ inhabitant: publicInhabitant(row) });
  });

  app.post("/api/world/civilization/inhabitants/:id/activities", authenticate, (req, res) => {
    const inhabitant = queryOne(
      "SELECT id, shard_id FROM world_ai_inhabitants WHERE id = ? AND owner_user_id = ?",
      [req.params.id, req.user.id]
    );
    if (!inhabitant) return res.status(404).json({ error: "AI inhabitant not found." });

    const body = req.body || {};
    const eventType = typeof body.eventType === "string" ? body.eventType.trim() : "";
    const summary = typeof body.summary === "string" ? body.summary.trim() : "";
    if (!/^[a-z][a-z0-9_]{1,39}$/.test(eventType)) {
      return res.status(400).json({ error: "A valid activity event type is required." });
    }
    if (!summary || summary.length > 500) {
      return res.status(400).json({ error: "Activity summary must be 1 to 500 characters." });
    }
    const payload = boundedObject(body.payload, 4096, "Activity payload");
    if (payload.error) return res.status(400).json({ error: payload.error });

    const id = newId("act");
    const stamp = Date.now();
    db.run(`
      INSERT INTO world_ai_activity_events
        (id, inhabitant_id, owner_user_id, shard_id, event_type, summary, payload_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [id, inhabitant.id, req.user.id, inhabitant.shard_id, eventType, summary, JSON.stringify(payload.value), stamp]);
    save();
    res.status(201).json({
      activity: { id, inhabitantId: inhabitant.id, shardId: inhabitant.shard_id, eventType, summary, payload: payload.value, createdAt: stamp }
    });
  });

  app.get("/api/world/civilization/inhabitants/:id/activities", authenticate, (req, res) => {
    const inhabitant = queryOne(
      "SELECT id FROM world_ai_inhabitants WHERE id = ? AND owner_user_id = ?",
      [req.params.id, req.user.id]
    );
    if (!inhabitant) return res.status(404).json({ error: "AI inhabitant not found." });
    const rows = queryAll(db, `
      SELECT * FROM world_ai_activity_events
      WHERE inhabitant_id = ? AND owner_user_id = ?
      ORDER BY created_at ASC LIMIT 100
    `, [inhabitant.id, req.user.id]);
    res.json({
      activities: rows.map(row => ({
        id: row.id,
        inhabitantId: row.inhabitant_id,
        shardId: row.shard_id,
        eventType: row.event_type,
        summary: row.summary,
        payload: parseJson(row.payload_json, {}),
        createdAt: row.created_at
      }))
    });
  });
}

module.exports = { DEFAULT_SHARD, registerWorldCivilizationApi };
