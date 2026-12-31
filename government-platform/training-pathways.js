"use strict";

const TRAINING_PATHWAYS = Object.freeze([
  { id: "government-foundations", audience: "government", level: "academy-foundational", topics: ["constitutional and administrative principles", "ethics and accountability", "public records and privacy", "plain-language public service", "accessibility and civil rights", "procurement and conflicts of interest", "emergency management", "cyber hygiene"] },
  { id: "government-advanced", audience: "government", level: "advanced-professional", topics: ["policy implementation", "interagency coordination", "program evaluation", "risk management", "continuity of operations", "incident leadership", "data governance", "oversight and audit readiness"] },
  { id: "law-enforcement-academy", audience: "law-enforcement", level: "academy-foundational", topics: ["constitutional law and legal procedures", "ethics and professionalism", "community policing", "communication and de-escalation", "crisis intervention", "report writing", "evidence integrity", "victim services", "procedural justice", "health and wellness"] },
  { id: "law-enforcement-advanced", audience: "law-enforcement", level: "advanced-professional", topics: ["supervisory leadership", "complex case coordination", "digital evidence governance", "interview documentation and bias awareness", "major-incident command principles", "interagency information sharing", "quality assurance", "courtroom communication"] },
  { id: "military-initial-entry", audience: "military", level: "initial-entry", topics: ["service values and ethics", "military organization and responsibilities", "physical readiness education", "first aid and safety awareness", "teamwork and communication", "cyber awareness", "law of armed conflict awareness", "humanitarian principles"] },
  { id: "military-advanced", audience: "military", level: "advanced-professional", topics: ["professional military education", "leadership development", "logistics and sustainment planning", "joint and interagency coordination", "humanitarian assistance and disaster response", "risk and safety management", "lessons-learned analysis", "ethical decision-making"] },
  { id: "joint-emergency-response", audience: "joint", level: "advanced-professional", topics: ["incident coordination", "public information and risk communication", "resource coordination", "continuity and recovery", "accessibility and vulnerable-population support", "after-action review"] }
]);

module.exports = { TRAINING_PATHWAYS };
