const fs = require("fs");
const os = require("os");
const path = require("path");
const { startServer } = require("../server/index");

async function withServer(run, env = {}) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "gantry-test-"));
  const previous = {};

  const nextEnv = {
    DATA_DIR: dataDir,
    PORT: "",
    HOST: "127.0.0.1",
    NODE_ENV: "test",
    OPENAI_API_KEY: "",
    OPENAI_MODEL: "",
    GEMINI_API_KEY: "",
    GEMINI_MODEL: "",
    AI_API_KEY: "",
    AI_BASE_URL: "",
    AI_MODEL: "",
    GANTRY_CONTACTS_ENCRYPTION_KEY: "",
    FOUNDER_EMAILS: "",
    WORLD_PAYWALL_ENABLED: "",
    REVIEWER_EMAIL: "",
    REVIEWER_PASSWORD: "",
    ...env
  };

  for (const [key, value] of Object.entries(nextEnv)) {
    previous[key] = process.env[key];
    if (value === "" || value == null) delete process.env[key];
    else process.env[key] = String(value);
  }

  const server = await startServer({ port: 0, host: "127.0.0.1" });

  try {
    await run({
      baseUrl: "http://127.0.0.1:" + server.port,
      dataDir
    });
  } finally {
    await server.close();
    for (const [key, value] of Object.entries(previous)) {
      if (value == null) delete process.env[key];
      else process.env[key] = value;
    }
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
}

async function json(baseUrl, pathName, options = {}) {
  const response = await fetch(baseUrl + pathName, options);
  const body = await response.json().catch(() => ({}));
  return { response, body };
}

module.exports = { withServer, json };
