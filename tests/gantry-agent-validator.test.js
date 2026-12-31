const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const root = path.resolve(__dirname, "..");
const validator = path.join(root, "scripts", "validate-agent-handoff.mjs");

function runValidator(record) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gantry-handoff-"));
  const file = path.join(dir, "handoff.json");
  try {
    fs.writeFileSync(file, JSON.stringify(record), "utf8");
    return spawnSync(process.execPath, [validator, file], { encoding: "utf8" });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const validRecord = {
  protocol_version: "1.0",
  issue_number: 42,
  issue_url: "https://github.com/Scotty1098/GantryVane-Termux-/issues/42",
  owner: "Grok",
  application: "Shared infrastructure",
  state: "proposed",
  base_branch: "main",
  base_commit: "8b146a978a5841733043927c9ab08d38c31fd214",
  goal: "Review the secure agent bridge design",
  acceptance_criteria: ["Document supported authentication", "Add tests"],
  constraints: ["Do not expose credentials", "Do not change production"]
};

describe("GANTRY handoff validator CLI", () => {
  it("accepts a valid handoff record", () => {
    const result = runValidator(validRecord);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /handoff is valid/);
  });

  it("accepts each named GANTRY agent identity", () => {
    for (const owner of ["ChatGPT", "Grok", "Antigravity", "Vane Reviewer", "Virtual Reality Simulator", "Joint review", "Human / founder"]) {
      const result = runValidator({ ...validRecord, owner });
      assert.equal(result.status, 0, owner + ": " + result.stderr);
    }
  });

  it("rejects invalid states and missing required fields", () => {
    const result = runValidator({ ...validRecord, state: "done", goal: "" });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Invalid state/);
  });

  it("rejects unknown fields to match the strict handoff schema", () => {
    const result = runValidator({ ...validRecord, unexpected: "value" });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Unknown field: unexpected/);
  });

  it("rejects non-HTTPS issue links", () => {
    const result = runValidator({ ...validRecord, issue_url: "http://example.com/issue" });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /issue_url must be a valid HTTPS URL without whitespace/);
  });

  it("rejects non-object JSON values without throwing", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gantry-handoff-"));
    const file = path.join(dir, "handoff.json");
    try {
      for (const json of ["null", '"hello"', "42", "true", "[]"]) {
        fs.writeFileSync(file, json, "utf8");
        const result = spawnSync(process.execPath, [validator, file], { encoding: "utf8" });
        assert.equal(result.status, 1, json + ": " + result.stderr);
        assert.match(result.stderr, /must be a JSON object/);
        assert.doesNotMatch(result.stderr, /TypeError/);
      }
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("rejects blank branch names and blank required text fields", () => {
    for (const patch of [
      { branch: "" },
      { branch: "   " },
      { base_branch: "   " },
      { goal: "   " },
      { acceptance_criteria: ["   "] },
      { constraints: [""] }
    ]) {
      const result = runValidator({ ...validRecord, ...patch });
      assert.equal(result.status, 1, JSON.stringify(patch) + ": " + result.stderr);
    }
  });

  it("rejects HTTPS URLs that do not match the schema pattern", () => {
    for (const issue_url of ["https:example.com", " https://example.com/path", "https://example.com/path ", "https://example.com/a b"]) {
      const result = runValidator({ ...validRecord, issue_url });
      assert.equal(result.status, 1, issue_url + ": " + result.stderr);
      assert.match(result.stderr, /issue_url must be a valid HTTPS URL without whitespace/);
    }
  });

  it("rejects malformed pull request and evidence URL strings", () => {
    const badPullRequest = runValidator({ ...validRecord, pull_request_url: "https:example.com" });
    assert.equal(badPullRequest.status, 1);
    assert.match(badPullRequest.stderr, /pull_request_url must be a valid HTTPS URL without whitespace/);

    for (const evidence_url of ["https:example.com", "https://example.com/a b"]) {
      const result = runValidator({ ...validRecord, tests: [{ command: "npm test", result: "passed", evidence_url }] });
      assert.equal(result.status, 1, evidence_url + ": " + result.stderr);
      assert.match(result.stderr, /evidence_url must be a valid HTTPS URL without whitespace/);
    }
  });

  it("rejects malformed test evidence URLs", () => {
    const result = runValidator({
      ...validRecord,
      tests: [{ command: "npm test", result: "passed", evidence_url: "javascript:alert(1)" }]
    });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /evidence_url must be a valid HTTPS URL without whitespace/);
  });

  it("accepts the checked-in Grok bridge handoff example", () => {
    const example = path.join(root, "docs", "examples", "grok-agent-bridge-handoff.example.json");
    const result = spawnSync(process.execPath, [validator, example], { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Task #24/);
  });
  it("returns usage status when no file is supplied", () => {
    const result = spawnSync(process.execPath, [validator], { encoding: "utf8" });
    assert.equal(result.status, 2);
    assert.match(result.stderr, /Usage:/);
  });
});
