const { ensureEmployeeSchema } = require("./employee-schema");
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

async function startServer() {
  const app = express();
  const { db, save } = await openDatabase();
  ensureEmployeeSchema(db, save);

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(express.json({ limit: "20kb" }));

  app.use("/api/", rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100
  }));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10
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
             users.portal, users.department, users.status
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

  app.get("/api/health", (req, res) => {
    res.json({
      success: true,
      application: "GantryVane",
      status: "operational",
      database: "connected"
    });
  });

  app.get("/api/database", (req, res) => {
    const result = db.exec(
      "SELECT name FROM sqlite_master WHERE type='table'"
    );

    const tables = result.length
      ? result[0].values.map(row => row[0])
      : [];

    res.json({ success: true, tables });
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
          (email, password_hash, role, portal, status)
        VALUES (?, ?, 'citizen', 'citizen', 'active')
      `, [email, passwordHash]);

      const user = queryOne(
        "SELECT id, email, role, portal, status FROM users WHERE email = ?",
        [email]
      );

      const session = createLoginSession(user.id);

      res.status(201).json({
        success: true,
        user,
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
        "SELECT * FROM users WHERE email = ?",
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

      const session = createLoginSession(user.id);

      res.json({
        success: true,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          portal: user.portal
        },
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

  const server = app.listen(3000, "127.0.0.1", () => {
    console.log("GantryVane API running on port 3000");
    console.log("Authentication endpoints enabled");
    console.log("Database connected");
  });

  function shutdown() {
    save();
    db.close();
    server.close();
    process.exit(0);
  }

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

startServer().catch(error => {
  console.error("GantryVane startup failed:", error);
  process.exit(1);
});
