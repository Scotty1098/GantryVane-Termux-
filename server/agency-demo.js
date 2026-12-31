"use strict";

const crypto = require("node:crypto");
const { hashPassword, verifyPassword, createSessionToken, hashSessionToken } = require("./security");

const ALLOWED_ROLES = new Set(["agency-admin", "agency-counsel", "agency-analyst", "agency-trainer", "agency-reviewer"]);
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

function parseDemoUsers(raw) {
  if (!raw) return [];
  let parsed;
  try { parsed = JSON.parse(raw); } catch { throw new Error("AGENCY_DEMO_USERS_JSON must be valid JSON"); }
  if (!Array.isArray(parsed)) throw new Error("AGENCY_DEMO_USERS_JSON must be an array");
  const seen = new Set();
  return parsed.map((entry) => {
    const email = typeof entry.email === "string" ? entry.email.trim().toLowerCase() : "";
    const password = entry.password;
    const role = entry.role;
    const tenantId = typeof entry.tenantId === "string" ? entry.tenantId.trim() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) throw new Error("Every demo user needs a valid email");
    if (seen.has(email)) throw new Error("Demo user emails must be unique");
    if (typeof password !== "string" || password.length < 12 || password.length > 128) throw new Error("Demo passwords must be 12-128 characters");
    if (!ALLOWED_ROLES.has(role)) throw new Error("Unsupported agency demo role");
    if (!/^[a-z0-9][a-z0-9_-]{2,63}$/i.test(tenantId)) throw new Error("Every demo user needs a valid agency tenantId");
    seen.add(email);
    return { email, password, role, tenantId };
  });
}

function createAgencyDemoService(options = {}) {
  const users = new Map();
  const sessions = new Map();
  const now = options.now || (() => Date.now());
  const ttlMs = options.ttlMs || SESSION_TTL_MS;
  const source = options.users || parseDemoUsers(options.usersJson ?? process.env.AGENCY_DEMO_USERS_JSON);

  async function initialize() {
    for (const item of source) {
      if (users.has(item.email)) throw new Error("Demo user emails must be unique");
      users.set(item.email, {
        email: item.email,
        passwordHash: await hashPassword(item.password),
        role: item.role,
        tenantId: item.tenantId
      });
    }
  }

  function authenticate(req, res, next) {
    const header = typeof req.headers.authorization === "string" ? req.headers.authorization : "";
    const match = /^Bearer ([a-f0-9]{64})$/i.exec(header);
    const key = match ? hashSessionToken(match[1]) : "";
    const session = key ? sessions.get(key) : null;
    if (!session || session.expiresAt <= now()) {
      if (key) sessions.delete(key);
      return res.status(401).json({ success: false, error: "Agency demo sign-in required" });
    }
    const user = users.get(session.email);
    if (!user || user.tenantId !== session.tenantId) return res.status(401).json({ success: false, error: "Agency demo session is invalid" });
    req.agencyDemoUser = Object.freeze({ email: user.email, role: user.role, tenantId: user.tenantId });
    req.agencyDemoTokenHash = key;
    next();
  }

  async function login(emailInput, password) {
    const email = typeof emailInput === "string" ? emailInput.trim().toLowerCase() : "";
    const user = users.get(email);
    if (!user || !(await verifyPassword(password, user.passwordHash))) return null;
    const token = createSessionToken();
    const expiresAt = now() + ttlMs;
    sessions.set(hashSessionToken(token), { email, tenantId: user.tenantId, expiresAt });
    return { token, expiresAt: new Date(expiresAt).toISOString(), user: { email, role: user.role, tenantId: user.tenantId } };
  }

  function logout(tokenHash) { return sessions.delete(tokenHash); }

  return { initialize, authenticate, login, logout, get userCount() { return users.size; } };
}

function registerAgencyDemoRoutes(app, options = {}) {
  const express = require("express");
  const { rateLimit } = require("express-rate-limit");
  let service = options.service;
  let configurationError = null;
  if (!service) {
    try { service = createAgencyDemoService(); }
    catch (error) {
      configurationError = error;
      service = createAgencyDemoService({ users: [] });
    }
  }
  const router = express.Router();
  const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: "draft-8", legacyHeaders: false });
  const ready = service.initialize().catch((error) => { configurationError = error; });

  router.post("/login", limiter, async (req, res) => {
    try {
      await ready;
      if (configurationError) return res.status(503).json({ success: false, error: "Agency demo sign-in is not configured" });
      const result = await service.login(req.body?.email, req.body?.password);
      if (!result) return res.status(401).json({ success: false, error: "Invalid email or password" });
      res.json({ success: true, ...result });
    } catch {
      res.status(503).json({ success: false, error: "Agency demo sign-in is not configured" });
    }
  });

  router.get("/me", service.authenticate, (req, res) => {
    res.json({ success: true, user: req.agencyDemoUser, demo: true, restrictedDataEnabled: false });
  });

  router.post("/logout", service.authenticate, (req, res) => {
    service.logout(req.agencyDemoTokenHash);
    res.json({ success: true });
  });

  router.get("/workspace", service.authenticate, (req, res) => {
    res.json({
      success: true,
      demo: true,
      user: req.agencyDemoUser,
      modules: ["Technology connectors", "Legal research and drafting", "Case and evidence organization", "Training academy", "Careers and recruitment", "Compliance and audit"],
      sampleRecordsOnly: true,
      restrictedDataEnabled: false
    });
  });

  app.use("/api/agency-demo", express.json({ limit: "16kb" }), router);
  return service;
}

module.exports = { ALLOWED_ROLES, SESSION_TTL_MS, parseDemoUsers, createAgencyDemoService, registerAgencyDemoRoutes };
