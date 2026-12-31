const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const schemaPath = path.join(root, "docs", "schemas", "gantry-agent-handoff.schema.json");
const protocolPath = path.join(root, "docs", "AGENT-HANDOFF-PROTOCOL.md");

describe("GANTRY agent handoff contract", () => {
  it("loads a valid JSON schema with strict top-level fields", () => {
    const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
    assert.equal(schema.$schema, "https://json-schema.org/draft/2020-12/schema");
    assert.equal(schema.title, "GANTRY Agent Handoff");
    assert.equal(schema.type, "object");
    assert.equal(schema.additionalProperties, false);
    for (const field of [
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
    ]) {
      assert.ok(schema.required.includes(field), `missing required field: ${field}`);
      assert.ok(schema.properties[field], `missing property definition: ${field}`);
    }
  });

  it("requires HTTPS for issue, pull request, and test evidence links", () => {
    const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
    assert.equal(schema.properties.issue_url.pattern, "^https://[^\\s]+$");
    assert.equal(schema.properties.pull_request_url.pattern, "^https://[^\\s]+$");
    assert.equal(schema.properties.tests.items.properties.evidence_url.pattern, "^https://[^\\s]+$");
  });

  it("matches CLI non-whitespace requirements for required text", () => {
    const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
    for (const field of ["base_branch", "branch", "goal"]) {
      assert.equal(schema.properties[field].pattern, ".*\\S.*", field);
    }
    for (const field of ["acceptance_criteria", "constraints"]) {
      assert.equal(schema.properties[field].items.pattern, ".*\\S.*", field);
    }
  });

  it("restricts handoff states and agent identities", () => {
    const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
    assert.deepEqual(schema.properties.state.enum, [
      "proposed",
      "accepted",
      "in_progress",
      "blocked",
      "review",
      "completed"
    ]);
    assert.deepEqual(schema.properties.owner.enum, [
      "ChatGPT",
      "Grok",
      "Antigravity",
      "Vane Reviewer",
      "Virtual Reality Simulator",
      "Joint review",
      "Human / founder"
    ]);
  });

  it("documents the protocol as a workflow, not a live agent transport", () => {
    const protocol = fs.readFileSync(protocolPath, "utf8");
    assert.match(protocol, /not a live model-to-model transport/i);
    assert.match(protocol, /least-privilege/i);
    assert.match(protocol, /explicit founder approval/i);
    assert.match(protocol, /reviewing agent must inspect the actual diff/i);
  });
});
