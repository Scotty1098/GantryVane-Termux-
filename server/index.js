const crypto = require("crypto");
const { ensureEmployeeSchema } = require("./employee-schema");
const {
  ensureAccessCardSchema,
  createAccessCard
} = require("./access-card-schema");
const express = require("express");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const {
  openDatabase
} = require("./database");

const {
  hashPassword,
  verifyPassword,
  createSessionToken,
  hashSessionToken
} = require("./security");
const { registerAgencyDemoRoutes } = require("./agency-demo");
const { ensurePersonalAISchema } = require("./personal-ai-schema");
const { ensureInvitationSchema } = require("./invitation-schema");
const { ensureMessagingSchema } = require("./messaging-schema");
const { ensurePhoneSchema } = require("./phone-schema");
const { ensurePhoneContactsSchema } = require("./phone-contacts-schema");
const { ensureSubscriptionSchema } = require("./subscription-schema");
const { ensureOrganizationApprovalSchema } = require("./organization-approval-schema");
const { ensureAgencyAccessSchema } = require("./agency-access-schema");
const { ensurePersonalDataSchema } = require("./personal-data-schema");
const { registerPhoneRoutes } = require("./phone");
const { registerPhoneContactsRoutes } = require("./phone-contacts");
const { registerPersonalAIRoutes } = require("./personal-ai");
const { registerLocalBotRoutes } = require("./local-bot");
const { registerPersonalDataRoutes } = require("./personal-data");
const { registerPaymentRoutes } = require("./payments");
const { registerAnnouncementRoutes, seedFounderAnnouncements } = require("./announcements");
const { registerMessagingRoutes } = require("./messaging");
const { registerPersonalInvitationRoutes } = require("./personal-invitations");
const { registerAgencyAccessRoutes } = require("./agency-access");
const { registerAgencyInvitationRoutes } = require("./agency-invitations");
const { registerAccountRoutes } = require("./account");
const { registerLegalPages } = require("./legal-pages");
const { optionalEnvStatus, logOptionalEnv } = require("./env");
const {
  ensureFounderSchema,
  issueEmailVerification,
  publicUser,
  promoteFoundersOnBoot,
  promoteUserIfFounder,
  verifyEmailCode,
  approveFounderEmail
} = require("./founder");
const { ensureWorldSchema } = require("./world-schema");
const { ensureWorldKnowledgeSchema } = require("./world-knowledge-schema");
const { registerWorldApi } = require("./world-api");
const { registerWorldKnowledge } = require("./world-knowledge");
const { attachWorldPresence } = require("./world-presence");
const { ensureAgentBridgeSchema } = require("./agent-bridge-schema");
const { createSqlAgentMessageStore } = require("./agent-message-store");
const { createAriaServerRuntime } = require("./aria-server-runtime");
const {
  ensureAriaConnectorTokenSchema,
  createAriaConnectorTokenService,
  ALLOWED_SCOPES
} = require("./aria-connector-tokens");
const { registerAriaMcpRoute } = require("./aria-mcp-transport");

const DEFAULT_AI_WORLD_URL = "/world/";

function getAIWorldUrl() {
  const value = typeof process.env.AI_WORLD_URL === "string"
    ? process.env.AI_WORLD_URL.trim()
    : "";
  return value || DEFAULT_AI_WORLD_URL;
}

async function startServer(options = {}) {
  const app = express();
  const { db, save, storage } = await openDatabase();
  ensureEmployeeSchema(db, save);
  ensureAccessCardSchema(db, save);
  ensurePersonalAISchema(db, save);
  ensurePersonalDataSchema(db, save);
  ensureWorldSchema(db, save);
  ensureWorldKnowledgeSchema(db, save);
  ensureInvitationSchema(db, save);
  ensureMessagingSchema(db, save);
  ensurePhoneSchema(db, save);
  ensurePhoneContactsSchema(db, save);
  ensureSubscriptionSchema(db, save);
  ensureOrganizationApprovalSchema(db, save);
  ensureAgencyAccessSchema(db, save);
  ensureFounderSchema(db, save);
  ensureAgentBridgeSchema(db, save);
  ensureAriaConnectorTokenSchema(db, save);

  const agentMessageStore = createSqlAgentMessageStore({ db, save });
  const ariaServerRuntime = createAriaServerRuntime({
    messageStore: agentMessageStore,
    env: options.ariaEnv || process.env,
    agentDirectory: options.ariaAgentDirectory || [],
    registerTool: options.registerAriaTool || (() => {}),
    authorizeSend: options.authorizeAriaSend || null,
    authorizeCapability: options.authorizeAriaCapability || null,
    audit: options.auditAriaEvent || null,
    runAgentTurn: options.runAriaAgentTurn || null,
    providerClient: options.ariaProviderClient || null,
    providerModel: options.ariaProviderModel || null,
    providerClients: options.ariaProviderClients || {},
    githubBridge: options.ariaGitHubBridge || null,
    isWriteApproved: options.isAriaWriteApproved || null,
    onEvent: options.onAriaEvent || (() => {})
  });

  if (process.env.RENDER || process.env.NODE_ENV === "production" || process.env.TRUST_PROXY === "1") {
    app.set("trust proxy", 1);
  }

  app.disable("x-powered-by");
  app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        "worker-src": ["'self'", "blob:"],
        "script-src": ["'self'", "'wasm-unsafe-eval'"],
        "connect-src": ["'self'", "ws:", "wss:", "http:", "https:"],
        "img-src": ["'self'", "data:", "blob:", "http:", "https:"]
      }
    }
  }));
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    const allowed = new Set([
      process.env.PUBLIC_BASE_URL,
      "https://gantryvane-termux.onrender.com",
      "https://localhost",
      "capacitor://localhost",
      "http://localhost",
      "http://localhost:5173"
    ].filter(Boolean));

    if (origin && allowed.has(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
      res.setHeader("Access-Control-Allow-Methods", "GET,POST,DELETE,OPTIONS");
    }

    if (req.method === "OPTIONS") {
      return res.status(204).end();
    }

    next();
  });
  app.use(express.json({
    limit: "2mb",
    verify: (req, res, buf) => {
      req.rawBody = Buffer.from(buf);
    }
  }));
  app.use(express.urlencoded({ extended: false }));
  registerAgencyDemoRoutes(app);

  app.use("/api/", rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: true,
    legacyHeaders: false,
    skip: req => req.path === "/health" || req.originalUrl === "/api/health" || req.path === "/ping" || req.originalUrl === "/api/ping"
  }));

  const pingLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false
  });

  function queryOne(sql, params = []) {
    const statement = db.prepare(sql);
    try {
      statement.bind(params);
      return statement.step()
        ? statement.getAsObject()
        : null;
    } finally {
      statement.free();
    }
  }

  function queryAll(sql, params = []) {
    const statement = db.prepare(sql);
    const rows = [];
    try {
      statement.bind(params);
      while (statement.step()) rows.push(statement.getAsObject());
      return rows;
    } finally {
      statement.free();
    }
  }

  const ariaConnectorTokens = createAriaConnectorTokenService({ db, save, queryOne, queryAll });

  function connectorAuthenticate(req, res, next) {
    const header = req.headers.authorization || "";
    const match = header.match(/^Bearer (gpa_[A-Za-z0-9_-]{43})$/);
    const credential = match ? ariaConnectorTokens.authenticate(match[1]) : null;
    if (!credential) {
      return res.status(401).json({ success: false, error: "Connector token invalid, revoked, or expired" });
    }
    req.connector = credential;
    next();
  }

  function requireConnectorScope(scope) {
    return (req, res, next) => {
      if (!req.connector || !req.connector.scopes.includes(scope)) {
        return res.status(403).json({ success: false, error: "Connector token scope required" });
      }
      next();
    };
  }

  const ariaMcpLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 60,
    standardHeaders: true,
    legacyHeaders: false
  });
  registerAriaMcpRoute(app, {
    authenticateToken: ariaConnectorTokens.authenticate,
    ariaRuntime: ariaServerRuntime,
    limiter: ariaMcpLimiter,
    allowedOrigins: (process.env.MCP_ALLOWED_ORIGINS || '').split(',').map(value => value.trim()).filter(Boolean)
  });

  function createLoginSession(userId) {
    const token = createSessionToken();
    const tokenHash = hashSessionToken(token);
    const expires = new Date(
      Date.now() + 12 * 60 * 60 * 1000
    ).toISOString();

    db.run(
      "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
      [tokenHash, userId, expires]
    );

    save();

    return { token, expires };
  }

  function authenticate(req, res, next) {
    const header = req.headers.authorization || "";
    const match = header.match(/^Bearer ([a-f0-9]{64})$/i);

    if (!match) {
      return res.status(401).json({
        success: false,
        error: "Authentication required"
      });
    }

    const tokenHash = hashSessionToken(match[1]);

    const session = queryOne(`
      SELECT users.id, users.email, users.role,
             users.workspace, users.department, users.status
      FROM sessions
      JOIN users ON users.id = sessions.user_id
      WHERE sessions.token_hash = ?
        AND sessions.expires_at > ?
    `, [tokenHash, new Date().toISOString()]);

    if (!session || session.status !== "active") {
      return res.status(401).json({
        success: false,
        error: "Session invalid or expired"
      });
    }

    req.user = session;
    req.tokenHash = tokenHash;
    next();
  }

  app.post("/api/aria/connector-tokens", authenticate, authLimiter, (req, res) => {
    try {
      const label = typeof req.body.label === "string" ? req.body.label : "ChatGPT bridge";
      const scopes = Array.isArray(req.body.scopes) ? req.body.scopes : [...ALLOWED_SCOPES];
      const ttlDays = req.body.ttlDays === undefined ? 30 : Number(req.body.ttlDays);
      const issued = ariaConnectorTokens.issue({ userId: req.user.id, label, scopes, ttlDays });
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("Pragma", "no-cache");
      return res.status(201).json({ success: true, ...issued, warning: "Copy this token now. It cannot be retrieved again." });
    } catch (error) {
      return res.status(400).json({ success: false, error: error.message || "Could not create connector token" });
    }
  });

  app.get("/api/aria/connector-tokens", authenticate, (req, res) => {
    return res.json({ success: true, tokens: ariaConnectorTokens.list({ userId: req.user.id }) });
  });

  app.delete("/api/aria/connector-tokens/:id", authenticate, authLimiter, (req, res) => {
    const revoked = ariaConnectorTokens.revoke({ userId: req.user.id, id: req.params.id });
    return revoked
      ? res.json({ success: true, revoked: true })
      : res.status(404).json({ success: false, error: "Active connector token not found" });
  });

  app.post("/api/aria/connector/tasks", connectorAuthenticate, requireConnectorScope("aria:tasks:submit"), async (req, res) => {
    try {
      const body = typeof req.body.body === "string" ? req.body.body : "";
      const subject = typeof req.body.subject === "string" ? req.body.subject : "ChatGPT handoff";
      const result = await ariaServerRuntime.submitUserTask({ userId: req.connector.userId, body, subject });
      if (!result.ok) return res.status(403).json({ success: false, error: "Aria task submission was not authorized" });
      return res.status(202).json({ success: true, status: "queued", correlationId: result.correlationId });
    } catch (error) {
      return res.status(400).json({
        success: false,
        error: error && error.message === "task body must be a non-empty string up to 50000 characters"
          ? error.message : "Could not queue Aria task"
      });
    }
  });

  app.get("/api/aria/connector/tasks/:correlationId", connectorAuthenticate, requireConnectorScope("aria:tasks:read"), (req, res) => {
    const correlationId = req.params.correlationId;
    if (!/^task-[a-f0-9-]{36}$/.test(correlationId)) {
      return res.status(400).json({ success: false, error: "Invalid task correlation ID" });
    }
    const results = ariaServerRuntime.readUserResults({
      userId: req.connector.userId,
      correlationId,
      limit: 20
    });
    return res.json({ success: true, correlationId, results });
  });

  app.post("/api/aria/tasks", authenticate, authLimiter, async (req, res) => {
    try {
      const body = typeof req.body.body === "string" ? req.body.body : "";
      const subject = typeof req.body.subject === "string" ? req.body.subject : "Personal AI task";
      const result = await ariaServerRuntime.submitUserTask({
        userId: req.user.id,
        body,
        subject
      });
      if (!result.ok) {
        return res.status(403).json({ success: false, error: "Aria task submission was not authorized" });
      }
      return res.status(202).json({
        success: true,
        status: "queued",
        correlationId: result.correlationId,
        messageId: result.messageId
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        error: error && error.message === "task body must be a non-empty string up to 50000 characters"
          ? error.message
          : "Could not queue Aria task"
      });
    }
  });

  app.get("/api/aria/tasks/:correlationId", authenticate, (req, res) => {
    try {
      const correlationId = req.params.correlationId;
      if (!/^task-[a-f0-9-]{36}$/.test(correlationId)) {
        return res.status(400).json({ success: false, error: "Invalid task correlation ID" });
      }
      const results = ariaServerRuntime.readUserResults({
        userId: req.user.id,
        correlationId,
        limit: 20
      });
      return res.json({ success: true, correlationId, results });
    } catch {
      return res.status(400).json({ success: false, error: "Could not read Aria task results" });
    }
  });

  registerPersonalAIRoutes(app, {
    db,
    save,
    queryOne,
    authenticate,
    rateLimit
  });

  registerLocalBotRoutes(app, authenticate);

  registerMessagingRoutes(app, {
  db,
  save,
  queryOne,
  authenticate,
  rateLimit
});

  registerPhoneRoutes(app, { db, save, queryOne, authenticate });
  registerPhoneContactsRoutes(app, { db, save, authenticate });

  registerPersonalInvitationRoutes(app, {
    db,
    save,
    queryOne,
    authenticate,
    rateLimit,
    hashPassword,
    createAccessCard,
    createLoginSession
  });

  registerAgencyAccessRoutes(app, { db, save, queryOne, authenticate, rateLimit });
  registerAgencyInvitationRoutes(app, { db, save, queryOne, authenticate, rateLimit });

  registerAnnouncementRoutes(app, {
    db,
    save,
    queryOne,
    authenticate
  });

  registerPersonalDataRoutes(app, {
    db,
    save,
    queryOne,
    authenticate
  });

  registerPaymentRoutes(app);

  registerAccountRoutes(app, {
    db,
    save,
    queryOne,
    authenticate,
    verifyPassword,
    authLimiter
  });

  registerWorldApi(app, { db, save, queryOne, authenticate });
  registerWorldKnowledge(app, { db, save, queryOne, authenticate });

  const reviewerEmail = typeof process.env.REVIEWER_EMAIL === "string"
    ? process.env.REVIEWER_EMAIL.trim().toLowerCase()
    : "";
  const reviewerPassword = typeof process.env.REVIEWER_PASSWORD === "string"
    ? process.env.REVIEWER_PASSWORD
    : "";
  if (reviewerEmail && reviewerPassword) {
    try {
      let reviewer = queryOne("SELECT id FROM users WHERE email = ?", [reviewerEmail]);
      if (!reviewer) {
        const passwordHash = await hashPassword(reviewerPassword);
        db.run(
          "INSERT INTO users (email, password_hash, role, workspace, status) VALUES (?, ?, 'citizen', 'citizen', 'active')",
          [reviewerEmail, passwordHash]
        );
        reviewer = queryOne("SELECT id FROM users WHERE email = ?", [reviewerEmail]);
      }
      if (reviewer) createAccessCard(db, save, reviewer.id);
      save();
    } catch (error) {
      console.warn("Reviewer account could not be prepared:", error.message);
    }
  }

  try {
    promoteFoundersOnBoot(db, save);
  } catch (error) {
    console.warn("Founder account promotion could not be completed:", error.message);
  }

  try {
    seedFounderAnnouncements(db, save, queryOne);
  } catch (error) {
    console.warn("Founder announcement seed could not be completed:", error.message);
  }

  registerLegalPages(app);

  app.get("/api/ping", pingLimiter, (req, res) => {
    res.json({ ok: true });
  });

  app.get("/api/health", (req, res) => {
    const services = optionalEnvStatus();
    res.json({
      success: true,
      application: "GANTRY Personal AI",
      status: "operational",
      database: "connected",
      storage: storage || "ephemeral-sqlite",
      storageWarning: (storage || "ephemeral-sqlite") === "ephemeral-sqlite"
        ? "Storage is ephemeral sql.js. Set DATABASE_URL to hosted Postgres so accounts survive a Render restart."
        : null,
      free: true,
      services: {
        openai: services.openai,
        openaiModel: services.openaiModel,
        gemini: services.gemini,
        aiProvider: services.aiProvider,
        aiModel: services.aiModel,
        contactsEncryption: services.contactsEncryption,
        aria: {
          status: ariaServerRuntime.status().autonomy.status,
          health: ariaServerRuntime.status().autonomy.health || null,
          openai: ariaServerRuntime.status().openaiRuntime.status,
          model: ariaServerRuntime.status().openaiRuntime.model,
          registeredSpecialists: ariaServerRuntime.status().agentRoutes.length
        }
      }
    });
  });

  app.get("/api/config", (req, res) => {
    res.json({
      success: true,
      application: "GANTRY Personal AI",
      free: true,
      aiWorldUrl: "/world/#/world",
      aiWorldNote: "AI World and every studio tab are part of this free GANTRY Personal AI app."
    });
  });



  // Organization applications and founder-only review.
app.post("/api/company/applications", authLimiter, (req, res) => {
  try {
    const company = typeof req.body.company === "string" ? req.body.company.trim() : "";
    const representative = typeof req.body.representative === "string" ? req.body.representative.trim() : "";
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const position = typeof req.body.position === "string" ? req.body.position.trim() : "";
    const authorizationContact = typeof req.body.authorizationContact === "string"
      ? req.body.authorizationContact.trim() : "";

    if (!company || company.length > 150 ||
        !representative || representative.length > 150 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
        position.length > 100 || authorizationContact.length > 254) {
      return res.status(400).json({
        success: false,
        error: "Valid company, representative, email, and optional contact details are required"
      });
    }

    const duplicate = queryOne(
      "SELECT id FROM company_applications WHERE lower(company) = lower(?) AND lower(email) = lower(?) AND status = 'pending'",
      [company, email]
    );

    if (duplicate) {
      return res.status(409).json({
        success: false,
        error: "A pending application already exists for this company and email"
      });
    }

    const reference = crypto.randomBytes(12).toString("hex");

    db.run(
      "INSERT INTO company_applications (reference, company, representative, email, position, authorization_contact) VALUES (?, ?, ?, ?, ?, ?)",
      [reference, company, representative, email, position || null, authorizationContact || null]
    );
    save();

    res.status(201).json({
      success: true,
      reference,
      status: "pending",
      message: "Application submitted for founder review. Submission does not grant organization or employee access."
    });
  } catch (error) {
    console.error("Organization application error:", error.message);
    res.status(500).json({ success: false, error: "Could not submit organization application" });
  }
});

app.get("/api/founder/company-applications", authenticate, (req, res) => {
  if (req.user.role !== "founder") {
    return res.status(403).json({ success: false, error: "Founder authorization required" });
  }

  const result = db.exec(
    "SELECT id, reference, company, representative, email, position, authorization_contact, status, submitted_at FROM company_applications WHERE status = 'pending' ORDER BY submitted_at"
  );

  const applications = result.length
    ? result[0].values.map(row =>
        Object.fromEntries(result[0].columns.map((column, i) => [column, row[i]]))
      )
    : [];

  res.json({ success: true, applications });
});

app.post("/api/founder/company-applications/:id/decision", authenticate, (req, res) => {
  if (req.user.role !== "founder") {
    return res.status(403).json({ success: false, error: "Founder authorization required" });
  }

  const id = Number(req.params.id);
  const decision = req.body.decision;
  const notes = typeof req.body.notes === "string" ? req.body.notes.trim() : "";

  if (!Number.isSafeInteger(id) || id < 1 ||
      !["approved", "rejected"].includes(decision) || notes.length > 1000) {
    return res.status(400).json({ success: false, error: "Invalid application decision or notes" });
  }

  const application = queryOne(
    "SELECT id, company, status FROM company_applications WHERE id = ?",
    [id]
  );

  if (!application || application.status !== "pending") {
    return res.status(404).json({ success: false, error: "Pending application not found" });
  }

  try {
    db.run("BEGIN TRANSACTION");

    let organizationId = null;

    if (decision === "approved") {
      db.run(
        "INSERT INTO organizations (name, status, verified_at) VALUES (?, 'verified', ?)",
        [application.company, new Date().toISOString()]
      );
      organizationId = db.exec("SELECT last_insert_rowid()")[0].values[0][0];
    }

    db.run(
      "UPDATE company_applications SET status = ?, reviewed_by = ?, reviewed_at = ?, review_notes = ?, organization_id = ? WHERE id = ? AND status = 'pending'",
      [decision, req.user.id, new Date().toISOString(), notes || null, organizationId, id]
    );

    db.run(
      "INSERT INTO company_application_reviews (application_id, reviewer_user_id, decision, notes) VALUES (?, ?, ?, ?)",
      [id, req.user.id, decision, notes || null]
    );

    db.run(
      "INSERT INTO audit_log (user_id, action, details) VALUES (?, ?, ?)",
      [req.user.id, "organization_application_" + decision, "Application ID " + id + "; company: " + application.company]
    );

    db.run("COMMIT");
    save();

    res.json({
      success: true,
      applicationId: id,
      decision,
      organizationId,
      message: decision === "approved"
        ? "Organization approved. Manager assignment and employee enrollment remain separate."
        : "Organization application rejected."
    });
  } catch (error) {
    try { db.run("ROLLBACK"); } catch {}
    console.error("Organization decision error:", error.message);
    res.status(500).json({ success: false, error: "Could not record organization decision" });
  }
});

// Founder-only appointment of an existing organization manager.
app.post("/api/founder/organizations/manager", authenticate, (req, res) => {
  if (req.user.role !== "founder") {
    return res.status(403).json({
      success: false,
      error: "Founder authorization required"
    });
  }

  const organizationId = Number(req.body.organizationId);
  const email = typeof req.body.email === "string"
    ? req.body.email.trim().toLowerCase() : "";

  if (!Number.isSafeInteger(organizationId) || organizationId < 1 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return res.status(400).json({
      success: false,
      error: "A valid organization ID and account email are required"
    });
  }

  const organization = queryOne(
    "SELECT id, name FROM organizations WHERE id = ? AND status = 'verified'",
    [organizationId]
  );

  if (!organization) {
    return res.status(404).json({
      success: false,
      error: "Verified organization not found"
    });
  }

  const user = queryOne(
    "SELECT id, email, role, status FROM users WHERE lower(email) = lower(?)",
    [email]
  );

  if (!user || user.status !== "active" || user.role === "founder") {
    return res.status(404).json({
      success: false,
      error: "An eligible active user account was not found"
    });
  }

  const existing = queryOne(
    "SELECT id, organization_id, status FROM company_managers WHERE user_id = ?",
    [user.id]
  );

  if (existing) {
    return res.status(409).json({
      success: false,
      error: "This user already has a manager assignment. Review it before making changes."
    });
  }

  try {
    db.run("BEGIN TRANSACTION");

    db.run(
      "INSERT INTO company_managers (organization_id, user_id, status) VALUES (?, ?, 'active')",
      [organizationId, user.id]
    );

    db.run(
      "UPDATE users SET role = 'company_manager', workspace = 'company' WHERE id = ?",
      [user.id]
    );

    db.run(
      "INSERT INTO audit_log (user_id, action, details) VALUES (?, ?, ?)",
      [
        req.user.id,
        "organization_manager_appointed",
        "User ID " + user.id + " appointed to organization " +
          organization.name + " (ID " + organizationId + ")"
      ]
    );

    db.run("COMMIT");
    save();

    res.status(201).json({
      success: true,
      organizationId,
      managerUserId: user.id,
      managerEmail: user.email,
      message: "Manager appointed. Employee enrollment remains a separate step. GANTRY Personal AI is free."
    });
  } catch (error) {
    try { db.run("ROLLBACK"); } catch {}
    console.error("Manager appointment error:", error.message);
    res.status(500).json({
      success: false,
      error: "Could not appoint organization manager"
    });
  }
});

// A signed-in user can view only their own access card.
  app.get("/api/access-card/me", authenticate, (req, res) => {
    const card = queryOne(
      `SELECT card_number, access_level, status, issued_at
       FROM access_cards WHERE user_id = ?`,
      [req.user.id]
    );

    const ai = queryOne(
      `SELECT ai_name, avatar_key, preferences
       FROM personal_ai_profiles WHERE user_id = ?`,
      [req.user.id]
    );

    if (!card || !ai) {
      return res.status(404).json({
        success: false,
        error: "Access card or Personal AI profile not found"
      });
    }

    res.json({
      success: true,
      card,
      personalAI: ai
    });
  });

  // Authorized scanner accounts can verify all five card levels.
  app.post("/api/access-card/verify", authLimiter, authenticate, (req, res) => {
    if (req.user.role !== "access_scanner") {
      return res.status(403).json({ success: false, accessGranted: false, error: "Authorized scanner account required" });
    }
    const credential = typeof req.body.credential === "string" ? req.body.credential.trim() : "";
    if (!/^[a-f0-9]{48}$/i.test(credential)) {
      return res.status(400).json({ success: false, accessGranted: false, error: "Invalid card credential" });
    }
    const suppliedHash = crypto.createHash("sha256").update(credential).digest("hex");
    const card = queryOne("SELECT card_number, access_level, status FROM access_cards WHERE credential_hash = ?", [suppliedHash]);
    if (!card) {
      return res.status(403).json({ success: true, accessGranted: false, error: "Card not recognized" });
    }
    if (card.status !== "active") {
      return res.status(403).json({ success: true, accessGranted: false, cardNumber: card.card_number, accessLevel: card.access_level, cardStatus: card.status, error: "Card is not active" });
    }
    res.json({ success: true, accessGranted: true, cardNumber: card.card_number, accessLevel: card.access_level, cardStatus: card.status });
  });

  // Public citizen registration only.
  app.post("/api/auth/register", authLimiter, async (req, res) => {
    try {
      const email = typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";

      const password = req.body.password;

      if (
        email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      ) {
        return res.status(400).json({
          success: false,
          error: "A valid email address is required"
        });
      }

      const passwordHash = await hashPassword(password);

      if (queryOne(
        "SELECT id FROM users WHERE email = ?",
        [email]
      )) {
        return res.status(409).json({
          success: false,
          error: "Account could not be created with these details"
        });
      }

      db.run(`
        INSERT INTO users
          (email, password_hash, role, workspace, status)
        VALUES (?, ?, 'citizen', 'citizen', 'active')
      `, [email, passwordHash]);

      const created = queryOne(
        "SELECT id, email, role, workspace, status, email_verified FROM users WHERE email = ?",
        [email]
      );
      const verificationCode = issueEmailVerification(db, save, created);
      const user = promoteUserIfFounder(db, save, created);

      const issuedCard = createAccessCard(db, save, user.id);
      const session = createLoginSession(user.id);

      res.status(201).json({
        success: true,
        accessCard: issuedCard ? { cardNumber: issuedCard.cardNumber, credential: issuedCard.credential } : null,
        user: publicUser(user, verificationCode),
        token: session.token,
        expires: session.expires
      });
    } catch (error) {
      if (error.message.includes("Password must")) {
        return res.status(400).json({
          success: false,
          error: error.message
        });
      }

      console.error("Registration error:", error.message);

      res.status(500).json({
        success: false,
        error: "Registration failed"
      });
    }
  });

  // Login.
  app.post("/api/auth/login", authLimiter, async (req, res) => {
    try {
      const email = typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";

      const password = req.body.password;

      const user = queryOne(
        "SELECT id, email, password_hash, role, workspace, status, email_verified FROM users WHERE email = ?",
        [email]
      );

      if (
        !user ||
        !(await verifyPassword(password, user.password_hash))
      ) {
        return res.status(401).json({
          success: false,
          error: "Invalid email or password"
        });
      }

      if (user.status !== "active") {
        return res.status(403).json({
          success: false,
          error: "Account is not active"
        });
      }

      const verificationCode = issueEmailVerification(db, save, user);
      const promoted = promoteUserIfFounder(db, save, user);
      const session = createLoginSession(promoted.id);

      res.json({
        success: true,
        user: publicUser(promoted, verificationCode),
        token: session.token,
        expires: session.expires
      });
    } catch (error) {
      console.error("Login error:", error.message);
      res.status(500).json({
        success: false,
        error: "Login failed"
      });
    }
  });

  app.post("/api/auth/verify-email", authLimiter, async (req, res) => {
    try {
      const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
      const password = req.body.password;
      const code = typeof req.body.code === "string" ? req.body.code.trim() : "";
      const user = queryOne(
        "SELECT id, email, password_hash, role, workspace, status, email_verified FROM users WHERE email = ?",
        [email]
      );
      if (!user || !(await verifyPassword(password, user.password_hash))) {
        return res.status(401).json({ success: false, error: "Invalid email or password" });
      }
      const verified = verifyEmailCode(db, save, user, code);
      if (!verified.ok) {
        return res.status(400).json({ success: false, error: verified.error });
      }
      res.json({ success: true, user: publicUser(verified.user) });
    } catch (error) {
      console.error("Email verification error:", error.message);
      res.status(500).json({ success: false, error: "Email verification failed" });
    }
  });

  app.post("/api/founder/approve-founder", authenticate, (req, res) => {
    if (req.user.role !== "founder") {
      return res.status(403).json({ success: false, error: "Founder authorization required." });
    }
    const approved = approveFounderEmail(db, save, req.body && req.body.email);
    if (!approved.ok) {
      return res.status(400).json({ success: false, error: approved.error });
    }
    res.json({ success: true, user: publicUser(approved.user) });
  });

  // Verify current session.
  app.get("/api/auth/me", authenticate, (req, res) => {
    res.json({
      success: true,
      user: req.user
    });
  });

  // Logout and revoke current session.
  app.post("/api/auth/logout", authenticate, (req, res) => {
    db.run(
      "DELETE FROM sessions WHERE token_hash = ?",
      [req.tokenHash]
    );

    save();

    res.json({
      success: true,
      message: "Session revoked"
    });
  });


  // Employee invitation management.
  app.post("/api/company/employees/invitations", authenticate, (req, res) => {
    try {
      if (req.user.role !== "company_manager") {
        return res.status(403).json({ success: false, error: "Company manager access required" });
      }

      const email = typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase() : "";
      const department = typeof req.body.department === "string"
        ? req.body.department.trim() : "";
      const position = typeof req.body.position === "string"
        ? req.body.position.trim() : "";

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
          email.length > 254 || !department || department.length > 100 ||
          position.length > 100) {
        return res.status(400).json({ success: false, error: "Valid email and department are required" });
      }

      const manager = queryOne(
        "SELECT organization_id FROM company_managers WHERE user_id = ? AND status = 'active'",
        [req.user.id]
      );

      if (!manager) {
        return res.status(403).json({ success: false, error: "Manager organization access not found" });
      }

      const org = queryOne(
        "SELECT id FROM organizations WHERE id = ? AND status = 'verified'",
        [manager.organization_id]
      );

      if (!org) {
        return res.status(403).json({ success: false, error: "Organization is not verified" });
      }

      const supervisor = queryOne(
        "SELECT supervisor_user_id FROM department_supervisors WHERE organization_id = ? AND department = ? AND status = 'active'",
        [manager.organization_id, department]
      );

      if (!supervisor) {
        return res.status(400).json({ success: false, error: "No active supervisor is assigned to this department" });
      }

      if (queryOne("SELECT id FROM users WHERE email = ?", [email])) {
        return res.status(409).json({ success: false, error: "An account already exists for this email" });
      }

      if (queryOne(
        "SELECT id FROM employee_invitations WHERE organization_id = ? AND email = ? AND status IN ('pending_approval', 'approved')",
        [manager.organization_id, email]
      )) {
        return res.status(409).json({ success: false, error: "An active invitation already exists" });
      }

      const token = crypto.randomBytes(32).toString("hex");
      const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
      const reference = crypto.randomBytes(12).toString("hex");
      const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

      db.run(
        "INSERT INTO employee_invitations (reference, organization_id, invited_by, supervisor_user_id, email, department, position, invite_token_hash, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [reference, manager.organization_id, req.user.id, supervisor.supervisor_user_id, email, department, position || null, tokenHash, expires]
      );
      save();

      res.status(201).json({
        success: true,
        reference,
        status: "pending_approval",
        supervisorAssigned: true,
        expiresAt: expires,
        developmentActivationToken: token,
        notice: "Local development token only. No email has been sent."
      });
    } catch (error) {
      console.error("Employee invitation error:", error.message);
      res.status(500).json({ success: false, error: "Could not create invitation" });
    }
  });

  // A supervisor can see only their own assigned department requests.
  app.get("/api/company/employees/review", authenticate, (req, res) => {
    if (req.user.role !== "department_supervisor") {
      return res.status(403).json({ success: false, error: "Department supervisor access required" });
    }

    const result = db.exec(
      "SELECT id, reference, email, department, position, status, expires_at, created_at FROM employee_invitations WHERE supervisor_user_id = " +
      Number(req.user.id) + " AND status = 'pending_approval' ORDER BY created_at"
    );

    const rows = result.length
      ? result[0].values.map(row =>
          Object.fromEntries(result[0].columns.map((column, i) => [column, row[i]]))
        )
      : [];

    res.json({ success: true, invitations: rows });
  });

  // Only the supervisor assigned to an invitation may decide it.
  app.post("/api/company/employees/:id/decision", authenticate, (req, res) => {
    if (req.user.role !== "department_supervisor") {
      return res.status(403).json({ success: false, error: "Department supervisor access required" });
    }

    const id = Number(req.params.id);
    const decision = req.body.decision;

    if (!Number.isSafeInteger(id) || id < 1 ||
        !["approved", "rejected"].includes(decision)) {
      return res.status(400).json({ success: false, error: "Invalid invitation or decision" });
    }

    const invitation = queryOne(
      "SELECT id, status FROM employee_invitations WHERE id = ? AND supervisor_user_id = ?",
      [id, req.user.id]
    );

    if (!invitation || invitation.status !== "pending_approval") {
      return res.status(404).json({ success: false, error: "Pending invitation not found for this supervisor" });
    }

    db.run(
      "INSERT INTO employee_approval_history (invitation_id, supervisor_user_id, decision) VALUES (?, ?, ?)",
      [id, req.user.id, decision]
    );

    db.run(
      "UPDATE employee_invitations SET status = ?, approved_at = ? WHERE id = ? AND status = 'pending_approval'",
      [decision, decision === "approved" ? new Date().toISOString() : null, id]
    );

    save();
    res.json({ success: true, reference: invitation.id, status: decision });
  });


  // Development employee activation.
  // The invitation token must be securely delivered to the employee.
  app.post("/api/company/employees/activate", authLimiter, async (req, res) => {
    try {
      const reference = typeof req.body.reference === "string"
        ? req.body.reference.trim() : "";
      const token = typeof req.body.token === "string"
        ? req.body.token.trim() : "";
      const password = req.body.password;

      if (!reference || !/^[a-f0-9]{64}$/i.test(token)) {
        return res.status(400).json({
          success: false,
          error: "Valid invitation reference and activation token required"
        });
      }

      const invitation = queryOne(
        `SELECT * FROM employee_invitations
         WHERE reference = ? AND status = 'approved'
         AND expires_at > ?`,
        [reference, new Date().toISOString()]
      );

      if (!invitation) {
        return res.status(403).json({
          success: false,
          error: "Invitation is not approved or has expired"
        });
      }

      const suppliedHash = crypto.createHash("sha256")
        .update(token).digest("hex");

      const expected = Buffer.from(invitation.invite_token_hash, "hex");
      const supplied = Buffer.from(suppliedHash, "hex");

      if (
        expected.length !== supplied.length ||
        !crypto.timingSafeEqual(expected, supplied)
      ) {
        return res.status(403).json({
          success: false,
          error: "Invalid activation token"
        });
      }

      if (queryOne(
        "SELECT id FROM users WHERE email = ?",
        [invitation.email]
      )) {
        return res.status(409).json({
          success: false,
          error: "An account already exists for this email"
        });
      }

      const passwordHash = await hashPassword(password);

      db.run("BEGIN TRANSACTION");

      db.run(
        `INSERT INTO users
         (email, password_hash, role, workspace, department, status)
         VALUES (?, ?, 'employee', 'employee', ?, 'active')`,
        [invitation.email, passwordHash, invitation.department]
      );

      const user = queryOne(
        "SELECT id, email, role, workspace, department, status FROM users WHERE email = ?",
        [invitation.email]
      );

      db.run(
        `UPDATE employee_invitations
         SET status = 'activated', activated_user_id = ?
         WHERE id = ? AND status = 'approved'`,
        [user.id, invitation.id]
      );

      db.run("COMMIT");
      const issuedCard = createAccessCard(db, save, user.id);
      save();

      const session = createLoginSession(user.id);

      return res.status(201).json({
        success: true,
        accessCard: issuedCard ? { cardNumber: issuedCard.cardNumber, credential: issuedCard.credential } : null,
        user,
        token: session.token,
        expires: session.expires
      });

    } catch (error) {
      try { db.run("ROLLBACK"); } catch {}

      if (error.message.includes("Password must")) {
        return res.status(400).json({
          success: false,
          error: error.message
        });
      }

      console.error("Employee activation error:", error.message);
      return res.status(500).json({
        success: false,
        error: "Employee activation failed"
      });
    }
  });

  const path = require("path");
  const agencyDemoDist = path.join(__dirname, "../agency-demo");
  app.use("/agency-demo", express.static(agencyDemoDist));
  app.get(/^\/agency-demo(?:\/.*)?$/, (req, res) => {
    res.sendFile(path.join(agencyDemoDist, "index.html"));
  });

  const worldDist = path.join(__dirname, "../world/dist");
  app.use("/world", express.static(worldDist));
  app.get(/^\/world(?:\/.*)?$/, (req, res) => {
    res.sendFile(path.join(worldDist, "index.html"));
  });

  app.get("/favicon.ico", (req, res) => {
    res.sendFile(path.join(__dirname, "../app/src/dist/icons/icon-192.png"));
  });
  app.get("/icon-192.png", (req, res) => {
    res.sendFile(path.join(__dirname, "../world/dist/icon-192.png"));
  });

  app.use(express.static(path.join(__dirname, "../app/src/dist")));

  const requestedPort = options.port ?? process.env.PORT;
  const PORT = requestedPort === 0 || requestedPort === "0"
    ? 0
    : (Number(requestedPort) || 3000);
  const HOST = options.host || process.env.HOST || "0.0.0.0";

  const server = await new Promise((resolve, reject) => {
    const listener = app.listen(PORT, HOST, () => resolve(listener));
    listener.on("error", reject);
  });

  const address = server.address();
  const actualPort = address && typeof address === "object" ? address.port : PORT;
  const presence = attachWorldPresence(server, { queryOne, hashSessionToken });

  logOptionalEnv();
  console.log("GANTRY Personal AI API running on port " + actualPort);
  console.log("Authentication endpoints enabled");
  console.log("Database connected");
  console.log("App is free: no subscriptions or in-app purchases");

  async function close() {
    ariaServerRuntime.stop();
    await new Promise(resolve => presence.close(resolve));
    await new Promise(resolve => server.close(resolve));
    save();
    db.close();
  }

  if (require.main === module) {
    const shutdown = () => {
      close().finally(() => process.exit(0));
    };
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  }

  return { app, server, db, save, close, port: actualPort, ariaRuntime: ariaServerRuntime };
}

if (require.main === module) {
  startServer().catch(error => {
    console.error("GANTRY Personal AI startup failed:", error);
    process.exit(1);
  });
}

module.exports = { startServer, getAIWorldUrl };
