const test = require("node:test");
const assert = require("node:assert/strict");
const { getCollaborationAgents } = require("../server/personal-ai-collaboration");

const ENV_KEYS = [
  "XAI_API_KEY", "XAI_MODEL", "GANTRY_CHATGPT_API_KEY",
  "GANTRY_CHATGPT_MODEL", "NOVA_API_KEY", "NOVA_MODEL", "NOVA_BASE_URL"
];

function withCleanProviderEnv(run) {
  const previous = Object.fromEntries(ENV_KEYS.map(key => [key, process.env[key]]));
  for (const key of ENV_KEYS) delete process.env[key];
  try { run(); } finally {
    for (const key of ENV_KEYS) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
}

test("default collaboration roster includes Grok, ChatGPT, Antigravity and NOVA", () => {
  withCleanProviderEnv(() => {
    const agents = getCollaborationAgents();
    assert.deepEqual(agents.map(agent => agent.id), ["grok", "chatgpt", "antigravity", "nova"]);
    assert.equal(agents.find(agent => agent.id === "antigravity").status, "unavailable");
    assert.equal(agents.find(agent => agent.id === "antigravity").config, null);
    assert.equal(agents.find(agent => agent.id === "grok").status, "not_configured");
    assert.equal(agents.find(agent => agent.id === "chatgpt").status, "not_configured");
    assert.equal(agents.find(agent => agent.id === "nova").status, "not_configured");
  });
});

test("provider credentials and model settings are independent", () => {
  withCleanProviderEnv(() => {
    process.env.XAI_API_KEY = "test-xai-key";
    process.env.XAI_MODEL = "grok-test";
    process.env.GANTRY_CHATGPT_API_KEY = "test-openai-key";
    process.env.GANTRY_CHATGPT_MODEL = "gpt-test";
    process.env.NOVA_API_KEY = "test-nova-key";
    process.env.NOVA_MODEL = "nova-test";
    process.env.NOVA_BASE_URL = "https://nova.example.test/v1";
    const agents = getCollaborationAgents();
    const grok = agents.find(agent => agent.id === "grok");
    const chatgpt = agents.find(agent => agent.id === "chatgpt");
    const nova = agents.find(agent => agent.id === "nova");
    assert.equal(grok.config.model, "grok-test");
    assert.equal(grok.config.baseURL, "https://api.x.ai/v1");
    assert.equal(chatgpt.config.model, "gpt-test");
    assert.equal(chatgpt.config.baseURL, undefined);
    assert.equal(nova.config.model, "nova-test");
    assert.equal(nova.config.baseURL, "https://nova.example.test/v1");
    assert.equal(grok.status, "configured_unverified");
    assert.equal(chatgpt.status, "configured_unverified");
    assert.equal(nova.status, "configured_unverified");
    assert.equal(agents.find(agent => agent.id === "antigravity").config, null);
  });
});

test("NOVA remains unavailable unless its explicit endpoint is configured", () => {
  withCleanProviderEnv(() => {
    process.env.NOVA_API_KEY = "test-nova-key";
    process.env.NOVA_MODEL = "nova-test";
    assert.equal(getCollaborationAgents().find(agent => agent.id === "nova").config, null);
  });
});

test("Antigravity uses the managed Interactions API when independently configured", () => {
  withCleanProviderEnv(() => {
    process.env.ANTIGRAVITY_API_KEY = "test-antigravity-key";
    const antigravity = getCollaborationAgents().find(agent => agent.id === "antigravity");
    assert.equal(antigravity.status, "configured_unverified");
    assert.equal(antigravity.config.adapter, "google-antigravity-interactions");
    assert.equal(antigravity.config.model, "antigravity-preview-09-2026");
  });
});
