const crypto = require("crypto");
const { queryAll } = require("./query");
const { isAIConfigured, resolveAIConfig, completeChat } = require("./ai-provider");
const { logAIError } = require("./ai-errors");

function newId(prefix) {
  return prefix + "_" + crypto.randomBytes(8).toString("hex");
}

function now() {
  return Date.now();
}

function withResearchTransaction(db, work) {
  db.run("BEGIN");
  try {
    const result = work();
    db.run("COMMIT");
    return result;
  } catch (error) {
    try { db.run("ROLLBACK"); } catch {}
    throw error;
  }
}

function registerWorldApi(app, { db, save, queryOne, authenticate }) {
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

  // Private research records: each record is scoped to its authenticated owner.
  app.get("/api/research/records", authenticate, (req, res) => {
    const rows = queryAll(db, "SELECT r.id, r.record_type, r.title, r.payload_json, r.created_at, r.updated_at, COALESCE(v.version_number, 1) AS version_number FROM world_research_records r LEFT JOIN (SELECT record_id, user_id, MAX(version_number) AS version_number FROM world_research_versions GROUP BY record_id, user_id) v ON v.record_id = r.id AND v.user_id = r.user_id WHERE r.user_id = ? ORDER BY r.updated_at DESC LIMIT 200", [req.user.id]);
    res.json({ records: rows.map(row => ({ id: row.id, type: row.record_type, title: row.title, payload: JSON.parse(row.payload_json || "{}"), version: row.version_number, createdAt: row.created_at, updatedAt: row.updated_at })) });
  });

  app.post("/api/research/records", authenticate, (req, res) => {
    const type = typeof req.body.type === "string" ? req.body.type.trim() : "";
    const title = typeof req.body.title === "string" ? req.body.title.trim().slice(0, 160) : "";
    const payload = req.body.payload;
    if (!["experiment", "instrument_run", "field_record"].includes(type) || !title || !payload || typeof payload !== "object" || Array.isArray(payload)) {
      return res.status(400).json({ error: "A supported research record type, title, and object payload are required." });
    }
    const payloadJson = JSON.stringify(payload);
    if (Buffer.byteLength(payloadJson, "utf8") > 50000) return res.status(413).json({ error: "Research record exceeds the 50 KB limit." });
    const id = newId("research");
    const stamp = now();
    withResearchTransaction(db, () => {
      db.run("INSERT INTO world_research_records (id, user_id, record_type, title, payload_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)", [id, req.user.id, type, title, payloadJson, stamp, stamp]);
      db.run("INSERT INTO world_research_versions (id, record_id, user_id, version_number, title, payload_json, change_note, created_at) VALUES (?, ?, ?, 1, ?, ?, ?, ?)", [newId("researchver"), id, req.user.id, title, payloadJson, "Initial record", stamp]);
      db.run("INSERT INTO audit_log (user_id, action, details) VALUES (?, ?, ?)", [req.user.id, "research_record_created", "Created " + type + " record " + id]);
    });
    save();
    res.status(201).json({ success: true, record: { id, type, title, payload, createdAt: stamp, updatedAt: stamp } });
  });

  app.patch("/api/research/records/:id", authenticate, (req, res) => {
    const existing = queryOne("SELECT id, updated_at FROM world_research_records WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
    if (!existing) return res.status(404).json({ error: "Research record not found." });
    if (req.body.expectedUpdatedAt !== undefined && Number(req.body.expectedUpdatedAt) !== Number(existing.updated_at)) {
      return res.status(409).json({ error: "Research record changed since it was loaded. Refresh it before saving.", currentUpdatedAt: existing.updated_at });
    }
    const title = typeof req.body.title === "string" ? req.body.title.trim().slice(0, 160) : "";
    const payload = req.body.payload;
    if (!title || !payload || typeof payload !== "object" || Array.isArray(payload)) return res.status(400).json({ error: "A title and object payload are required." });
    const payloadJson = JSON.stringify(payload);
    if (Buffer.byteLength(payloadJson, "utf8") > 50000) return res.status(413).json({ error: "Research record exceeds the 50 KB limit." });
    const stamp = Math.max(now(), Number(existing.updated_at || 0) + 1);
    const latest = queryOne("SELECT MAX(version_number) AS version_number FROM world_research_versions WHERE record_id = ? AND user_id = ?", [req.params.id, req.user.id]);
    const nextVersion = Number(latest && latest.version_number || 1) + 1;
    try {
      withResearchTransaction(db, () => {
        db.run("UPDATE world_research_records SET title = ?, payload_json = ?, updated_at = ? WHERE id = ? AND user_id = ? AND updated_at = ?", [title, payloadJson, stamp, req.params.id, req.user.id, existing.updated_at]);
      const saved = queryOne("SELECT updated_at FROM world_research_records WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
      if (!saved || Number(saved.updated_at) !== stamp) throw Object.assign(new Error("Research record changed while saving. Refresh it before retrying."), { status: 409 });
      db.run("INSERT INTO world_research_versions (id, record_id, user_id, version_number, title, payload_json, change_note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", [newId("researchver"), req.params.id, req.user.id, nextVersion, title, payloadJson, typeof req.body.changeNote === "string" ? req.body.changeNote.trim().slice(0, 240) : "Updated record", stamp]);
      db.run("INSERT INTO audit_log (user_id, action, details) VALUES (?, ?, ?)", [req.user.id, "research_record_updated", "Updated record " + req.params.id]);
      });
      save();
      res.json({ success: true, id: req.params.id, title, version: nextVersion, updatedAt: stamp });
    } catch (error) {
      if (error && error.status === 409) return res.status(409).json({ error: error.message });
      throw error;
    }
  });

  app.get("/api/research/records/:id/versions", authenticate, (req, res) => {
    const owned = queryOne("SELECT id FROM world_research_records WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
    if (!owned) return res.status(404).json({ error: "Research record not found." });
    const versions = queryAll(db, "SELECT id, version_number, title, payload_json, change_note, created_at FROM world_research_versions WHERE record_id = ? AND user_id = ? ORDER BY version_number DESC LIMIT 100", [req.params.id, req.user.id]);
    res.json({ versions: versions.map(row => ({ id: row.id, version: row.version_number, title: row.title, payload: JSON.parse(row.payload_json || "{}"), changeNote: row.change_note, createdAt: row.created_at })) });
  });

  app.post("/api/research/records/:id/versions/:versionId/restore", authenticate, (req, res) => {
    const owned = queryOne("SELECT id FROM world_research_records WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
    if (!owned) return res.status(404).json({ error: "Research record not found." });
    const target = queryOne("SELECT title, payload_json FROM world_research_versions WHERE id = ? AND record_id = ? AND user_id = ?", [req.params.versionId, req.params.id, req.user.id]);
    if (!target) return res.status(404).json({ error: "Research version not found." });
    const latest = queryOne("SELECT MAX(version_number) AS version_number FROM world_research_versions WHERE record_id = ? AND user_id = ?", [req.params.id, req.user.id]);
    const nextVersion = Number(latest && latest.version_number || 0) + 1;
    const current = queryOne("SELECT updated_at FROM world_research_records WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
    const stamp = Math.max(now(), Number(current && current.updated_at || 0) + 1);
    try {
      withResearchTransaction(db, () => {
        db.run("UPDATE world_research_records SET title = ?, payload_json = ?, updated_at = ? WHERE id = ? AND user_id = ? AND updated_at = ?", [target.title, target.payload_json, stamp, req.params.id, req.user.id, current.updated_at]);
        const saved = queryOne("SELECT updated_at FROM world_research_records WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
        if (!saved || Number(saved.updated_at) !== stamp) throw Object.assign(new Error("Research record changed while restoring. Refresh it before retrying."), { status: 409 });
        db.run("INSERT INTO world_research_versions (id, record_id, user_id, version_number, title, payload_json, change_note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", [newId("researchver"), req.params.id, req.user.id, nextVersion, target.title, target.payload_json, "Restored prior version " + req.params.versionId, stamp]);
        db.run("INSERT INTO audit_log (user_id, action, details) VALUES (?, ?, ?)", [req.user.id, "research_record_restored", "Restored version " + req.params.versionId + " for record " + req.params.id]);
      });
      save();
      res.json({ success: true, id: req.params.id, restoredFrom: req.params.versionId, newVersion: nextVersion });
    } catch (error) {
      if (error && error.status === 409) return res.status(409).json({ error: error.message });
      throw error;
    }
  });

  app.delete("/api/research/records/:id", authenticate, (req, res) => {
    const existing = queryOne("SELECT id FROM world_research_records WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
    if (!existing) return res.status(404).json({ error: "Research record not found." });
    withResearchTransaction(db, () => {
      db.run("DELETE FROM world_research_records WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
      db.run("INSERT INTO audit_log (user_id, action, details) VALUES (?, ?, ?)", [req.user.id, "research_record_deleted", "Deleted record " + req.params.id]);
    });
    save();
    res.json({ success: true });
  });



  app.get("/api/world/travel-profile", authenticate, (req, res) => {
    const profile = queryOne("SELECT display_name, avatar_data_url, current_country, updated_at FROM world_travel_profiles WHERE user_id = ?", [req.user.id]);
    res.json({ profile: profile ? { displayName: profile.display_name, avatar: profile.avatar_data_url, country: profile.current_country, updatedAt: profile.updated_at } : { displayName: "", avatar: "", country: "", updatedAt: 0 } });
  });

  app.put("/api/world/travel-profile", authenticate, (req, res) => {
    const displayName = typeof req.body.displayName === "string" ? req.body.displayName.trim().slice(0, 48) : "";
    const avatar = typeof req.body.avatar === "string" ? req.body.avatar : "";
    const country = typeof req.body.country === "string" ? req.body.country.trim().slice(0, 100) : "";
    if (avatar && (!/^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(avatar) || avatar.length > 1800000)) {
      return res.status(400).json({ error: "Avatar must be a supported image under approximately 1.3 MB." });
    }
    if (displayName.length > 48) return res.status(400).json({ error: "Display name is too long." });
    const stamp = now();
    db.run("INSERT INTO world_travel_profiles (user_id, display_name, avatar_data_url, current_country, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET display_name = excluded.display_name, avatar_data_url = excluded.avatar_data_url, current_country = CASE WHEN excluded.current_country = '' THEN world_travel_profiles.current_country ELSE excluded.current_country END, updated_at = excluded.updated_at", [req.user.id, displayName, avatar, country, stamp]);
    save();
    res.json({ success: true, profile: { displayName, avatar, country, updatedAt: stamp } });
  });

  // Account-private AI travel assignments. The server executes each assignment with the configured AI provider.
  app.get("/api/world/ai-assignments", authenticate, (req, res) => {
    const rows = queryAll(db, "SELECT id, agent_name, country, focus, status, report_text, error_text, created_at, updated_at FROM world_ai_assignments WHERE user_id = ? ORDER BY created_at DESC LIMIT 30", [req.user.id]);
    res.json({ assignments: rows.map(row => ({ id: row.id, name: row.agent_name, country: row.country, focus: row.focus, status: row.status, report: row.report_text, error: row.error_text, createdAt: row.created_at, updatedAt: row.updated_at })) });
  });

  app.post("/api/world/ai-assignments", authenticate, async (req, res) => {
    const country = typeof req.body.country === "string" ? req.body.country.trim().slice(0, 100) : "";
    const focus = typeof req.body.focus === "string" ? req.body.focus.trim().slice(0, 180) : "";
    if (!country || !focus) return res.status(400).json({ error: "A destination country and work focus are required." });
    if (!isAIConfigured()) return res.status(503).json({ error: "Autonomous AI work is unavailable because no server AI provider is configured." });
    const id = newId("worldagent");
    const stamp = now();
    const agentName = "GANTRY Research AI " + id.slice(-5).toUpperCase();
    db.run("INSERT INTO world_ai_assignments (id, user_id, agent_name, country, focus, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'working', ?, ?)", [id, req.user.id, agentName, country, focus, stamp, stamp]);
    save();
    res.status(202).json({ assignment: { id, name: agentName, country, focus, status: "working", report: "", createdAt: stamp, updatedAt: stamp } });

    // Work continues server-side after the request returns; results are private to the requesting account.
    void (async () => {
      try {
        const report = await completeChat({
          instructions: "You are a GANTRY autonomous research assistant operating inside a technology-advancement environment. Perform a concise, useful desk-research work cycle for the assigned country and focus. Never claim to have physically travelled, contacted people, accessed private systems, conducted experiments, or verified live facts unless tools actually did so. Clearly label general knowledge, uncertainty, and recommended next steps. Do not impersonate or speak for governments, companies, or institutions.",
          input: [{ role: "user", content: "Work independently on this assignment. Destination country: " + country + ". Focus: " + focus + ". Produce a structured progress report with: objective, country context, useful findings, evidence limitations, and next actions." }]
        });
        if (!report) throw new Error("The AI provider returned an empty report.");
        db.run("UPDATE world_ai_assignments SET status = 'completed', report_text = ?, updated_at = ? WHERE id = ? AND user_id = ?", [report.slice(0, 12000), now(), id, req.user.id]);
        save();
      } catch (error) {
        const message = error && error.status === 503 ? "AI provider unavailable." : (error && error.message ? String(error.message).slice(0, 400) : "AI work failed.");
        db.run("UPDATE world_ai_assignments SET status = 'failed', error_text = ?, updated_at = ? WHERE id = ? AND user_id = ?", [message, now(), id, req.user.id]);
        save();
      }
    })();
  });


  // Private device inventory and AI-assisted diagnostics. Hardware commands are never executed here.
  app.get("/api/devices", authenticate, (req, res) => {
    const devices = queryAll(db, "SELECT * FROM world_devices WHERE user_id = ? ORDER BY updated_at DESC", [req.user.id]);
    res.json({ devices: devices.map((row) => ({ id: row.id, name: row.name, deviceType: row.device_type, manufacturer: row.manufacturer, model: row.model, location: row.location, protocol: row.protocol, connectionState: row.connection_state, safetyClass: row.safety_class, metadata: JSON.parse(row.metadata_json || "{}"), createdAt: row.created_at, updatedAt: row.updated_at })) });
  });
  app.post("/api/devices", authenticate, (req, res) => {
    const name = typeof req.body.name === "string" ? req.body.name.trim().slice(0, 100) : "";
    const deviceType = typeof req.body.deviceType === "string" ? req.body.deviceType.trim() : "";
    const allowedTypes = new Set(["industrial_robot", "warehouse_robot", "conveyor", "plc", "cnc", "sensor", "tesla_vehicle", "personal_ai_device", "other"]);
    if (!name || !allowedTypes.has(deviceType)) return res.status(400).json({ error: "A device name and supported device type are required." });
    const id = newId("device"); const stamp = now();
    const manufacturer = typeof req.body.manufacturer === "string" ? req.body.manufacturer.trim().slice(0, 100) : "";
    const model = typeof req.body.model === "string" ? req.body.model.trim().slice(0, 100) : "";
    const location = typeof req.body.location === "string" ? req.body.location.trim().slice(0, 120) : "";
    const protocols = ["manual", "simulation", "vendor_api", "edge_gateway", "opcua", "mqtt", "ros2"];
    const protocol = protocols.includes(req.body.protocol) ? req.body.protocol : "manual";
    const metadata = req.body.metadata && typeof req.body.metadata === "object" && !Array.isArray(req.body.metadata) ? JSON.stringify(req.body.metadata).slice(0, 4000) : "{}";
    const connectionState = protocol === "simulation" ? "simulated" : "unconfigured";
    db.run("INSERT INTO world_devices (id,user_id,name,device_type,manufacturer,model,location,protocol,connection_state,safety_class,metadata_json,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)", [id, req.user.id, name, deviceType, manufacturer, model, location, protocol, connectionState, "review_required", metadata, stamp, stamp]);
    save();
    res.status(201).json({ device: { id, name, deviceType, manufacturer, model, location, protocol, connectionState, safetyClass: "review_required", metadata: JSON.parse(metadata), createdAt: stamp, updatedAt: stamp } });
  });
  app.get("/api/devices/:id/work-orders", authenticate, (req, res) => {
    const device = queryOne("SELECT id FROM world_devices WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
    if (!device) return res.status(404).json({ error: "Device not found." });
    const rows = queryAll(db, "SELECT * FROM world_device_work_orders WHERE device_id = ? AND user_id = ? ORDER BY created_at DESC LIMIT 100", [req.params.id, req.user.id]);
    res.json({ workOrders: rows.map((row) => ({ id: row.id, kind: row.kind, symptom: row.symptom, status: row.status, diagnosis: row.diagnosis, proposedCode: row.proposed_code, approvalState: row.approval_state, createdAt: row.created_at, updatedAt: row.updated_at })) });
  });
  app.post("/api/devices/:id/diagnose", authenticate, async (req, res) => {
    const device = queryOne("SELECT * FROM world_devices WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
    if (!device) return res.status(404).json({ error: "Device not found." });
    const symptom = typeof req.body.symptom === "string" ? req.body.symptom.trim().slice(0, 3000) : "";
    if (!symptom) return res.status(400).json({ error: "Describe the symptom or fault evidence." });
    const kind = req.body.generateCode === true ? "diagnosis_and_code_proposal" : "diagnosis";
    const id = newId("work"); const stamp = now();
    db.run("INSERT INTO world_device_work_orders (id,device_id,user_id,kind,symptom,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)", [id, device.id, req.user.id, kind, symptom, "queued", stamp, stamp]);
    save();
    res.status(202).json({ workOrder: { id, kind, symptom, status: "queued", approvalState: "not_requested", createdAt: stamp } });
    void (async () => {
      try {
        if (!isAIConfigured()) throw new Error("AI provider unavailable. Configure a server-side AI provider to generate diagnostic reports.");
        const instructions = [
          "You are GANTRY Industrial Systems Analyst. Analyse only the supplied user-provided description; no live device telemetry has been connected.",
          "Do not claim to have accessed the machine, measured signals, or confirmed a fault. Separate observed inputs, hypotheses, confidence, missing evidence, and safe verification steps.",
          "Treat robots, vehicles, conveyors, PLCs, CNC equipment and machinery as safety-critical. Never provide instructions that bypass interlocks, emergency stops, guarding, safety PLCs, speed/force limits, authentication, or manufacturer protections.",
          "If code is requested, provide a review-only draft with assumptions, test cases, rollback plan and required qualified human/vendor review. Never execute or deploy code or commands.",
          "Device: " + device.name + "; type: " + device.device_type + "; manufacturer: " + device.manufacturer + "; model: " + device.model + "; protocol: " + device.protocol + ".",
          "Reported symptom/evidence: " + symptom,
          "Return sections: triage and safe-state guidance; likely causes ranked with confidence; missing evidence; non-invasive checks; repair path; code proposal if requested; test and rollback plan; explicit human approval gates."
        ].join("\n");
        const report = await completeChat({ instructions, input: [{ role: "user", content: kind === "diagnosis_and_code_proposal" ? "Diagnose this issue and draft code only if a software change is genuinely appropriate. Do not execute it." : "Diagnose this issue and recommend safe checks." }] });
        if (!report) throw new Error("AI provider returned an empty report.");
        const fence = String.fromCharCode(96).repeat(3);
        const start = report.indexOf(fence);
        const end = start >= 0 ? report.indexOf(fence, start + 3) : -1;
        const proposedCode = start >= 0 && end > start ? report.slice(start + 3, end).replace(/^[a-zA-Z0-9_+-]*\n/, "").slice(0, 12000) : "";
        db.run("UPDATE world_device_work_orders SET status='review_required',diagnosis=?,proposed_code=?,updated_at=? WHERE id=? AND user_id=?", [report.slice(0, 18000), proposedCode, now(), id, req.user.id]);
        save();
      } catch (error) {
        db.run("UPDATE world_device_work_orders SET status='failed',diagnosis=?,updated_at=? WHERE id=? AND user_id=?", [error && error.message ? String(error.message).slice(0, 1000) : "Diagnostic failed.", now(), id, req.user.id]);
        save();
      }
    })();
  });
  app.post("/api/devices/:id/work-orders/:workId/request-approval", authenticate, (req, res) => {
    const order = queryOne("SELECT id FROM world_device_work_orders WHERE id = ? AND device_id = ? AND user_id = ?", [req.params.workId, req.params.id, req.user.id]);
    if (!order) return res.status(404).json({ error: "Work order not found." });
    db.run("UPDATE world_device_work_orders SET approval_state='pending_human_review',updated_at=? WHERE id=? AND user_id=?", [now(), req.params.workId, req.user.id]);
    save();
    res.json({ success: true, approvalState: "pending_human_review", message: "Recorded for human review only. No device command or code was executed." });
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
