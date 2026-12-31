import fs from "node:fs";

const filePath = process.argv[2];
if (!filePath) {
  console.error("Usage: npm run agent:validate -- <handoff.json>");
  process.exit(2);
}

let handoff;
try {
  handoff = JSON.parse(fs.readFileSync(filePath, "utf8"));
} catch (error) {
  console.error(`Invalid or unreadable JSON: ${error.message}`);
  process.exit(1);
}

const errors = [];
const allowedKeys = new Set([
  "protocol_version", "issue_number", "issue_url", "owner", "application",
  "state", "base_branch", "base_commit", "branch", "goal",
  "acceptance_criteria", "constraints", "files_changed", "tests",
  "pull_request_url", "final_commit", "blockers", "risks", "next_action"
]);
for (const key of Object.keys(handoff)) {
  if (!allowedKeys.has(key)) errors.push(`Unknown field: ${key}`);
}
const required = [
  "protocol_version",
  "issue_number",
  "issue_url",
  "owner",
  "application",
  "state",
  "base_branch",
  "base_commit",
  "goal",
  "acceptance_criteria",
  "constraints"
];
for (const key of required) {
  if (!(key in handoff)) errors.push(`Missing required field: ${key}`);
}
const enums = {
  owner: ["ChatGPT", "Grok", "Joint review", "Human / founder"],
  application: [
    "GANTRY Personal AI",
    "GANTRY AI World",
    "Shared infrastructure",
    "Documentation / engineering tooling"
  ],
  state: ["proposed", "accepted", "in_progress", "blocked", "review", "completed"]
};
for (const [key, allowed] of Object.entries(enums)) {
  if (key in handoff && !allowed.includes(handoff[key])) {
    errors.push(`Invalid ${key}; expected one of: ${allowed.join(", ")}`);
  }
}
if ("protocol_version" in handoff && handoff.protocol_version !== "1.0") {
  errors.push("Unsupported protocol_version; expected 1.0");
}
if ("issue_number" in handoff && (!Number.isInteger(handoff.issue_number) || handoff.issue_number < 1)) {
  errors.push("issue_number must be a positive integer");
}
for (const key of ["issue_url", "pull_request_url"]) {
  if (key in handoff) {
    try {
      const url = new URL(handoff[key]);
      if (url.protocol !== "https:") errors.push(`${key} must use HTTPS`);
    } catch {
      errors.push(`${key} must be a valid URL`);
    }
  }
}
for (const key of ["base_commit", "final_commit"]) {
  if (key in handoff && !/^[0-9a-f]{7,40}$/.test(handoff[key])) {
    errors.push(`${key} must be a 7–40 character lowercase hexadecimal commit SHA`);
  }
}
for (const key of ["base_branch", "goal"]) {
  if (key in handoff && (typeof handoff[key] !== "string" || !handoff[key].trim())) {
    errors.push(`${key} must be a non-empty string`);
  }
}
for (const key of ["acceptance_criteria", "constraints"]) {
  if (key in handoff && (!Array.isArray(handoff[key]) || handoff[key].length === 0 ||
      handoff[key].some((item) => typeof item !== "string" || !item.trim()))) {
    errors.push(`${key} must be a non-empty array of non-empty strings`);
  }
}
for (const key of ["files_changed", "blockers", "risks"]) {
  if (key in handoff && (!Array.isArray(handoff[key]) ||
      handoff[key].some((item) => typeof item !== "string"))) {
    errors.push(`${key} must be an array of strings`);
  }
}
if ("tests" in handoff) {
  if (!Array.isArray(handoff.tests)) {
    errors.push("tests must be an array");
  } else {
    handoff.tests.forEach((test, index) => {
      if (!test || typeof test.command !== "string" ||
          !["passed", "failed", "not_run", "blocked"].includes(test.result)) {
        errors.push(`tests[${index}] must include a command and valid result`);
      }
    });
  }
}
if (errors.length) {
  console.error("GANTRY handoff validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}
console.log("GANTRY handoff is valid (protocol 1.0).");
console.log(`Task #${handoff.issue_number}: ${handoff.goal}`);
console.log(`Owner: ${handoff.owner}; state: ${handoff.state}`);
