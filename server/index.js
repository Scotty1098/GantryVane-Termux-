const express = require("express");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const { openDatabase } = require("./database");

async function startServer() {
  const app = express();
  const { db, save } = await openDatabase();

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(express.json({ limit: "20kb" }));

  app.use("/api/", rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100
  }));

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

  const server = app.listen(3000, "127.0.0.1", () => {
    console.log("GantryVane API running on port 3000");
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
