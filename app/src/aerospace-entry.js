import "./aerospace-workspaces.css";

const workspaces = {
  nasa: {
    name: "NASA",
    eyebrow: "SPACE & AEROSPACE / NASA WORKSPACE",
    subtitle: "Science • Aeronautics • Human Exploration • Space Operations • Technology",
    role: "NASA Research & Mission Systems Copilot",
    description: "Supports open-science research, mission concept development, systems engineering, data discovery and technical documentation.",
    areas: [
      ["Science & Earth Observation", "Discover public datasets, compare observations, prepare reproducible analysis plans and summarize scientific literature."],
      ["Human Exploration & Artemis", "Draft mission concepts, crew-support studies, surface-system requirements, logistics assumptions and risk registers."],
      ["Space Operations", "Organize public mission information, orbital research, operations concepts, communications planning and anomaly-analysis checklists."],
      ["Aeronautics", "Support aircraft-performance research, flight-test planning, safety-case drafting and sustainable-aviation studies."],
      ["Space Technology", "Compare propulsion, power, robotics, materials, autonomy and life-support concepts using traceable evidence."],
      ["Mission Assurance", "Prepare requirements traceability, verification matrices, hazard logs, configuration notes and review packages."]
    ],
    tasks: [
      "Create a research brief from public NASA sources",
      "Build a mission concept and requirements tree",
      "Find public datasets for a science question",
      "Draft a systems-engineering trade study",
      "Prepare a verification and risk register",
      "Summarize a public mission or spacecraft"
    ],
    sources: [
      ["NASA mission directorates", "https://www.nasa.gov/directorates/"],
      ["NASA open data catalog", "https://data.nasa.gov/"],
      ["NASA API portal", "https://api.nasa.gov/"],
      ["JPL Solar System Dynamics", "https://ssd.jpl.nasa.gov/"]
    ],
    notice: "NASA public-data workspace only. It is not a NASA account, internal network, mission-control console or authorized flight system."
  },
  spacex: {
    name: "SpaceX",
    eyebrow: "SPACE & AEROSPACE / SPACEX WORKSPACE",
    subtitle: "Launch • Reusable Vehicles • Dragon • Starship • Starlink • Manufacturing",
    role: "SpaceX Launch & Vehicle Engineering Copilot",
    description: "Supports launch-service research, vehicle engineering studies, payload planning, reusability analysis, manufacturing workflows and public mission intelligence.",
    areas: [
      ["Launch & Mission Design", "Structure launch objectives, payload constraints, mission phases, public schedule research and launch-readiness review checklists."],
      ["Falcon & Reusability", "Organize reusable-launch-system trade studies, turnaround metrics, refurbishment plans and publicly documented vehicle information."],
      ["Dragon & Human Spaceflight", "Support crew/cargo mission documentation, spacecraft subsystem studies, life-support research and training-material drafts."],
      ["Starship & Super Heavy", "Develop conceptual requirements, vehicle architecture comparisons, test-plan templates and surface/logistics studies."],
      ["Starlink & Satellite Systems", "Support constellation research, communications architecture studies, coverage analysis concepts and satellite lifecycle documentation."],
      ["Manufacturing & Quality", "Prepare process maps, supplier-risk registers, nonconformance workflows, inspection plans and configuration-control documents."]
    ],
    tasks: [
      "Create a launch mission planning brief",
      "Compare reusable vehicle architectures",
      "Draft a payload integration checklist",
      "Prepare a vehicle systems trade study",
      "Build a manufacturing quality plan",
      "Summarize public Starlink or Dragon information"
    ],
    sources: [
      ["SpaceX official site", "https://www.spacex.com/"],
      ["SpaceX launch information", "https://www.spacex.com/launches/"],
      ["SpaceX human spaceflight", "https://www.spacex.com/humanspaceflight"],
      ["SpaceX Starship", "https://www.spacex.com/vehicles/starship/"]
    ],
    notice: "Public-information workspace only. It is not a SpaceX employee account, internal engineering system, launch console, vehicle command link or authorized telemetry feed."
  }
};

const app = document.querySelector("#app");
let observer;

function safeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function renderWorkspace(kind) {
  const item = workspaces[kind];
  if (!item || !app) return;
  app.innerHTML = `
    <section class="aero-shell">
      <header class="aero-header">
        <div>
          <p class="aero-eyebrow">${item.eyebrow}</p>
          <h1>${item.name} Mission Workspace</h1>
          <p>${item.subtitle}</p>
        </div>
        <button type="button" data-route="home">← Main Dashboard</button>
      </header>
      <div class="aero-status"><span class="aero-status-dot"></span>
        <div><strong>${item.role}</strong><p>Workspace mode: public research and planning</p></div>
      </div>
      <main class="aero-main">
        <section class="aero-intro">
          <div><h2>Mission & Engineering Command</h2><p>${item.description}</p></div>
          <span class="aero-chip">AI execution: connection pending</span>
        </section>
        <h2>Operational workspaces</h2>
        <div class="aero-grid">
          ${item.areas.map(([title, description], index) => `
            <article class="aero-card">
              <span class="aero-index">${String(index + 1).padStart(2, "0")}</span>
              <h3>${safeText(title)}</h3><p>${safeText(description)}</p>
            </article>`).join("")}
        </div>
        <section class="aero-assistant">
          <div>
            <p class="aero-eyebrow">SPECIALIZED AI</p>
            <h2>${item.role}</h2>
            <p>This workspace defines the AI's domain responsibilities and task formats. It will not invent telemetry, claim access to private systems, or treat generated analysis as flight-qualified engineering.</p>
          </div>
          <label for="aeroTask">Choose a task</label>
          <select id="aeroTask">
            ${item.tasks.map(task => `<option>${safeText(task)}</option>`).join("")}
          </select>
          <label for="aeroContext">Mission, vehicle, research question or project context</label>
          <textarea id="aeroContext" rows="4" maxlength="5000" placeholder="Describe the objective, constraints, source material and expected result..."></textarea>
          <div class="aero-actions">
            <button type="button" id="aeroPrepare">Prepare AI task brief</button>
            <button type="button" id="aeroCopy" class="aero-secondary" disabled>Copy task brief</button>
          </div>
          <p id="aeroTaskStatus" class="aero-muted" aria-live="polite">AI execution is not connected yet. You can prepare and copy a domain-specific task brief.</p>
          <pre id="aeroBrief" class="aero-brief" hidden></pre>
        </section>
        <section class="aero-sources">
          <h2>Official public information</h2>
          <div class="aero-source-list">
            ${item.sources.map(([label, url]) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${safeText(label)} ↗</a>`).join("")}
          </div>
        </section>
        <p class="aero-notice">${item.notice} GANTRY is an independent platform and does not represent, partner with, or have access to either organization unless separately authorized in writing.</p>
      </main>
    </section>
  `;

  const prepare = document.querySelector("#aeroPrepare");
  const copy = document.querySelector("#aeroCopy");
  const brief = document.querySelector("#aeroBrief");
  const status = document.querySelector("#aeroTaskStatus");
  prepare.addEventListener("click", () => {
    const task = document.querySelector("#aeroTask").value;
    const context = document.querySelector("#aeroContext").value.trim();
    if (!context) {
      status.textContent = "Add the mission or research context first.";
      return;
    }
    const text = [
      "GANTRY AEROSPACE AI TASK BRIEF",
      "Organization workspace: " + item.name,
      "AI role: " + item.role,
      "Task: " + task,
      "Context: " + context,
      "",
      "Instructions:",
      "- Use only authorized and clearly identified source material.",
      "- Separate verified facts, assumptions, estimates and recommendations.",
      "- Cite sources and dates for factual claims.",
      "- Identify missing data, uncertainty, risks and validation steps.",
      "- Produce a structured professional deliverable with an executive summary.",
      "- Do not claim internal organizational access or live telemetry.",
      "- Do not issue commands to aircraft, spacecraft, launch vehicles, satellites or mission systems.",
      "- Require qualified human review for safety-critical engineering and operational decisions."
    ].join("\n");
    brief.textContent = text;
    brief.hidden = false;
    copy.disabled = false;
    status.textContent = "Task brief prepared. This is a prompt template; no AI analysis has run.";
  });
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(brief.textContent);
      status.textContent = "Task brief copied.";
    } catch {
      status.textContent = "Clipboard access unavailable. Select and copy the brief manually.";
    }
  });
}

function addPortalLinks() {
  const cards = document.querySelector(".cards");
  if (!cards || cards.querySelector("[data-aero-link]")) return;
  for (const [label, route, detail] of [
    ["NASA Mission Workspace", "aerospace-nasa", "Science, exploration, aeronautics and mission systems"],
    ["SpaceX Engineering Workspace", "aerospace-spacex", "Launch, reusable vehicles, Dragon, Starship and Starlink"]
  ]) {
    const button = document.createElement("button");
    button.className = "workspace-card";
    button.dataset.route = route;
    button.dataset.aeroLink = "true";
    const title = document.createElement("strong");
    title.textContent = label;
    const paragraph = document.createElement("p");
    paragraph.textContent = detail + " →";
    button.append(title, paragraph);
    cards.appendChild(button);
  }
}

function handleRoute() {
  const route = location.hash.slice(1);
  if (route === "aerospace-nasa") renderWorkspace("nasa");
  else if (route === "aerospace-spacex") renderWorkspace("spacex");
  else if (route === "home") addPortalLinks();
}

function start() {
  if (!app) return;
  handleRoute();
  observer = new MutationObserver(() => {
    if ((location.hash.slice(1) || "home") === "home") addPortalLinks();
  });
  observer.observe(app, { childList: true, subtree: true });
  window.addEventListener("hashchange", handleRoute);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start, { once: true });
} else {
  start();
}
