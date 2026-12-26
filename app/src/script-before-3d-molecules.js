const portals = [
  ["AI Command Center","ai"],
  ["Employee Portal","employee"],
  ["Company Portal","company"],
  ["Government Portal","government"],
  ["Military Portal","military"],
  ["Research Portal","research"],
  ["Vatican Archive","vatican"],
  ["World Religions Lab","religions"],
  ["Scientific Evidence Lab","evidence"],
  ["World Origins","origins"],
  ["Universal Timeline","timeline"],
  ["3D/4D Time Navigator","time"],
  ["Nanotechnology Laboratory","nanotech"]
];

const companies = [
  "SpaceX",
  "Tesla",
  "Panasonic Corporation of North America"
];

let selectedCompany = "";
let facilities = [];

const app = document.querySelector("#app");

function home() {
  app.innerHTML = `
    <header>
      <h1>GANTRYVANE</h1>
      <p>Advanced Innovation, Research & AI World</p>
    </header>
    <h2>Main Command Center</h2>
    <div class="cards">
      ${portals.map(p => `
        <button class="portal" data-route="${p[1]}">
          <strong>${p[0]}</strong>
          <p>Enter workspace →</p>
        </button>
      `).join("")}
    </div>
  `;
}

function companyPage() {
  app.innerHTML = `
    <header>
      <h1>GANTRYVANE</h1>
      <p>Company Management Center</p>
    </header>

    <button data-route="home">← Main Dashboard</button>

    <main>
      <h2>Authorized Company Registration</h2>
      <p>Select your organization.</p>

      <div class="cards">
        ${companies.map(c => `
          <button class="portal" data-company="${c}">
            ${c}
          </button>
        `).join("")}
      </div>

      ${selectedCompany ? `
        <hr>
        <h2>${selectedCompany}</h2>
        <p>Company facility management</p>

        <h3>Register a facility</h3>

        <form id="facilityForm">
          <input name="facility" placeholder="Facility name" required>

          <select name="type" required>
            <option value="">Select facility type</option>
            <option>Gigafactory</option>
            <option>Warehouse</option>
            <option>Manufacturing facility</option>
            <option>Research facility</option>
            <option>Office</option>
            <option>Other facility</option>
          </select>

          <input name="location" placeholder="City and state" required>

          <button type="submit">Submit Facility Registration</button>
        </form>

        <h3>Registered facility requests</h3>
        <div id="facilityList">
          ${facilities.filter(f => f.company === selectedCompany)
            .map(f => `
              <p>${f.name} — ${f.type} — ${f.location}
              <br><small>Pending verification</small></p>
            `).join("") || "<p>No facility requests yet.</p>"}
        </div>
      ` : ""}

      <hr>
      <h3>Company Account Access</h3>
      <button data-route="register-company">Company Registration</button>
      <button data-route="login-company">Company Sign In</button>

      <p class="muted">
        Company and facility access requires independent authorization
        and verification. This interface does not establish affiliation
        with any listed organization.
      </p>
    </main>
  `;
}

function nanotechPage() {
  app.innerHTML = `
    <header>
      <h1>GANTRYVANE</h1>
      <p>Nanotechnology Research & Development</p>
    </header>
    <button data-route="home">← Main Dashboard</button>
    <main>
      <h2>Nanotechnology Laboratory</h2>
      <p>Explore materials, molecular structures and nanoscale engineering.</p>

      <div class="cards">
        <section class="portal">
          <h3>Molecular Design Studio</h3>
          <p>Create and document theoretical molecular designs.</p>
          <form id="nanoForm">
            <input id="nanoName" placeholder="Research project name" required>
            <select id="nanoType" required>
              <option value="">Select research area</option>
              <option>Nanomaterials</option>
              <option>Nanorobotics</option>
              <option>Nanoelectronics</option>
              <option>Medical nanotechnology</option>
              <option>Energy materials</option>
            </select>
            <textarea id="nanoNotes" placeholder="Research question or design notes" required></textarea>
            <button type="submit">Save Research Concept</button>
          </form>
          <p id="nanoMessage"></p>
        </section>

        <section class="portal">
          <h3>Research Divisions</h3>
          <p>Atomic and molecular structures</p>
          <p>Graphene and carbon nanotubes</p>
          <p>Nanoscale sensors and electronics</p>
          <p>Nanomedicine and diagnostics</p>
          <p>Material safety and environmental impact</p>
        </section>

        <section class="portal">
          <h3>Simulation & Safety</h3>
          <p>Future workspace for molecular visualization, material simulations and safety assessments.</p>
          <p class="muted">Simulation results must be distinguished from experimentally verified results.</p>
        </section>
      </div>
    </main>
  `;

  document.querySelector("#nanoForm").addEventListener("submit", e => {
    e.preventDefault();
    const project = {
      name: document.querySelector("#nanoName").value,
      type: document.querySelector("#nanoType").value,
      notes: document.querySelector("#nanoNotes").value,
      created: new Date().toISOString()
    };
    const records = JSON.parse(localStorage.getItem("gvNanoResearch") || "[]");
    records.push(project);
    localStorage.setItem("gvNanoResearch", JSON.stringify(records));
    document.querySelector("#nanoMessage").textContent =
      "Research concept saved on this device.";
    e.target.reset();
  });
}

function portalPage(id) {
  if (id === "company") return companyPage();
  if (id === "nanotech") return nanotechPage();

  const portal = portals.find(p => p[1] === id);
  if (!portal) return home();

  app.innerHTML = `
    <header>
      <h1>GANTRYVANE</h1>
      <p>${portal[0]}</p>
    </header>
    <button data-route="home">← Main Dashboard</button>
    <main>
      <h2>${portal[0]}</h2>
      <button data-route="register-${id}">Create Account</button>
      <button data-route="login-${id}">Sign In</button>
      <p>Portal workspace ready for secure service integration.</p>
    </main>
  `;
}

function accountPage(id, mode) {
  const portal = portals.find(p => p[1] === id);
  if (!portal) return home();

  app.innerHTML = `
    <header><h1>GANTRYVANE</h1></header>
    <button data-route="${id}">← Back</button>
    <main>
      <h2>${portal[0]} ${mode === "register" ? "Registration" : "Sign In"}</h2>
      <form id="accountForm">
        <input type="email" placeholder="Work email" required>
        <input type="password" placeholder="Password" required>
        <button type="submit">Continue</button>
      </form>
      <p id="accountMessage"></p>
      <p class="muted">Secure backend authentication is required before account activation.</p>
    </main>
  `;

  document.querySelector("#accountForm").addEventListener("submit", e => {
    e.preventDefault();
    document.querySelector("#accountMessage").textContent =
      "Authentication backend not yet connected.";
  });
}

function render() {
  const route = location.hash.slice(1) || "home";

  if (route === "home") return home();

  if (route.startsWith("register-"))
    return accountPage(route.slice(9), "register");

  if (route.startsWith("login-"))
    return accountPage(route.slice(6), "login");

  portalPage(route);
}

app.addEventListener("click", e => {
  const company = e.target.closest("[data-company]");
  if (company) {
    selectedCompany = company.dataset.company;
    companyPage();
    return;
  }

  const route = e.target.closest("[data-route]");
  if (route) location.hash = route.dataset.route;
});

app.addEventListener("submit", e => {
  if (e.target.id !== "facilityForm") return;

  e.preventDefault();

  const data = new FormData(e.target);

  facilities.push({
    company: selectedCompany,
    name: data.get("facility"),
    type: data.get("type"),
    location: data.get("location")
  });

  companyPage();
});

window.addEventListener("hashchange", render);
render();
