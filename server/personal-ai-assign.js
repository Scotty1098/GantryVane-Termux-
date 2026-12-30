const catalog = require("../shared/knowledge-catalog.json");
const { queryAll } = require("./query");
const { postLiveNote, userOptedIn } = require("./live-notes");
const { ensurePresence } = require("./world-link");

function residentById(id) {
  return catalog.residents.find(item => item.id === id) || null;
}

function defaultResident() {
  return residentById("aria") || catalog.residents[0];
}

function profileFor(db, userId) {
  return queryAll(db, "SELECT ai_name, avatar_key, preferences FROM personal_ai_profiles WHERE user_id = ?", [userId])[0] || null;
}

function parsePrefs(profile) {
  try {
    return JSON.parse((profile && profile.preferences) || "{}");
  } catch {
    return {};
  }
}

function publicBinding(row, resident, presence) {
  return {
    residentId: row.resident_id,
    residentName: resident ? resident.name : row.resident_id,
    residentRole: resident ? resident.role : "",
    displayName: row.display_name,
    avatarKey: row.avatar_key,
    look: row.look,
    voice: row.voice,
    personality: row.personality,
    worldLife: presence
      ? {
          district: presence.district,
          era: presence.era,
          participating: Boolean(presence.participating)
        }
      : null,
    simulated: true,
    conscious: false,
    updatedAt: row.updated_at
  };
}

function ensureBinding(db, save, user, overrides = {}) {
  const existing = queryAll(db, "SELECT * FROM world_personal_ai_bindings WHERE user_id = ?", [user.id])[0];
  const profile = profileFor(db, user.id);
  const prefs = parsePrefs(profile);
  const requested = typeof overrides.residentId === "string" ? residentById(overrides.residentId) : null;
  const resident = requested || (existing && residentById(existing.resident_id)) || defaultResident();
  const displayName = String(overrides.displayName || (profile && profile.ai_name) || (existing && existing.display_name) || resident.name).slice(0, 40);
  const avatarKey = String(overrides.avatarKey || overrides.look || (profile && profile.avatar_key) || (existing && existing.avatar_key) || resident.id).slice(0, 80);
  const look = String(overrides.look || avatarKey).slice(0, 80);
  const voice = String(overrides.voice || prefs.voice || (existing && existing.voice) || "default").slice(0, 40);
  const personality = String(overrides.personality || prefs.personality || (existing && existing.personality) || resident.role).slice(0, 240);

  if (!existing) {
    db.run(
      `INSERT INTO world_personal_ai_bindings
        (user_id, resident_id, display_name, avatar_key, look, voice, personality)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [user.id, resident.id, displayName, avatarKey, look, voice, personality]
    );
    save();
    if (userOptedIn(db, user.id)) {
      postLiveNote(db, save, {
        resident,
        kind: "presence",
        body: resident.name + " is available as a bound Personal AI resident. Public notes stay free of user identity.",
        userId: user.id,
        requireOptIn: true
      });
    }
  } else if (Object.keys(overrides).length) {
    db.run(
      `UPDATE world_personal_ai_bindings
       SET resident_id = ?, display_name = ?, avatar_key = ?, look = ?, voice = ?, personality = ?, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = ?`,
      [resident.id, displayName, avatarKey, look, voice, personality, user.id]
    );
    save();
  }

  const row = queryAll(db, "SELECT * FROM world_personal_ai_bindings WHERE user_id = ?", [user.id])[0];
  const presence = ensurePresence(db, save, user, displayName);
  return { created: !existing, binding: publicBinding(row, residentById(row.resident_id), presence) };
}

function registerPersonalAiAssignRoutes(app, { db, save, authenticate }) {
  app.get("/api/world/assign-personal-ai", authenticate, (req, res) => {
    const result = ensureBinding(db, save, req.user);
    res.json({
      success: true,
      created: result.created,
      binding: result.binding
    });
  });

  app.post("/api/world/assign-personal-ai", authenticate, (req, res) => {
    if (req.body && req.body.residentId && !residentById(req.body.residentId)) {
      return res.status(400).json({ success: false, error: "Unknown AI World resident." });
    }
    const result = ensureBinding(db, save, req.user, {
      residentId: req.body && req.body.residentId,
      displayName: req.body && req.body.displayName,
      avatarKey: req.body && req.body.avatarKey,
      look: req.body && req.body.look,
      voice: req.body && req.body.voice,
      personality: req.body && req.body.personality
    });
    res.json({
      success: true,
      created: result.created,
      binding: result.binding
    });
  });
}

module.exports = { registerPersonalAiAssignRoutes, ensureBinding };
