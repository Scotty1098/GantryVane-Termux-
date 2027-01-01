'use strict';

const MAX_STEPS = 24;
const MAX_STEP_TEXT = 2000;
const ID_PATTERN = /^[a-z][a-z0-9_-]{0,47}$/;
const RISK_LEVELS = new Set(['low', 'moderate', 'high']);

function normalizePlan(input, { maxSteps = MAX_STEPS } = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('plan must be an object');
  }
  if (typeof input.goal !== 'string' || !input.goal.trim() || input.goal.length > MAX_STEP_TEXT) {
    throw new TypeError('plan goal must contain 1 to 2000 characters');
  }
  if (!Array.isArray(input.steps) || input.steps.length < 1 || input.steps.length > Math.min(maxSteps, MAX_STEPS)) {
    throw new TypeError('plan must contain 1 to ' + Math.min(maxSteps, MAX_STEPS) + ' steps');
  }

  const ids = new Set();
  const steps = input.steps.map((step, index) => {
    if (!step || typeof step !== 'object' || Array.isArray(step) ||
        typeof step.id !== 'string' || !ID_PATTERN.test(step.id) ||
        typeof step.title !== 'string' || !step.title.trim() || step.title.length > 160 ||
        typeof step.description !== 'string' || !step.description.trim() || step.description.length > MAX_STEP_TEXT) {
      throw new TypeError('step ' + index + ' is malformed');
    }
    if (ids.has(step.id)) throw new TypeError('duplicate step id: ' + step.id);
    ids.add(step.id);
    const dependsOn = step.dependsOn === undefined ? [] : step.dependsOn;
    if (!Array.isArray(dependsOn) || dependsOn.some(id => typeof id !== 'string' || !ID_PATTERN.test(id))) {
      throw new TypeError('step dependencies must be an array of step IDs');
    }
    if (new Set(dependsOn).size !== dependsOn.length || dependsOn.includes(step.id)) {
      throw new TypeError('step dependencies must be unique and cannot include the step itself');
    }
    const risk = step.risk === undefined ? 'low' : step.risk;
    if (!RISK_LEVELS.has(risk)) throw new TypeError('step risk must be low, moderate, or high');
    const requiresApproval = step.requiresApproval === true || risk === 'high';
    return {
      id: step.id,
      title: step.title.trim(),
      description: step.description.trim(),
      dependsOn: [...dependsOn],
      risk,
      requiresApproval,
      status: 'pending'
    };
  });

  for (const step of steps) {
    for (const dependency of step.dependsOn) {
      if (!ids.has(dependency)) throw new TypeError('unknown dependency: ' + dependency);
    }
  }

  const byId = new Map(steps.map(step => [step.id, step]));
  const visiting = new Set();
  const visited = new Set();
  function visit(id) {
    if (visiting.has(id)) throw new TypeError('plan contains a dependency cycle');
    if (visited.has(id)) return;
    visiting.add(id);
    for (const dependency of byId.get(id).dependsOn) visit(dependency);
    visiting.delete(id);
    visited.add(id);
  }
  for (const step of steps) visit(step.id);

  return Object.freeze({
    goal: input.goal.trim(),
    steps: Object.freeze(steps.map(step => Object.freeze({
      ...step,
      dependsOn: Object.freeze(step.dependsOn)
    }))),
    createdAt: typeof input.createdAt === 'string' ? input.createdAt : null
  });
}

function getRunnableSteps(plan, completedIds = []) {
  if (!plan || !Array.isArray(plan.steps)) throw new TypeError('normalized plan is required');
  const completed = new Set(completedIds);
  return Object.freeze(plan.steps
    .filter(step => step.status === 'pending' && !completed.has(step.id) && step.dependsOn.every(id => completed.has(id)))
    .map(step => step.id));
}

function summarizePlan(plan) {
  if (!plan || !Array.isArray(plan.steps)) throw new TypeError('normalized plan is required');
  const approvals = plan.steps.filter(step => step.requiresApproval).map(step => step.id);
  return Object.freeze({
    goal: plan.goal,
    totalSteps: plan.steps.length,
    runnableStepIds: getRunnableSteps(plan),
    approvalRequiredStepIds: Object.freeze(approvals),
    blockedStepIds: Object.freeze(plan.steps
      .filter(step => step.dependsOn.length > 0 && !step.dependsOn.every(id => plan.steps.find(item => item.id === id)?.status === 'completed'))
      .map(step => step.id))
  });
}

module.exports = { normalizePlan, getRunnableSteps, summarizePlan, MAX_STEPS };
