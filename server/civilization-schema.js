"use strict";

const PROJECT_TYPES = Object.freeze([
  "residential",
  "commercial",
  "industrial",
  "healthcare",
  "civic",
  "public-safety",
  "defense-research",
  "education",
  "transport",
  "energy",
  "utilities"
]);

const PROJECT_STATUSES = Object.freeze([
  "concept",
  "planning",
  "under-review",
  "approved-for-simulation",
  "simulated-construction",
  "paused",
  "completed"
]);

const MAX_DIMENSION_METERS = 100000;
const MAX_TITLE_LENGTH = 120;
const MAX_SUMMARY_LENGTH = 4000;

function problem(message) {
  return { ok: false, error: message };
}

function cleanText(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

/**
 * Validate a project brief for the GANTRY AI World civilization model.
 * This is a simulation/project data contract, not an engineering validator.
 */
function validateCivilizationProject(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return problem("A project object is required.");
  }

  const title = cleanText(input.title, MAX_TITLE_LENGTH);
  if (!title) return problem("A project title is required.");

  if (!PROJECT_TYPES.includes(input.type)) {
    return problem("Project type is not supported.");
  }

  const status = input.status === undefined ? "concept" : input.status;
  if (!PROJECT_STATUSES.includes(status)) {
    return problem("Project status is not supported.");
  }

  const summary = cleanText(input.summary, MAX_SUMMARY_LENGTH);
  const dimensions = input.dimensions === undefined ? {} : input.dimensions;
  if (!dimensions || typeof dimensions !== "object" || Array.isArray(dimensions)) {
    return problem("Project dimensions must be an object.");
  }

  const normalizedDimensions = {};
  for (const key of ["width", "depth", "height"]) {
    const value = dimensions[key];
    if (value === undefined || value === null || value === "") continue;
    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0 || value > MAX_DIMENSION_METERS) {
      return problem("Project " + key + " must be a positive finite number no greater than " + MAX_DIMENSION_METERS + " meters.");
    }
    normalizedDimensions[key] = value;
  }

  const location = input.location === undefined ? {} : input.location;
  if (!location || typeof location !== "object" || Array.isArray(location)) {
    return problem("Project location must be an object.");
  }

  const district = cleanText(location.district, 120);
  const region = cleanText(location.region, 120);

  const review = input.review === undefined ? {} : input.review;
  if (!review || typeof review !== "object" || Array.isArray(review)) {
    return problem("Project review metadata must be an object.");
  }

  const simulationProgress = input.simulationProgress === undefined ? -1 : input.simulationProgress;
  if (!Number.isInteger(simulationProgress) || simulationProgress < -1 || simulationProgress > 5) {
    return problem("Simulation progress must be an integer from -1 through 5.");
  }

  const humanReviewRequired = true;
  const professionalApproval = review.professionalApproval === true;

  return {
    ok: true,
    project: {
      schemaVersion: 1,
      title,
      type: input.type,
      status,
      simulationProgress,
      summary,
      dimensions: normalizedDimensions,
      units: "meters",
      location: { district, region },
      review: {
        humanReviewRequired,
        professionalApproval,
        certifiedEngineeringRelease: false
      },
      simulationOnly: true
    }
  };
}

module.exports = {
  PROJECT_TYPES,
  PROJECT_STATUSES,
  validateCivilizationProject
};
