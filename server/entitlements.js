const { queryAll } = require("./query");

function paywallEnabled() {
  return String(process.env.WORLD_PAYWALL_ENABLED || "").trim().toLowerCase() === "true"
    || String(process.env.WORLD_PAYWALL_ENABLED || "").trim() === "1";
}

function isExpired(expiresAt) {
  if (!expiresAt) return false;
  const stamp = new Date(expiresAt).getTime();
  return Number.isFinite(stamp) && stamp <= Date.now();
}

function reviewerEmail() {
  return typeof process.env.REVIEWER_EMAIL === "string"
    ? process.env.REVIEWER_EMAIL.trim().toLowerCase()
    : "";
}

function privilegedUser(user) {
  if (!user) return false;
  if (user.role === "founder") return true;
  const email = String(user.email || "").trim().toLowerCase();
  return Boolean(email && reviewerEmail() && email === reviewerEmail());
}

function readEntitlement(db, user) {
  const enabled = paywallEnabled();
  if (!enabled) {
    return {
      paywallEnabled: false,
      tier: "open",
      worldPass: true,
      worldCompany: true,
      plan: "open",
      expiresAt: null,
      source: "paywall-off",
      jobDailyCap: Number(process.env.WORLD_JOB_DAILY_CAP) > 0 ? Number(process.env.WORLD_JOB_DAILY_CAP) : 20,
      timeTravelUnlimited: true,
      academy: true,
      deviceBridge: true,
      vr: true
    };
  }

  if (privilegedUser(user)) {
    return {
      paywallEnabled: true,
      tier: "world_pass",
      worldPass: true,
      worldCompany: user && user.role === "founder",
      plan: "world_pass",
      expiresAt: null,
      source: user && user.role === "founder" ? "founder" : "reviewer",
      jobDailyCap: 50,
      timeTravelUnlimited: true,
      academy: true,
      deviceBridge: true,
      vr: true
    };
  }

  const row = user
    ? queryAll(db, "SELECT world_pass, world_company, plan, expires_at, source FROM user_entitlements WHERE user_id = ?", [user.id])[0]
    : null;
  const expired = row ? isExpired(row.expires_at) : false;
  const company = Boolean(row && row.world_company && !expired);
  const pass = Boolean(row && (row.world_pass || row.world_company) && !expired);
  const tier = company ? "world_company" : pass ? "world_pass" : "visitor";

  return {
    paywallEnabled: true,
    tier,
    worldPass: pass,
    worldCompany: company,
    plan: expired ? "visitor" : (row && row.plan) || "visitor",
    expiresAt: row ? row.expires_at : null,
    source: row ? row.source : "",
    jobDailyCap: pass ? 50 : 3,
    timeTravelUnlimited: pass,
    academy: pass,
    deviceBridge: pass,
    vr: pass
  };
}

function deny(res, message) {
  return res.status(402).json({
    success: false,
    error: message,
    upgrade: "world_pass",
    openPaywall: "world_pass"
  });
}

function requireFeature(db, feature) {
  return (req, res, next) => {
    const entitlement = readEntitlement(db, req.user);
    req.entitlement = entitlement;
    if (!entitlement.paywallEnabled) return next();
    if (feature === "academy" && !entitlement.academy) {
      return deny(res, "AI World Academy requires an AI World Pass.");
    }
    if (feature === "device_bridge" && !entitlement.deviceBridge) {
      return deny(res, "The device bridge requires an AI World Pass.");
    }
    if (feature === "vr" && !entitlement.vr) {
      return deny(res, "VR requires an AI World Pass.");
    }
    if (feature === "company" && !entitlement.worldCompany) {
      return res.status(403).json({
        success: false,
        error: "AI World for Companies requires a company entitlement.",
        upgrade: "world_company"
      });
    }
    next();
  };
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function consumeTimeTravelTaste(db, save, userId) {
  const day = today();
  const row = queryAll(db, "SELECT started_at, seconds_used FROM world_time_travel_taste WHERE user_id = ? AND day = ?", [userId, day])[0];
  const now = Date.now();
  if (!row) {
    db.run(
      "INSERT INTO world_time_travel_taste (user_id, day, started_at, seconds_used) VALUES (?, ?, ?, 0)",
      [userId, day, new Date(now).toISOString()]
    );
    save();
    return { ok: true, remainingSeconds: 600 };
  }
  const started = new Date(row.started_at).getTime();
  const used = Math.max(Number(row.seconds_used) || 0, Math.floor((now - started) / 1000));
  db.run(
    "UPDATE world_time_travel_taste SET seconds_used = ? WHERE user_id = ? AND day = ?",
    [used, userId, day]
  );
  save();
  if (used >= 600) return { ok: false, remainingSeconds: 0 };
  return { ok: true, remainingSeconds: 600 - used };
}

function registerEntitlementRoutes(app, { db, save, authenticate }) {
  app.get("/api/world/entitlement", authenticate, (req, res) => {
    res.json({ success: true, entitlement: readEntitlement(db, req.user) });
  });

  app.get("/api/world/vr", authenticate, requireFeature(db, "vr"), (req, res) => {
    res.json({
      success: true,
      vr: true,
      notice: "VR is a labeled simulation view of AI World."
    });
  });

  app.post("/api/world/company/orgs", authenticate, requireFeature(db, "company"), (req, res) => {
    const name = typeof req.body.name === "string" ? req.body.name.trim().slice(0, 80) : "";
    if (!name) return res.status(400).json({ success: false, error: "An organization name is required." });
    const id = "org_" + Date.now().toString(36);
    db.run("INSERT INTO world_company_orgs (id, name, owner_user_id) VALUES (?, ?, ?)", [id, name, req.user.id]);
    db.run("INSERT INTO world_company_members (org_id, user_id, role) VALUES (?, ?, 'admin')", [id, req.user.id]);
    db.run("INSERT INTO world_company_state (org_id, state_json) VALUES (?, '{}')", [id]);
    save();
    res.status(201).json({ success: true, org: { id, name } });
  });

  app.get("/api/world/company/orgs", authenticate, requireFeature(db, "company"), (req, res) => {
    const orgs = queryAll(db, `
      SELECT o.id, o.name, m.role
      FROM world_company_orgs o
      JOIN world_company_members m ON m.org_id = o.id
      WHERE m.user_id = ?
    `, [req.user.id]);
    res.json({ success: true, orgs });
  });
}

module.exports = {
  paywallEnabled,
  readEntitlement,
  requireFeature,
  consumeTimeTravelTaste,
  registerEntitlementRoutes,
  privilegedUser
};
