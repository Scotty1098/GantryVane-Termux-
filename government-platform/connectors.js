"use strict";

const CONNECTOR_CATALOG = Object.freeze([
  { id: "usajobs-public", category: "recruitment", label: "USAJOBS public vacancy search", dataClass: "public", auth: "server-api-key", allowedScopes: ["jobs:read"], enabledByDefault: false },
  { id: "agency-career-site", category: "recruitment", label: "Agency career and academy application links", dataClass: "public", auth: "official-link", allowedScopes: ["links:read"], enabledByDefault: true },
  { id: "learning-management-system", category: "learning", label: "Agency learning management system", dataClass: "agency-training", auth: "oauth-or-agency-sso", allowedScopes: ["courses:read", "enrollments:read", "progress:write"], enabledByDefault: false },
  { id: "calendar", category: "productivity", label: "Agency-approved calendar", dataClass: "agency", auth: "oauth", allowedScopes: ["calendar:read", "calendar:event:create"], enabledByDefault: false },
  { id: "document-repository", category: "documents", label: "Agency document repository", dataClass: "agency", auth: "oauth", allowedScopes: ["documents:read"], enabledByDefault: false },
  { id: "identity-provider", category: "identity", label: "Agency identity provider", dataClass: "identity", auth: "oidc-saml", allowedScopes: ["identity:authenticate", "groups:read"], enabledByDefault: false },
  { id: "case-management", category: "justice", label: "Agency case-management system", dataClass: "restricted-agency", auth: "agency-approved-api", allowedScopes: ["case-metadata:read"], enabledByDefault: false }
]);

function validateConnectorRequest(request, actor) {
  if (!request || typeof request !== "object" || Array.isArray(request)) throw new TypeError("Connector request must be an object");
  if (!actor || actor.role !== "agency-admin" || actor.mfa !== true) throw new Error("Only an MFA-verified agency administrator may approve connectors");
  const connector = CONNECTOR_CATALOG.find((item) => item.id === request.connectorId);
  if (!connector) throw new Error("Unknown connector");
  if (!Array.isArray(request.scopes) || !request.scopes.length) throw new TypeError("Explicit scopes are required");
  if (request.scopes.some((scope) => !connector.allowedScopes.includes(scope))) throw new Error("Requested scope is not allowed for this connector");
  if (request.dataClassification && request.dataClassification !== connector.dataClass) throw new Error("Data classification cannot be weakened");
  if (request.sharedAcrossTenants === true) throw new Error("Connectors cannot be shared across agency tenants");
  if (request.secretValue !== undefined || request.accessToken !== undefined) throw new Error("Credentials must be stored in the server-side secret broker, not connector requests");
  if (typeof request.purpose !== "string" || request.purpose.trim().length < 10) throw new TypeError("A documented purpose is required");
  if (typeof request.expiresAt !== "string" || !Number.isFinite(Date.parse(request.expiresAt)) || Date.parse(request.expiresAt) <= Date.now()) throw new TypeError("A future expiration is required");
  return Object.freeze({
    connectorId: connector.id,
    tenantId: String(actor.tenantId || ""),
    scopes: Object.freeze([...new Set(request.scopes)]),
    purpose: request.purpose.trim(),
    expiresAt: request.expiresAt,
    requiresSecurityReview: connector.dataClass === "restricted-agency",
    status: "pending-security-review"
  });
}

module.exports = { CONNECTOR_CATALOG, validateConnectorRequest };
