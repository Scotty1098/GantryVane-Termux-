const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { resolveAIConfig, GEMINI_BASE_URL, messageText } = require("../server/ai-provider");
const { classifyAIError } = require("../server/ai-errors");
const { withServer, json } = require("./helpers");

function withEnv(values, run) {
  const previous = {};
  for (const [key, value] of Object.entries(values)) {
    previous[key] = process.env[key];
    if (value == null || value === "") delete process.env[key];
    else process.env[key] = value;
  }
  try {
    return run();
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value == null) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

describe("AI provider selection", () => {
  it("prefers Gemini over OpenAI and reports the active provider without secrets", async () => {
    withEnv({
      GEMINI_API_KEY: "gemini-test-key",
      GEMINI_MODEL: "",
      OPENAI_API_KEY: "openai-test-key",
      AI_API_KEY: "",
      AI_BASE_URL: "",
      AI_MODEL: ""
    }, () => {
      const config = resolveAIConfig();
      assert.equal(config.provider, "gemini");
      assert.equal(config.baseURL, GEMINI_BASE_URL);
      assert.equal(config.model, "gemini-3.5-flash-lite");
      assert.equal(config.apiKey, "gemini-test-key");
    });

    await withServer(async ({ baseUrl }) => {
      const { response, body } = await json(baseUrl, "/api/health");
      assert.equal(response.status, 200);
      assert.equal(body.services.aiProvider, "gemini");
      assert.equal(body.services.aiModel, "gemini-3.5-flash-lite");
      assert.equal(body.services.gemini, "configured");
      const serialized = JSON.stringify(body);
      assert.equal(serialized.includes("gemini-secret-key"), false);
      assert.equal(serialized.includes("GEMINI_API_KEY"), false);
    }, {
      GEMINI_API_KEY: "gemini-secret-key",
      OPENAI_API_KEY: "openai-secret-key"
    });
  });

  it("falls back to OpenAI when no Gemini key is set", () => {
    withEnv({
      GEMINI_API_KEY: "",
      OPENAI_API_KEY: "openai-test-key",
      OPENAI_MODEL: "",
      AI_API_KEY: "",
      AI_BASE_URL: "",
      AI_MODEL: ""
    }, () => {
      const config = resolveAIConfig();
      assert.equal(config.provider, "openai");
      assert.equal(config.model, "gpt-4o-mini");
    });
  });

  it("accepts generic AI overrides", () => {
    withEnv({
      GEMINI_API_KEY: "gemini-test-key",
      OPENAI_API_KEY: "openai-test-key",
      AI_API_KEY: "custom-key",
      AI_BASE_URL: "https://example.test/v1",
      AI_MODEL: "custom-model"
    }, () => {
      const config = resolveAIConfig();
      assert.equal(config.provider, "custom");
      assert.equal(config.apiKey, "custom-key");
      assert.equal(config.baseURL, "https://example.test/v1");
      assert.equal(config.model, "custom-model");
    });
  });

  it("treats 429 rate limits as a busy retry instead of a credits error", () => {
    const classified = classifyAIError({
      status: 429,
      message: "Quota exceeded for quota metric Generate Content API requests per minute"
    });
    assert.equal(classified.cause, "rate_limited");
    assert.equal(classified.httpStatus, 429);
    assert.match(classified.userMessage, /busy, try again in a minute/i);
    assert.equal(/needs credits/i.test(classified.userMessage), false);
  });

  it("reads Gemini reply text and ignores thought signatures", () => {
    const text = messageText({
      role: "assistant",
      content: "Hello from Gemini.",
      extra_content: { google: { thought_signature: "abc123" } }
    });
    assert.equal(text, "Hello from Gemini.");
  });
});
