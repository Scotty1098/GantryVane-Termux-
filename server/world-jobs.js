const crypto = require("crypto");
const catalog = require("../shared/knowledge-catalog.json");
const { queryAll } = require("./query");
const { safetyProblem } = require("./safety-rails");
const { isAIConfigured, completeChat } = require("./ai-provider");
const { logAIError } = require("./ai-errors");
const { postLiveNote, scrubLiveText } = require("./live-notes");
const { residentPrompt } = require("./resident-core");

const JOB_TIMEOUT_MS = 30000;

function newId() {
  return "job_" + crypto.randomBytes(8).toString("hex");
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function rateLimitMax() {
  const value = Number(process.env.WORLD_JOB_RATE_LIMIT);
  return Number.isFinite(value) && value > 0 ? value : 5;
}

function dailyCap() {
  const value = Number(process.env.WORLD_JOB_DAILY_CAP);
  return Number.isFinite(value) && value > 0 ? value : 20;
}

function parseJobTask(raw) {
  const text = String(raw || "").trim();
  const slash = text.match(/^\/job\s+([\s\S]+)$/i);
  return (slash ? slash[1] : text).trim();
}

function jobProblem(task) {
  const blocked = safetyProblem(task);
  if (blocked) return blocked;
  if (/\b(illegal|crime|steal|hack into|phishing|fraud|scam)\b/i.test(task)) {
    return "That job is blocked. AI World does not help with illegal or harmful work.";
  }
  if (/\b(impersonate|impersonating|pretend to be|pose as|act as if you are)\b/i.test(task)) {
    return "That job is blocked. Residents do not impersonate real people, companies, or agencies.";
  }
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(task) || /\b\d{3}-\d{2}-\d{4}\b/.test(task)) {
    return "That job is blocked. Do not include real people's personal data.";
  }
  if (/\b(start print|send g-?code|unlock the door|home assistant|bluetooth write|flash the (light|torch)|control (the )?(printer|device|hardware))\b/i.test(task)) {
    return "Real device or hardware actions need the founder device bridge, a preview, an explicit confirm, and Emergency Stop. This job will not touch hardware.";
  }
  return null;
}

function pickResident(task, requested) {
  if (requested) {
    const found = catalog.residents.find(item => item.id === requested);
    if (found) return found;
  }
  const lower = task.toLowerCase();
  return catalog.residents.find(item => lower.includes(item.domain) || lower.includes(item.role.toLowerCase()) || lower.includes(item.name.toLowerCase()))
    || catalog.residents.find(item => item.id === "aria")
    || catalog.residents[0];
}

function publicJob(row) {
  return {
    id: row.id,
    residentId: row.resident_id,
    task: row.task,
    status: row.status,
    progress: row.progress,
    result: row.result,
    error: row.error,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function checkRate(db, userId) {
  const rows = queryAll(db, "SELECT created_at FROM world_jobs WHERE user_id = ?", [userId]);
  const recent = rows.filter(row => Date.now() - new Date(row.created_at).getTime() < 60 * 1000);
  return recent.length < rateLimitMax();
}

function usageCount(db, userId) {
  const row = queryAll(db, "SELECT count FROM world_job_usage WHERE user_id = ? AND day = ?", [userId, today()])[0];
  return row ? Number(row.count) : 0;
}

function bumpUsage(db, userId) {
  const day = today();
  const current = usageCount(db, userId);
  if (current) {
    db.run("UPDATE world_job_usage SET count = ? WHERE user_id = ? AND day = ?", [current + 1, userId, day]);
  } else {
    db.run("INSERT INTO world_job_usage (user_id, day, count) VALUES (?, ?, 1)", [userId, day]);
  }
}

async function withTimeout(promise, ms) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          const error = new Error("The AI job timed out.");
          error.status = 504;
          reject(error);
        }, ms);
      })
    ]);
  } finally {
    clearTimeout(timer);
  }
}

async function runJob(db, save, job, resident) {
  db.run(
    "UPDATE world_jobs SET status = 'working', progress = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
    ["Resident started the job.", job.id]
  );
  save();
  postLiveNote(db, save, {
    resident,
    kind: "job",
    body: resident.name + " is working on a queued learning job in the " + resident.domain + " district."
  });

  let result = resident.name + ", a simulated " + resident.role + ", finished a local study job: " + job.task.slice(0, 240) + ". I am not conscious.";
  if (isAIConfigured()) {
    try {
      const reply = await withTimeout(completeChat({
        instructions: residentPrompt(resident, "present") +
          " Complete the user's job as educational help. Keep science, theory, and fiction labeled. Do not include personal data.",
        input: [{ role: "user", content: job.task }]
      }), JOB_TIMEOUT_MS);
      if (reply) result = reply;
    } catch (error) {
      logAIError("World job diagnostic:", error);
      db.run(
        "UPDATE world_jobs SET status = 'failed', error = ?, progress = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        ["The AI job could not finish.", "Job failed.", job.id]
      );
      save();
      postLiveNote(db, save, {
        resident,
        kind: "job",
        body: resident.name + " could not finish a job and marked it failed."
      });
      return queryAll(db, "SELECT * FROM world_jobs WHERE id = ?", [job.id])[0];
    }
  }

  const cleanResult = scrubLiveText(result).slice(0, 2000) || result.slice(0, 2000);
  db.run(
    "UPDATE world_jobs SET status = 'done', result = ?, progress = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
    [cleanResult, "Job finished.", job.id]
  );
  save();
  postLiveNote(db, save, {
    resident,
    kind: "learning",
    body: resident.name + " finished a job and added a public progress note. Result summary stays free of private user data."
  });
  return queryAll(db, "SELECT * FROM world_jobs WHERE id = ?", [job.id])[0];
}

function registerWorldJobRoutes(app, { db, save, queryOne, authenticate }) {
  app.post("/api/world/jobs", authenticate, async (req, res) => {
    const task = parseJobTask(req.body.task || req.body.command || req.body.message || "");
    if (!task || task.length > 1000) {
      return res.status(400).json({ success: false, error: "A job task of up to 1000 characters is required." });
    }
    const blocked = jobProblem(task);
    if (blocked) return res.status(400).json({ success: false, error: blocked });
    if (!checkRate(db, req.user.id)) {
      return res.status(429).json({ success: false, error: "Job commands are rate-limited. Wait a minute and try again." });
    }
    if (usageCount(db, req.user.id) >= dailyCap()) {
      return res.status(429).json({ success: false, error: "Daily job cap reached for this account." });
    }

    const resident = pickResident(task, typeof req.body.residentId === "string" ? req.body.residentId : "");
    const id = newId();
    db.run(
      `INSERT INTO world_jobs (id, user_id, resident_id, task, status, progress)
       VALUES (?, ?, ?, ?, 'queued', 'Job queued.')`,
      [id, req.user.id, resident.id, task]
    );
    bumpUsage(db, req.user.id);
    save();
    postLiveNote(db, save, {
      resident,
      kind: "job",
      body: resident.name + " queued a user job. Private request details are not published."
    });

    const queued = queryOne("SELECT * FROM world_jobs WHERE id = ?", [id]);
    res.status(201).json({ success: true, job: publicJob(queued) });
    setImmediate(() => {
      runJob(db, save, { id, task }, resident).catch(error => {
        logAIError("World job diagnostic:", error);
        db.run(
          "UPDATE world_jobs SET status = 'failed', error = ?, progress = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
          ["The AI job could not finish.", "Job failed.", id]
        );
        save();
      });
    });
  });

  app.get("/api/world/jobs", authenticate, (req, res) => {
    const jobs = queryAll(
      db,
      "SELECT * FROM world_jobs WHERE user_id = ? ORDER BY created_at DESC LIMIT 40",
      [req.user.id]
    ).map(publicJob);
    res.json({ success: true, jobs, dailyCap: dailyCap(), usedToday: usageCount(db, req.user.id) });
  });

  app.get("/api/world/jobs/:id", authenticate, (req, res) => {
    const job = queryOne("SELECT * FROM world_jobs WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
    if (!job) return res.status(404).json({ success: false, error: "Job not found." });
    res.json({ success: true, job: publicJob(job) });
  });

  app.post("/api/world/jobs/:id/save-note", authenticate, (req, res) => {
    const job = queryOne("SELECT * FROM world_jobs WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
    if (!job) return res.status(404).json({ success: false, error: "Job not found." });
    if (job.status !== "done" || !job.result) {
      return res.status(400).json({ success: false, error: "Only a finished job can be saved to Notes." });
    }
    const title = ("Job: " + job.task).slice(0, 120);
    db.run(
      "INSERT INTO personal_notes (user_id, title, body) VALUES (?, ?, ?)",
      [req.user.id, title, job.result.slice(0, 8000)]
    );
    save();
    const note = queryOne(
      "SELECT id, title, body, created_at FROM personal_notes WHERE user_id = ? ORDER BY id DESC LIMIT 1",
      [req.user.id]
    );
    res.status(201).json({ success: true, note });
  });
}

module.exports = {
  registerWorldJobRoutes,
  parseJobTask,
  jobProblem,
  rateLimitMax,
  dailyCap
};
