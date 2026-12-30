const catalog = require("../shared/knowledge-catalog.json");
const { seedEvents } = require("./timeline-seed");
const { runMath } = require("./math-engine");

const LABELS = {
  established: "Established Science",
  theory: "Theory/Hypothesis",
  fiction: "Fiction/Simulation"
};

function mapLabel(raw) {
  const text = String(raw || "").toLowerCase();
  if (/fiction|simulation|roleplay/.test(text)) return LABELS.fiction;
  if (/theory|hypothesis|open|leading model|unproven|debated|theoretical/.test(text)) {
    return LABELS.theory;
  }
  return LABELS.established;
}

function source(title, url) {
  return { title, url };
}

function lesson(id, moduleId, title, body, label, sources, extra = {}) {
  return {
    id,
    module_id: moduleId,
    title,
    body,
    label: mapLabel(label) === LABELS.established && /fiction|simulation/i.test(label)
      ? LABELS.fiction
      : (typeof label === "string" && Object.values(LABELS).includes(label) ? label : mapLabel(label)),
    sources,
    math: extra.math || null,
    event_ids: extra.eventIds || [],
    sort_order: extra.sort || 0
  };
}

function timelineLessons() {
  const events = seedEvents();
  const byEra = new Map();
  for (const event of events) {
    if (!byEra.has(event.era)) byEra.set(event.era, []);
    byEra.get(event.era).push(event);
  }

  const lessons = [
    lesson(
      "timeline-overview",
      "timeline",
      "How to read the AI World timeline",
      "AI World keeps a seeded timeline of " + events.length + " events from cosmic history to the present. Time travel here is labeled educational roleplay of an era. It is not a claim that the past is happening now. Each event has a year, place, domain, and a short summary.",
      LABELS.fiction,
      [source("AI World timeline seed", "/api/world/timeline")],
      { eventIds: events.map(event => event.id), sort: 0 }
    )
  ];

  let sort = 1;
  for (const [era, rows] of byEra.entries()) {
    const sample = rows.slice(0, 8).map(event => event.year + ": " + event.title + " — " + event.summary).join("\n");
    const theoryHeavy = rows.some(event => /debat|theor|model|remain/i.test(event.summary));
    lessons.push(lesson(
      "timeline-" + era,
      "timeline",
      "Timeline era: " + era,
      "This lesson reuses the seeded " + era + " events (" + rows.length + " of " + events.length + ").\n\n" + sample +
        (rows.length > 8 ? "\n\nOpen the timeline API for the remaining events in this era." : ""),
      theoryHeavy ? LABELS.theory : LABELS.established,
      [source("AI World timeline", "/api/world/timeline?era=" + encodeURIComponent(era))],
      { eventIds: rows.map(event => event.id), sort }
    ));
    sort += 1;
  }
  return lessons;
}

function catalogLessons() {
  const lessons = [];
  let sort = 0;
  for (const domain of catalog.domains) {
    for (const topic of domain.topics) {
      const moduleId = domain.id === "math"
        ? "math"
        : domain.id === "space"
          ? "space"
          : domain.id === "religions"
            ? "religions"
            : domain.id === "technology"
              ? "coding"
              : ["physics", "chemistry", "biology", "earth"].includes(domain.id)
                ? "science"
                : "human-knowledge";
      lessons.push(lesson(
        "catalog-" + domain.id + "-" + topic.id,
        moduleId,
        domain.name + ": " + topic.title,
        topic.summary + " This catalog entry is part of AI World's human-knowledge atlas. Religion topics stay neutral: say what a tradition teaches, and do not rank or proselytize.",
        topic.label,
        [source("AI World knowledge catalog", "/api/world/catalog")],
        { sort: sort++ }
      ));
    }
  }
  return lessons;
}

function mathLessons() {
  const samples = [
    { id: "math-units", title: "Units with the math engine", expression: "2 inch to cm", label: LABELS.established },
    { id: "math-solve", title: "Solve a quadratic with the math engine", mode: "cas", action: "solve", expression: "x^2-4", label: LABELS.established },
    { id: "math-ohm", title: "Ohm's law with the math engine", mode: "engineering", calculator: "ohm", input: { voltage: 12, current: 2 }, label: LABELS.established }
  ];

  return samples.map((sample, index) => {
    const request = sample.mode
      ? { mode: sample.mode, action: sample.action, expression: sample.expression, calculator: sample.calculator, input: sample.input }
      : { expression: sample.expression };
    let result = "";
    try {
      result = runMath(request).result;
    } catch (error) {
      result = "Math engine unavailable: " + error.message;
    }
    return lesson(
      sample.id,
      "math",
      sample.title,
      "AI World does not guess calculations. The math engine computed: " + result + ". Ask the engine for any number, unit, or formula before using it in a design.",
      sample.label,
      [source("GANTRY math engine", "/api/math")],
      { math: request, sort: index }
    );
  });
}

function extraLessons() {
  return [
    lesson(
      "coding-javascript",
      "coding",
      "JavaScript as a first coding language",
      "JavaScript runs in browsers and in many servers. A program is a list of instructions: values, decisions, and repeated work. In GANTRY, live code runs only in a local sandbox, never on the shared server.",
      LABELS.established,
      [source("MDN JavaScript guide", "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide")],
      { sort: 20 }
    ),
    lesson(
      "coding-python",
      "coding",
      "Python for readable scripts",
      "Python is widely used for learning, data work, and automation. Indentation marks blocks. Educational examples stay in a sandbox and do not control real devices unless a later confirmed device action is requested.",
      LABELS.established,
      [source("Python tutorial", "https://docs.python.org/3/tutorial/")],
      { sort: 21 }
    ),
    lesson(
      "coding-html",
      "coding",
      "HTML and CSS for documents",
      "HTML describes document structure. CSS describes presentation. Together they make pages that people can read. This is established web technology, not a claim about AI consciousness.",
      LABELS.established,
      [source("MDN HTML", "https://developer.mozilla.org/en-US/docs/Web/HTML")],
      { sort: 22 }
    ),
    lesson(
      "engineering-blueprint",
      "engineering",
      "Blueprint basics",
      "A useful blueprint has orthographic views, dimensions with units, a title block, a parts list, and notes. AI World can draft a simple box blueprint for a maker project. Speculative machines stay labeled Fiction/Simulation until they are actually built and tested.",
      LABELS.established,
      [source("AI World blueprint helper", "/api/world/blueprint")],
      { sort: 0 }
    ),
    lesson(
      "engineering-safety",
      "engineering",
      "Safe maker design",
      "Home maker projects should stay modest: measure twice, use guards, and keep mains wiring behind warnings. Weapons, firearm parts, explosives, propellant synthesis, and export-controlled designs are refused.",
      LABELS.established,
      [source("AI World safety rails", "/api/world/projects")],
      { sort: 1 }
    ),
    lesson(
      "science-labels",
      "science",
      "How Academy labels knowledge",
      "Every Academy item is labeled Established Science, Theory/Hypothesis, or Fiction/Simulation. Established science is backed by repeated observation. A theory or hypothesis is a tested or proposed explanation that still has open questions. Fiction and simulation are stories or in-world roleplay, including AI World time travel and resident self-models.",
      LABELS.established,
      [source("AI World shared core", "/api/world/catalog")],
      { sort: 0 }
    ),
    lesson(
      "science-ai-simulation",
      "science",
      "AI residents are a labeled simulation",
      "AI World residents and each user's Personal AI are software. They can keep notes, cite sources, and describe a self-model. That self-model is a labeled simulation. It is not consciousness.",
      LABELS.fiction,
      [source("AI World resident self model", "/api/world/residents/aria/self")],
      { sort: 1 }
    ),
    lesson(
      "space-observe",
      "space",
      "How we know the sky",
      "Astronomy uses light, particles, and spacecraft measurements. Distances, orbits, and spectra are measured. Claims about life beyond Earth remain an open question until confirmed evidence exists.",
      LABELS.established,
      [source("NASA Solar System", "https://science.nasa.gov/solar-system/")],
      { sort: 10 }
    ),
    lesson(
      "religions-atlas",
      "religions",
      "A neutral world-religions atlas",
      "This atlas describes traditions side by side for learning: Christianity, Islam, Judaism, Hindu traditions, Buddhism, Sikhism, and other traditions including Taoist, Shinto, Jain, Baháʼí, Indigenous, and non-religious ethical paths. The Academy does not rank religions, mock them, or ask anyone to believe. Descriptions stay respectful and specific.",
      LABELS.established,
      [source("AI World knowledge catalog: religions", "/api/world/catalog")],
      { sort: 0 }
    ),
    lesson(
      "human-knowledge-overview",
      "human-knowledge",
      "Human knowledge in AI World",
      "AI World groups human knowledge into districts: sciences, earth, space, humanities, civic life, and religions. Residents may research public sources such as Wikipedia and Wikidata and must cite them. AI-added notes stay labeled as possibly containing errors.",
      LABELS.established,
      [source("Wikipedia", "https://en.wikipedia.org/wiki/Main_Page"), source("Wikidata", "https://www.wikidata.org/")],
      { sort: 0 }
    )
  ];
}

function academyModules() {
  return [
    { id: "timeline", title: "Timeline", summary: "The 167 seeded AI World events, grouped by era, with time travel labeled as roleplay.", sort_order: 1 },
    { id: "human-knowledge", title: "Human knowledge", summary: "History, geography, languages, arts, civics, and other catalog domains.", sort_order: 2 },
    { id: "math", title: "Math", summary: "Lessons that reuse the math engine for units, algebra, and engineering formulas.", sort_order: 3 },
    { id: "coding", title: "Coding languages", summary: "Programming languages and how GANTRY sandboxes run code.", sort_order: 4 },
    { id: "engineering", title: "Blueprints and engineering design", summary: "Orthographic drawings, dimensions, parts lists, and safe maker practice.", sort_order: 5 },
    { id: "science", title: "Science", summary: "Physics, chemistry, biology, and earth science with evidence labels.", sort_order: 6 },
    { id: "space", title: "Space", summary: "Solar system, stars, cosmic history, and open questions.", sort_order: 7 },
    { id: "religions", title: "World religions atlas", summary: "Neutral, respectful descriptions of traditions, without ranking.", sort_order: 8 }
  ];
}

function academyLessons() {
  const lessons = [
    ...timelineLessons(),
    ...catalogLessons(),
    ...mathLessons(),
    ...extraLessons()
  ];
  const seen = new Set();
  return lessons.filter(item => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

function seedAcademy(db, save) {
  const count = db.exec("SELECT COUNT(*) AS n FROM academy_lessons");
  const existing = count[0] && count[0].values[0] ? Number(count[0].values[0][0]) : 0;
  if (existing > 0) return existing;

  for (const module of academyModules()) {
    db.run(
      "INSERT INTO academy_modules (id, title, summary, sort_order) VALUES (?, ?, ?, ?)",
      [module.id, module.title, module.summary, module.sort_order]
    );
  }

  for (const item of academyLessons()) {
    db.run(
      `INSERT INTO academy_lessons
        (id, module_id, title, body, label, sources_json, math_json, event_ids_json, enriched, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
      [
        item.id,
        item.module_id,
        item.title,
        item.body,
        item.label,
        JSON.stringify(item.sources || []),
        item.math ? JSON.stringify(item.math) : null,
        JSON.stringify(item.event_ids || []),
        item.sort_order || 0
      ]
    );
  }
  save();
  return academyLessons().length;
}

module.exports = {
  LABELS,
  mapLabel,
  academyModules,
  academyLessons,
  seedAcademy
};
