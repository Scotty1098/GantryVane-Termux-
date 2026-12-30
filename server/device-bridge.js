const crypto = require("crypto");
const { queryAll } = require("./query");
const { requireFeature } = require("./entitlements");
const { deviceSafetyProblem, lanHostProblem, clampNumber } = require("./device-safety");

const KINDS = ["octoprint", "moonraker", "bambu", "homeassistant", "http", "mqtt", "ble", "phone"];
const ACTIONS = {
  octoprint: ["status", "pause", "resume", "cancel", "set_nozzle_temp", "set_bed_temp"],
  moonraker: ["status", "pause", "resume", "cancel", "set_nozzle_temp", "set_bed_temp"],
  bambu: ["status", "pause", "resume", "cancel"],
  homeassistant: ["status", "turn_on", "turn_off", "set_temperature"],
  http: ["status", "get"],
  mqtt: ["status", "publish"],
  ble: ["status", "read"],
  phone: ["status", "flashlight", "vibrate"]
};
const HA_DOMAINS = ["light", "switch", "climate", "sensor"];
const MQTT_TOPICS = ["gantry/status", "gantry/command"];

const inflight = new Map();
const hits = new Map();

function newId(prefix) {
  return prefix + "_" + crypto.randomBytes(8).toString("hex");
}

function encryptionKey() {
  const hex = process.env.DEVICE_BRIDGE_ENCRYPTION_KEY || process.env.GANTRY_CONTACTS_ENCRYPTION_KEY || "";
  if (/^[a-f0-9]{64}$/i.test(hex)) return Buffer.from(hex, "hex");
  return crypto.createHash("sha256").update("gantry-device-bridge-dev-key").digest();
}

function encryptSecret(secret) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(String(secret), "utf8"), cipher.final()]);
  return ["v1", iv.toString("hex"), cipher.getAuthTag().toString("hex"), encrypted.toString("hex")].join(":");
}

function decryptSecret(payload) {
  if (!payload) return "";
  const [version, ivHex, tagHex, dataHex] = String(payload).split(":");
  if (version !== "v1") return "";
  const decipher = crypto.createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  return Buffer.concat([decipher.update(Buffer.from(dataHex, "hex")), decipher.final()]).toString("utf8");
}

function canonical(value) {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object") {
    return "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + canonical(value[key])).join(",") + "}";
  }
  return JSON.stringify(value);
}

function paramsHash(action, params) {
  return crypto.createHash("sha256").update(canonical({ action, params })).digest("hex");
}

function audit(db, userId, deviceId, action, outcome, detail) {
  db.run(
    "INSERT INTO device_bridge_audit (user_id, device_id, action, outcome, detail) VALUES (?, ?, ?, ?, ?)",
    [userId || null, deviceId || null, action, outcome, String(detail || "").slice(0, 400)]
  );
}

function emergencyStopped(db) {
  const row = queryAll(db, "SELECT emergency_stop FROM device_bridge_state WHERE id = 1")[0];
  return Boolean(row && row.emergency_stop);
}

function publicDevice(row) {
  return {
    id: row.id,
    kind: row.kind,
    name: row.name,
    host: row.host,
    enabled: Boolean(row.enabled),
    hasSecret: Boolean(row.secret_cipher),
    meta: (() => { try { return JSON.parse(row.meta_json || "{}"); } catch { return {}; } })()
  };
}

function requireFounder(req, res) {
  if (!req.user || req.user.role !== "founder") {
    res.status(403).json({ success: false, error: "Founder access is required for the device bridge." });
    return false;
  }
  return true;
}

function rateLimited(userId) {
  const now = Date.now();
  const recent = (hits.get(userId) || []).filter(stamp => now - stamp < 60000);
  const max = Number(process.env.DEVICE_BRIDGE_RATE_LIMIT) > 0 ? Number(process.env.DEVICE_BRIDGE_RATE_LIMIT) : 10;
  if (recent.length >= max) return true;
  recent.push(now);
  hits.set(userId, recent);
  return false;
}

function boundedParams(kind, action, params) {
  const input = params && typeof params === "object" ? params : {};
  const next = {};
  if (action === "set_nozzle_temp") next.temperature = clampNumber(input.temperature, 0, 260, 0);
  if (action === "set_bed_temp") next.temperature = clampNumber(input.temperature, 0, 110, 0);
  if (action === "set_temperature") next.temperature = clampNumber(input.temperature, 5, 30, 20);
  if (kind === "homeassistant") {
    const domain = String(input.domain || "light");
    if (!HA_DOMAINS.includes(domain)) return { error: "That Home Assistant domain is not on the allowlist." };
    next.domain = domain;
    next.entityId = String(input.entityId || "").slice(0, 80);
  }
  if (kind === "http") next.path = String(input.path || "/status").slice(0, 80);
  if (kind === "mqtt") {
    const topic = String(input.topic || "gantry/status");
    if (!MQTT_TOPICS.includes(topic)) return { error: "That MQTT topic is not on the allowlist." };
    next.topic = topic;
    next.payload = String(input.payload || "").slice(0, 200);
  }
  if (kind === "ble") next.characteristic = String(input.characteristic || "status").slice(0, 40);
  if (kind === "phone") next.enabled = input.enabled !== false;
  return { params: next };
}

function deviceUrl(device, pathName) {
  const host = device.host;
  const port = device.kind === "moonraker" ? 7125 : device.kind === "homeassistant" ? 8123 : 80;
  const meta = (() => { try { return JSON.parse(device.meta_json || "{}"); } catch { return {}; } })();
  const usePort = Number(meta.port) > 0 ? Number(meta.port) : port;
  return "http://" + host + ":" + usePort + pathName;
}

async function executeAction(device, action, params, secret, signal) {
  if (device.kind === "ble" || device.kind === "phone") {
    return {
      clientAction: true,
      kind: device.kind,
      action,
      params,
      notice: "The phone performs this action only after the founder confirms it. The server does not open Bluetooth or phone hardware itself."
    };
  }

  if (device.kind === "mqtt" || device.kind === "bambu") {
    return {
      accepted: true,
      kind: device.kind,
      action,
      notice: device.kind === "bambu"
        ? "Bambu LAN commands stay on the local bridge. Status is recorded; live MQTT needs the printer access code stored only on the server."
        : "MQTT publish is allowlisted and recorded. The broker secret stays on the server."
    };
  }

  const headers = { Accept: "application/json" };
  if (secret && device.kind === "octoprint") headers["X-Api-Key"] = secret;
  if (secret && device.kind === "homeassistant") headers.Authorization = "Bearer " + secret;
  if (secret && device.kind === "moonraker") headers["X-Api-Key"] = secret;

  let pathName = "/";
  let method = "GET";
  let body;
  if (device.kind === "octoprint") {
    if (action === "status") pathName = "/api/printer";
    if (action === "pause") { pathName = "/api/job"; method = "POST"; body = { command: "pause", action: "pause" }; }
    if (action === "resume") { pathName = "/api/job"; method = "POST"; body = { command: "pause", action: "resume" }; }
    if (action === "cancel") { pathName = "/api/job"; method = "POST"; body = { command: "cancel" }; }
    if (action === "set_nozzle_temp") { pathName = "/api/printer/tool"; method = "POST"; body = { command: "target", targets: { "tool0": params.temperature } }; }
    if (action === "set_bed_temp") { pathName = "/api/printer/bed"; method = "POST"; body = { command: "target", target: params.temperature }; }
  } else if (device.kind === "moonraker") {
    if (action === "status") pathName = "/printer/info";
    if (action === "pause") { pathName = "/printer/print/pause"; method = "POST"; }
    if (action === "resume") { pathName = "/printer/print/resume"; method = "POST"; }
    if (action === "cancel") { pathName = "/printer/print/cancel"; method = "POST"; }
    if (action === "set_nozzle_temp") { pathName = "/printer/gcode/script?script=" + encodeURIComponent("SET_HEATER_TEMPERATURE HEATER=extruder TARGET=" + params.temperature); method = "POST"; }
    if (action === "set_bed_temp") { pathName = "/printer/gcode/script?script=" + encodeURIComponent("SET_HEATER_TEMPERATURE HEATER=heater_bed TARGET=" + params.temperature); method = "POST"; }
  } else if (device.kind === "homeassistant") {
    if (action === "status") pathName = "/api/";
    if (action === "turn_on" || action === "turn_off") {
      pathName = "/api/services/" + params.domain + "/" + action;
      method = "POST";
      body = { entity_id: params.entityId };
    }
    if (action === "set_temperature") {
      pathName = "/api/services/climate/set_temperature";
      method = "POST";
      body = { entity_id: params.entityId, temperature: params.temperature };
    }
  } else if (device.kind === "http") {
    pathName = params.path || "/status";
  }

  const response = await fetch(deviceUrl(device, pathName), {
    method,
    headers: body ? { ...headers, "Content-Type": "application/json" } : headers,
    body: body ? JSON.stringify(body) : undefined,
    signal
  });
  const text = await response.text();
  return { status: response.status, body: text.slice(0, 500) };
}

function abortAll() {
  for (const controller of inflight.values()) controller.abort();
  inflight.clear();
}

function registerDeviceBridgeRoutes(app, { db, save, authenticate }) {
  const gate = requireFeature(db, "device_bridge");

  app.get("/api/device-bridge", authenticate, gate, (req, res) => {
    if (!requireFounder(req, res)) return;
    const devices = queryAll(db, "SELECT * FROM device_bridge_devices WHERE user_id = ? ORDER BY created_at ASC", [req.user.id]).map(publicDevice);
    res.json({
      success: true,
      emergencyStop: emergencyStopped(db),
      devices
    });
  });

  app.post("/api/device-bridge/devices", authenticate, gate, (req, res) => {
    if (!requireFounder(req, res)) return;
    const kind = String(req.body.kind || "");
    const name = String(req.body.name || "").trim().slice(0, 60);
    const host = String(req.body.host || "").trim();
    if (!KINDS.includes(kind) || !name) {
      return res.status(400).json({ success: false, error: "A known device kind and name are required." });
    }
    const safety = deviceSafetyProblem(name + " " + host + " " + JSON.stringify(req.body.meta || {}));
    if (safety) return res.status(400).json({ success: false, error: safety });
    if (host) {
      const lan = lanHostProblem(host);
      if (lan) return res.status(400).json({ success: false, error: lan });
    }
    const id = newId("dev");
    const secret = typeof req.body.secret === "string" ? req.body.secret : "";
    db.run(
      `INSERT INTO device_bridge_devices (id, user_id, kind, name, host, enabled, secret_cipher, meta_json)
       VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
      [id, req.user.id, kind, name, host, secret ? encryptSecret(secret) : null, JSON.stringify(req.body.meta || {})]
    );
    audit(db, req.user.id, id, "register", "ok", kind);
    save();
    const row = queryAll(db, "SELECT * FROM device_bridge_devices WHERE id = ?", [id])[0];
    res.status(201).json({ success: true, device: publicDevice(row) });
  });

  app.post("/api/device-bridge/devices/:id/enable", authenticate, gate, (req, res) => {
    if (!requireFounder(req, res)) return;
    const row = queryAll(db, "SELECT * FROM device_bridge_devices WHERE id = ? AND user_id = ?", [req.params.id, req.user.id])[0];
    if (!row) return res.status(404).json({ success: false, error: "Device not found." });
    const enabled = req.body.enabled === true ? 1 : 0;
    db.run("UPDATE device_bridge_devices SET enabled = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [enabled, row.id]);
    audit(db, req.user.id, row.id, "enable", "ok", String(Boolean(enabled)));
    save();
    res.json({ success: true, device: publicDevice({ ...row, enabled }) });
  });

  app.post("/api/device-bridge/devices/:id/preview", authenticate, gate, (req, res) => {
    if (!requireFounder(req, res)) return;
    if (emergencyStopped(db)) return res.status(409).json({ success: false, error: "Emergency Stop is active." });
    if (rateLimited(req.user.id)) return res.status(429).json({ success: false, error: "Device bridge rate limit reached." });
    const row = queryAll(db, "SELECT * FROM device_bridge_devices WHERE id = ? AND user_id = ?", [req.params.id, req.user.id])[0];
    if (!row) return res.status(404).json({ success: false, error: "Device not found." });
    if (!row.enabled) return res.status(409).json({ success: false, error: "This device is disabled." });
    const action = String(req.body.action || "");
    if (!(ACTIONS[row.kind] || []).includes(action)) {
      return res.status(400).json({ success: false, error: "That action is not on the allowlist." });
    }
    const safety = deviceSafetyProblem(action + " " + JSON.stringify(req.body.params || {}));
    if (safety) return res.status(400).json({ success: false, error: safety });
    const bounded = boundedParams(row.kind, action, req.body.params || {});
    if (bounded.error) return res.status(400).json({ success: false, error: bounded.error });
    const previewId = newId("prv");
    const token = crypto.randomBytes(16).toString("hex");
    const hash = paramsHash(action, bounded.params);
    const expires = new Date(Date.now() + 120000).toISOString();
    db.run(
      `INSERT INTO device_bridge_previews
        (id, user_id, device_id, action, params_hash, summary, payload_json, expires_at, used)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [previewId, req.user.id, row.id, action, hash, row.name + " · " + action, JSON.stringify({ tokenHash: crypto.createHash("sha256").update(token).digest("hex"), params: bounded.params }), expires]
    );
    audit(db, req.user.id, row.id, "preview", "ok", action);
    save();
    res.json({
      success: true,
      previewId,
      confirmToken: token,
      params: bounded.params,
      summary: row.name + " · " + action,
      expiresAt: expires
    });
  });

  app.post("/api/device-bridge/confirm", authenticate, gate, async (req, res) => {
    if (!requireFounder(req, res)) return;
    if (emergencyStopped(db)) return res.status(409).json({ success: false, error: "Emergency Stop is active." });
    const preview = queryAll(db, "SELECT * FROM device_bridge_previews WHERE id = ? AND user_id = ?", [req.body.previewId, req.user.id])[0];
    if (!preview) return res.status(404).json({ success: false, error: "Preview not found." });
    if (preview.used) return res.status(409).json({ success: false, error: "That confirmation token was already used." });
    if (new Date(preview.expires_at).getTime() < Date.now()) return res.status(409).json({ success: false, error: "That confirmation token expired." });
    let payload = {};
    try { payload = JSON.parse(preview.payload_json || "{}"); } catch { payload = {}; }
    const tokenHash = crypto.createHash("sha256").update(String(req.body.confirmToken || "")).digest("hex");
    if (tokenHash !== payload.tokenHash) return res.status(403).json({ success: false, error: "Confirmation token does not match." });
    const bounded = boundedParams(
      queryAll(db, "SELECT kind FROM device_bridge_devices WHERE id = ?", [preview.device_id])[0].kind,
      preview.action,
      req.body.params || payload.params || {}
    );
    if (bounded.error) return res.status(400).json({ success: false, error: bounded.error });
    if (paramsHash(preview.action, bounded.params) !== preview.params_hash) {
      return res.status(409).json({ success: false, error: "Confirmation parameters do not match the preview." });
    }
    const device = queryAll(db, "SELECT * FROM device_bridge_devices WHERE id = ? AND user_id = ?", [preview.device_id, req.user.id])[0];
    if (!device || !device.enabled) return res.status(409).json({ success: false, error: "This device is disabled." });

    db.run("UPDATE device_bridge_previews SET used = 1 WHERE id = ?", [preview.id]);
    save();

    const controller = new AbortController();
    inflight.set(preview.id, controller);
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const secret = device.secret_cipher ? decryptSecret(device.secret_cipher) : "";
      const result = await executeAction(device, preview.action, bounded.params, secret, controller.signal);
      audit(db, req.user.id, device.id, preview.action, "ok", "confirmed");
      save();
      res.json({ success: true, result });
    } catch (error) {
      const stopped = emergencyStopped(db) || controller.signal.aborted;
      audit(db, req.user.id, device.id, preview.action, stopped ? "aborted" : "failed", stopped ? "emergency stop" : "request failed");
      save();
      res.status(stopped ? 409 : 502).json({
        success: false,
        error: stopped ? "Emergency Stop aborted the in-flight action." : "The device did not complete that action."
      });
    } finally {
      clearTimeout(timer);
      inflight.delete(preview.id);
    }
  });

  app.post("/api/device-bridge/emergency-stop", authenticate, gate, (req, res) => {
    if (!requireFounder(req, res)) return;
    db.run("UPDATE device_bridge_state SET emergency_stop = 1, updated_at = CURRENT_TIMESTAMP WHERE id = 1");
    db.run("UPDATE device_bridge_previews SET used = 1 WHERE used = 0");
    abortAll();
    audit(db, req.user.id, null, "emergency-stop", "ok", "halted");
    save();
    res.json({ success: true, emergencyStop: true });
  });

  app.post("/api/device-bridge/emergency-stop/clear", authenticate, gate, (req, res) => {
    if (!requireFounder(req, res)) return;
    db.run("UPDATE device_bridge_state SET emergency_stop = 0, updated_at = CURRENT_TIMESTAMP WHERE id = 1");
    audit(db, req.user.id, null, "emergency-clear", "ok", "cleared");
    save();
    res.json({ success: true, emergencyStop: false });
  });

  app.get("/api/device-bridge/audit", authenticate, gate, (req, res) => {
    if (!requireFounder(req, res)) return;
    const rows = queryAll(db, "SELECT action, outcome, detail, created_at FROM device_bridge_audit ORDER BY id DESC LIMIT 40");
    res.json({ success: true, audit: rows });
  });
}

module.exports = { registerDeviceBridgeRoutes, paramsHash, abortAll };
