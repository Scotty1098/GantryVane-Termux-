"use strict";

const ALLOWED_AUDIENCES = new Set(["government", "military", "law-enforcement", "joint"]);
const ALLOWED_DOMAINS = new Set([
  "ethics-and-accountability",
  "emergency-management",
  "humanitarian-assistance",
  "community-engagement",
  "evidence-integrity",
  "privacy-and-civil-rights",
  "leadership-and-communication",
  "cyber-awareness"
]);

function validateScenario(scenario) {
  if (!scenario || typeof scenario !== "object" || Array.isArray(scenario)) throw new TypeError("Scenario must be an object");
  if (typeof scenario.id !== "string" || !/^[a-z0-9-]{3,80}$/.test(scenario.id)) throw new TypeError("Invalid scenario id");
  if (!Array.isArray(scenario.audiences) || !scenario.audiences.length ||
      scenario.audiences.some((a) => !ALLOWED_AUDIENCES.has(a))) throw new TypeError("Invalid scenario audiences");
  if (!ALLOWED_DOMAINS.has(scenario.domain)) throw new TypeError("Unsupported training domain");
  if (typeof scenario.title !== "string" || !scenario.title.trim()) throw new TypeError("Scenario title is required");
  if (typeof scenario.learningObjective !== "string" || !scenario.learningObjective.trim()) throw new TypeError("Learning objective is required");
  if (!Array.isArray(scenario.steps) || scenario.steps.length < 1) throw new TypeError("Scenario requires steps");
  const stepIds = new Set();
  for (const step of scenario.steps) {
    if (!step || typeof step.id !== "string" || stepIds.has(step.id)) throw new TypeError("Step ids must be unique strings");
    stepIds.add(step.id);
    if (typeof step.prompt !== "string" || !step.prompt.trim()) throw new TypeError("Each step requires a prompt");
    if (!Array.isArray(step.choices) || step.choices.length < 2) throw new TypeError("Each step requires at least two choices");
    const choiceIds = new Set();
    for (const choice of step.choices) {
      if (!choice || typeof choice.id !== "string" || choiceIds.has(choice.id)) throw new TypeError("Choice ids must be unique strings per step");
      choiceIds.add(choice.id);
      if (typeof choice.feedback !== "string" || !choice.feedback.trim()) throw new TypeError("Each choice requires feedback");
      if (!Number.isInteger(choice.score) || choice.score < 0 || choice.score > 5) throw new TypeError("Choice score must be an integer from 0 to 5");
      if (choice.nextStepId !== null && choice.nextStepId !== undefined && !stepIds.has(choice.nextStepId) &&
          !scenario.steps.some((candidate) => candidate.id === choice.nextStepId)) {
        throw new TypeError("Choice references an unknown next step");
      }
    }
  }
  return scenario;
}

function startScenario(scenario) {
  validateScenario(scenario);
  return Object.freeze({
    scenarioId: scenario.id,
    currentStepId: scenario.steps[0].id,
    score: 0,
    decisions: Object.freeze([]),
    completed: false
  });
}

function submitChoice(scenario, session, choiceId) {
  validateScenario(scenario);
  if (!session || session.scenarioId !== scenario.id) throw new Error("Session does not match scenario");
  if (session.completed) throw new Error("Scenario is already completed");
  const step = scenario.steps.find((item) => item.id === session.currentStepId);
  if (!step) throw new Error("Current scenario step was not found");
  const choice = step.choices.find((item) => item.id === choiceId);
  if (!choice) throw new Error("Choice is not available for this step");
  const decisions = [...session.decisions, Object.freeze({ stepId: step.id, choiceId, score: choice.score })];
  const completed = choice.nextStepId == null;
  const next = {
    scenarioId: scenario.id,
    currentStepId: completed ? null : choice.nextStepId,
    score: session.score + choice.score,
    decisions: Object.freeze(decisions),
    completed
  };
  return Object.freeze({ session: Object.freeze(next), feedback: choice.feedback, completed });
}

module.exports = { ALLOWED_AUDIENCES, ALLOWED_DOMAINS, validateScenario, startScenario, submitChoice };
