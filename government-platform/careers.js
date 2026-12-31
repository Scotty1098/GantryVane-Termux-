"use strict";

const CAREER_PATHWAYS = Object.freeze([
  {
    id: "federal-employment",
    label: "Federal government employment",
    organization: "U.S. Office of Personnel Management / participating agencies",
    region: "United States",
    searchUrl: "https://www.usajobs.gov/",
    applicationUrl: "https://www.usajobs.gov/",
    applicationMethod: "Apply through the official USAJOBS account and the specific vacancy announcement.",
    integration: "Public vacancy discovery can use the USAJOBS Search API after GANTRY obtains its own API key and accepts the API terms.",
    applicationSubmission: "external-official-system",
    dataCollectedByGantry: "No federal application or applicant profile is submitted by GANTRY."
  },
  {
    id: "fbi-careers",
    label: "FBI careers and special-agent pathways",
    organization: "Federal Bureau of Investigation",
    region: "United States",
    searchUrl: "https://www.fbijobs.gov/",
    applicationUrl: "https://www.fbijobs.gov/",
    applicationMethod: "Review current eligibility and submit through the official FBI recruiting process.",
    applicationSubmission: "external-official-system",
    dataCollectedByGantry: "No FBI application is submitted by GANTRY."
  },
  {
    id: "nevada-post-academy",
    label: "Nevada POST academy information",
    organization: "Nevada Commission on Peace Officer Standards and Training",
    region: "Nevada",
    searchUrl: "https://www.post.nv.gov/training/post-academy/",
    applicationUrl: "https://www.post.nv.gov/training/post-academy/",
    applicationMethod: "Academy entry and enrollment requirements depend on category and employing agency; follow current Nevada POST instructions.",
    applicationSubmission: "agency-or-post-official-process",
    dataCollectedByGantry: "GANTRY does not submit an academy enrollment packet or determine eligibility."
  },
  {
    id: "nevada-post-online-training",
    label: "Nevada POST continuing education",
    organization: "Nevada Commission on Peace Officer Standards and Training",
    region: "Nevada",
    searchUrl: "https://www.post.nv.gov/training/online_training/",
    applicationUrl: "https://www.post.nv.gov/training/online_training/",
    applicationMethod: "Use the official POST/Acadis process and agency training coordinator for course credit.",
    applicationSubmission: "external-official-system",
    dataCollectedByGantry: "GANTRY does not award POST credit or issue state certification."
  }
]);

function getCareerPathway(id) {
  return CAREER_PATHWAYS.find((item) => item.id === id) || null;
}

function validateRecruitmentInterest(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new TypeError("Interest record must be an object");
  const pathway = getCareerPathway(input.pathwayId);
  if (!pathway) throw new Error("Unknown career pathway");
  if (typeof input.consent !== "boolean" || input.consent !== true) throw new Error("Applicant consent is required");
  if (typeof input.contactEmail !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.contactEmail)) throw new TypeError("A valid contact email is required");
  if (input.ssn !== undefined || input.dateOfBirth !== undefined || input.medicalInformation !== undefined ||
      input.backgroundDetails !== undefined || input.biometricData !== undefined) {
    throw new Error("Do not collect sensitive hiring, medical, identity or background-check data in GANTRY interest forms");
  }
  return Object.freeze({
    pathwayId: pathway.id,
    contactEmail: input.contactEmail.trim(),
    consent: true,
    status: "interest-only-not-an-application",
    officialApplicationUrl: pathway.applicationUrl
  });
}

module.exports = { CAREER_PATHWAYS, getCareerPathway, validateRecruitmentInterest };
