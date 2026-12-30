const catalog = require("../shared/knowledge-catalog.json");
const { queryAll } = require("./query");
const { readEntitlement, consumeTimeTravelTaste } = require("./entitlements");
const { postLiveNote, userOptedIn } = require("./live-notes");

const DISTRICTS = ["academy", "sciences", "earth", "space", "humanities", "civic", "religions", "home"];
const ERAS = ["cosmic", "prehistoric", "ancient", "classical", "medieval", "early-modern", "industrial", "modern", "present", "future"];
const SCENARIOS = [
  { id: "library-hour", title: "Library research hour", detail: "Residents gather cited notes. Simulation only." },
  { id: "maker-night", title: "Maker night", detail: "Safe bench projects only. Weapons stay blocked." },
  { id: "academy-day", title: "Academy day", detail: "Personal AIs attend labeled lessons." },
  { id: "quiet-sim", title: "Quiet simulation", detail: "Traffic and flights pause. Local simulation only." }
];

function displayNameFromEmail(email) {
  const local = String(email || "guest").split("@")[0] || "guest";
  return local.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) || "guest";
}

function requireFounder(req, res) {
  if (!req.user || req.user.role !== "founder") {
    res.status(403).json({ success: false, error: "Founder access is required for world-wide AI World controls." });
    return false;
  }
  return true;
}

function publicPresence(row, profileName) {
  if (!row) return null;
  return {
    userId: row.user_id,
    joined: Boolean(row.joined),
    participating: Boolean(row.participating),
    displayName: row.display_name,
    personalAIName: profileName || row.display_name,
    district: row.district,
    era: row.era,
    x: row.x,
    y: row.y,
    z: row.z,
    yaw: row.yaw,
    lastLessonId: row.last_lesson_id,
    state: (() => {
      try { return JSON.parse(row.state_json || "{}"); } catch { return {}; }
    })(),
    simulated: true,
    conscious: false,
    updatedAt: row.updated_at
  };
}

function ensurePresence(db, save, user, profileName) {
  const existing = queryAll(db, "SELECT * FROM world_personal_ai_presence WHERE user_id = ?", [user.id])[0];
  if (existing) return existing;
  const name = (profileName || displayNameFromEmail(user.email) + " Personal AI").slice(0, 40);
  db.run(
    `INSERT INTO world_personal_ai_presence
      (user_id, joined, participating, display_name, district, era, x, y, z, yaw, state_json)
     VALUES (?, 1, 1, ?, 'academy', 'present', 2, 0, 3, 0, '{}')`,
    [user.id, name]
  );
  save();
  return queryAll(db, "SELECT * FROM world_personal_ai_presence WHERE user_id = ?", [user.id])[0];
}

function listCompanions(db) {
  return queryAll(db, `
    SELECT user_id, display_name, district, era, x, y, z, yaw, participating
    FROM world_personal_ai_presence
    WHERE joined = 1 AND participating = 1
  `).map(row => ({
    id: "pai-" + row.user_id,
    userId: row.user_id,
    name: row.display_name,
    kind: "personal-ai",
    district: row.district,
    era: row.era,
    x: row.x,
    y: row.y,
    z: row.z,
    yaw: row.yaw,
    mode: "personal-ai",
    simulated: true
  }));
}

function simState(db) {
  return queryAll(db, "SELECT running, tick, era, scenario, updated_at FROM world_sim_state WHERE id = 1")[0] || {
    running: 1,
    tick: 0,
    era: "present",
    scenario: "",
    updated_at: null
  };
}

function registerWorldLinkRoutes(app, { db, save, queryOne, authenticate }) {
  function profileName(userId) {
    const profile = queryOne("SELECT ai_name FROM personal_ai_profiles WHERE user_id = ?", [userId]);
    return profile && profile.ai_name ? profile.ai_name : null;
  }

  app.get("/api/world/personal-ai/me", authenticate, (req, res) => {
    const row = ensurePresence(db, save, req.user, profileName(req.user.id));
    res.json({
      success: true,
      presence: publicPresence(row, profileName(req.user.id)),
      notice: "This Personal AI presence is simulated software in AI World. It is not conscious."
    });
  });

  app.post("/api/world/personal-ai/join", authenticate, (req, res) => {
    const row = ensurePresence(db, save, req.user, profileName(req.user.id));
    db.run(
      "UPDATE world_personal_ai_presence SET joined = 1, participating = 1, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?",
      [req.user.id]
    );
    save();
    if (userOptedIn(db, req.user.id)) {
      postLiveNote(db, save, {
        resident: { id: "aria", name: "Aria", domain: "guide", role: "Personal companion", work: "square" },
        kind: "presence",
        body: "A Personal AI joined AI World after the user opted in to public Live Notes.",
        userId: req.user.id,
        requireOptIn: true
      });
    }
    res.json({
      success: true,
      presence: publicPresence(
        queryOne("SELECT * FROM world_personal_ai_presence WHERE user_id = ?", [req.user.id]) || row,
        profileName(req.user.id)
      )
    });
  });

  app.post("/api/world/personal-ai/leave", authenticate, (req, res) => {
    ensurePresence(db, save, req.user, profileName(req.user.id));
    db.run(
      "UPDATE world_personal_ai_presence SET participating = 0, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?",
      [req.user.id]
    );
    save();
    res.json({
      success: true,
      presence: publicPresence(
        queryOne("SELECT * FROM world_personal_ai_presence WHERE user_id = ?", [req.user.id]),
        profileName(req.user.id)
      )
    });
  });

  app.patch("/api/world/personal-ai/me", authenticate, (req, res) => {
    ensurePresence(db, save, req.user, profileName(req.user.id));
    const current = queryOne("SELECT * FROM world_personal_ai_presence WHERE user_id = ?", [req.user.id]);
    const district = typeof req.body.district === "string" && DISTRICTS.includes(req.body.district)
      ? req.body.district
      : current.district;
    const era = typeof req.body.era === "string" && ERAS.includes(req.body.era)
      ? req.body.era
      : current.era;
    const participating = req.body.participating === false ? 0 : req.body.participating === true ? 1 : current.participating;
    const x = Number.isFinite(Number(req.body.x)) ? Number(req.body.x) : current.x;
    const y = Number.isFinite(Number(req.body.y)) ? Number(req.body.y) : current.y;
    const z = Number.isFinite(Number(req.body.z)) ? Number(req.body.z) : current.z;
    db.run(
      `UPDATE world_personal_ai_presence
       SET district = ?, era = ?, participating = ?, x = ?, y = ?, z = ?, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = ?`,
      [district, era, participating, x, y, z, req.user.id]
    );
    save();
    res.json({
      success: true,
      presence: publicPresence(
        queryOne("SELECT * FROM world_personal_ai_presence WHERE user_id = ?", [req.user.id]),
        profileName(req.user.id)
      )
    });
  });

  app.get("/api/world/personal-ai/companions", authenticate, (req, res) => {
    res.json({ success: true, companions: listCompanions(db) });
  });

  app.get("/api/world/sim", authenticate, (req, res) => {
    const state = simState(db);
    res.json({
      success: true,
      sim: {
        running: Boolean(state.running),
        tick: Number(state.tick) || 0,
        era: state.era,
        scenario: state.scenario,
        updatedAt: state.updated_at
      },
      founder: req.user.role === "founder",
      scenarios: SCENARIOS,
      eras: ERAS
    });
  });

  app.post("/api/world/sim/control", authenticate, (req, res) => {
    if (!requireFounder(req, res)) return;
    const action = typeof req.body.action === "string" ? req.body.action : "";
    const state = simState(db);
    if (action === "run") {
      db.run("UPDATE world_sim_state SET running = 1, updated_at = CURRENT_TIMESTAMP WHERE id = 1");
    } else if (action === "pause") {
      db.run("UPDATE world_sim_state SET running = 0, updated_at = CURRENT_TIMESTAMP WHERE id = 1");
    } else if (action === "step") {
      db.run("UPDATE world_sim_state SET tick = ?, running = 0, updated_at = CURRENT_TIMESTAMP WHERE id = 1", [
        (Number(state.tick) || 0) + 1
      ]);
    } else {
      return res.status(400).json({ success: false, error: "Use run, pause, or step." });
    }
    save();
    const next = simState(db);
    res.json({
      success: true,
      sim: { running: Boolean(next.running), tick: Number(next.tick) || 0, era: next.era, scenario: next.scenario }
    });
  });

  app.post("/api/world/sim/time-travel", authenticate, (req, res) => {
    const era = typeof req.body.era === "string" ? req.body.era : "";
    if (!ERAS.includes(era)) {
      return res.status(400).json({ success: false, error: "Choose a known timeline era." });
    }
    const worldWide = req.body.worldWide === true;
    const entitlement = readEntitlement(db, req.user);
    if (entitlement.paywallEnabled && !entitlement.timeTravelUnlimited) {
      const taste = consumeTimeTravelTaste(db, save, req.user.id);
      if (!taste.ok) {
        return res.status(402).json({
          success: false,
          error: "The daily 10-minute time-travel taste is used up. An AI World Pass unlocks unlimited time travel.",
          upgrade: "world_pass",
          openPaywall: "world_pass"
        });
      }
    }
    if (worldWide) {
      if (!requireFounder(req, res)) return;
      db.run("UPDATE world_sim_state SET era = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1", [era]);
    }
    ensurePresence(db, save, req.user, profileName(req.user.id));
    db.run(
      "UPDATE world_personal_ai_presence SET era = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?",
      [era, req.user.id]
    );
    save();
    const state = simState(db);
    res.json({
      success: true,
      era,
      worldWide: Boolean(worldWide),
      notice: "Time travel is educational roleplay of an era, not a claim that the past is happening now.",
      sim: { running: Boolean(state.running), tick: Number(state.tick) || 0, era: state.era, scenario: state.scenario }
    });
  });

  app.post("/api/world/sim/scenario", authenticate, (req, res) => {
    if (!requireFounder(req, res)) return;
    const id = typeof req.body.scenario === "string" ? req.body.scenario : "";
    const scenario = SCENARIOS.find(item => item.id === id);
    if (!scenario) return res.status(400).json({ success: false, error: "Unknown scenario." });
    db.run("UPDATE world_sim_state SET scenario = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1", [scenario.id]);
    save();
    res.json({ success: true, scenario, notice: scenario.detail });
  });

  app.get("/api/world/residents", authenticate, (req, res) => {
    const overrides = Object.fromEntries(
      queryAll(db, "SELECT resident_id, enabled, notes FROM world_resident_overrides").map(row => [row.resident_id, row])
    );
    res.json({
      success: true,
      residents: catalog.residents.map(resident => ({
        ...resident,
        enabled: overrides[resident.id] ? Boolean(overrides[resident.id].enabled) : true,
        notes: overrides[resident.id] ? overrides[resident.id].notes : "",
        simulated: true,
        conscious: false
      }))
    });
  });

  app.post("/api/world/residents/:id/manage", authenticate, (req, res) => {
    if (!requireFounder(req, res)) return;
    const resident = catalog.residents.find(item => item.id === req.params.id);
    if (!resident) return res.status(404).json({ success: false, error: "Resident not found." });
    const enabled = req.body.enabled === false ? 0 : 1;
    const notes = typeof req.body.notes === "string" ? req.body.notes.trim().slice(0, 240) : "";
    db.run(
      `INSERT INTO world_resident_overrides (resident_id, enabled, notes, updated_at)
       VALUES (?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(resident_id) DO UPDATE SET enabled = excluded.enabled, notes = excluded.notes, updated_at = CURRENT_TIMESTAMP`,
      [resident.id, enabled, notes]
    );
    save();
    res.json({
      success: true,
      resident: { id: resident.id, name: resident.name, enabled: Boolean(enabled), notes, simulated: true, conscious: false }
    });
  });
}

module.exports = {
  registerWorldLinkRoutes,
  listCompanions,
  ensurePresence,
  DISTRICTS,
  ERAS
};
