import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const checks = [];
function check(name, ok, detail) {
  checks.push({ name, ok: Boolean(ok), detail });
}
function exists(relative) {
  return fs.existsSync(path.join(root, relative));
}

check("Node.js runtime", Number(process.versions.node.split(".")[0]) >= 20, `Node ${process.version}; Node 20+ required`);
check("Personal AI frontend source", exists("app/src/index.html"), "app/src/index.html");
check("AI World frontend source", exists("world/index.html") || exists("world/src"), "world frontend source directory");
check("Express server", exists("server/index.js"), "server/index.js");
check("Database adapter", exists("server/database.js"), "server/database.js");
check("Automated tests", exists("tests"), "tests directory");
check("Package lock", exists("package-lock.json"), "package-lock.json");

const secretNames = [
  "OPENAI_API_KEY",
  "GEMINI_API_KEY",
  "AI_API_KEY",
  "DATABASE_URL",
  "GANTRY_CONTACTS_ENCRYPTION_KEY"
];
const configuration = secretNames.map((name) => ({
  name,
  configured: Boolean(process.env[name] && process.env[name].trim())
}));

let failed = 0;
console.log("\nGANTRY Engineering Doctor");
console.log("=========================");
for (const item of checks) {
  console.log(`\\nResult: ${checks.length - failed}/${checks.length} structural checks passed.`);
console.log("\\nOptional configuration (values hidden):");
for (const item of configuration) {
  console.log(`INFO  ${item.name} — ${item.configured ? "configured" : "not configured"}`);
}
  if (!item.ok) failed++;
}
console.log(`\nResult: ${checks.length - failed}/${checks.length} checks passed.`);
if (failed) process.exitCode = 1;
