const portals = [
  ["AI Command Center","ai"],
  ["Employee Portal","employee"],
  ["Company Portal","company"],
  ["Government Portal","government"],
  ["Military Portal","military"],
  ["Research Laboratory","research"],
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
      <p>Authorized Company Registration</p>
    </header>

    <button data-route="home">← Main Dashboard</button>

    <main>
      <h2>Organization Registration</h2>
      <p>Choose the organization submitting an authorization application.</p>

      <div class="cards">
        ${companies.map(c => `
          <button class="portal" data-company="${c}">${c}</button>
        `).join("")}
      </div>

      ${selectedCompany ? `
        <hr>
        <h2>${selectedCompany}</h2>

        <section class="portal">
          <h3>Company Authorization Application</h3>
          <p>Provide the details of the representative submitting this application.</p>

          <form id="companyAuthorizationForm">
            <input name="representative" placeholder="Representative full name" required>
            <input name="email" type="email" placeholder="Corporate email address" required>
            <input name="position" placeholder="Official position or job title" required>
            <input name="authorizationContact" placeholder="Company authorization contact or department" required>

            <label>
              <input type="checkbox" name="authorizationConfirmed" required>
              I confirm that I am authorized to submit this application for the selected organization.
            </label>

            <button type="submit">Submit Authorization Application</button>
          </form>

          <p id="companyApplicationMessage"></p>
        </section>

        <section class="portal">
          <h3>Company Verification Center</h3>
          <p>Application records for this selected organization.</p>
          <div>
            ${(() => {
              let records = [];
              try {
                records = JSON.parse(localStorage.getItem("gvCompanyApplications") || "[]");
                if (!Array.isArray(records)) records = [];
              } catch {
                records = [];
              }

              const companyRecords = records.filter(a => a.company === selectedCompany);

              return companyRecords.length
                ? companyRecords.map((a, i) => `
                    <article class="portal">
                      <strong>Application ${a.reference || "LEGACY-" + (i + 1)}</strong>
                      <p>Representative: ${a.representative || "Not provided"}</p>
                      <p>Submitted: ${a.submitted ? new Date(a.submitted).toLocaleString() : "Date unavailable"}</p>
                      <p>Status: <strong>${a.status || "Pending independent verification"}</strong></p>
                    </article>
                  `).join("")
                : "<p>No applications have been submitted for this organization.</p>";
            })()}
          </div>
        </section>

        <section class="portal">
          <h3>Facility Registration</h3>
          <p>Facility requests remain pending until independently verified.</p>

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

          <h3>Facility Requests</h3>
          <div>
            ${facilities.filter(f => f.company === selectedCompany)
              .map(f => `
                <p>${f.name} — ${f.type} — ${f.location}
                <br><small>Pending independent verification</small></p>
              `).join("") || "<p>No facility requests yet.</p>"}
          </div>
        </section>
      ` : ""}

      <p class="muted">
        Applications are not endorsements or proof of affiliation.
        Approval requires independent verification by the organization.
      </p>
    </main>
  `;

  const form = document.querySelector("#companyAuthorizationForm");

  if (form) {
    form.addEventListener("submit", e => {
      e.preventDefault();

      const data = new FormData(form);
      let applications = [];

      try {
        applications = JSON.parse(
          localStorage.getItem("gvCompanyApplications") || "[]"
        );
        if (!Array.isArray(applications)) applications = [];
      } catch {
        applications = [];
      }

      applications.push({
        reference: "GV-" + Date.now().toString(36).toUpperCase(),
        company: selectedCompany,
        representative: data.get("representative"),
        email: data.get("email"),
        position: data.get("position"),
        authorizationContact: data.get("authorizationContact"),
        status: "Pending independent verification",
        submitted: new Date().toISOString()
      });

      localStorage.setItem(
        "gvCompanyApplications",
        JSON.stringify(applications)
      );

      document.querySelector("#companyApplicationMessage").textContent =
        "Application recorded locally as pending independent verification.";

      form.reset();
    });
  }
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
          <hr>
          <h3>Saved Research Library</h3>
          <div id="nanoResearchLibrary"></div>
        </section>

        <section class="portal">
          <h3>Interactive 3D Molecular Viewer</h3>
          <p>Explore a sample methane molecule. Drag to rotate and scroll to zoom.</p>
          <label for="moleculeSelect">Choose molecular model:</label>
          <select id="moleculeSelect">
            <option value="methane">Methane — CH4</option>
            <option value="water">Water — H2O</option>
            <option value="ammonia">Ammonia — NH3</option>
            <option value="carbonDioxide">Carbon dioxide — CO2</option>
          </select>
          <p id="moleculeInfo">Methane: one carbon atom and four hydrogen atoms.</p>
          <div id="moleculeViewer" style="width:100%;height:360px;background:#071426;border-radius:12px;overflow:hidden"></div>
          <p class="muted">Illustrative molecular model, not an experimentally measured structure.</p>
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

  if (window.gvNanoRenderer) {
    window.gvNanoRenderer.setAnimationLoop(null);
    window.gvNanoRenderer.dispose();
  }

  (async () => {
    const target = document.querySelector("#moleculeViewer");
    if (!target) return;

    try {
      const THREE = await import("three");
      const { OrbitControls } = await import("three/addons/controls/OrbitControls.js");

      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#071426");

      const camera = new THREE.PerspectiveCamera(
        45, target.clientWidth / target.clientHeight, 0.1, 100
      );
      camera.position.set(0, 1.5, 7);

      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(target.clientWidth, target.clientHeight);
      target.appendChild(renderer.domElement);
      window.gvNanoRenderer = renderer;

      scene.add(new THREE.AmbientLight(0xffffff, 1.5));
      const light = new THREE.DirectionalLight(0xffffff, 2);
      light.position.set(4, 5, 6);
      scene.add(light);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.minDistance = 3;
      controls.maxDistance = 14;

      const atomStyles = {
        C: { color: 0x444b55, radius: 0.38 },
        H: { color: 0xe8f1ff, radius: 0.23 },
        O: { color: 0xf04444, radius: 0.34 },
        N: { color: 0x376de8, radius: 0.34 }
      };

      const models = {
        methane: {
          info: "Methane: CH4 — one carbon and four hydrogen atoms.",
          atoms: [
            ["C", 0, 0, 0],
            ["H", 1, 1, 1], ["H", -1, -1, 1],
            ["H", -1, 1, -1], ["H", 1, -1, -1]
          ],
          bonds: [[0,1],[0,2],[0,3],[0,4]]
        },
        water: {
          info: "Water: H2O — one oxygen and two hydrogen atoms.",
          atoms: [
            ["O", 0, 0, 0],
            ["H", -0.9, 0.7, 0],
            ["H", 0.9, 0.7, 0]
          ],
          bonds: [[0,1],[0,2]]
        },
        ammonia: {
          info: "Ammonia: NH3 — one nitrogen and three hydrogen atoms.",
          atoms: [
            ["N", 0, 0, 0],
            ["H", 1, 0, 0], ["H", -0.5, 0.87, 0],
            ["H", -0.5, -0.87, 0]
          ],
          bonds: [[0,1],[0,2],[0,3]]
        },
        carbonDioxide: {
          info: "Carbon dioxide: CO2 — one carbon and two oxygen atoms.",
          atoms: [
            ["C", 0, 0, 0],
            ["O", -1.35, 0, 0],
            ["O", 1.35, 0, 0]
          ],
          bonds: [[0,1],[0,2]]
        }
      };

      const moleculeGroup = new THREE.Group();
      scene.add(moleculeGroup);

      function showMolecule(name) {
        while (moleculeGroup.children.length) {
          const item = moleculeGroup.children.pop();
          item.geometry.dispose();
          if (item.material.dispose) item.material.dispose();
        }

        const model = models[name];
        const positions = model.atoms.map(a =>
          new THREE.Vector3(a[1], a[2], a[3])
        );

        model.bonds.forEach(([a, b]) => {
          const direction = new THREE.Vector3().subVectors(
            positions[b], positions[a]
          );
          const material = new THREE.MeshStandardMaterial({ color: 0xaab8c8 });
          const cylinder = new THREE.Mesh(
            new THREE.CylinderGeometry(0.065, 0.065, direction.length(), 16),
            material
          );
          cylinder.position.copy(positions[a]).add(positions[b]).multiplyScalar(0.5);
          cylinder.quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 1, 0), direction.normalize()
          );
          moleculeGroup.add(cylinder);
        });

        model.atoms.forEach((a, i) => {
          const style = atomStyles[a[0]];
          const material = new THREE.MeshStandardMaterial({
            color: style.color,
            roughness: 0.35
          });
          const sphere = new THREE.Mesh(
            new THREE.SphereGeometry(style.radius, 32, 24),
            material
          );
          sphere.position.copy(positions[i]);
          moleculeGroup.add(sphere);
        });

        document.querySelector("#moleculeInfo").textContent = model.info;
      }

      const moleculeSelect = document.querySelector("#moleculeSelect");
      moleculeSelect.addEventListener("change", () => {
        showMolecule(moleculeSelect.value);
      });
      showMolecule("methane");

      function resize() {
        if (!target.isConnected) return;
        const width = target.clientWidth;
        const height = target.clientHeight;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height);
      }

      window.addEventListener("resize", resize);
      renderer.setAnimationLoop(() => {
        controls.update();
        renderer.render(scene, camera);
      });

    } catch (error) {
      target.textContent = "3D viewer could not start: " + error.message;
    }
  })();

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
    renderNanoResearchLibrary();
  });
  renderNanoResearchLibrary();
}


function renderNanoResearchLibrary() {
  const library = document.querySelector("#nanoResearchLibrary");
  if (!library) return;

  library.replaceChildren();

  let records;
  try {
    records = JSON.parse(localStorage.getItem("gvNanoResearch") || "[]");
    if (!Array.isArray(records)) records = [];
  } catch {
    records = [];
  }

  if (!records.length) {
    library.textContent = "No saved research concepts yet.";
    return;
  }

  records.forEach((project, index) => {
    const card = document.createElement("section");
    card.className = "portal";

    const title = document.createElement("h4");
    title.textContent = project.name || "Untitled research";

    const type = document.createElement("p");
    type.textContent = "Research area: " + (project.type || "Unspecified");

    const notes = document.createElement("p");
    notes.textContent = project.notes || "";

    const date = document.createElement("p");
    date.className = "muted";
    date.textContent = project.created
      ? "Created: " + new Date(project.created).toLocaleString()
      : "";

    const remove = document.createElement("button");
    remove.textContent = "Delete project";
    remove.addEventListener("click", () => {
      if (!confirm("Delete this saved research concept?")) return;
      const current = JSON.parse(localStorage.getItem("gvNanoResearch") || "[]");
      current.splice(index, 1);
      localStorage.setItem("gvNanoResearch", JSON.stringify(current));
      renderNanoResearchLibrary();
    });

    card.append(title, type, notes, date, remove);
    library.appendChild(card);
  });
}


function researchLabPage() {
  app.innerHTML = `
    <header>
      <h1>GANTRYVANE</h1>
      <p>Open Research Laboratory</p>
    </header>
    <button data-route="home">← Main Dashboard</button>
    <main>
      <h2>Research Laboratory</h2>
      <p>Develop ideas, document research and organize findings.</p>

      <div class="cards">
        <section class="portal">
          <h3>Research Project Workspace</h3>
          <form id="gvResearchForm">
            <input id="gvResearchTitle" placeholder="Research project title" required>
            <select id="gvResearchArea" required>
              <option value="">Choose research area</option>
              <option>Physics</option>
              <option>Mathematics</option>
              <option>Computer Science and AI</option>
              <option>Engineering</option>
              <option>Biology</option>
              <option>Chemistry and Materials</option>
              <option>History and Archaeology</option>
              <option>Other</option>
            </select>
            <textarea id="gvResearchQuestion" placeholder="Research question, hypothesis or notes" required></textarea>
            <button type="submit">Save Research Project</button>
          </form>
          <p id="gvResearchMessage"></p>
        </section>

        <section class="portal">
          <h3>Mathematics Laboratory</h3>
          <p>Workspace for equations, calculations, proofs and mathematical research.</p>
          <textarea id="gvMathInput" placeholder="Enter an equation or mathematical question"></textarea>
          <button id="gvMathExplain">Prepare Math Workspace</button>
          <p id="gvMathMessage">This prototype stores your question locally; it does not yet calculate or prove it.</p>
        </section>

        <section class="portal">
          <h3>Scientific Evidence</h3>
          <p>Record sources, observations, methods and confidence in findings.</p>
          <p>Future capability: source comparison and evidence verification.</p>
          <button data-route="evidence">Open Scientific Evidence Laboratory</button>
        </section>

        <section class="portal">
          <h3>3D / 4D Research Environment</h3>
          <p>Explore interactive worlds and evolving simulations.</p>
          <button data-route="time">Open 3D/4D Time Navigator</button>
          <button data-route="nanotech">Open Nanotechnology Laboratory</button>
        </section>
      </div>

      <section class="portal">
        <h3>Research Library</h3>
        <div id="gvResearchList"></div>
      </section>
    </main>
  `;

  const list = document.querySelector("#gvResearchList");

  function displayProjects() {
    list.replaceChildren();
    let records = [];
    try {
      records = JSON.parse(localStorage.getItem("gvResearchLibrary") || "[]");
      if (!Array.isArray(records)) records = [];
    } catch {
      records = [];
    }

    if (!records.length) {
      list.textContent = "No research projects saved yet.";
      return;
    }

    records.forEach((project, index) => {
      const card = document.createElement("section");
      card.className = "portal";

      const heading = document.createElement("h4");
      heading.textContent = project.title;

      const area = document.createElement("p");
      area.textContent = "Area: " + project.area;

      const question = document.createElement("p");
      question.textContent = project.question;

      const date = document.createElement("p");
      date.className = "muted";
      date.textContent = new Date(project.created).toLocaleString();

      const remove = document.createElement("button");
      remove.textContent = "Delete project";
      remove.addEventListener("click", () => {
        if (!confirm("Delete this research project?")) return;
        const current = JSON.parse(localStorage.getItem("gvResearchLibrary") || "[]");
        current.splice(index, 1);
        localStorage.setItem("gvResearchLibrary", JSON.stringify(current));
        displayProjects();
      });

      card.append(heading, area, question, date, remove);
      list.appendChild(card);
    });
  }

  document.querySelector("#gvResearchForm").addEventListener("submit", e => {
    e.preventDefault();
    const records = JSON.parse(localStorage.getItem("gvResearchLibrary") || "[]");
    records.push({
      title: document.querySelector("#gvResearchTitle").value.trim(),
      area: document.querySelector("#gvResearchArea").value,
      question: document.querySelector("#gvResearchQuestion").value.trim(),
      created: new Date().toISOString()
    });
    localStorage.setItem("gvResearchLibrary", JSON.stringify(records));
    e.target.reset();
    document.querySelector("#gvResearchMessage").textContent = "Research project saved on this device.";
    displayProjects();
  });

  document.querySelector("#gvMathExplain").addEventListener("click", () => {
    const value = document.querySelector("#gvMathInput").value.trim();
    document.querySelector("#gvMathMessage").textContent = value
      ? "Mathematics workspace prepared. Connect a calculation engine to solve: " + value
      : "Enter a mathematical question first.";
  });

  displayProjects();
}

function portalPage(id) {
  if (id === "research") return researchLabPage();
  if (id === "company") return companyPage();
  if (id === "nanotech") return nanotechPage();

  const portal = portals.find(p => p[1] === id);
  if (!portal) return home();

  const requiresAccount = ["government", "company", "employee"].includes(id);

  app.innerHTML = `
    <header>
      <h1>GANTRYVANE</h1>
      <p>${portal[0]}</p>
    </header>
    <button data-route="home">← Main Dashboard</button>
    <main>
      <h2>${portal[0]}</h2>
      ${requiresAccount ? `
        <button data-route="register-${id}">Create Account</button>
        <button data-route="login-${id}">Sign In</button>
      ` : `
        <p>Welcome to the ${portal[0]}. No account is required.</p>
      `}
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

  if (route.startsWith("register-")) {
    const id = route.slice(9);
    if (["government", "company", "employee"].includes(id))
      return accountPage(id, "register");
    return portalPage(id);
  }
  if (route.startsWith("login-")) {
    const id = route.slice(6);
    if (["government", "company", "employee"].includes(id))
      return accountPage(id, "login");
    return portalPage(id);
  }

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
