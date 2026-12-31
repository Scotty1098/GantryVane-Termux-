const AGENCY_ROLES = Object.freeze({
  agency_member: new Set(["assistant.use"]),
  case_contributor: new Set(["assistant.use", "case.read", "case.write"]),
  case_supervisor: new Set(["assistant.use", "case.read", "case.write", "case.review"]),
  identity_admin: new Set(["identity.manage", "invitation.manage"]),
  security_auditor: new Set(["audit.read", "security.review"]),
  legal_disclosure_reviewer: new Set(["disclosure.review", "disclosure.approve"]),
  deployment_operator: new Set(["deployment.manage"])
});

function deny(reason) { return { allowed: false, reason }; }

// Fail-closed authorization for a separately deployed agency instance.
// Principal and resource must be resolved by trusted server-side code.
function authorizeAgencyRequest({ principal, resource, action, now = Date.now() }) {
  if (!principal || !resource || typeof action !== "string" || !action) return deny("missing_context");
  // Founder status is deliberately not an agency role or bypass.
  if (principal.role === "founder") return deny("founder_has_no_agency_access");
  if (principal.status !== "active") return deny("principal_not_active");
  if (!Number.isSafeInteger(principal.agencyId) || !Number.isSafeInteger(resource.agencyId) || principal.agencyId !== resource.agencyId) return deny("agency_boundary_mismatch");
  const permissions = AGENCY_ROLES[principal.role];
  if (!permissions || !permissions.has(action)) return deny("role_not_permitted");

  const isCrossAgency = resource.sourceAgencyId !== undefined && resource.sourceAgencyId !== principal.agencyId;
  if (isCrossAgency) {
    const grant = resource.crossAgencyGrant;
    if (!grant) return deny("cross_agency_grant_required");
    if (grant.status !== "active" ||
        !Number.isFinite(Date.parse(grant.expiresAt)) || Date.parse(grant.expiresAt) <= now ||
        grant.recipientAgencyId !== principal.agencyId ||
        grant.sourceAgencyId !== resource.sourceAgencyId ||
        !Array.isArray(grant.actions) || !grant.actions.includes(action)) {
      return deny("cross_agency_grant_invalid");
    }
  } else {
    if (resource.crossAgencyGrant) return deny("unexpected_cross_agency_grant");
    if (action.startsWith("case.") || (action === "assistant.use" && resource.caseId)) {
      if (!Array.isArray(principal.caseIds) || !principal.caseIds.includes(resource.caseId)) return deny("case_membership_required");
    }
  }
  return { allowed: true, reason: "authorized" };
}

module.exports = { AGENCY_ROLES, authorizeAgencyRequest };