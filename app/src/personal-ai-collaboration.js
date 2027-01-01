const TOKEN_KEY = "gv_session_token";

async function request(path, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) throw new Error("Please sign in to use GANTRY Collaboration.");
  let response;
  try {
    response = await fetch(path, {
      ...options,
      headers: {
        Authorization: "Bearer " + token,
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {})
      }
    });
  } catch {
    throw new Error("Could not reach GANTRY. Check your connection and try again.");
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Collaboration request failed.");
  return result;
}

function node(tag, value, className) {
  const item = document.createElement(tag);
  if (value !== undefined && value !== null) item.textContent = String(value);
  if (className) item.className = className;
  return item;
}

function pretty(value) {
  return String(value || "").replaceAll("_", " ");
}

export function bindCollaborationPanel() {
  const panel = document.querySelector("#gantryCollaborationPanel");
  if (!panel || panel.dataset.bound === "true") return;
  panel.dataset.bound = "true";

  const roster = panel.querySelector("#gantryAgentRoster");
  const taskForm = panel.querySelector("#gantryCollaborationForm");
  const taskInput = panel.querySelector("#gantryCollaborationTask");
  const status = panel.querySelector("#gantryCollaborationStatus");
  const resultHost = panel.querySelector("#gantryCollaborationResult");
  const history = panel.querySelector("#gantryCollaborationHistory");
  const refreshButton = panel.querySelector("#gantryCollaborationRefresh");
  let agents = [];

  function report(message, error = false) {
    status.textContent = message;
    status.dataset.state = error ? "error" : "ready";
  }

  function renderAgents() {
    roster.replaceChildren();
    if (!agents.length) {
      roster.appendChild(node("p", "No specialist agents are currently listed by this deployment.", "gantry-small"));
      return;
    }
    for (const agent of agents) {
      const card = node("article", undefined, "gantry-panel");
      const heading = node("h3", agent.name);
      const role = node("p", agent.role || "Specialist agent", "gantry-small");
      const state = node("p",
        "Provider: " + pretty(agent.status) +
        " · " + (agent.configured ? "credentials configured" : "not configured") +
        " · " + (agent.assigned ? "assigned to your workspace" : "not assigned"),
        "gantry-small");
      const controls = node("div", undefined, "gantry-timer-actions");
      const assign = node("button", agent.assigned ? "Unassign" : "Assign");
      assign.type = "button";
      assign.addEventListener("click", async () => {
        assign.disabled = true;
        try {
          const result = await request("/api/personal-ai/collaboration/agents/" + encodeURIComponent(agent.id) + "/assignment", {
            method: "POST",
            body: JSON.stringify({ enabled: !agent.assigned })
          });
          agent.assigned = result.assigned;
          renderAgents();
          report(agent.name + (agent.assigned ? " assigned." : " unassigned."));
        } catch (error) { report(error.message, true); assign.disabled = false; }
      });
      controls.appendChild(assign);

      const test = node("button", "Test connection");
      test.type = "button";
      test.disabled = !agent.configured;
      test.title = agent.configured ? "Send one small live provider test request" : "Provider credentials or settings are not configured";
      test.addEventListener("click", async () => {
        test.disabled = true;
        report("Testing " + agent.name + " with one live provider request…");
        try {
          const result = await request("/api/personal-ai/collaboration/agents/" + encodeURIComponent(agent.id) + "/test", {
            method: "POST",
            body: JSON.stringify({})
          });
          report(agent.name + ": " + result.message);
        } catch (error) { report(error.message, true); }
        finally { test.disabled = !agent.configured; }
      });
      controls.appendChild(test);
      card.append(heading, role, state, controls);
      roster.appendChild(card);
    }
  }

  function renderSynthesis(synthesis) {
    const section = node("section", undefined, "gantry-panel");
    section.appendChild(node("h3", "VANE synthesis"));
    if (!synthesis) {
      section.appendChild(node("p", "No synthesis was returned.", "gantry-small"));
      return section;
    }
    const summary = synthesis.answer || synthesis.summary || "No synthesis text was returned.";
    section.appendChild(node("p", summary));
    if (synthesis.confidence) section.appendChild(node("p", "Confidence: " + synthesis.confidence + " — " + (synthesis.confidenceReason || ""), "gantry-small"));
    for (const [label, values] of [
      ["Agreements", synthesis.agreements],
      ["Evidence gaps", synthesis.evidenceGaps],
      ["Potential disagreement signals", synthesis.potentialDisagreementSignals]
    ]) {
      if (!Array.isArray(values) || !values.length) continue;
      section.appendChild(node("strong", label));
      const list = node("ul");
      for (const value of values) {
        const description = typeof value === "string" ? value : [value.agentName, pretty(value.signal)].filter(Boolean).join(": ");
        list.appendChild(node("li", description));
      }
      section.appendChild(list);
    }
    if (Array.isArray(synthesis.disagreements) && synthesis.disagreements.length) {
      section.appendChild(node("strong", "Disagreements"));
      for (const item of synthesis.disagreements) {
        section.appendChild(node("p", (item.claim || "Claim") + ": " + JSON.stringify(item.positions || []) + " (" + pretty(item.resolution_status) + ")"));
      }
    }
    section.appendChild(node("p", "Synthesis provider: " + pretty(synthesis.synthesisAgent?.status || "not reported") + ". Agent outputs are proposals and require your review.", "gantry-small"));
    return section;
  }

  function renderTaskDetail(detail, target = resultHost) {
    target.replaceChildren();
    const task = detail.task;
    target.appendChild(node("h3", "Collaboration task #" + task.id));
    target.appendChild(node("p", task.task));
    target.appendChild(node("p", "Execution status: " + pretty(task.status), "gantry-small"));
    target.appendChild(renderSynthesis(detail.synthesis));
    target.appendChild(node("h3", "Specialist contributions"));
    if (!detail.runs?.length) target.appendChild(node("p", "No specialist output was saved.", "gantry-small"));
    for (const run of detail.runs || []) {
      const card = node("article", undefined, "gantry-panel");
      card.append(node("h4", run.agentName), node("p", "Status: " + pretty(run.status), "gantry-small"));
      if (run.output) card.appendChild(node("p", run.output));
      if (run.error) card.appendChild(node("p", run.error, "gantry-small"));
      target.appendChild(card);
    }
    if (detail.messages?.length) {
      target.appendChild(node("h3", "Agent handoffs"));
      for (const message of detail.messages) {
        const handoff = node("article", undefined, "gantry-panel");
        handoff.append(
          node("p", pretty(message.fromAgentId) + " → " + pretty(message.toAgentId), "gantry-small"),
          node("p", message.content)
        );
        target.appendChild(handoff);
      }
    }
    if (detail.auditTrail?.length) {
      target.appendChild(node("h3", "Collaboration audit trail"));
      for (const entry of detail.auditTrail) {
        const details = entry.details && typeof entry.details === "object" ? JSON.stringify(entry.details) : "{}";
        target.appendChild(node("p", pretty(entry.event) + " · " + (entry.createdAt || "") + " · " + details, "gantry-small"));
      }
    }
    if (detail.reviews?.length) {
      const review = detail.reviews[detail.reviews.length - 1];
      target.appendChild(node("p", "Your final review: " + pretty(review.decision) + (review.notes ? " — " + review.notes : ""), "gantry-small"));
    } else if (["completed", "partial"].includes(task.status)) {
      const reviewForm = node("div", undefined, "gantry-panel");
      reviewForm.appendChild(node("strong", "Human review required"));
      reviewForm.appendChild(node("p", "Approve or reject this proposal. This records your review only; it does not execute external actions.", "gantry-small"));
      const notes = node("textarea");
      notes.maxLength = 1000;
      notes.rows = 3;
      notes.placeholder = "Optional review notes";
      const actions = node("div", undefined, "gantry-timer-actions");
      for (const decision of ["approved", "rejected"]) {
        const button = node("button", decision === "approved" ? "Approve proposal" : "Reject proposal");
        button.type = "button";
        button.addEventListener("click", async () => {
          button.disabled = true;
          try {
            await request("/api/personal-ai/collaboration/tasks/" + task.id + "/review", {
              method: "POST",
              body: JSON.stringify({ decision, notes: notes.value.trim() })
            });
            report("Your " + decision + " review was recorded. No external action was performed.");
            await loadTask(task.id);
            await loadHistory();
          } catch (error) { report(error.message, true); button.disabled = false; }
        });
        actions.appendChild(button);
      }
      reviewForm.append(notes, actions);
      target.appendChild(reviewForm);
    }
  }

  async function loadTask(id) {
    const detail = await request("/api/personal-ai/collaboration/tasks/" + id);
    renderTaskDetail(detail);
    return detail;
  }

  async function loadHistory() {
    history.replaceChildren();
    try {
      const result = await request("/api/personal-ai/collaboration/tasks?limit=20");
      if (!result.tasks?.length) {
        history.appendChild(node("p", "No collaboration tasks yet.", "gantry-small"));
        return;
      }
      for (const task of result.tasks) {
        const button = node("button", "#" + task.id + " · " + task.task.slice(0, 100) + " · " + pretty(task.status));
        button.type = "button";
        button.addEventListener("click", async () => {
          button.disabled = true;
          try { await loadTask(task.id); report("Loaded collaboration task #" + task.id + "."); }
          catch (error) { report(error.message, true); }
          finally { button.disabled = false; }
        });
        history.appendChild(button);
      }
    } catch (error) { history.appendChild(node("p", error.message, "gantry-small")); }
  }

  async function loadAgents() {
    report("Loading specialist roster…");
    try {
      const result = await request("/api/personal-ai/collaboration/agents");
      agents = Array.isArray(result.agents) ? result.agents : [];
      renderAgents();
      const assigned = agents.filter(agent => agent.assigned).length;
      report(assigned + " of " + agents.length + " listed agents assigned. Provider status is not live-verified until you test it.");
    } catch (error) {
      roster.replaceChildren(node("p", error.message, "gantry-small"));
      report(error.message, true);
    }
  }

  taskForm.addEventListener("submit", async event => {
    event.preventDefault();
    const task = taskInput.value.trim();
    if (!task) { report("Describe the work for your specialist agents.", true); return; }
    const submit = taskForm.querySelector("button[type=submit]");
    submit.disabled = true;
    resultHost.replaceChildren(node("p", "Running assigned specialists in sequence. This can take a little while…", "gantry-small"));
    report("Starting collaboration task…");
    try {
      const result = await request("/api/personal-ai/collaboration/tasks", {
        method: "POST",
        body: JSON.stringify({ task })
      });
      taskInput.value = "";
      await loadTask(result.taskId);
      await loadHistory();
      report("Collaboration finished with status: " + pretty(result.status) + ". Review the proposals below.");
    } catch (error) {
      resultHost.replaceChildren(node("p", error.message, "gantry-small"));
      report(error.message, true);
    } finally { submit.disabled = false; }
  });

  refreshButton.addEventListener("click", async () => {
    await Promise.all([loadAgents(), loadHistory()]);
  });

  async function delegateTask(task) {
    const cleanTask = String(task || "").trim();
    if (!cleanTask) throw new Error("Describe the work for your specialist agents.");
    resultHost.replaceChildren(node("p", "Running assigned specialists in sequence. This can take a little while…", "gantry-small"));
    report("Starting collaboration task from your assistant conversation…");
    const result = await request("/api/personal-ai/collaboration/tasks", {
      method: "POST",
      body: JSON.stringify({ task: cleanTask })
    });
    await loadTask(result.taskId);
    await loadHistory();
    report("Collaboration finished with status: " + pretty(result.status) + ". Review the proposals below.");
    return result;
  }

  loadAgents();
  loadHistory();
  return { delegateTask };
}
