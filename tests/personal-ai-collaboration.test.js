const test = require("node:test");
const assert = require("node:assert/strict");
const {
  getCollaborationAgents,
  runCollaboration
} = require("../server/personal-ai-collaboration");

const names = [
  "GANTRY_AGENT_A_API_KEY", "GANTRY_AGENT_A_BASE_URL", "GANTRY_AGENT_A_MODEL",
  "GANTRY_AGENT_B_API_KEY", "GANTRY_AGENT_B_BASE_URL", "GANTRY_AGENT_B_MODEL"
];

async function withCleanAgentEnv(run) {
  const previous = Object.fromEntries(names.map(name => [name, process.env[name]]));
  for (const name of names) delete process.env[name];
  try {
    return await run();
  } finally {
    for (const name of names) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
  }
}

test("collaboration agents do not become configured without explicit independent credentials and models", async () => {
  await withCleanAgentEnv(() => {
    const agents = getCollaborationAgents();
    assert.equal(agents.length, 2);
    assert.equal(agents[0].config, null);
    assert.equal(agents[1].config, null);
  });
});

test("collaboration reports unavailable when no independent agent is configured", async () => {
  await withCleanAgentEnv(async () => {
    const result = await runCollaboration("Prepare a harmless project outline");
    assert.equal(result.status, "unavailable");
    assert.equal(result.runs.length, 2);
    assert.ok(result.runs.every(run => run.status === "unavailable"));
    assert.ok(result.runs.every(run => run.output === null));
  });
});

test("an agent model is required before credentials are considered usable", async () => {
  await withCleanAgentEnv(() => {
    process.env.GANTRY_AGENT_A_API_KEY = "test-only-placeholder";
    process.env.GANTRY_AGENT_A_BASE_URL = "https://example.invalid/v1";
    const agents = getCollaborationAgents();
    assert.equal(agents[0].config, null);
  });
});
