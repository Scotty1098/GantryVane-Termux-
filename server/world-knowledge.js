const crypto = require("crypto");
const catalog = require("../shared/knowledge-catalog.json");
const { queryAll } = require("./query");
const { runMath } = require("./math-engine");
const { wikipediaSearch, wikidataSearch, assertPublicUrl } = require("./world-research");
const { residentPrompt, SHARED_CORE } = require("./resident-core");
const { safetyProblem } = require("./safety-rails");
const { blueprintSvg, boxStl } = require("./blueprints");
const { isAIConfigured, completeChat } = require("./ai-provider");
const { logAIError } = require("./ai-errors");

function newId(prefix) {
  return prefix + "_" + crypto.randomBytes(6).toString("hex");
}

function eraForYear(year) {
  const value = Number(year);
  if (value < -1e8) return "cosmic";
  if (value < -10000) return "prehistoric";
  if (value < -500) return "ancient";
  if (value < 500) return "classical";
  if (value < 1400) return "medieval";
  if (value < 1750) return "early-modern";
  if (value < 1900) return "industrial";
  if (value < 2000) return "modern";
  if (value < 2100) return "present";
  return "future";
}

function residentById(id) {
  return catalog.residents.find(item => item.id === id) || null;
}

function localResidentReply(resident, message, era, sources) {
  const cite = sources[0] ? ` Source: ${sources[0].title} (${sources[0].url}).` : "";
  return `${resident.name}, ${resident.role}, speaking as simulated AI in the ${era} context. ${resident.role} work here is educational and practical. You asked: ${message.slice(0, 240)}. I can help research, calculate with the math engine, and turn a safe idea into a build brief.${cite} I am not conscious.`;
}

async function maybeModelReply(instructions, message) {
  if (!isAIConfigured()) return null;
  try {
    const text = await completeChat({
      instructions,
      input: [{ role: "user", content: message }]
    });
    return text || null;
  } catch (error) {
    logAIError("World resident diagnostic:", error);
    return null;
  }
}

function registerWorldKnowledge(app, { db, save, queryOne, authenticate, aiGuards }) {
  const { replyLanguageInstruction } = require("./languages");
  const talkGuards = aiGuards ? [aiGuards.minuteLimiter, authenticate, aiGuards.dailyCapGuard] : [authenticate];
  app.get("/api/world/catalog", (req, res) => {
    res.json({ catalog, sharedCore: SHARED_CORE });
  });

  app.get("/api/world/timeline", (req, res) => {
    const era = typeof req.query.era === "string" ? req.query.era : "";
    const rows = era
      ? queryAll(db, "SELECT * FROM world_timeline WHERE era = ? ORDER BY year ASC", [era])
      : queryAll(db, "SELECT * FROM world_timeline ORDER BY year ASC");
    res.json({
      events: rows.map(row => ({
        ...row,
        citations: JSON.parse(row.citations_json || "[]"),
        badge: row.status === "ai_generated" || row.status === "cross_checked"
          ? "AI-generated, may contain errors"
          : row.status
      }))
    });
  });

  app.get("/api/world/learned", (req, res) => {
    res.json({ feed: queryAll(db, "SELECT * FROM world_learned_feed ORDER BY created_at DESC LIMIT 30") });
  });

  app.post("/api/math", authenticate, (req, res) => {
    try {
      res.json({ success: true, ...runMath(req.body || {}) });
    } catch (error) {
      res.status(400).json({ success: false, error: error.message || "Math request failed." });
    }
  });

  app.post("/api/ai/reports", authenticate, (req, res) => {
    const reason = typeof req.body.reason === "string" ? req.body.reason.trim().slice(0, 240) : "";
    const excerpt = typeof req.body.reply === "string" ? req.body.reply.trim().slice(0, 1000) : "";
    const source = typeof req.body.source === "string" ? req.body.source.slice(0, 40) : "chat";
    if (!reason || !excerpt) return res.status(400).json({ error: "A reason and the reply text are required." });
    db.run(
      "INSERT INTO ai_reply_reports (user_id, source, message_id, reply_excerpt, reason) VALUES (?, ?, ?, ?, ?)",
      [req.user.id, source, String(req.body.messageId || "").slice(0, 80), excerpt, reason]
    );
    save();
    res.status(201).json({ success: true });
  });

  app.post("/api/world/consent", authenticate, (req, res) => {
    const consent = req.body && req.body.consent ? 1 : 0;
    db.run(
      "INSERT INTO world_user_consent (user_id, memory_consent, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP) ON CONFLICT(user_id) DO UPDATE SET memory_consent = excluded.memory_consent, updated_at = CURRENT_TIMESTAMP",
      [req.user.id, consent]
    );
    save();
    res.json({ success: true, consent: Boolean(consent) });
  });

  app.delete("/api/world/memory", authenticate, (req, res) => {
    db.run("DELETE FROM world_resident_memory WHERE user_id = ?", [req.user.id]);
    save();
    res.json({ success: true });
  });

  app.get("/api/world/residents/:id/self", authenticate, (req, res) => {
    const resident = residentById(req.params.id);
    if (!resident) return res.status(404).json({ error: "Resident not found." });
    const state = queryOne("SELECT * FROM world_resident_state WHERE resident_id = ?", [resident.id]);
    const memories = queryAll(db, "SELECT kind, content, created_at FROM world_resident_memory WHERE resident_id = ? AND (user_id IS NULL OR user_id = ?) ORDER BY created_at DESC LIMIT 8", [resident.id, req.user.id]);
    res.json({
      resident,
      simulated: true,
      conscious: false,
      note: "This resident is simulated AI. It is not conscious.",
      mood: state ? state.mood : "calm",
      reflection: state ? state.reflection : "I am new here and still gathering notes.",
      goals: state ? JSON.parse(state.goals_json || "[]") : ["Advance my field", "Help people build"],
      memories
    });
  });

  app.post("/api/world/residents/:id/talk", ...talkGuards, async (req, res) => {
    const resident = residentById(req.params.id);
    const message = typeof req.body.message === "string" ? req.body.message.trim() : "";
    const era = typeof req.body.era === "string" ? req.body.era.slice(0, 40) : "present";
    if (!resident) return res.status(404).json({ error: "Resident not found." });
    if (!message || message.length > 2000) return res.status(400).json({ error: "A message is required." });
    const blocked = safetyProblem(message);
    if (blocked) return res.status(400).json({ error: blocked });

    let sources = [];
    const researchMatch = message.match(/^(?:please\s+)?(?:go\s+)?research\s+(.+)$/i);
    if (researchMatch) {
      try {
        sources = await wikipediaSearch(researchMatch[1]);
        const wiki = await wikidataSearch(researchMatch[1]);
        sources = sources.concat(wiki).slice(0, 4);
      } catch (error) {
        sources = [];
      }
    }

    const instructions = residentPrompt(resident, era) + (sources.length ? " Use these sources and cite them: " + JSON.stringify(sources) : "") + replyLanguageInstruction(req.body.replyLanguage || req.body.language);
    const modelReply = await maybeModelReply(instructions, message);
    const reply = modelReply || localResidentReply(resident, message, era, sources);

    const consent = queryOne("SELECT memory_consent FROM world_user_consent WHERE user_id = ?", [req.user.id]);
    if (consent && consent.memory_consent) {
      db.run(
        "INSERT INTO world_resident_memory (id, resident_id, user_id, kind, content, importance, era) VALUES (?, ?, ?, 'episodic', ?, 0.6, ?)",
        [newId("mem"), resident.id, req.user.id, message.slice(0, 400), era]
      );
    }

    let added = null;
    if (researchMatch && sources[0]) {
      const title = sources[0].title.slice(0, 120);
      const existing = queryOne("SELECT id FROM world_timeline WHERE lower(title) = lower(?)", [title]);
      if (!existing) {
        added = {
          id: newId("ai"),
          year: new Date().getFullYear(),
          title,
          summary: sources[0].snippet.slice(0, 400),
          domain: resident.domain,
          location: "public sources",
          era: "present",
          source_hint: "Wikipedia or Wikidata",
          created_by: resident.name,
          status: "ai_generated",
          citations: sources.map(item => item.url),
          snippet: sources[0].snippet.slice(0, 280),
          confidence: 0.55
        };
        db.run(
          `INSERT INTO world_timeline (id, year, title, summary, domain, location, era, source_hint, created_by, status, citations_json, snippet, confidence)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [added.id, added.year, added.title, added.summary, added.domain, added.location, added.era, added.source_hint, added.created_by, added.status, JSON.stringify(added.citations), added.snippet, added.confidence]
        );
        db.run(
          "INSERT INTO world_learned_feed (id, resident_id, kind, title, body, ref_id) VALUES (?, ?, 'timeline', ?, ?, ?)",
          [newId("feed"), resident.id, added.title, added.summary, added.id]
        );
      }
    }

    const conversation = queryOne("SELECT id FROM personal_ai_conversations WHERE user_id = ? ORDER BY id DESC LIMIT 1", [req.user.id]);
    if (conversation) {
      db.run("INSERT INTO personal_ai_messages (conversation_id, user_id, role, content) VALUES (?, ?, 'user', ?)", [conversation.id, req.user.id, resident.name + ": " + message]);
      db.run("INSERT INTO personal_ai_messages (conversation_id, user_id, role, content) VALUES (?, ?, 'assistant', ?)", [conversation.id, req.user.id, reply]);
    }

    save();
    res.json({
      reply,
      resident: resident.name,
      sources,
      added,
      badge: added ? "AI-generated, may contain errors" : null,
      simulated: true
    });
  });

  app.post("/api/world/research", authenticate, async (req, res) => {
    const query = typeof req.body.query === "string" ? req.body.query.trim() : "";
    if (!query) return res.status(400).json({ error: "A research query is required." });
    const blocked = safetyProblem(query);
    if (blocked) return res.status(400).json({ error: blocked });
    try {
      if (req.body.url) await assertPublicUrl(String(req.body.url));
      const wikipedia = await wikipediaSearch(query);
      const wikidata = await wikidataSearch(query);
      res.json({ wikipedia, wikidata });
    } catch (error) {
      res.status(400).json({ error: error.message || "Research failed." });
    }
  });

  app.get("/api/world/projects", authenticate, (req, res) => {
    res.json({ projects: queryAll(db, "SELECT * FROM world_projects WHERE user_id = ? ORDER BY updated_at DESC", [req.user.id]) });
  });

  app.post("/api/world/projects", authenticate, (req, res) => {
    const title = typeof req.body.title === "string" ? req.body.title.trim().slice(0, 120) : "";
    const field = typeof req.body.field === "string" ? req.body.field.trim().slice(0, 40) : "computing";
    const body = typeof req.body.body === "string" ? req.body.body.trim().slice(0, 4000) : "";
    const blocked = safetyProblem(title + " " + body);
    if (!title) return res.status(400).json({ error: "A project title is required." });
    if (blocked) return res.status(400).json({ error: blocked });
    const id = newId("proj");
    const speculative = req.body.speculative ? 1 : 0;
    db.run(
      "INSERT INTO world_projects (id, user_id, title, field, stage, body, speculative) VALUES (?, ?, ?, ?, 'idea', ?, ?)",
      [id, req.user.id, title, field, body, speculative]
    );
    save();
    res.status(201).json({ project: queryOne("SELECT * FROM world_projects WHERE id = ?", [id]) });
  });

  app.post("/api/world/projects/:id/advance", authenticate, async (req, res) => {
    const project = queryOne("SELECT * FROM world_projects WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
    if (!project) return res.status(404).json({ error: "Project not found." });
    const stages = ["idea", "research", "critique", "feasibility", "brief", "bom", "guide", "blueprint", "progress", "built"];
    const next = stages[Math.min(stages.length - 1, stages.indexOf(project.stage) + 1)];
    let body = project.body;
    if (next === "research") {
      try {
        const hits = await wikipediaSearch(project.title);
        body += "\n\nResearch:\n" + hits.map(hit => `${hit.title}: ${hit.snippet} (${hit.url})`).join("\n");
      } catch {
        body += "\n\nResearch: public sources were unavailable. Try again later.";
      }
    }
    if (next === "feasibility") body += "\n\nFeasibility: suitable for a home maker bench if tools, cost, and safety stay modest. Label anything larger as concept/speculative.";
    if (next === "bom") body += "\n\nBOM: generic printed body, M3 fasteners, optional microcontroller and sensor. No brand names required.";
    if (next === "guide") body += "\n\nGuide: measure, print the body, dry-fit, assemble, test at low power, record notes.";
    if (next === "built") {
      db.run(
        `INSERT INTO world_timeline (id, year, title, summary, domain, location, era, source_hint, created_by, status, citations_json, snippet, confidence)
         VALUES (?, ?, ?, ?, ?, ?, 'present', 'community build', 'community', 'built', '[]', '', 0.7)`,
        [newId("built"), new Date().getFullYear(), project.title, "Built by the community.", project.field, "Innovation Quarter"]
      );
    }
    db.run("UPDATE world_projects SET stage = ?, body = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [next, body, project.id]);
    save();
    res.json({ project: queryOne("SELECT * FROM world_projects WHERE id = ?", [project.id]) });
  });

  app.post("/api/world/blueprint", authenticate, (req, res) => {
    const blocked = safetyProblem(JSON.stringify(req.body || {}));
    if (blocked) return res.status(400).json({ error: blocked });
    const svg = blueprintSvg({
      title: req.body.title,
      author: req.body.author,
      width: req.body.width,
      depth: req.body.depth,
      height: req.body.height
    });
    res.json({ svg, stl: boxStl(req.body || {}) });
  });

  app.post("/api/world/visit", authenticate, (req, res) => {
    const eventId = String(req.body.eventId || "");
    const event = queryOne("SELECT id, title, summary FROM world_timeline WHERE id = ?", [eventId]);
    if (!event) return res.status(404).json({ error: "Event not found." });
    db.run("INSERT INTO world_visits (user_id, event_id) VALUES (?, ?)", [req.user.id, event.id]);
    db.run("INSERT INTO personal_notes (user_id, title, body) VALUES (?, ?, ?)", [req.user.id, "Visited: " + event.title, event.summary]);
    save();
    res.json({ success: true });
  });

  app.get("/api/world/languages", authenticate, (req, res) => {
    res.json({ languages: queryAll(db, "SELECT id, name, grammar, docs, created_at FROM world_languages WHERE user_id = ? ORDER BY created_at DESC", [req.user.id]) });
  });

  app.post("/api/world/languages", authenticate, (req, res) => {
    const name = typeof req.body.name === "string" ? req.body.name.trim().slice(0, 40) : "";
    const grammar = typeof req.body.grammar === "string" ? req.body.grammar.trim().slice(0, 4000) : "";
    const docs = typeof req.body.docs === "string" ? req.body.docs.trim().slice(0, 4000) : "";
    if (!name || !grammar) return res.status(400).json({ error: "A language name and grammar notes are required." });
    const id = newId("lang");
    db.run("INSERT INTO world_languages (id, user_id, name, grammar, docs) VALUES (?, ?, ?, ?, ?)", [id, req.user.id, name, grammar, docs]);
    save();
    res.status(201).json({ id, name });
  });
}

module.exports = { registerWorldKnowledge, eraForYear };
