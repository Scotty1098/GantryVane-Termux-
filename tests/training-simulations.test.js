"use strict";
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const catalog = require("../training-simulations/catalog.json");
const { validateScenario, startScenario, submitChoice } = require("../training-simulations/engine");

describe("GANTRY training simulations", () => {
  it("validates every published starter scenario", () => {
    assert.equal(catalog.length, 4);
    for (const scenario of catalog) assert.equal(validateScenario(scenario), scenario);
  });
  it("runs a complete scenario and accumulates formative feedback scores", () => {
    const scenario = catalog.find((item) => item.id === "evidence-integrity-basics");
    let session = startScenario(scenario);
    let result = submitChoice(scenario, session, "preserve-and-document");
    assert.equal(result.completed, false);
    session = result.session;
    result = submitChoice(scenario, session, "qualified-lead");
    assert.equal(result.completed, true);
    assert.equal(result.session.score, 10);
    assert.equal(result.session.decisions.length, 2);
  });
  it("rejects unavailable choices and mismatched sessions", () => {
    const scenario = catalog[0];
    const session = startScenario(scenario);
    assert.throws(() => submitChoice(scenario, session, "not-a-choice"), /not available/);
    assert.throws(() => submitChoice(scenario, { ...session, scenarioId: "other" }, "verify-authority"), /does not match/);
  });
  it("does not allow continuation after completion", () => {
    const scenario = catalog[0];
    let session = startScenario(scenario);
    session = submitChoice(scenario, session, "verify-authority").session;
    session = submitChoice(scenario, session, "minimum-necessary").session;
    assert.equal(session.completed, true);
    assert.throws(() => submitChoice(scenario, session, "minimum-necessary"), /already completed/);
  });
  it("rejects unknown domains and malformed scenario content", () => {
    assert.throws(() => validateScenario({ ...catalog[0], domain: "combat-tactics" }), /Unsupported training domain/);
    assert.throws(() => validateScenario({ ...catalog[0], steps: [] }), /requires steps/);
  });
});
