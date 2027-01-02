const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  PROJECT_TYPES,
  PROJECT_STATUSES,
  validateCivilizationProject
} = require("../server/civilization-schema");

describe("GANTRY AI World civilization project schema", () => {
  it("exposes the complete initial infrastructure project categories", () => {
    for (const type of [
      "residential", "commercial", "industrial", "healthcare", "civic",
      "public-safety", "defense-research", "education", "transport",
      "energy", "utilities"
    ]) assert.ok(PROJECT_TYPES.includes(type));
  });

  it("normalizes a valid preliminary hospital project as simulation-only", () => {
    const result = validateCivilizationProject({
      title: "Brightvane Regional Hospital",
      type: "healthcare",
      summary: "Preliminary campus concept for a simulated hospital.",
      dimensions: { width: 180, depth: 120, height: 28 },
      location: { district: "Research District", region: "Brightvane" }
    });

    assert.equal(result.ok, true);
    assert.equal(result.project.schemaVersion, 1);
    assert.equal(result.project.status, "concept");
    assert.equal(result.project.units, "meters");
    assert.equal(result.project.simulationOnly, true);
    assert.equal(result.project.review.humanReviewRequired, true);
    assert.equal(result.project.review.certifiedEngineeringRelease, false);
  });

  it("rejects unknown project types and invalid dimensions", () => {
    assert.match(validateCivilizationProject({ title: "X", type: "unknown" }).error, /type/i);
    assert.match(validateCivilizationProject({
      title: "Unsafe dimensions",
      type: "industrial",
      dimensions: { width: -10 }
    }).error, /width/i);
  });

  it("stores a bounded construction simulation stage and defaults new projects to not started", () => {
    const base = { title: "Campus", type: "civic" };
    assert.equal(validateCivilizationProject(base).project.simulationProgress, -1);
    assert.equal(validateCivilizationProject({ ...base, simulationProgress: 0 }).project.simulationProgress, 0);
    assert.equal(validateCivilizationProject({ ...base, simulationProgress: 5 }).project.simulationProgress, 5);
    assert.match(validateCivilizationProject({ ...base, simulationProgress: 6 }).error, /simulation progress/i);
    assert.match(validateCivilizationProject({ ...base, simulationProgress: 1.5 }).error, /simulation progress/i);
  });

  it("rejects invalid statuses and malformed input", () => {
    assert.match(validateCivilizationProject(null).error, /object/i);
    assert.match(validateCivilizationProject({
      title: "Project",
      type: "civic",
      status: "live-real-world"
    }).error, /status/i);
  });

  it("does not allow a client flag to declare a certified engineering release", () => {
    const result = validateCivilizationProject({
      title: "Research Facility",
      type: "defense-research",
      review: { humanReviewRequired: false, professionalApproval: true, certifiedEngineeringRelease: true }
    });
    assert.equal(result.ok, true);
    assert.equal(result.project.review.humanReviewRequired, true);
    assert.equal(result.project.review.certifiedEngineeringRelease, false);
  });
});
