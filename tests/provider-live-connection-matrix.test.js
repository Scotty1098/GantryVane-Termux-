const test = require("node:test");
const assert = require("node:assert/strict");
const {
  registerCollaborationRoutes
} = require("../server/personal-ai-collaboration");

const PROVIDER_ENV = [
  "XAI_API_KEY", "XAI_MODEL",
  "GANTRY_CHATGPT_API_KEY", "GANTRY_CHATGPT_MODEL",
  "ANTIGRAVITY_API_KEY",
  "NOVA_API_KEY", "NOVA_MODEL", "NOVA_BASE_URL",
  "GANTRY_AGENT_REGISTRY_JSON"
];

async function withCleanProviderEnv(run) {
  const previous = Object.fromEntries(PROVIDER_ENV.map(key => [key, process.env[key]]));
  for (const key of PROVIDER_ENV) delete process.env[key];
  try {
    return await run();
  } finally {
    for (const key of PROVIDER_ENV) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
}

function createHarness() {
  const routes = new Map();
  const app = {
    get(path, ...handlers) { routes.set("GET " + path, handlers); },
    post(path, ...handlers) { routes.set("POST " + path, handlers); }
  };
  const db = { run() {} };
  const response = () => ({
    statusCode: 200,
    payload: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.payload = body; return this; }
  });
  registerCollaborationRoutes(app, {
    db,
    save() {},
    queryOne() { return null; },
    queryAll() { return []; },
    authenticate(_req, _res, next) { return next(); },
    rateLimit() { return (_req, _res, next) => next(); }
  });
  return { routes, response };
}

const providers = [
  {
    id: "grok",
    key: "XAI_API_KEY",
    secret: "unit-test-xai-secret",
    configure() { process.env.XAI_MODEL = "unit-test-grok-model"; },
    expectedUrl: "https://api.x.ai/v1/chat/completions",
    expectedHeader: "authorization"
  },
  {
    id: "chatgpt",
    key: "GANTRY_CHATGPT_API_KEY",
    secret: "unit-test-chatgpt-secret",
    configure() { process.env.GANTRY_CHATGPT_MODEL = "unit-test-chatgpt-model"; },
    expectedUrl: "https://api.openai.com/v1/chat/completions",
    expectedHeader: "authorization"
  },
  {
    id: "antigravity",
    key: "ANTIGRAVITY_API_KEY",
    secret: "unit-test-antigravity-secret",
    configure() {},
    expectedUrl: "https://generativelanguage.googleapis.com/v1beta/interactions",
    expectedHeader: "x-goog-api-key"
  },
  {
    id: "nova",
    key: "NOVA_API_KEY",
    secret: "unit-test-nova-secret",
    configure() {
      process.env.NOVA_MODEL = "unit-test-nova-model";
      process.env.NOVA_BASE_URL = "https://nova.example.test/v1";
    },
    expectedUrl: "https://nova.example.test/v1/chat/completions",
    expectedHeader: "authorization"
  }
];

test("each default provider has an independent live connection-test path", async () => {
  await withCleanProviderEnv(async () => {
    const originalFetch = global.fetch;
    try {
      for (const provider of providers) {
        process.env[provider.key] = provider.secret;
        provider.configure();
      }

      const captured = [];
      global.fetch = async (url, options) => {
        const headers = new Headers(options.headers);
        captured.push({ url: String(url), headers });
        if (String(url).includes("/interactions")) {
          return new Response(JSON.stringify({
            id: "antigravity-connection-test",
            status: "completed",
            output_text: "GANTRY_CONNECTION_OK"
          }), { status: 200, headers: { "content-type": "application/json" } });
        }
        return new Response(JSON.stringify({
          id: "chatcmpl-provider-test",
          object: "chat.completion",
          created: 1,
          model: "unit-test-model",
          choices: [{
            index: 0,
            message: { role: "assistant", content: "GANTRY_CONNECTION_OK" },
            finish_reason: "stop"
          }]
        }), { status: 200, headers: { "content-type": "application/json" } });
      };

      const { routes, response } = createHarness();
      const handlers = routes.get("POST /api/personal-ai/collaboration/agents/:id/test");
      assert.equal(handlers.length, 3);

      for (const provider of providers) {
        const req = { params: { id: provider.id }, body: {}, user: { id: 7 } };
        const res = response();
        await handlers[0](req, res, () =>
          handlers[1](req, res, () => handlers[2](req, res))
        );
        assert.equal(res.statusCode, 200, provider.id + " should verify");
        assert.equal(res.payload.success, true, provider.id + " should succeed");
        assert.equal(res.payload.status, "verified_for_this_request");
        assert.equal(Object.hasOwn(res.payload, "output"), false);
        assert.equal(JSON.stringify(res.payload).includes(provider.secret), false);
      }

      assert.equal(captured.length, 4);
      for (const provider of providers) {
        const request = captured.find(item => item.url === provider.expectedUrl);
        assert.ok(request, provider.id + " must use its own provider endpoint");
        const credential = request.headers.get(provider.expectedHeader);
        assert.ok(credential, provider.id + " must send its own credential");
        assert.ok(credential.includes(provider.secret), provider.id + " credential must be independent");
      }
    } finally {
      global.fetch = originalFetch;
    }
  });
});

test("unconfigured default providers reject connection tests without making network requests", async () => {
  await withCleanProviderEnv(async () => {
    const originalFetch = global.fetch;
    let networkCalls = 0;
    try {
      global.fetch = async () => {
        networkCalls += 1;
        throw new Error("Network must not be called for an unconfigured provider");
      };
      const { routes, response } = createHarness();
      const handlers = routes.get("POST /api/personal-ai/collaboration/agents/:id/test");
      for (const provider of providers) {
        const req = { params: { id: provider.id }, body: {}, user: { id: 7 } };
        const res = response();
        await handlers[0](req, res, () =>
          handlers[1](req, res, () => handlers[2](req, res))
        );
        assert.equal(res.statusCode, 409, provider.id + " should report missing configuration");
        assert.equal(res.payload.success, false);
        assert.equal(res.payload.status, "not_configured");
      }
      assert.equal(networkCalls, 0);
    } finally {
      global.fetch = originalFetch;
    }
  });
});

test("provider authentication failures return sanitized errors without echoing secrets", async () => {
  await withCleanProviderEnv(async () => {
    const originalFetch = global.fetch;
    const secret = "unit-test-private-provider-secret";
    try {
      process.env.XAI_API_KEY = secret;
      process.env.XAI_MODEL = "unit-test-grok-model";
      global.fetch = async () => new Response("Rejected credential: " + secret, { status: 401 });
      const { routes, response } = createHarness();
      const handlers = routes.get("POST /api/personal-ai/collaboration/agents/:id/test");
      const req = { params: { id: "grok" }, body: {}, user: { id: 7 } };
      const res = response();
      await handlers[0](req, res, () =>
        handlers[1](req, res, () => handlers[2](req, res))
      );
      assert.equal(res.statusCode, 502);
      assert.equal(res.payload.success, false);
      assert.equal(res.payload.status, "failed");
      assert.equal(JSON.stringify(res.payload).includes(secret), false);
      assert.equal(JSON.stringify(res.payload).includes("Rejected credential"), false);
    } finally {
      global.fetch = originalFetch;
    }
  });
});

test("provider connection tests are blocked before provider execution when authentication fails", async () => {
  await withCleanProviderEnv(async () => {
    const originalFetch = global.fetch;
    let networkCalls = 0;
    try {
      process.env.XAI_API_KEY = "unit-test-xai-secret";
      process.env.XAI_MODEL = "unit-test-grok-model";
      global.fetch = async () => {
        networkCalls += 1;
        throw new Error("Provider must not be called for an unauthenticated request");
      };

      const routes = new Map();
      const app = {
        get(path, ...handlers) { routes.set("GET " + path, handlers); },
        post(path, ...handlers) { routes.set("POST " + path, handlers); }
      };
      registerCollaborationRoutes(app, {
        db: { run() {} },
        save() {},
        queryOne() { return null; },
        queryAll() { return []; },
        authenticate(_req, res) {
          res.status(401).json({ success: false, error: "Authentication required" });
        },
        rateLimit() { return (_req, _res, next) => next(); }
      });

      const handlers = routes.get("POST /api/personal-ai/collaboration/agents/:id/test");
      const req = { params: { id: "grok" }, body: {} };
      const res = {
        statusCode: 200,
        payload: null,
        status(code) { this.statusCode = code; return this; },
        json(body) { this.payload = body; return this; }
      };
      await handlers[0](req, res, () => handlers[1](req, res, () => handlers[2](req, res)));

      assert.equal(res.statusCode, 401);
      assert.equal(res.payload.error, "Authentication required");
      assert.equal(networkCalls, 0);
    } finally {
      global.fetch = originalFetch;
    }
  });
});
