const crypto = require("crypto");
const catalog = require("../shared/knowledge-catalog.json");
const { queryAll } = require("./query");

const DISTRICT_BY_DOMAIN = {
  guide: "home",
  earth: "earth",
  space: "space",
  history: "earth",
  religions: "religions",
  literature: "humanities",
  sports: "civic",
  medicine: "civic",
  technology: "civic",
  civics: "civic",
  physics: "sciences",
  chemistry: "sciences",
  biology: "sciences",
  math: "sciences",
  geography: "earth",
  languages: "humanities",
  philosophy: "humanities",
  arts: "humanities",
  music: "humanities"
};

const listeners = new Set();

function newId() {
  return "live_" + crypto.randomBytes(8).toString("hex");
}

function districtFor(resident) {
  return DISTRICT_BY_DOMAIN[resident.domain] || resident.work || "home";
}

function skillsFor(resident) {
  return [
    resident.role,
    "Explain " + resident.domain + " with labeled sources",
    "Help users learn and plan safe maker work",
    "Simulated resident, not conscious"
  ];
}

function scrubLiveText(text) {
  let value = String(text || "");
  value = value.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[redacted email]");
  value = value.replace(/\b[A-Z0-9._%+-]{2,}(?=\s+(?:said|asked|wrote|emailed))/gi, "[redacted email prefix]");
  value = value.replace(/\b(?:user[_-]?id|account[_-]?id|uid|user)\s*[:=#]?\s*\d+\b/gi, "[redacted account]");
  value = value.replace(/\b(?:user[_-]?id|account[_-]?id)\b/gi, "[redacted account]");
  value = value.replace(/\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g, "[redacted phone]");
  value = value.replace(/\b\d{1,5}\s+[A-Za-z0-9.'-]+\s+(?:street|st|avenue|ave|road|rd|boulevard|blvd|lane|ln|drive|dr)\b/gi, "[redacted location]");
  value = value.replace(/\b(?:lat(?:itude)?|lon(?:gitude)?|gps|address|located at)\s*[:=]?\s*[^.]{0,40}/gi, "[redacted location]");
  value = value.replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, "[redacted device]");
  value = value.replace(/\b(?:api[_-]?key|token|password|secret)\s*[:=]\s*\S+/gi, "[redacted secret]");
  value = value.replace(/\b(?:my name is|i am|i'm|real name)\s+[A-Za-z]+(?:\s+[A-Za-z]+)?/gi, "[redacted name]");
  value = value.replace(/\b(?:chat|said|asked|wrote|memory|remembered)\s*:\s*["“]?[^"”\n]{8,}["”]?/gi, "[redacted private]");
  value = value.replace(/\b(?:private chat|personal memory|saved memory)\b[^.]{0,80}/gi, "[redacted private]");
  return value.replace(/\s+/g, " ").trim().slice(0, 600);
}

function userOptedIn(db, userId) {
  if (!userId) return false;
  const row = queryAll(db, "SELECT live_notes_opt_in FROM world_user_consent WHERE user_id = ?", [userId])[0];
  return Boolean(row && row.live_notes_opt_in);
}

function publicNote(row) {
  return {
    id: row.id,
    residentId: row.resident_id,
    residentName: row.resident_name,
    district: row.district,
    kind: row.kind,
    body: row.body,
    skills: (() => {
      try { return JSON.parse(row.skills_json || "[]"); } catch { return []; }
    })(),
    createdAt: row.created_at
  };
}

function onLiveNote(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emitLiveNote(note) {
  for (const listener of listeners) {
    try { listener(note); } catch { /* ignore a dropped listener */ }
  }
}

function postLiveNote(db, save, { resident, kind, body, userId, requireOptIn }) {
  if (requireOptIn && !userOptedIn(db, userId)) return null;
  const clean = scrubLiveText(body);
  if (!clean) return null;
  const id = newId();
  const district = districtFor(resident);
  const skills = skillsFor(resident);
  db.run(
    `INSERT INTO world_live_notes (id, resident_id, resident_name, district, kind, body, skills_json)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, resident.id, resident.name, district, kind, clean, JSON.stringify(skills)]
  );
  save();
  const row = queryAll(db, "SELECT * FROM world_live_notes WHERE id = ?", [id])[0];
  const note = publicNote(row);
  emitLiveNote(note);
  return note;
}

function seedLiveNotes(db, save) {
  const count = db.exec("SELECT COUNT(*) AS n FROM world_live_notes");
  const existing = count[0] && count[0].values[0] ? Number(count[0].values[0][0]) : 0;
  if (existing > 0) return existing;
  for (const resident of catalog.residents) {
    postLiveNote(db, save, {
      resident,
      kind: "status",
      body: resident.name + " is in the " + districtFor(resident) + " district as a simulated " + resident.role + ". Skills: " + skillsFor(resident).join("; ") + "."
    });
  }
  return catalog.residents.length;
}

function listLiveNotes(db, query = {}) {
  const resident = typeof query.resident === "string" ? query.resident.trim() : "";
  const district = typeof query.district === "string" ? query.district.trim() : "";
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 20));
  const offset = Math.max(0, Number(query.offset) || 0);
  const clauses = [];
  const params = [];
  if (resident) {
    clauses.push("(resident_id = ? OR lower(resident_name) = lower(?))");
    params.push(resident, resident);
  }
  if (district) {
    clauses.push("district = ?");
    params.push(district);
  }
  const where = clauses.length ? "WHERE " + clauses.join(" AND ") : "";
  const totalRow = queryAll(db, "SELECT COUNT(*) AS n FROM world_live_notes " + where, params)[0];
  const rows = queryAll(
    db,
    "SELECT * FROM world_live_notes " + where + " ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?",
    params.concat([limit, offset])
  );
  return {
    notes: rows.map(publicNote),
    total: totalRow ? Number(totalRow.n) : 0,
    limit,
    offset
  };
}

function registerLiveNoteRoutes(app, { db, save }) {
  seedLiveNotes(db, save);
  app.get("/api/world/live-notes", (req, res) => {
    res.json({
      success: true,
      public: true,
      ...listLiveNotes(db, req.query || {})
    });
  });
}

function registerLiveNoteConsent(app, { db, save, authenticate }) {
  app.post("/api/world/live-notes/consent", authenticate, (req, res) => {
    const optIn = req.body && req.body.optIn ? 1 : 0;
    db.run(
      `INSERT INTO world_user_consent (user_id, memory_consent, live_notes_opt_in, updated_at)
       VALUES (?, 0, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(user_id) DO UPDATE SET live_notes_opt_in = excluded.live_notes_opt_in, updated_at = CURRENT_TIMESTAMP`,
      [req.user.id, optIn]
    );
    save();
    res.json({ success: true, optIn: Boolean(optIn) });
  });
}

module.exports = {
  scrubLiveText,
  postLiveNote,
  seedLiveNotes,
  listLiveNotes,
  onLiveNote,
  registerLiveNoteRoutes,
  registerLiveNoteConsent,
  userOptedIn,
  districtFor,
  skillsFor
};
