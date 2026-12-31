"use strict";

const PROJECT_SCOPES = new Set(["personal-ai", "ai-world", "new-earth", "partner-demo", "platform-system"]);
const RUNTIMES = new Set(["node", "python", "static"]);
const DEPLOYMENT_STATES = new Set(["queued", "building", "deploying", "healthy", "failed", "cancelled"]);

function requireString(value, field, max = 120) {
  if (typeof value !== "string" || !value.trim() || value.length > max) {
    throw new TypeError(field + " must be a non-empty string of at most " + max + " characters");
  }
  return value.trim();
}

function validateProject(project) {
  if (!project || typeof project !== "object" || Array.isArray(project)) throw new TypeError("project must be an object");
  const id = requireString(project.id, "project.id", 64);
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) throw new TypeError("project.id must be a lowercase slug");
  const scope = requireString(project.scope, "project.scope", 40);
  if (!PROJECT_SCOPES.has(scope)) throw new TypeError("Unsupported project scope");
  const environment = requireString(project.environment, "project.environment", 32);
  if (!["development", "staging", "demo", "production"].includes(environment)) throw new TypeError("Unsupported environment");
  const dataBoundary = requireString(project.dataBoundary, "project.dataBoundary", 100);
  const networkBoundary = requireString(project.networkBoundary, "project.networkBoundary", 100);
  if (project.sharedProductionData === true) throw new Error("Cloud projects may not share production product data");
  if (project.founderDataAccess === true && scope === "partner-demo") throw new Error("Partner demo projects may not access founder data");
  return Object.freeze({ id, scope, environment, dataBoundary, networkBoundary, sharedProductionData: false });
}

function validateDeploymentRequest(request, project) {
  validateProject(project);
  if (!request || typeof request !== "object" || Array.isArray(request)) throw new TypeError("deployment request must be an object");
  const runtime = requireString(request.runtime, "runtime", 20);
  if (!RUNTIMES.has(runtime)) throw new TypeError("Unsupported runtime");
  const repository = requireString(request.repository, "repository", 300);
  if (!/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+(?:\.git)?$/.test(repository)) {
    throw new TypeError("repository must be a GitHub HTTPS repository URL");
  }
  const branch = requireString(request.branch, "branch", 120);
  if (branch.startsWith(".") || branch.includes("..") || /[\\s~^:?*]/.test(branch) || branch.includes("[") || branch.includes("\\")) throw new TypeError("Invalid branch name");
  const healthCheckPath = request.healthCheckPath || "/";
  if (typeof healthCheckPath !== "string" || !healthCheckPath.startsWith("/") || healthCheckPath.startsWith("//")) {
    throw new TypeError("healthCheckPath must be a local absolute path");
  }
  const secretRefs = request.secretRefs || {};
  if (!secretRefs || typeof secretRefs !== "object" || Array.isArray(secretRefs)) throw new TypeError("secretRefs must be an object");
  for (const [key, secretId] of Object.entries(secretRefs)) {
    if (!/^[A-Z][A-Z0-9_]{1,63}$/.test(key)) throw new TypeError("Invalid secret environment variable name");
    if (typeof secretId !== "string" || !/^secret_[a-zA-Z0-9_-]{8,100}$/.test(secretId)) {
      throw new TypeError("Secrets must be referenced by opaque secret IDs, never inline values");
    }
  }
  if (request.environment && request.environment !== project.environment) throw new Error("Deployment environment must match its project boundary");
  return Object.freeze({
    projectId: project.id, scope: project.scope, environment: project.environment,
    runtime, repository, branch, healthCheckPath, secretRefs: Object.freeze({ ...secretRefs })
  });
}

function canConnectProjects(source, target, grant) {
  const a = validateProject(source);
  const b = validateProject(target);
  if (a.id === b.id) return true;
  if (!grant || grant.status !== "active") return false;
  if (grant.sourceProjectId !== a.id || grant.targetProjectId !== b.id) return false;
  if (!grant.purpose || typeof grant.purpose !== "string") return false;
  if (!grant.expiresAt || !Number.isFinite(Date.parse(grant.expiresAt)) || Date.parse(grant.expiresAt) <= Date.now()) return false;
  return Array.isArray(grant.capabilities) && grant.capabilities.length > 0;
}

function validateDeploymentState(state) {
  if (!DEPLOYMENT_STATES.has(state)) throw new TypeError("Unknown deployment state");
  return state;
}

module.exports = { PROJECT_SCOPES, RUNTIMES, DEPLOYMENT_STATES, validateProject, validateDeploymentRequest, canConnectProjects, validateDeploymentState };
