const ALLOWED_PERMISSIONS = new Set(["read_research", "propose_experiment", "run_simulation", "write_research_note", "request_construction", "request_resource_transfer", "communicate"]);
const ACTION_POLICIES = Object.freeze({
  read_research: Object.freeze({ permission: "read_research", approvalRequired: false }),
  propose_experiment: Object.freeze({ permission: "propose_experiment", approvalRequired: false }),
  run_simulation: Object.freeze({ permission: "run_simulation", approvalRequired: false }),
  write_research_note: Object.freeze({ permission: "write_research_note", approvalRequired: false }),
  communicate: Object.freeze({ permission: "communicate", approvalRequired: false }),
  request_construction: Object.freeze({ permission: "request_construction", approvalRequired: true }),
  request_resource_transfer: Object.freeze({ permission: "request_resource_transfer", approvalRequired: true })
});
function evaluateInhabitantAction(permissions, actionType) {
  const policy = ACTION_POLICIES[actionType];
  if (!policy) return { allowed: false, approvalRequired: false, reason: "Unsupported inhabitant action." };
  if (!Array.isArray(permissions) || !permissions.includes(policy.permission)) return { allowed: false, approvalRequired: policy.approvalRequired, reason: "The inhabitant does not have the required permission." };
  return { allowed: true, approvalRequired: policy.approvalRequired, permission: policy.permission };
}
module.exports = { ACTION_POLICIES, ALLOWED_PERMISSIONS, evaluateInhabitantAction };
