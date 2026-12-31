import "./public-sector-workspaces.css";

const sectors = {
  government: {
    name: "Government",
    eyebrow: "PUBLIC SECTOR / GOVERNMENT WORKSPACE",
    subtitle: "Public Services • Administration • Policy • Grants • Emergency Management • Cyber Resilience",
    role: "Government Services & Administration Copilot",
    description: "Supports public-service delivery, program administration, policy research, grants, procurement documentation, records workflows, performance reporting and interagency preparedness.",
    areas: [
      ["Citizen & Public Services", "Organize service information, application guidance, accessibility reviews, public notices and service-delivery improvement work."],
      ["Policy & Legislative Research", "Summarize public laws, regulations, policy documents and stakeholder comments with source citations and effective dates."],
      ["Programs, Grants & Procurement", "Prepare grant calendars, eligibility checklists, procurement planning documents, vendor evaluation templates and award reporting."],
      ["Budget & Performance", "Structure budget narratives, spending summaries, outcome measures, performance dashboards and audit-ready explanations."],
      ["Emergency Preparedness & Recovery", "Support continuity plans, public information drafts, resource inventories, exercise design and recovery-program coordination."],
      ["Records, Compliance & Cyber Resilience", "Organize retention schedules, privacy reviews, accessibility checks, risk registers, policy controls and defensive cyber hygiene."]
    ],
    tasks: [
      "Prepare a public-service program improvement brief",
      "Summarize a law, regulation or public policy",
      "Build a grant application readiness checklist",
      "Draft a procurement requirements document",
      "Create an emergency preparedness exercise",
      "Prepare a performance and accountability report"
    ],
    sources: [
      ["USA.gov — Government services", "https://www.usa.gov/"],
      ["Federal Register", "https://www.federalregister.gov/"],
      ["Grants.gov", "https://www.grants.gov/"],
      ["FEMA — Preparedness and response", "https://www.fema.gov/emergency-managers"],
      ["CISA — Cybersecurity guidance", "https://www.cisa.gov/"]
    ],
    notice: "Public-sector productivity workspace. It does not confer government employment, contracting authority, access to government systems or permission to process protected government information."
  },
  military: {
    name: "Military",
    eyebrow: "PUBLIC SECTOR / MILITARY WORKSPACE",
    subtitle: "Readiness Administration • Logistics • Maintenance • Training • Personnel • Compliance",
    role: "Military Readiness & Support Copilot",
    description: "Supports non-operational administrative work that helps military organizations manage readiness records, sustainment, maintenance documentation, training administration, personnel services and compliance.",
    areas: [
      ["Readiness Administration", "Organize non-sensitive readiness reports, inspection schedules, action trackers, administrative checklists and leadership briefings."],
      ["Logistics & Sustainment", "Support inventory documentation, supply requests, asset accountability, lifecycle planning and non-operational sustainment reporting."],
      ["Maintenance & Engineering Records", "Prepare maintenance documentation templates, inspection logs, configuration records, work-order summaries and quality checklists."],
      ["Training & Professional Development", "Build course plans, lesson outlines, qualification tracking, exercise after-action reports and professional-development resources."],
      ["Personnel & Family Support", "Organize personnel-service information, onboarding checklists, benefits navigation, family-support resources and administrative correspondence."],
      ["Safety, Compliance & Lessons Learned", "Structure safety reports, policy crosswalks, audit preparation, incident trend summaries and corrective-action tracking."]
    ],
    tasks: [
      "Create a unit administrative readiness brief",
      "Build a non-operational supply accountability tracker",
      "Draft a maintenance inspection checklist",
      "Prepare a training course and after-action template",
      "Create a safety and compliance review",
      "Summarize public military policy or doctrine"
    ],
    sources: [
      ["Department of Defense", "https://www.defense.gov/"],
      ["DoD Directives and Instructions", "https://www.esd.whs.mil/DD/"],
      ["Defense Logistics Agency", "https://www.dla.mil/"],
      ["Military OneSource", "https://www.militaryonesource.mil/"],
      ["U.S. Government Publishing Office", "https://www.govinfo.gov/"]
    ],
    notice: "Administrative and non-operational support only. Do not enter classified, CUI, export-controlled, operationally sensitive or personal military information. No tactical planning, targeting, weapons employment, combat recommendations or command-and-control functions."
  },
  lawenforcement: {
    name: "Local Law Enforcement",
    eyebrow: "PUBLIC SECTOR / LOCAL LAW ENFORCEMENT WORKSPACE",
    subtitle: "Community Safety • Records Administration • Training • Policy • Accountability • Resource Planning",
    role: "Community Safety & Agency Administration Copilot",
    description: "Supports accountable agency administration, community engagement, policy research, training coordination, public-record workflows, resource planning and quality assurance.",
    areas: [
      ["Community Engagement & Prevention", "Prepare community meeting materials, outreach plans, public safety education, feedback summaries and problem-solving partnership plans."],
      ["Policy & Legal Reference", "Organize agency policy manuals, public statutes, procedural checklists and policy-review histories for qualified legal review."],
      ["Records & Case Administration", "Support neutral report formatting, records completeness checks, disclosure workflow tracking and retention documentation. Human review remains mandatory."],
      ["Training & Professional Standards", "Build policy-based training outlines, de-escalation and communication learning materials, supervisor checklists and after-action reviews."],
      ["Staffing & Resource Administration", "Prepare staffing summaries, equipment inventories, fleet maintenance schedules, budget requests and workload reports."],
      ["Oversight, Complaints & Accountability", "Track complaint-processing milestones, audit findings, policy acknowledgements, corrective actions and public accountability reporting."]
    ],
    tasks: [
      "Draft a community engagement and listening plan",
      "Review a public agency policy for clarity",
      "Create a records completeness checklist",
      "Prepare a de-escalation training outline",
      "Build an equipment and fleet maintenance tracker",
      "Create an accountability and audit report"
    ],
    sources: [
      ["DOJ COPS Office", "https://cops.usdoj.gov/"],
      ["National Institute of Justice", "https://nij.ojp.gov/"],
      ["DOJ Office of Justice Programs", "https://www.ojp.gov/"],
      ["Nevada Legislature", "https://www.leg.state.nv.us/"],
      ["Nevada POST", "https://post.nv.gov/"]
    ],
    notice: "Administrative, training and community-support workspace only. AI must not identify suspects, predict individual criminality, score people, recommend stops/searches/arrests/use of force, conduct facial recognition or surveillance, or make charging, bail, sentencing or enforcement decisions. No CJIS or criminal-justice information until formally authorized and compliant."
  }
};

const app = document.querySelector("#app");
const cards = [
  ["Government Workspace", "public-sector-government", "Public services, programs, policy, grants and administration"],
  ["Military Workspace", "public-sector-military", "Readiness administration, logistics, maintenance and training"],
  ["Local Law Enforcement Workspace", "public-sector-law-enforcement", "Community safety, records, training and accountability"]
];

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[c]);
}

function render(kind) {
  const data = sectors[kind];
  if (!app || !data) return;
  app.innerHTML = `
    <section class="ps-shell">
      <header class="ps-header">
        <div><p class="ps-eyebrow">${data.eyebrow}</p><h1>${data.name} Workspace</h1><p>${data.subtitle}</p></div>
        <button type="button" data-route="home">← Main Dashboard</button>
      </header>
      <div class="ps-identity"><span class="ps-dot"></span><div><strong>${data.role}</strong><p>Independent GANTRY workspace · authorized public information and approved agency content only</p></div></div>
      <main class="ps-main">
        <section class="ps-intro"><div><h2>Agency Operations & Services</h2><p>${data.description}</p></div><span class="ps-status">AI execution: not connected</span></section>
        <h2>Specialized work areas</h2>
        <div class="ps-grid">${data.areas.map(([title,desc],i)=>`
          <article class="ps-card"><span>${String(i+1).padStart(2,"0")}</span><h3>${escapeHtml(title)}</h3><p>${escapeHtml(desc)}</p></article>`).join("")}</div>
        <section class="ps-ai">
          <p class="ps-eyebrow">DOMAIN-SPECIFIC AI</p><h2>${data.role}</h2>
          <p>The assistant is designed to produce traceable drafts, checklists, summaries and administrative analysis. It must distinguish verified facts from assumptions, cite sources, protect personal information and leave consequential decisions to authorized personnel.</p>
          <label for="psTask">Choose an AI task</label>
          <select id="psTask">${data.tasks.map(t=>`<option>${escapeHtml(t)}</option>`).join("")}</select>
          <label for="psContext">Describe the project or request</label>
          <textarea id="psContext" rows="4" maxlength="5000" placeholder="Use public or approved non-sensitive information. Do not enter classified, CUI, CJIS or other restricted data..."></textarea>
          <div class="ps-actions"><button id="psPrepare" type="button">Prepare task brief</button><button id="psCopy" class="ps-secondary" type="button" disabled>Copy brief</button></div>
          <p id="psStatus" class="ps-muted" aria-live="polite">You can prepare a task brief now. The specialized AI service has not yet been connected.</p>
          <pre id="psBrief" hidden></pre>
        </section>
        <section class="ps-sources"><h2>Official public resources</h2><div>${data.sources.map(([label,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)} ↗</a>`).join("")}</div></section>
        <p class="ps-notice">${data.notice} GANTRY is independent and is not an official government, military or law-enforcement system. Agency access requires verified authorization, contracts where applicable, security review and approved integrations.</p>
      </main>
    </section>`;
  const prepare=document.querySelector("#psPrepare"),copy=document.querySelector("#psCopy"),brief=document.querySelector("#psBrief"),status=document.querySelector("#psStatus");
  prepare.addEventListener("click",()=>{
    const task=document.querySelector("#psTask").value,context=document.querySelector("#psContext").value.trim();
    if(!context){status.textContent="Please add project context first.";return;}
    const guardrails = kind==="lawenforcement"
      ? ["Do not infer guilt or identify a suspect.","Do not recommend enforcement action, stops, searches, arrest, charging or force.","Do not rank, score or profile individuals.","Do not use facial recognition, covert surveillance or predictive policing.","Flag privacy, bias, disclosure and records-retention issues."]
      : kind==="military"
      ? ["Keep work administrative, educational or non-operational.","Do not provide targeting, tactical, weapons-employment or combat advice.","Do not create operational orders or command-and-control recommendations.","Do not process classified, CUI, export-controlled or operationally sensitive material."]
      : ["Do not make eligibility, benefits, enforcement or rights-affecting decisions autonomously.","Use public or explicitly approved data only.","Flag privacy, accessibility, records-retention and procurement-integrity considerations."];
    brief.textContent=[
      "GANTRY PUBLIC SECTOR AI TASK BRIEF",
      "Workspace: "+data.name,
      "AI role: "+data.role,
      "Task: "+task,
      "Context: "+context,
      "",
      "Required approach:",
      "- Cite authoritative sources with links and publication/effective dates.",
      "- Separate verified facts, assumptions, estimates and recommendations.",
      "- Identify missing information, uncertainty, risks and review steps.",
      "- Protect personal data and apply least-privilege access.",
      "- Produce a structured draft for review by authorized personnel.",
      ...guardrails,
      "- Do not claim official agency access, live system integration or authority."
    ].join("\n");
    brief.hidden=false;copy.disabled=false;status.textContent="Task brief prepared locally. No AI analysis or agency-system action has run.";
  });
  copy.addEventListener("click",async()=>{
    try{await navigator.clipboard.writeText(brief.textContent);status.textContent="Task brief copied.";}
    catch{status.textContent="Clipboard unavailable. Select and copy the brief manually.";}
  });
}

function addCards(){
  const container=document.querySelector(".cards");
  if(!container)return;
  for(const [label,route,detail] of cards){
    if(container.querySelector('[data-public-sector="'+route+'"]'))continue;
    const button=document.createElement("button");
    button.type="button";button.className="workspace-card";button.dataset.route=route;button.dataset.publicSector=route;
    const strong=document.createElement("strong");strong.textContent=label;
    const p=document.createElement("p");p.textContent=detail+" →";
    button.append(strong,p);container.append(button);
  }
}
function route(){
  const hash=location.hash.slice(1);
  if(hash==="public-sector-government")render("government");
  else if(hash==="public-sector-military")render("military");
  else if(hash==="public-sector-law-enforcement")render("lawenforcement");
  else if(hash==="home")addCards();
}
function start(){
  if(!app)return;
  route();
  new MutationObserver(()=>{if((location.hash.slice(1)||"home")==="home")addCards();})
    .observe(app,{childList:true,subtree:true});
  window.addEventListener("hashchange",route);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
