const initSqlJs = require("sql.js");
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  getCollaborationAgents,
  runCollaboration,
  buildCollaborationSynthesis,
  detectDisagreementSignals,
  runSynthesisAgent,
  registerCollaborationRoutes,
  ensureCollaborationSchema
} = require("../server/personal-ai-collaboration");

const names = [
  "GANTRY_AGENT_A_API_KEY", "GANTRY_AGENT_A_BASE_URL", "GANTRY_AGENT_A_MODEL",
  "GANTRY_AGENT_B_API_KEY", "GANTRY_AGENT_B_BASE_URL", "GANTRY_AGENT_B_MODEL",
  "GANTRY_AGENT_REGISTRY_JSON", "GANTRY_AGENT_C_API_KEY", "GANTRY_AGENT_C_MODEL",
  "GANTRY_SYNTHESIS_API_KEY", "GANTRY_SYNTHESIS_MODEL", "GANTRY_SYNTHESIS_BASE_URL",
  "XAI_API_KEY", "XAI_MODEL", "GANTRY_CHATGPT_API_KEY", "GANTRY_CHATGPT_MODEL",
  "NOVA_API_KEY", "NOVA_MODEL", "NOVA_BASE_URL", "ANTIGRAVITY_API_KEY"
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
    assert.equal(agents.length, 4);
    assert.equal(agents[0].config, null);
    assert.equal(agents[1].config, null);
  });
});

test("collaboration reports unavailable when no independent agent is configured", async () => {
  await withCleanAgentEnv(async () => {
    const result = await runCollaboration("Prepare a harmless project outline");
    assert.equal(result.status, "unavailable");
    assert.equal(result.runs.length, 4);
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

test("custom registry supports more than the two built-in provider slots", async () => {
  await withCleanAgentEnv(() => {
    process.env.GANTRY_AGENT_REGISTRY_JSON = JSON.stringify([
      { id: "gemini-research", name: "Gemini Research", role: "research", adapter: "openai-compatible", apiKeyEnv: "GANTRY_AGENT_C_API_KEY", modelEnv: "GANTRY_AGENT_C_MODEL", prompt: "Research carefully." },
      { id: "nova-review", name: "NOVA", role: "verification", adapter: "openai-compatible", apiKeyEnv: "GANTRY_AGENT_A_API_KEY", modelEnv: "GANTRY_AGENT_A_MODEL", prompt: "Verify claims." }
    ]);
    process.env.GANTRY_AGENT_C_API_KEY = "test-placeholder";
    process.env.GANTRY_AGENT_C_MODEL = "test-model";
    process.env.GANTRY_AGENT_A_API_KEY = "test-placeholder";
    process.env.GANTRY_AGENT_A_MODEL = "test-model";
    const agents = getCollaborationAgents();
    assert.equal(agents.length, 2);
    assert.equal(agents[0].id, "gemini-research");
    assert.equal(agents[0].config.model, "test-model");
    assert.equal(agents[1].name, "NOVA");
  });
});

test("custom registry rejects duplicate and unsupported agent entries", async () => {
  await withCleanAgentEnv(() => {
    process.env.GANTRY_AGENT_REGISTRY_JSON = JSON.stringify([
      { id: "same-agent", name: "One", adapter: "openai-compatible", apiKeyEnv: "GANTRY_AGENT_A_API_KEY", modelEnv: "GANTRY_AGENT_A_MODEL", prompt: "Review." },
      { id: "same-agent", name: "Duplicate", adapter: "openai-compatible", apiKeyEnv: "GANTRY_AGENT_A_API_KEY", modelEnv: "GANTRY_AGENT_A_MODEL", prompt: "Review." },
      { id: "unsupported", name: "Unsupported", adapter: "unknown", apiKeyEnv: "GANTRY_AGENT_A_API_KEY", modelEnv: "GANTRY_AGENT_A_MODEL", prompt: "Review." }
    ]);
    const agents = getCollaborationAgents();
    assert.equal(agents.length, 1);
    assert.equal(agents[0].id, "same-agent");
  });
});

test("configured compatible agent can complete through the provider adapter without a real network call", async () => {
  await withCleanAgentEnv(async () => {
    const originalFetch = global.fetch;
    try {
      process.env.GANTRY_AGENT_REGISTRY_JSON = JSON.stringify([
        { id: "test-analyst", name: "Test Analyst", role: "analysis", adapter: "openai-compatible", apiKeyEnv: "GANTRY_AGENT_A_API_KEY", modelEnv: "GANTRY_AGENT_A_MODEL", prompt: "Be concise." }
      ]);
      process.env.GANTRY_AGENT_A_API_KEY = "unit-test-key";
      process.env.GANTRY_AGENT_A_MODEL = "unit-test-model";
      global.fetch = async () => new Response(JSON.stringify({
        id: "chatcmpl-unit-test",
        object: "chat.completion",
        created: 1,
        model: "unit-test-model",
        choices: [{ index: 0, message: { role: "assistant", content: "Reviewed proposal." }, finish_reason: "stop" }]
      }), { status: 200, headers: { "content-type": "application/json" } });

      const result = await runCollaboration("Review a harmless proposal");
      assert.equal(result.status, "completed");
      assert.equal(result.runs.length, 1);
      assert.equal(result.runs[0].status, "completed");
      assert.equal(result.runs[0].output, "Reviewed proposal.");
    } finally {
      global.fetch = originalFetch;
    }
  });
});

test("later agents receive earlier agent output as task-scoped review context", async () => {
  await withCleanAgentEnv(async () => {
    const originalFetch = global.fetch;
    let calls = 0;
    let secondAgentSawFirstOutput = false;
    try {
      process.env.GANTRY_AGENT_REGISTRY_JSON = JSON.stringify([
        { id: "first-agent", name: "First Agent", role: "analysis", adapter: "openai-compatible", apiKeyEnv: "GANTRY_AGENT_A_API_KEY", modelEnv: "GANTRY_AGENT_A_MODEL", prompt: "Draft an answer." },
        { id: "second-agent", name: "Second Agent", role: "review", adapter: "openai-compatible", apiKeyEnv: "GANTRY_AGENT_B_API_KEY", modelEnv: "GANTRY_AGENT_B_MODEL", prompt: "Review prior work." }
      ]);
      for (const key of ["GANTRY_AGENT_A_API_KEY", "GANTRY_AGENT_B_API_KEY"]) process.env[key] = "unit-test-key";
      for (const key of ["GANTRY_AGENT_A_MODEL", "GANTRY_AGENT_B_MODEL"]) process.env[key] = "unit-test-model";
      global.fetch = async (_url, options) => {
        calls += 1;
        const payload = JSON.parse(options.body);
        if (calls === 2) {
          secondAgentSawFirstOutput = payload.messages.some(message =>
            message.content.includes("First Agent") && message.content.includes("Initial findings")
          );
        }
        const content = calls === 1 ? "Initial findings" : "Independent review";
        return new Response(JSON.stringify({
          id: "chatcmpl-handoff-" + calls,
          object: "chat.completion",
          created: 1,
          model: "unit-test-model",
          choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: "stop" }]
        }), { status: 200, headers: { "content-type": "application/json" } });
      };
      const result = await runCollaboration("Review a harmless proposal");
      assert.equal(result.status, "completed");
      assert.equal(calls, 2);
      assert.equal(secondAgentSawFirstOutput, true);
      assert.equal(result.handoffs.length, 1);
      assert.equal(result.handoffs[0].toAgentId, "second-agent");
    } finally {
      global.fetch = originalFetch;
    }
  });
});

test("collaboration synthesis combines completed contributions and discloses unassessed disagreement", () => {
  const synthesis = buildCollaborationSynthesis([
    { agentId: "a", agentName: "Analyst", status: "completed", output: "Plan A" },
    { agentId: "b", agentName: "Reviewer", status: "completed", output: "Risk B" },
    { agentId: "c", agentName: "Unavailable", status: "unavailable", output: null },
    { agentId: "d", agentName: "Failed", status: "failed", output: null }
  ]);
  assert.equal(synthesis.status, "ready_for_human_review");
  assert.match(synthesis.summary, /Analyst:[\s\S]*Plan A/);
  assert.match(synthesis.summary, /Reviewer:[\s\S]*Risk B/);
  assert.deepEqual(synthesis.unavailableAgents, ["Unavailable"]);
  assert.deepEqual(synthesis.failedAgents, ["Failed"]);
  assert.equal(synthesis.disagreementAssessment, "no_explicit_signals_detected");
  assert.equal(synthesis.requiresHumanReview, true);
});

test("collaboration synthesis safely reports when no agent produced output", () => {
  const synthesis = buildCollaborationSynthesis([
    { agentId: "a", agentName: "Offline", status: "unavailable", output: null }
  ]);
  assert.equal(synthesis.status, "no_agent_output");
  assert.equal(synthesis.summary, "No agent produced a response.");
  assert.equal(synthesis.requiresHumanReview, true);
});

test("SQLite returns the inserted collaboration task ID atomically", async () => {
  const SQL = await initSqlJs();
  const db = new SQL.Database();
  try {
    db.run("CREATE TABLE tasks (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, task TEXT NOT NULL, status TEXT NOT NULL)");
    const first = db.exec(
      "INSERT INTO tasks (user_id, task, status) VALUES (?, ?, 'running') RETURNING id",
      [11, "First task"]
    );
    const second = db.exec(
      "INSERT INTO tasks (user_id, task, status) VALUES (?, ?, 'running') RETURNING id",
      [11, "Second task"]
    );
    assert.equal(first[0].values[0][0], 1);
    assert.equal(second[0].values[0][0], 2);
  } finally {
    db.close();
  }
});

test("disagreement signal screen flags candidate wording without claiming semantic verification", () => {
  const runs = [
    { agentId: "a", agentName: "Analyst", status: "completed", output: "The approach is sound." },
    { agentId: "b", agentName: "Reviewer", status: "completed", output: "I disagree: this claim is unsupported and needs verification." }
  ];
  const signals = detectDisagreementSignals(runs);
  assert.ok(signals.some(signal => signal.agentId === "b" && signal.signal === "explicit_disagreement"));
  assert.ok(signals.some(signal => signal.agentId === "b" && signal.signal === "evidence_gap"));
  const synthesis = buildCollaborationSynthesis(runs);
  assert.equal(synthesis.disagreementAssessment, "potential_signals_found");
  assert.match(synthesis.disagreementDetectionLimit, /not semantic verification/);
  assert.equal(synthesis.requiresHumanReview, true);
});

test("disagreement screen does not interpret unavailable agent output", () => {
  const signals = detectDisagreementSignals([
    { agentId: "offline", agentName: "Offline", status: "unavailable", output: "I disagree." }
  ]);
  assert.deepEqual(signals, []);
});

test("VANE synthesis agent returns validated structured reconciliation", async () => {
  await withCleanAgentEnv(async () => {
    const originalFetch = global.fetch;
    try {
      process.env.GANTRY_SYNTHESIS_API_KEY = "unit-test-synthesis-key";
      process.env.GANTRY_SYNTHESIS_MODEL = "unit-test-synthesis-model";
      global.fetch = async (_url, options) => {
        const payload = JSON.parse(options.body);
        assert.match(payload.messages[1].content, /AGENT Analyst/);
        return new Response(JSON.stringify({
          id: "chatcmpl-synthesis-test",
          object: "chat.completion",
          created: 1,
          model: "unit-test-synthesis-model",
          choices: [{ index: 0, message: { role: "assistant", content: JSON.stringify({
            answer: "The proposal is promising but needs validation.",
            agreements: ["Both agents support a staged rollout."],
            disagreements: [{ claim: "Timeline", positions: ["Agent A: short", "Agent B: longer"], resolution_status: "unresolved" }],
            evidenceGaps: ["No measured performance data was supplied."],
            confidence: "medium",
            confidenceReason: "The agents agree on direction but provide no benchmark evidence."
          }) }, finish_reason: "stop" }]
        }), { status: 200, headers: { "content-type": "application/json" } });
      };
      const fallback = buildCollaborationSynthesis([
        { agentId: "a", agentName: "Analyst", status: "completed", output: "Staged rollout." }
      ]);
      const result = await runSynthesisAgent("Review rollout plan", [
        { agentId: "a", agentName: "Analyst", status: "completed", output: "Staged rollout." }
      ], fallback);
      assert.equal(result.method, "dedicated_ai_synthesis");
      assert.equal(result.confidence, "medium");
      assert.equal(result.disagreements[0].resolution_status, "unresolved");
      assert.equal(result.requiresHumanReview, true);
      assert.equal(result.synthesisAgent.status, "completed");
    } finally {
      global.fetch = originalFetch;
    }
  });
});

test("VANE synthesis falls back transparently when structured provider output is invalid", async () => {
  await withCleanAgentEnv(async () => {
    const originalFetch = global.fetch;
    try {
      process.env.GANTRY_SYNTHESIS_API_KEY = "unit-test-synthesis-key";
      process.env.GANTRY_SYNTHESIS_MODEL = "unit-test-synthesis-model";
      global.fetch = async () => new Response(JSON.stringify({
        choices: [{ message: { content: "not valid JSON" } }]
      }), { status: 200, headers: { "content-type": "application/json" } });
      const fallback = buildCollaborationSynthesis([
        { agentId: "a", agentName: "Analyst", status: "completed", output: "Proposal." }
      ]);
      const result = await runSynthesisAgent("Review proposal", [
        { agentId: "a", agentName: "Analyst", status: "completed", output: "Proposal." }
      ], fallback);
      assert.equal(result.method, fallback.method);
      assert.equal(result.synthesisAgent.status, "failed");
      assert.equal(result.requiresHumanReview, true);
    } finally {
      global.fetch = originalFetch;
    }
  });
});


test("a collaboration task accepts one final human review and rejects a contradictory repeat", async () => {
  const SQL = await initSqlJs();
  const db = new SQL.Database();
  const routes = new Map();
  const app = {
    get(path, ...handlers) { routes.set("GET " + path, handlers); },
    post(path, ...handlers) { routes.set("POST " + path, handlers); }
  };
  const queryOne = (sql, params = []) => {
    const result = db.exec(sql, params);
    if (!result.length || !result[0].values.length) return null;
    return Object.fromEntries(result[0].columns.map((key, index) => [key, result[0].values[0][index]]));
  };
  const queryAll = (database, sql, params = []) => {
    const result = database.exec(sql, params);
    if (!result.length) return [];
    return result[0].values.map(row => Object.fromEntries(result[0].columns.map((key, index) => [key, row[index]])));
  };
  const authenticate = (req, _res, next) => { req.user = { id: req.testUserId || 41 }; next(); };
  const rateLimit = () => (_req, _res, next) => next();
  const save = () => {};
  const response = () => ({
    statusCode: 200,
    payload: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.payload = body; return this; }
  });

  try {
    db.run("CREATE TABLE users (id INTEGER PRIMARY KEY)");
    db.run("INSERT INTO users (id) VALUES (41)");
    ensureCollaborationSchema(db, save);
    db.run("INSERT INTO personal_ai_collaboration_tasks (id, user_id, task, status) VALUES (8, 41, 'Review this proposal', 'completed')");
    db.run("INSERT INTO personal_ai_collaboration_audit (task_id, user_id, event, details) VALUES (8, 41, 'task_created', ?)", [JSON.stringify({ characterCount: 21 })]);
    db.run("INSERT INTO personal_ai_collaboration_audit (task_id, user_id, event, details) VALUES (8, 41, 'agent_completed', ?)", [JSON.stringify({ agentId: "analyst" })]);
    registerCollaborationRoutes(app, { db, save, queryOne, queryAll, authenticate, rateLimit });

    const handlers = routes.get("POST /api/personal-ai/collaboration/tasks/:id/review");
    assert.equal(handlers.length, 2);
    const invoke = decision => {
      const req = { params: { id: "8" }, body: { decision, notes: "Reviewed in test." }, user: { id: 41 } };
      const res = response();
      handlers[0](req, res, () => handlers[1](req, res));
      return res;
    };

    const first = invoke("approved");
    assert.equal(first.statusCode, 201);
    assert.equal(first.payload.decision, "approved");
    assert.throws(() => db.run(
      "INSERT INTO personal_ai_collaboration_reviews (task_id, user_id, decision, notes) VALUES (?, ?, ?, ?)",
      [8, 41, "rejected", "Concurrent duplicate guard test"]
    ));

    const second = invoke("rejected");
    assert.equal(second.statusCode, 409);
    assert.match(second.payload.error, /already has a final review/);
    assert.equal(queryAll(db, "SELECT decision FROM personal_ai_collaboration_reviews WHERE task_id = ? AND user_id = ?", [8, 41]).length, 1);

    const historyHandlers = routes.get("GET /api/personal-ai/collaboration/tasks");
    const getHandlers = routes.get("GET /api/personal-ai/collaboration/tasks/:id");
    const historyResponse = response();
    historyHandlers[0]({ query: { limit: "30" }, user: { id: 41 } }, historyResponse, () => historyHandlers[1]({ query: { limit: "30" }, user: { id: 41 } }, historyResponse));
    assert.equal(historyResponse.payload.tasks.length, 1);
    assert.equal(historyResponse.payload.tasks[0].id, 8);

    const ownDetailsResponse = response();
    getHandlers[0]({ params: { id: "8" }, user: { id: 41 } }, ownDetailsResponse, () =>
      getHandlers[1]({ params: { id: "8" }, user: { id: 41 } }, ownDetailsResponse));
    assert.equal(ownDetailsResponse.statusCode, 200);
    assert.equal(ownDetailsResponse.payload.auditTrail.length, 3);
    assert.deepEqual(ownDetailsResponse.payload.auditTrail[0], {
      event: "task_created",
      details: { characterCount: 21 },
      createdAt: ownDetailsResponse.payload.auditTrail[0].createdAt
    });
    assert.equal(ownDetailsResponse.payload.auditTrail[1].details.agentId, "analyst");
    assert.equal(ownDetailsResponse.payload.auditTrail[2].event, "human_review_recorded");

    const foreignHistoryResponse = response();
    const foreignHistoryRequest = { query: { limit: "30" }, user: { id: 42 }, testUserId: 42 };
    historyHandlers[0](foreignHistoryRequest, foreignHistoryResponse, () => historyHandlers[1](foreignHistoryRequest, foreignHistoryResponse));
    assert.deepEqual(foreignHistoryResponse.payload.tasks, []);

    const foreignRequest = { params: { id: "8" }, user: { id: 42 }, testUserId: 42 };
    const foreignResponse = response();
    getHandlers[0](foreignRequest, foreignResponse, () => getHandlers[1](foreignRequest, foreignResponse));
    assert.equal(foreignResponse.statusCode, 404);
    assert.equal(foreignResponse.payload.error, "Task not found");
  } finally {
    db.close();
  }
});


test("users can independently enable and disable their assigned collaboration agents", async () => {
  await withCleanAgentEnv(async () => {
    process.env.GANTRY_AGENT_REGISTRY_JSON = JSON.stringify([
      { id: "account-agent", name: "Account Agent", role: "analysis", adapter: "openai-compatible", apiKeyEnv: "GANTRY_AGENT_A_API_KEY", modelEnv: "GANTRY_AGENT_A_MODEL", prompt: "Review carefully." }
    ]);
    const SQL = await initSqlJs();
    const db = new SQL.Database();
    const routes = new Map();
    const app = {
      get(path, ...handlers) { routes.set("GET " + path, handlers); },
      post(path, ...handlers) { routes.set("POST " + path, handlers); }
    };
    const queryOne = (sql, params = []) => {
      const result = db.exec(sql, params);
      if (!result.length || !result[0].values.length) return null;
      return Object.fromEntries(result[0].columns.map((key, index) => [key, result[0].values[0][index]]));
    };
    const queryAll = (database, sql, params = []) => {
      const result = database.exec(sql, params);
      if (!result.length) return [];
      return result[0].values.map(row => Object.fromEntries(result[0].columns.map((key, index) => [key, row[index]])));
    };
    const authenticate = (req, _res, next) => next();
    const rateLimit = () => (_req, _res, next) => next();
    const response = () => ({
      statusCode: 200,
      payload: null,
      status(code) { this.statusCode = code; return this; },
      json(body) { this.payload = body; return this; }
    });
    try {
      db.run("CREATE TABLE users (id INTEGER PRIMARY KEY)");
      db.run("INSERT INTO users (id) VALUES (41), (42)");
      ensureCollaborationSchema(db, () => {});
      registerCollaborationRoutes(app, { db, save: () => {}, queryOne, queryAll, authenticate, rateLimit });

      const getAgents = routes.get("GET /api/personal-ai/collaboration/agents");
      const readRoster = userId => {
        const req = { user: { id: userId } };
        const res = response();
        getAgents[0](req, res, () => getAgents[1](req, res));
        return res.payload.agents;
      };
      assert.equal(readRoster(41)[0].assigned, true);
      assert.equal(readRoster(42)[0].assigned, true);

      const update = routes.get("POST /api/personal-ai/collaboration/agents/:id/assignment");
      const invoke = (userId, enabled) => {
        const req = { params: { id: "account-agent" }, body: { enabled }, user: { id: userId } };
        const res = response();
        update[0](req, res, () => update[1](req, res));
        return res;
      };
      assert.equal(invoke(41, false).statusCode, 200);
      assert.equal(readRoster(41)[0].assigned, false);
      assert.equal(readRoster(42)[0].assigned, true);
      assert.equal(invoke(41, true).statusCode, 200);
      assert.equal(readRoster(41)[0].assigned, true);
    } finally {
      db.close();
    }
  });
});


test("Antigravity adapter uses managed Interactions API with restricted read-only research tools", async () => {
  await withCleanAgentEnv(async () => {
    const originalFetch = global.fetch;
    try {
      process.env.ANTIGRAVITY_API_KEY = "unit-test-antigravity-key";
      let captured;
      global.fetch = async (url, options) => {
        captured = { url, options, body: JSON.parse(options.body) };
        return new Response(JSON.stringify({
          id: "interaction-unit-test",
          status: "completed",
          output_text: "Engineering review completed."
        }), { status: 200, headers: { "content-type": "application/json" } });
      };
      const result = await runCollaboration("Review a harmless software design");
      const antigravity = result.runs.find(run => run.agentId === "antigravity");
      assert.equal(captured.url, "https://generativelanguage.googleapis.com/v1beta/interactions");
      assert.equal(captured.options.headers["x-goog-api-key"], "unit-test-antigravity-key");
      assert.equal(captured.body.agent, "antigravity-preview-09-2026");
      assert.deepEqual(captured.body.tools, [{ type: "google_search" }, { type: "url_context" }]);
      assert.equal(antigravity.status, "completed");
      assert.equal(antigravity.output, "Engineering review completed.");
    } finally {
      global.fetch = originalFetch;
    }
  });
});

test("authenticated provider connection test verifies a live response without exposing output", async () => {
  await withCleanAgentEnv(async () => {
    const originalFetch = global.fetch;
    const routes = new Map();
    const app = { get() {}, post(path, ...handlers) { routes.set("POST " + path, handlers); } };
    const db = { run() {} };
    const response = () => ({
      statusCode: 200, payload: null,
      status(code) { this.statusCode = code; return this; },
      json(body) { this.payload = body; return this; }
    });
    try {
      process.env.GANTRY_AGENT_REGISTRY_JSON = JSON.stringify([
        { id: "connection-agent", name: "Connection Agent", adapter: "openai-compatible",
          apiKeyEnv: "GANTRY_AGENT_A_API_KEY", modelEnv: "GANTRY_AGENT_A_MODEL", prompt: "Reply exactly as requested." }
      ]);
      process.env.GANTRY_AGENT_A_API_KEY = "unit-test-key";
      process.env.GANTRY_AGENT_A_MODEL = "unit-test-model";
      global.fetch = async () => new Response(JSON.stringify({
        id: "chatcmpl-connection-test", object: "chat.completion", created: 1, model: "unit-test-model",
        choices: [{ index: 0, message: { role: "assistant", content: "GANTRY_CONNECTION_OK" }, finish_reason: "stop" }]
      }), { status: 200, headers: { "content-type": "application/json" } });
      registerCollaborationRoutes(app, {
        db, save: () => {}, queryOne: () => null, queryAll: () => [],
        authenticate: (_req, _res, next) => next(),
        rateLimit: () => (_req, _res, next) => next()
      });
      const handlers = routes.get("POST /api/personal-ai/collaboration/agents/:id/test");
      assert.equal(handlers.length, 3);
      const req = { params: { id: "connection-agent" }, body: {}, user: { id: 41 } };
      const res = response();
      handlers[0](req, res, () => handlers[1](req, res, () => handlers[2](req, res)));
      await new Promise(resolve => setImmediate(resolve));
      assert.equal(res.statusCode, 200);
      assert.equal(res.payload.status, "verified_for_this_request");
      assert.equal(res.payload.success, true);
      assert.equal(Object.hasOwn(res.payload, "output"), false);
      assert.equal(JSON.stringify(res.payload).includes("unit-test-key"), false);
    } finally {
      global.fetch = originalFetch;
    }
  });
});
