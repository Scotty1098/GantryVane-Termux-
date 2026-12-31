import fs from "node:fs";
import path from "node:path";

const projectRoot = process.cwd();
const keyFile = path.join(projectRoot, ".openai-key");
const API_KEY = (process.env.OPENAI_API_KEY || (
  fs.existsSync(keyFile) ? fs.readFileSync(keyFile, "utf8").trim() : ""
)).trim();

const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";
const handoffPath = path.resolve(process.argv[2] || "handoff.txt");
const timeoutMs = Number(process.env.OPENAI_TIMEOUT_MS || 90000);

function fail(message, code = 1) {
  console.error(message);
  process.exit(code);
}

if (!API_KEY) {
  fail("OpenAI key missing. Set OPENAI_API_KEY or create a private .openai-key file in the project root.");
}

if (!fs.existsSync(handoffPath)) {
  fail(`Handoff file not found: ${handoffPath}\nCreate handoff.txt or pass a file path: npm run relay -- path/to/handoff.txt`);
}

const context = fs.readFileSync(handoffPath, "utf8").trim();
if (!context) fail(`Handoff file is empty: ${handoffPath}`);

console.log("GANTRY OpenAI Relay");
console.log(`Model: ${MODEL}`);
console.log("Sending project handoff for review...");

let response;
try {
  response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: MODEL,
      input: [
        {
          role: "system",
          content: "You are the GANTRYVANE engineering review agent. Review the supplied project handoff. Return a practical report with: executive summary, confirmed facts versus assumptions, critical bugs, security and privacy risks, recommended fixes ordered by priority, test plan, and items requiring human approval. Do not claim to have changed files, run tests, or deployed anything."
        },
        { role: "user", content: context }
      ]
    }),
    signal: AbortSignal.timeout(timeoutMs)
  });
} catch (error) {
  fail(`OpenAI request failed: ${error.name === "TimeoutError" ? "request timed out" : error.message}`);
}

const payload = await response.json().catch(() => ({}));

if (!response.ok) {
  const apiError = payload?.error || {};
  const code = apiError.code || "unknown_error";
  const message = apiError.message || `HTTP ${response.status}`;

  if (response.status === 401) {
    fail("OpenAI authentication failed (401). Check that OPENAI_API_KEY or .openai-key contains the current secret key.");
  }
  if (response.status === 429 || code === "insufficient_quota" || code === "credit_balance_exhausted") {
    fail("OpenAI API quota/credits are unavailable (429). The key was accepted, but the API project needs available billing credits or a higher quota. ChatGPT subscriptions do not include API credits.");
  }
  fail(`OpenAI API error ${response.status} [${code}]: ${message}`);
}

const output = payload.output_text || (payload.output || [])
  .flatMap(item => item.content || [])
  .map(item => item.text || "")
  .filter(Boolean)
  .join("\n");

if (!output.trim()) {
  fail("OpenAI returned a successful response without readable text. Check the model and response payload.");
}

const outputFile = path.join(projectRoot, `relay-log-${Date.now()}.md`);
const report = [
  "# GANTRY Engineering Review",
  "",
  `- Model: ${MODEL}`,
  `- Handoff: ${path.relative(projectRoot, handoffPath)}`,
  `- Generated: ${new Date().toISOString()}`,
  "",
  output.trim(),
  ""
].join("\n");

fs.writeFileSync(outputFile, report, { mode: 0o600 });
console.log(`Review saved to ${path.basename(outputFile)}`);
console.log("Relay completed. No repository files were modified.");
