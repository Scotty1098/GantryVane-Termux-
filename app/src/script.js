window.addEventListener("beforeinstallprompt", event => { event.preventDefault(); window.gantryInstallPrompt = event; const button = document.getElementById("gvInstallButton"); if (button) button.hidden = false; });

import { renderPersonalAI } from "./personal-ai-ui.js";
import { redirectToSignIn, takeSignInNotice } from "./session-redirect.js";
import { Contacts } from "@capacitor/contacts";
import { LocalNotifications } from "@capacitor/local-notifications";
import { Capacitor } from "@capacitor/core";

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/service-worker.js")
      .then(() => console.log("GantryVane notifications service ready."))
      .catch(error => console.error("Service worker registration failed:", error));
  });
}

const workspaces = [
  ["GANTRY Personal AI","gantry"],
  ["Government / Agency Access","agency"],
  ["Company Workspace","company"]
];

const companies = [
  "Tesla"
];

let selectedCompany = "";
let facilities = [];

const app = document.querySelector("#app");

function home() {
  app.innerHTML = `
    <header class="gv-site-header gv-personal-hero">
      <nav class="gv-public-nav" aria-label="Main navigation">
        <a class="gv-brand" href="/">GANTRY<span>PERSONAL AI</span></a>
        <div><a href="/updates.html">Development updates</a><button type="button" data-route="login-gantry">Sign in</button></div>
      </nav>
      <div class="gv-hero-content">
        <p class="gantry-small">YOUR AI · YOUR WORKSPACE · YOUR TOOLS</p>
        <h1>Meet your personal AI.<br><span>Make more possible.</span></h1>
        <p class="gv-hero-copy">A personal AI workspace for conversations, research, writing, translation, planning and building. One place to work with your assistant and the tools you use every day.</p>
        <div class="gv-hero-actions">
          <button type="button" data-route="register-gantry">Create your account</button>
          <a class="gv-primary-link" href="#/login-gantry">Sign in to GANTRY</a>
        </div>
        <p class="gv-hero-note">GANTRY Personal AI is an independent product. AI World is not part of this public experience and remains restricted while in development.</p>
      </div>
      <div class="gv-hero-orbit" aria-hidden="true"><div class="gv-orbit-core">G</div><i></i><b></b><em></em></div>
    </header>
    <main class="gv-home-main gv-personal-home">
      <section class="gv-section-intro">
        <p class="gantry-small">A WORKSPACE THAT WORKS WITH YOU</p>
        <h2>More than a chat window.</h2>
        <p>Bring your ideas, projects and everyday tasks into one flexible workspace.</p>
      </section>
      <section class="gv-tool-grid" aria-label="Personal AI capabilities">
        <article class="gv-tool-card"><span>✦</span><h3>Personal assistant</h3><p>Ask questions, explore ideas, draft content and work through complex tasks with Aria.</p></article>
        <article class="gv-tool-card"><span>⌘</span><h3>Research & learning</h3><p>Organize research, understand information, compare ideas and build knowledge.</p></article>
        <article class="gv-tool-card"><span>⌁</span><h3>Writing & creativity</h3><p>Develop documents, messages, plans and creative projects with an AI collaborator.</p></article>
        <article class="gv-tool-card"><span>文</span><h3>Multilingual support</h3><p>Work across languages with translation support built into the Personal AI experience.</p></article>
        <article class="gv-tool-card"><span>◷</span><h3>Tasks & organization</h3><p>Keep track of plans, reminders and the next steps that move your work forward.</p></article>
        <article class="gv-tool-card"><span>⌘</span><h3>Developer workspace</h3><p>Build toward coding, GitHub collaboration and specialist-agent tools with clear permission controls.</p></article>
      </section>
      <section class="gv-feature-band">
        <div><p class="gantry-small">DESIGNED AROUND YOUR WORK</p><h2>Your assistant.<br>Your tools. Your pace.</h2></div>
        <p>GANTRY Personal AI is designed as a standalone phone and web experience. Sign in to access your private workspace. Features and connected providers are shown according to what is actually available on your account.</p>
      </section>
      <section class="workspace-card gv-announcements" aria-labelledby="gvAnnouncementsHeading">
        <p class="gantry-small">FROM THE PROJECT</p><h2 id="gvAnnouncementsHeading">Latest announcements</h2>
        <div id="gvAnnouncementList" aria-live="polite"><p>Loading public announcements...</p></div>
        <div id="gvAnnouncementEditor"></div>
      </section>
      <section class="gv-final-cta">
        <p class="gantry-small">START WITH GANTRY PERSONAL AI</p><h2>Put your ideas to work.</h2>
        <p>Create an account or return to your personal workspace.</p>
        <div class="gv-hero-actions"><button type="button" data-route="register-gantry">Get started</button><button type="button" class="gv-secondary-button" data-route="login-gantry">Sign in</button></div>
      </section>
      <section class="gv-install-section" id="install-app">
        <div><p class="gantry-small">TAKE GANTRY WITH YOU</p><h2>Install GANTRY Personal AI on your phone.</h2>
        <p>Scan this QR code to open GANTRY. Then choose Install app or Add to Home Screen in your browser.</p>
        <button type="button" id="gvInstallButton" hidden>Install GANTRY Personal AI</button>
        <p id="gvInstallHelp" aria-live="polite">On iPhone, use Safari Share → Add to Home Screen. On Android, use your browser menu.</p></div>
        <div class="gv-qr-panel"><img id="gvInstallQr" width="220" height="220" alt="QR code for GANTRY Personal AI"><strong>SCAN TO OPEN GANTRY</strong><a id="gvInstallUrl" href="/">gantrypersonalai.com</a></div>
      </section>
      <section class="gv-device-section" id="use-on-other-devices">
        <div class="gv-device-copy"><p class="gantry-small">ONE ACCOUNT · MORE SCREENS</p>
        <h2>Use GANTRY on your computer, laptop or smart TV.</h2>
        <p>Open the sign-in page in the device browser and sign in with your own GANTRY account. This QR code does not share your password or transfer an existing login.</p>
        <p><strong>Computer or laptop:</strong> open the link in Chrome, Edge, Firefox or Safari. <strong>Smart TV:</strong> use the TV web browser if supported; availability and controls depend on the TV model.</p>
        <a class="gv-device-link" id="gvDeviceTextLink" href="/#/login-gantry">Open GANTRY sign in</a></div>
        <div class="gv-qr-panel gv-device-qr"><img id="gvDeviceQr" width="220" height="220" alt="QR code opening GANTRY Personal AI sign in"><strong>SCAN TO SIGN IN</strong><a id="gvDeviceUrl" href="/#/login-gantry">Sign in to GANTRY</a></div>
      </section>
      <footer class="gv-site-footer">
        <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a> · <a href="/delete-account">Delete account</a> · <a href="/updates.html">Project updates</a>
        <p>GANTRY Personal AI is an independent product. AI World is restricted and remains under development.</p>
      </footer>
    </main>
  `;
  loadFounderAnnouncements();
  const installUrl = window.location.origin + "/";
  const qr = document.getElementById("gvInstallQr");
  const url = document.getElementById("gvInstallUrl");
  if (qr) qr.src = "https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=" + encodeURIComponent(installUrl);
  if (url) { url.href = installUrl; url.textContent = window.location.host; }
  const deviceUrl = window.location.origin + "/#/login-gantry";
  const deviceQr = document.getElementById("gvDeviceQr");
  const deviceLink = document.getElementById("gvDeviceUrl");
  const deviceTextLink = document.getElementById("gvDeviceTextLink");
  if (deviceQr) deviceQr.src = "https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=" + encodeURIComponent(deviceUrl);
  if (deviceLink) { deviceLink.href = deviceUrl; deviceLink.textContent = window.location.host + "/#/login-gantry"; }
  if (deviceTextLink) deviceTextLink.href = deviceUrl;
  const installButton = document.getElementById("gvInstallButton");
  if (installButton && window.gantryInstallPrompt) installButton.hidden = false;
  if (installButton) installButton.addEventListener("click", async () => {
    if (!window.gantryInstallPrompt) return;
    window.gantryInstallPrompt.prompt(); await window.gantryInstallPrompt.userChoice;
    window.gantryInstallPrompt = null; installButton.hidden = true;
  });
}

async function loadFounderAnnouncements() {
  const list = document.getElementById("gvAnnouncementList");
  const editor = document.getElementById("gvAnnouncementEditor");
  if (!list || !editor) return;

  try {
    const response = await fetch("/api/announcements");
    if (!response.ok) throw new Error("Announcement request failed.");

    const result = await response.json();
    list.textContent = "";

    if (!result.announcements || result.announcements.length === 0) {
      const empty = document.createElement("p");
      empty.textContent = "No public announcements yet.";
      list.appendChild(empty);
    } else {
      result.announcements.forEach(item => {
        const article = document.createElement("article");
        const heading = document.createElement("h3");
        const body = document.createElement("p");

        heading.textContent = item.title;
        body.textContent = item.body;
        body.style.whiteSpace = "pre-wrap";

        article.append(heading, body);
        list.appendChild(article);
      });
    }

    const token = localStorage.getItem("gv_session_token");
    if (!token) return;

    const founderResponse = await fetch("/api/founder/announcements", {
      headers: { Authorization: "Bearer " + token }
    });
    if (!founderResponse.ok) return;

    editor.replaceChildren();
    const form = document.createElement("form");
    const title = document.createElement("input");
    title.name = "title";
    title.maxLength = 160;
    title.required = true;
    title.placeholder = "Announcement title";
    title.value = "A note from the founder";

    const message = document.createElement("textarea");
    message.name = "body";
    message.required = true;
    message.maxLength = 12000;
    message.rows = 12;
    message.style.width = "100%";
    message.value = `Hello,

GANTRY Personal AI is a free assistant, and AI World is a shared place for people to learn and build practical technology.

This announcement board is for public updates from the founder. Please do not include private personal data.

— Founder and Creator of GantryVane`;

    const publish = document.createElement("button");
    publish.type = "submit";
    publish.textContent = "Publish Announcement";

    const status = document.createElement("p");
    status.setAttribute("aria-live", "polite");

    form.append(title, message, publish, status);
    editor.appendChild(form);

    form.addEventListener("submit", async event => {
      event.preventDefault();
      publish.disabled = true;
      status.textContent = "Publishing...";

      try {
        const publishResponse = await fetch("/api/founder/announcements", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token
          },
          body: JSON.stringify({
            title: title.value,
            body: message.value
          })
        });

        const published = await publishResponse.json();
        if (!publishResponse.ok || !published.success) {
          throw new Error(published.error || "Publishing failed.");
        }

        status.textContent = "Announcement published successfully.";
        await loadFounderAnnouncements();
      } catch (error) {
        status.textContent = error.message || "Could not publish announcement.";
        publish.disabled = false;
      }
    });
  } catch (error) {
    list.textContent = "Announcements are temporarily unavailable.";
    console.error("Announcement loading failed:", error);
  }
}

async function loadEmployeeWorkspace() {
  const token = localStorage.getItem("gv_session_token");
  if (!token) return;

  try {
    const authResponse = await fetch("/api/auth/me", {
      headers: { Authorization: "Bearer " + token }
    });
    if (!authResponse.ok) return;

    const auth = await authResponse.json();
    const role = auth.user.role;
    if (role !== "company_manager" && role !== "department_supervisor") return;

    const main = document.querySelector("main");
    if (!main) return;

    const section = document.createElement("section");
    section.className = "workspace-card";
    section.id = "gvEmployeeWorkspace";

    const heading = document.createElement("h2");
    heading.textContent = "Employee Account Management";
    section.appendChild(heading);

    if (role === "company_manager") {
      const description = document.createElement("p");
      description.textContent = "Create an employee invitation. The assigned department supervisor must approve it.";
      section.appendChild(description);

      const form = document.createElement("form");
      form.innerHTML =
        '<input name="email" type="email" placeholder="Employee work email" required>' +
        '<input name="department" placeholder="Assigned department" required>' +
        '<input name="position" placeholder="Job title (optional)">' +
        '<button type="submit">Create Employee Invitation</button>';

      const message = document.createElement("p");
      message.setAttribute("aria-live", "polite");

      form.addEventListener("submit", async event => {
        event.preventDefault();
        const data = new FormData(form);
        message.textContent = "Creating invitation...";

        try {
          const response = await fetch("/api/company/employees/invitations", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer " + token
            },
            body: JSON.stringify({
              email: data.get("email"),
              department: data.get("department"),
              position: data.get("position")
            })
          });

          const result = await response.json();
          if (!response.ok) throw new Error(result.error || "Invitation failed.");

          message.textContent =
            "Invitation " + result.reference + " created. Status: " + result.status +
            ". Development activation token: " + result.developmentActivationToken +
            ". No email has been sent. Keep this token private.";
          form.reset();
        } catch (error) {
          message.textContent = error.message;
        }
      });

      section.appendChild(form);
      section.appendChild(message);
    }

    if (role === "department_supervisor") {
      const description = document.createElement("p");
      description.textContent = "Review employee requests assigned to your department.";
      section.appendChild(description);

      const list = document.createElement("div");
      section.appendChild(list);

      const loadReviews = async () => {
        list.replaceChildren();
        const loading = document.createElement("p");
        loading.textContent = "Loading assigned requests...";
        list.appendChild(loading);

        try {
          const response = await fetch("/api/company/employees/review", {
            headers: { Authorization: "Bearer " + token }
          });
          const result = await response.json();
          if (!response.ok) throw new Error(result.error || "Could not load requests.");

          list.replaceChildren();
          if (!result.invitations.length) {
            const empty = document.createElement("p");
            empty.textContent = "There are no pending employee requests assigned to you.";
            list.appendChild(empty);
            return;
          }

          result.invitations.forEach(invitation => {
            const card = document.createElement("article");
            card.className = "workspace-card";

            const details = document.createElement("p");
            details.textContent =
              "Reference: " + invitation.reference +
              " | Email: " + invitation.email +
              " | Department: " + invitation.department +
              " | Position: " + (invitation.position || "Not specified");
            card.appendChild(details);

            ["approved", "rejected"].forEach(decision => {
              const button = document.createElement("button");
              button.type = "button";
              button.textContent = decision === "approved" ? "Approve" : "Reject";

              button.addEventListener("click", async () => {
                button.disabled = true;
                try {
                  const decisionResponse = await fetch(
                    "/api/company/employees/" + invitation.id + "/decision",
                    {
                      method: "POST",
                      headers: {
                        "Content-Type": "application/json",
                        Authorization: "Bearer " + token
                      },
                      body: JSON.stringify({ decision })
                    }
                  );
                  const outcome = await decisionResponse.json();
                  if (!decisionResponse.ok) {
                    throw new Error(outcome.error || "Decision could not be saved.");
                  }
                  await loadReviews();
                } catch (error) {
                  button.disabled = false;
                  alert(error.message);
                }
              });

              card.appendChild(button);
            });

            list.appendChild(card);
          });
        } catch (error) {
          list.replaceChildren();
          const failure = document.createElement("p");
          failure.textContent = error.message;
          list.appendChild(failure);
        }
      };

      const refresh = document.createElement("button");
      refresh.type = "button";
      refresh.textContent = "Refresh Requests";
      refresh.addEventListener("click", loadReviews);
      section.appendChild(refresh);

      loadReviews();
    }

    main.appendChild(section);
  } catch (error) {
    console.error("Employee workspace could not load:", error);
  }
}

function companyPage() {
  if (!selectedCompany) selectedCompany = "Tesla";
  app.innerHTML = `
    <header>
      <h1>GANTRYVANE</h1>
      <p>Authorized Company Registration</p>
    </header>

    <button data-route="home">← Main Dashboard</button>

    <main>
      <h2>Company Workspace</h2>
      <p>Choose the company workspace. Access is limited to independently verified, invited accounts.</p>
      <p class="muted">Tesla is listed as a demo organization selection. This is not an official Tesla login or connection to Tesla systems.</p>

      <div class="cards">
        ${companies.map(c => `
          <button class="workspace-card" data-company="${c}">${c}</button>
        `).join("")}
      </div>

      ${selectedCompany ? `
        <hr>
        <h2>${selectedCompany}</h2>
        ${selectedCompany === "Tesla" ? `
          <section class="workspace-card">
            <h3>Tesla — Sparks, Nevada</h3>
            <p>Requested demo site: Warehouse / Gigafactory workspace.</p>
            <p class="muted">This is a GANTRY demo workspace only. It does not provide access to Tesla employee accounts, facilities, networks, systems, or operational data.</p>
          </section>
        ` : ""}

        <section class="workspace-card">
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

        <section class="workspace-card">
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
                    <article class="workspace-card">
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

        <section class="workspace-card">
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
  loadEmployeeWorkspace();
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
        <section class="workspace-card">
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

        <section class="workspace-card">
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

        <section class="workspace-card">
          <h3>Research Divisions</h3>
          <p>Atomic and molecular structures</p>
          <p>Graphene and carbon nanotubes</p>
          <p>Nanoscale sensors and electronics</p>
          <p>Nanomedicine and diagnostics</p>
          <p>Material safety and environmental impact</p>
        </section>

        <section class="workspace-card">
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
    card.className = "workspace-card";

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
        <section class="workspace-card">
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

        <section class="workspace-card">
          <h3>Mathematics Laboratory</h3>
          <p>Workspace for equations, calculations, proofs and mathematical research.</p>
          <textarea id="gvMathInput" placeholder="Enter an equation or mathematical question"></textarea>
          <button id="gvMathExplain">Prepare Math Workspace</button>
          <p id="gvMathMessage">This prototype stores your question locally; it does not yet calculate or prove it.</p>
        </section>

        <section class="workspace-card">
          <h3>Scientific Evidence</h3>
          <p>Record sources, observations, methods and confidence in findings.</p>
          <p>Future capability: source comparison and evidence verification.</p>
          <button data-route="evidence">Open Scientific Evidence Laboratory</button>
        </section>

        <section class="workspace-card">
          <h3>3D / 4D Research Environment</h3>
          <p>Explore interactive worlds and evolving simulations.</p>
          <button data-route="time">Open 3D/4D Time Navigator</button>
          <button data-route="nanotech">Open Nanotechnology Laboratory</button>
        </section>
      </div>

      <section class="workspace-card">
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
      card.className = "workspace-card";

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


async function messagingPage() {
  const token = localStorage.getItem("gv_session_token");
  if (!token) return accountPage("gantry", "login");

  const headers = { Authorization: "Bearer " + token };

  app.innerHTML = `
    <header>
      <h1>GANTRYVANE</h1>
      <p>GANTRY Messaging Center</p>
    </header>
    <button data-route="home">← Main Dashboard</button>
    <main>
      <h2>Your Conversations</h2>
      <p>Private conversations are visible only to their members.</p>
      <p id="gvMessageStatus">Loading conversations…</p>
      <div id="gvConversationList"></div>
      <section id="gvChatPanel" hidden>
        <h3 id="gvChatTitle">Conversation</h3>
        <div id="gvChatMessages" aria-live="polite"></div>
        <form id="gvSendMessageForm">
          <label for="gvMessageText">Message</label>
          <textarea id="gvMessageText" maxlength="4000" required></textarea>
          <button type="submit">Send Message</button>
        </form>
      </section>
    </main>
  `;

  const status = document.querySelector("#gvMessageStatus");
  const list = document.querySelector("#gvConversationList");
  const panel = document.querySelector("#gvChatPanel");
  const messagesBox = document.querySelector("#gvChatMessages");
  const title = document.querySelector("#gvChatTitle");
  let selectedId = null;

  function addText(parent, value) {
    const node = document.createElement("p");
    node.textContent = value == null ? "" : String(value);
    parent.appendChild(node);
  }

  async function loadConversations() {
    status.textContent = "Loading conversations…";
    try {
      const response = await fetch("/api/messages/conversations", { headers });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load conversations.");

      list.replaceChildren();
      if (!result.conversations.length) {
        status.textContent = "No conversations yet. Open a conversation when one is available, then use Send Message.";
        return;
      }

      status.textContent = "";
      for (const conversation of result.conversations) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = conversation.title ||
          (conversation.type === "direct" ? "Private conversation" : "Group conversation");
        button.addEventListener("click", () =>
          loadMessages(conversation.id, button.textContent)
        );
        list.appendChild(button);
      }
    } catch (error) {
      status.textContent = error.message;
    }
  }

  async function loadMessages(id, label) {
    selectedId = id;
    title.textContent = label;
    panel.hidden = false;
    messagesBox.replaceChildren();
    addText(messagesBox, "Loading messages…");

    try {
      const response = await fetch(
        "/api/messages/conversations/" + encodeURIComponent(id),
        { headers }
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load messages.");

      messagesBox.replaceChildren();
      if (!result.messages.length) addText(messagesBox, "No messages yet.");

      for (const message of result.messages) {
        addText(messagesBox, "Member " + message.sender_id + ": " + message.content);
      }
    } catch (error) {
      messagesBox.replaceChildren();
      addText(messagesBox, error.message);
    }
  }

  document.querySelector("#gvSendMessageForm").addEventListener("submit", async event => {
    event.preventDefault();
    if (!selectedId) {
      status.textContent = "Open a conversation before sending.";
      return;
    }

    const input = document.querySelector("#gvMessageText");
    const content = input.value.trim();
    if (!content) {
      status.textContent = "Type a message, then press Send Message.";
      return;
    }

    const button = event.submitter;
    button.disabled = true;

    try {
      const response = await fetch(
        "/api/messages/conversations/" + encodeURIComponent(selectedId),
        {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({ content })
        }
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Message could not be sent.");

      input.value = "";
      await loadMessages(selectedId, title.textContent);
      status.textContent = "Message sent.";
    } catch (error) {
      status.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });

  await loadConversations();
}


function phoneConnectionPage() {
  return `
    <section class="workspace-panel">
      <h2>GANTRY Phone Connection</h2>
      <p>Connect your phone to GANTRY Personal AI.</p>

      <div class="workspace-card">
        <h3>Device connection</h3>
        <p id="gantryPhoneStatus">No phone companion connected</p>
        <button type="button" id="gantryPairPhone">
          Connect this phone
        </button>
        <button type="button" id="gantryDisconnectPhone">
          Disconnect phone
        </button>
      </div>

      <div class="workspace-card">
        <h3>Contact synchronization</h3>
        <p>Synchronize approved contacts between your phone and GANTRY.</p>
        <label>
          <input type="checkbox" id="gantryContactSync">
          Allow contact synchronization
        </label>
        <button type="button" id="gantryImportContacts">
          Import phone contacts
        </button>
        <button type="button" id="gantryExportContacts">
          Export GANTRY contacts (coming soon)
        </button>
        <p id="gantryContactStatus">Native phone integration required.</p>
      </div>

      <div class="workspace-card">
        <h3>Send a text message</h3>
        <p>This opens the phone SMS composer with your text filled in. You press Send in the Messages app.</p>
        <label>Phone number <input id="gantrySmsNumber" type="tel" placeholder="Optional phone number"></label>
        <textarea id="gantrySmsBody" rows="3" maxlength="1000" placeholder="Message text"></textarea>
        <button type="button" id="gantrySmsCompose">Open SMS composer</button>
        <p id="gantrySmsStatus" class="gantry-small">SMS is not opened yet.</p>
      </div>

      <div class="workspace-card">
        <h3>Phone permissions</h3>
        <p>Phone contacts: <span id="gantryContactsPermission">Not connected</span></p>
        <p>SMS: <span id="gantrySmsPermission">Not connected</span></p>
        <p>Notifications: <span id="gantryNotificationPermission">Not connected</span></p>
          <button type="button" id="gantryRequestNotifications">Enable GANTRY notifications</button>
        <p>GANTRY only uses phone capabilities that you authorize.</p>
      </div>
    </section>
  `;
}

function organizationPortalPage() {
  const selectedOrganization = localStorage.getItem("gv_selected_org_login") || "Government";
  const portals = {
    "Government": {
      eyebrow: "PUBLIC SECTOR · DEMONSTRATION",
      title: "Government & Public Services",
      intro: "A GANTRY demonstration space for exploring public information, civic services, and responsible technology collaboration.",
      sections: [
        ["Federal agencies & public information", "Browse federal departments, agency responsibilities, official announcements, public reports, and government-wide directories."],
        ["Benefits & everyday services", "Find official starting points for benefits, taxes, health services, education, jobs, travel, consumer support, and help for families."],
        ["State, local & tribal services", "Navigate to state, county, city, and tribal government resources. Confirm jurisdiction and service availability with the responsible office."],
        ["Open government & research", "Explore public datasets, regulations, records-request guidance, grants, and published research. GANTRY does not submit government applications on a visitor's behalf."]
      ],
      links: [
        ["USA.gov — Government services", "https://www.usa.gov/"],
        ["U.S. Government Manual", "https://www.usgovernmentmanual.gov/"],
        ["Benefits.gov information via USA.gov", "https://www.usa.gov/benefits"],
        ["Grants.gov", "https://www.grants.gov/"],
        ["Federal Register", "https://www.federalregister.gov/"],
        ["FOIA.gov", "https://www.foia.gov/"],
        ["Data.gov — Open government data", "https://data.gov/"],
        ["State & Local Government", "https://www.usa.gov/state-local-governments"]
      ]
    },
    "Military": {
      eyebrow: "DEFENSE & SERVICE · PUBLIC INFORMATION DEMO",
      title: "Military & Defense Information",
      intro: "A public-information demonstration for learning about the U.S. Armed Forces, service branches, education, and publicly released news.",
      sections: [
        ["Service branches & missions", "Explore public information from the Army, Navy, Air Force, Marine Corps, Space Force, and Coast Guard, including each branch's published mission and history."],
        ["Service, education & careers", "Find official recruiting, service-academy, reserve, education, transition, and veteran-support resources."],
        ["News, publications & history", "Browse publicly released announcements, press briefings, historical archives, and educational material."],
        ["Family & veteran resources", "Locate public support information for service members, veterans, and eligible family members through the responsible official agencies."],
        ["Public information only", "This page does not represent operational command systems, classified information, restricted networks, personnel records, or military credentials."]
      ],
      links: [
        ["Department of Defense", "https://www.defense.gov/"],
        ["DoD News", "https://www.defense.gov/News/"],
        ["U.S. Army", "https://www.army.mil/"],
        ["U.S. Navy", "https://www.navy.mil/"],
        ["U.S. Air Force", "https://www.af.mil/"],
        ["U.S. Marine Corps", "https://www.marines.mil/"],
        ["U.S. Space Force", "https://www.spaceforce.mil/"],
        ["U.S. Coast Guard", "https://www.uscg.mil/"],
        ["Military OneSource", "https://www.militaryonesource.mil/"],
        ["U.S. Department of Veterans Affairs", "https://www.va.gov/"]
      ]
    },
    "Local Law Enforcement": {
      eyebrow: "COMMUNITY SAFETY · PUBLIC INFORMATION DEMO",
      title: "Local Law Enforcement",
      intro: "A community-facing demonstration for public safety information, agency directories, prevention resources, and non-emergency service guidance.",
      sections: [
        ["Nationwide agency directory", "Browse municipal police departments, county and parish sheriff offices, tribal agencies, campus police, and state police across all 50 states. Confirm each listing against the agency's own website before relying on contact details."],
        ["Find agencies by county or city", "Choose a state, then narrow your search by county, parish, city, or agency name using the linked public directories. Coverage and listing freshness vary by source."],
        ["Community resources", "Share public safety education, community events, prevention resources, and official public announcements."],
        ["Public service requests", "Use the agency's verified official website for non-emergency contacts and public-records requests. For emergencies, contact 911 directly."]
      ],
      links: [
        ["USA.gov — State & Local Government", "https://www.usa.gov/state-local-governments"],
        ["Police1 — National Law Enforcement Directory", "https://www.police1.com/law-enforcement-directory/"],
        ["Discover Policing — Agency Directory", "https://www.discoverpolicing.org/explore-the-field/search-the-agency-directory/"],
        ["Nevada Department of Public Safety", "https://dps.nv.gov/"],
        ["Nevada State Police", "https://nhp.nv.gov/"]
      ]
    },
    "NASA": {
      eyebrow: "SPACE SCIENCE · PUBLIC RESEARCH DEMO",
      title: "NASA Exploration & Science",
      intro: "A GANTRY demonstration hub for public NASA missions, science, imagery, open data, education, and space exploration.",
      sections: [
        ["Missions & exploration", "Explore public mission updates, Artemis and human spaceflight, the International Space Station, planetary exploration, heliophysics, and aeronautics."],
        ["Science, imagery & open data", "Discover public science archives, Earth-observation resources, mission imagery, technical reports, and research datasets."],
        ["APIs, software & technology", "Find developer APIs, open-source code, technology portfolios, patents, and technology-transfer opportunities. API usage may require a separate NASA developer key."],
        ["Learning & public engagement", "Connect students, educators, families, and lifelong learners with STEM activities, public events, and educational resources."],
        ["Collaborate through public channels", "Explore published partnership and technology-transfer information. This demonstration does not create a NASA partnership or provide access to internal NASA systems."]
      ],
      links: [
        ["NASA", "https://www.nasa.gov/"],
        ["NASA Missions", "https://www.nasa.gov/missions/"],
        ["NASA Science", "https://science.nasa.gov/"],
        ["NASA Open Data", "https://data.nasa.gov/"],
        ["NASA APIs", "https://api.nasa.gov/"],
        ["NASA Open-Source Code", "https://code.nasa.gov/"],
        ["NASA Images", "https://images.nasa.gov/"],
        ["NASA Technology Transfer", "https://technology.nasa.gov/"],
        ["NASA Technical Reports Server", "https://ntrs.nasa.gov/"],
        ["NASA STEM", "https://www.nasa.gov/learning-resources/"]
      ]
    },
    "SpaceX": {
      eyebrow: "COMMERCIAL SPACEFLIGHT · PUBLIC COMPANY DEMO",
      title: "SpaceX Exploration & Launch",
      intro: "A GANTRY demonstration hub for publicly available SpaceX information, launch updates, vehicles, and commercial spaceflight education.",
      sections: [
        ["Launches & mission updates", "Follow publicly announced launches, mission milestones, payload information, and company updates. This page links to public material and does not provide live mission-control data."],
        ["Launch vehicles & spacecraft", "Explore public information about Falcon 9, Falcon Heavy, Dragon, Starship, and related launch and spacecraft systems."],
        ["Human spaceflight", "Find public information about crewed missions, commercial human spaceflight, and publicly announced mission programs."],
        ["Starlink & connectivity", "Explore public company information about Starlink services, coverage, and announcements."],
        ["Careers & industry", "Find official company career information and public announcements. GANTRY is not affiliated with SpaceX and cannot submit applications or represent the company."]
      ],
      links: [
        ["SpaceX", "https://www.spacex.com/"],
        ["SpaceX Updates", "https://www.spacex.com/updates/"],
        ["Falcon 9", "https://www.spacex.com/vehicles/falcon-9/"],
        ["Falcon Heavy", "https://www.spacex.com/vehicles/falcon-heavy/"],
        ["Dragon", "https://www.spacex.com/vehicles/dragon/"],
        ["Starship", "https://www.spacex.com/vehicles/starship/"],
        ["Human Spaceflight", "https://www.spacex.com/human-spaceflight/"],
        ["Starlink", "https://www.starlink.com/"],
        ["SpaceX Careers", "https://www.spacex.com/careers/"]
      ]
    }
  };
  const portal = portals[selectedOrganization] || portals["Government"];
  app.innerHTML = `
    <header>
      <h1>GANTRYVANE</h1>
      <p>Organization Portal Demonstrations</p>
    </header>
    <button data-route="home">← Main Dashboard</button>
    <main>
      <section class="workspace-card">
        <p class="gantry-small">${portal.eyebrow}</p>
        <h2>${portal.title}</h2>
        <p>${portal.intro}</p>
        <p class="muted"><strong>Independent demonstration:</strong> GANTRYVANE is not an official portal for ${selectedOrganization}, is not endorsed by or affiliated with that organization, and does not connect to its internal systems. Do not enter government, military, law-enforcement, NASA, or SpaceX credentials here.</p>
      </section>
      ${selectedOrganization === "Local Law Enforcement" ? `
        <section class="workspace-card" aria-labelledby="agencyDirectoryHeading">
          <h3 id="agencyDirectoryHeading">Browse by state, county, or city</h3>
          <p>Select a state to organize your search. Then use the national agency directories and official state/local government resources below to locate the correct department.</p>
          <label for="lawEnforcementState">State</label>
          <select id="lawEnforcementState">
            <option value="">Choose a state</option>
            ${["Alabama","Alaska","Arizona","Arkansas","California","Colorado","Connecticut","Delaware","Florida","Georgia","Hawaii","Idaho","Illinois","Indiana","Iowa","Kansas","Kentucky","Louisiana","Maine","Maryland","Massachusetts","Michigan","Minnesota","Mississippi","Missouri","Montana","Nebraska","Nevada","New Hampshire","New Jersey","New Mexico","New York","North Carolina","North Dakota","Ohio","Oklahoma","Oregon","Pennsylvania","Rhode Island","South Carolina","South Dakota","Tennessee","Texas","Utah","Vermont","Virginia","Washington","West Virginia","Wisconsin","Wyoming"].map(state => `<option value="${state}" ${state === "Nevada" ? "selected" : ""}>${state}</option>`).join("")}
          </select>
          <label for="lawEnforcementLocality">County, parish, city, or agency name (optional)</label>
          <input id="lawEnforcementLocality" type="text" maxlength="100" placeholder="e.g. Lyon County or Fernley">
          <p id="lawEnforcementDirectoryHint" class="muted" aria-live="polite">Selected state: Nevada. Check county and city jurisdiction before contacting an agency.</p>
          <p class="muted">Directory listings are independent reference sources, not official government endorsements. Verify phone numbers, jurisdiction, and services on the agency's official website. Do not submit sensitive case details through this demo.</p>
        </section>
      ` : ""}
      <h2>Explore this portal</h2>
      <div class="cards">
        ${portal.sections.map(section => `
          <section class="workspace-card">
            <h3>${section[0]}</h3>
            <p>${section[1]}</p>
          </section>
        `).join("")}
      </div>
      <section class="workspace-card">
        <h3>Official public resources</h3>
        <p class="muted">These links open the organizations' own public websites. They are not GANTRY sign-in destinations.</p>
        <div class="cards">
          ${portal.links.map(link => `
            <a class="workspace-card" href="${link[1]}" target="_blank" rel="noopener noreferrer">
              <strong>${link[0]}</strong>
              <p>Open official public website ↗</p>
            </a>
          `).join("")}
        </div>
      </section>
      <section class="workspace-card">
        <h3>GANTRY demonstration access</h3>
        <p>Use a separate GANTRY account to view any demonstration membership assigned to your account. This does not grant access to the external organization.</p>
        <button data-route="login-agency">Sign in to GANTRY demo</button>
      </section>
    </main>
  `;
  const statePicker = document.getElementById("lawEnforcementState");
  const localityInput = document.getElementById("lawEnforcementLocality");
  const directoryHint = document.getElementById("lawEnforcementDirectoryHint");
  if (statePicker && directoryHint) {
    const updateDirectoryHint = () => {
      const state = statePicker.value || "No state selected";
      const locality = localityInput ? localityInput.value.trim() : "";
      directoryHint.textContent = "Selected state: " + state +
        (locality ? " · Search area: " + locality : "") +
        ". Use the public directories below and verify the agency's official contact page.";
    };
    statePicker.addEventListener("change", updateDirectoryHint);
    if (localityInput) localityInput.addEventListener("input", updateDirectoryHint);
    updateDirectoryHint();
  }
}

async function agencyAccessPage() {
  const token = localStorage.getItem("gv_session_token");
  const selectedOrganization = localStorage.getItem("gv_selected_org_login") || "Government";

  if (!token) return accountPage("agency", "login");

  app.innerHTML = `
    <header>
      <h1>GANTRYVANE</h1>
      <p>Organization Access · ${selectedOrganization}</p>
    </header>
    <button data-route="home">← Main Dashboard</button>
    <main>
      <h2>${selectedOrganization} Demo Access</h2>
      <p class="muted">This is a GANTRY demonstration portal. It is not an official government, NASA, or SpaceX sign-in and does not connect to their internal systems.</p>
      <p id="agencyAccessMessage">Checking your GANTRY agency membership...</p>
      <div id="agencyMembershipList"></div>
    </main>
  `;

  try {
    const response = await fetch("/api/agency/me", {
      headers: { Authorization: "Bearer " + token }
    });

    const result = await response.json();

    if (response.status === 401) {
      localStorage.removeItem("gv_session_token");
      return accountPage("agency", "login");
    }

    if (!response.ok) {
      throw new Error(result.error || "Agency authorization check failed.");
    }

    const message = document.querySelector("#agencyAccessMessage");
    const list = document.querySelector("#agencyMembershipList");
    const memberships = result.memberships || [];

    if (!memberships.length) {
      message.textContent = "Your GANTRY account is active, but it does not currently have an agency membership. You can still use your own GANTRY Personal AI. An authorized agency administrator must separately invite you to an agency workspace.";
      const personalAIButton = document.createElement("button");
      personalAIButton.type = "button";
      personalAIButton.textContent = "Open My Personal AI";
      personalAIButton.addEventListener("click", () => { location.hash = "gantry"; });
      list.appendChild(personalAIButton);
      return;
    }

    message.textContent = "Your active agency memberships:";
    for (const membership of memberships) {
      const card = document.createElement("section");
      card.className = "workspace-card";

      const heading = document.createElement("h3");
      heading.textContent = membership.agencyName;

      const type = document.createElement("p");
      type.textContent = "Agency type: " + membership.agencyType;

      const role = document.createElement("p");
      role.textContent = "Access role: " + membership.accessRole;

      card.append(heading, type, role);
      list.appendChild(card);
    }
  } catch (error) {
    const message = document.querySelector("#agencyAccessMessage");
    if (message) message.textContent = error.message;
  }
}

function workspacePage(id) {
  if (id === "phone") { app.innerHTML = phoneConnectionPage(); bindPhoneControls(); refreshPhoneDevices(); return; }
  if (id === "research") return researchLabPage();
  if (id === "company") return companyPage();
  if (id === "nanotech") return nanotechPage();

  const workspace = workspaces.find(p => p[1] === id);
  if (!workspace) return home();

  const requiresAccount = ["company", "employee"].includes(id);

  app.innerHTML = `
    <header>
      <h1>GANTRYVANE</h1>
      <p>${workspace[0]}</p>
    </header>
    <button data-route="home">← Main Dashboard</button>
    <main>
      <h2>${workspace[0]}</h2>
      ${requiresAccount ? `
        <button data-route="register-${id}">Create Account</button>
        <button data-route="login-${id}">Sign In</button>
      ` : `
        <p>Welcome to the ${workspace[0]}. No account is required.</p>
      `}
      <p>Workspace ready for secure service integration.</p>
    </main>
  `;
}

function accountPage(id, mode) {
  const workspace = workspaces.find(p => p[1] === id) ||
    (id === "agency" ? ["Government / Agency Access", "agency"] : null);
  if (!workspace) return home();

  const isPersonalAI = id === "gantry";
  const selectedOrganization = id === "agency"
    ? (localStorage.getItem("gv_selected_org_login") || "Government")
    : "";
  const title = isPersonalAI
    ? "GANTRY Personal AI"
    : id === "agency"
      ? selectedOrganization + " Demo Access"
      : workspace[0];

  app.innerHTML = `
    <header>
      <h1>GANTRYVANE</h1>
      <p>${title}</p>
    </header>
    <button data-route="home">← Main Dashboard</button>
    <main>
      <h2>${mode === "register" ? "Create Your GANTRY Account & Personal AI" : "Sign In"}</h2>
      ${id === "agency" ? `
        <p class="muted">${selectedOrganization} GANTRY demo portal. Sign-in checks your existing GANTRY agency membership; it does not authenticate with or connect to the external organization.</p>
      ` : ""}

      ${mode === "register" && isPersonalAI ? `
        <p>Create your own private GANTRY account and your own Personal AI. Every person gets an individual account, AI profile, and private conversations. Your Personal AI is separate from any government, military, law-enforcement, NASA, or SpaceX membership.</p>
        <p class="gantry-small"><a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></p>
        <form id="accountForm">
          <input id="accountEmail" type="email"
            placeholder="Email address" autocomplete="email" required>
          <input id="accountPassword" type="password"
            placeholder="Create password (12–128 characters)"
            minlength="12" maxlength="128"
            autocomplete="new-password" required>
          <button type="submit">Create Account</button>
        </form>
        <p id="accountMessage"></p>
        <button data-route="login-gantry">Already have an account? Sign In</button>
      ` : mode === "register" ? `
        <p>Restricted account creation.</p>
        <p>Employee accounts require an authorized company invitation and approval.</p>
      ` : `
        <form id="accountForm">
          <input id="accountEmail" type="email"
            placeholder="${isPersonalAI ? "Email address" : "Work email"}"
            autocomplete="email" required>
          <input id="accountPassword" type="password"
            placeholder="Password" autocomplete="current-password" required>
          <button type="submit">Sign In</button>
        </form>
        <p id="accountMessage">${mode === "login" ? takeSignInNotice() : ""}</p>
        ${isPersonalAI ? `
          <button data-route="register-gantry">Create Personal AI Account</button>
        ` : id === "agency" ? `
          <p class="muted">New to GANTRY? Create one GANTRY account to use the demonstration portals. Account creation does not grant membership in an external organization or a GANTRY agency workspace. An authorized GANTRY agency administrator must still invite you.</p>
          <button data-route="register-gantry">Create GANTRY Account</button>
        ` : ""}
      `}
    </main>
  `;

  if (mode === "register" && isPersonalAI) {
    document.querySelector("#accountForm").addEventListener("submit", async e => {
      e.preventDefault();
      const message = document.querySelector("#accountMessage");
      message.textContent = "Creating your account...";

      try {
        const response = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: document.querySelector("#accountEmail").value,
            password: document.querySelector("#accountPassword").value
          })
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Account registration failed.");
        }

        if (!result.token) {
          throw new Error("Account created, but no login session was returned.");
        }

        localStorage.setItem("gv_session_token", result.token);
        await navigateAfterAuth("gantry");
      } catch (error) {
        message.textContent = error.message;
      }
    });

    return;
  }

  if (mode !== "login") return;

  document.querySelector("#accountForm").addEventListener("submit", async e => {
    e.preventDefault();
    const message = document.querySelector("#accountMessage");
    message.textContent = "Signing in...";

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);

      let response;
      try {
        response = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: document.querySelector("#accountEmail").value,
            password: document.querySelector("#accountPassword").value
          }),
          signal: controller.signal
        });
      } catch (error) {
        if (error.name === "AbortError") {
          throw new Error("Login timed out. Check that GantryVane server is running.");
        }
        throw new Error("Could not connect to GantryVane: " + error.message);
      } finally {
        clearTimeout(timeout);
      }

      const responseText = await response.text();
      let result;
      try {
        result = responseText ? JSON.parse(responseText) : {};
      } catch {
        throw new Error("Server returned an invalid login response.");
      }

      if (!response.ok) throw new Error(result.error || "Sign-in failed.");

      const founderGantryAccess =
        ["gantry", "telepathy"].includes(id) && result.user.role === "founder";
      const agencyAccessLogin = id === "agency";
      const personalAiAccessLogin = id === "gantry";

      if (
        result.user.workspace !== id &&
        !founderGantryAccess &&
        !agencyAccessLogin &&
        !personalAiAccessLogin
      ) {
        await fetch("/api/auth/logout", {
          method: "POST",
          headers: { Authorization: "Bearer " + result.token }
        });
        throw new Error("This account is not authorized for this workspace.");
      }

      localStorage.setItem("gv_session_token", result.token);
      await navigateAfterAuth(id);

    } catch (error) {
      message.textContent = error.message;
    }
  });
}

async function gantryPage(profile = {}) {
  const token = localStorage.getItem("gv_session_token");
  const aiName = profile.name || "Sol-A6B1";

  app.innerHTML = `
    <section class="gantry-shell">
      <header class="gantry-header">
        <div>
          <h1>GANTRY</h1>
          <p>Your Personal AI Assistant</p>
        </div>
        <nav class="gantry-header-actions" aria-label="GANTRY experiences">
          <a class="gantry-world-link" href="/world/" aria-label="Open GANTRY AI World as its own page">Open GANTRY AI World ↗</a>
          <button type="button" data-route="home">← Main Dashboard</button>
        </nav>
      </header>

      <div class="gantry-status">
        <span class="gantry-dot"></span>
        <span id="gantryConnectionStatus">Connecting to ${aiName}...</span>
      </div>

      <div class="gantry-layout">
        <aside class="gantry-sidebar">
          <h2>Command Center</h2>
          <button id="gantryNewChat">＋ New Conversation</button>
          <button id="gantryVoice">🎙 Hey Gantry</button>
          <button id="gantryClear">Clear Conversation View</button>

          <h3>Personal Systems</h3>
          <div class="gantry-panel">
            <strong>Security Core</strong>
            <p>Authenticated personal workspace.</p>
            <span class="gantry-label">Session protected</span>
          </div>
          <div class="gantry-panel">
            <strong>Personal Memory</strong>
            <p>Your approved saved memories are available to ${aiName}.</p>
            <span class="gantry-label">Connected</span>
          </div>
          <div class="gantry-panel">
            <strong>AI Connections</strong>
            <p>${aiName} is connected to the GantryVane AI service.</p>
            <span class="gantry-label">Connected</span>
          </div>
        </aside>

        <main class="gantry-chat">
          <div class="gantry-chat-heading">
            <h2>Talk to ${aiName}</h2>
            <p>Your private Personal AI conversation.</p>
          </div>

          <div id="gantryMessages" class="gantry-messages"></div>

          <form id="gantryChatForm" class="gantry-input-area">
            <input id="gantryMessageInput" type="text"
              placeholder="Tell ${aiName} what you need..."
              autocomplete="off" required>
            <button type="submit">Send</button>
          </form>

          <p id="gantryVoiceStatus" class="gantry-small">
            Voice input starts only when you press the microphone button.
          </p>
        </main>
      </div>

      <p class="gantry-separation">
        GANTRY Personal AI is separate from GantryVane AI World.
      </p>
    </section>
  `;

  const messages = document.querySelector("#gantryMessages");
  const input = document.querySelector("#gantryMessageInput");
  const form = document.querySelector("#gantryChatForm");
  const status = document.querySelector("#gantryVoiceStatus");
  const connectionStatus = document.querySelector("#gantryConnectionStatus");

  let conversationId = null;
  let sending = false;

  function addMessage(role, content, speaker) {
    const item = document.createElement("div");
    item.className = "gantry-message " +
      (role === "user" ? "user" : "assistant");

    const heading = document.createElement("strong");
    heading.textContent = speaker ||
      (role === "user" ? "YOU" : aiName);

    const paragraph = document.createElement("p");
    paragraph.textContent = content;

    item.append(heading, paragraph);
    messages.appendChild(item);
    messages.scrollTop = messages.scrollHeight;
  }

  async function api(path, options = {}) {
    const response = await fetch(path, {
      ...options,
      headers: {
        ...(options.headers || {}),
        Authorization: "Bearer " + token,
        ...(options.body ? { "Content-Type": "application/json" } : {})
      }
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(result.error || "Personal AI request failed.");
    }

    return result;
  }

  async function createConversation() {
    const result = await api("/api/personal-ai/conversations", {
      method: "POST",
      body: JSON.stringify({ title: aiName + " Conversation" })
    });

    conversationId = result.conversation?.id;

    if (!conversationId) {
      throw new Error("The server did not return a conversation ID.");
    }

    messages.replaceChildren();
    addMessage(
      "assistant",
      "Hello. I'm " + aiName +
      ". Your Personal AI is connected. What would you like to work on?"
    );
  }

  async function loadConversationHistory() {
    const result = await api(
      "/api/personal-ai/conversations/" + conversationId + "/messages"
    );

    messages.replaceChildren();

    if (!result.messages || result.messages.length === 0) {
      addMessage(
        "assistant",
        "Hello. I'm " + aiName +
        ". Your Personal AI is connected. What would you like to work on?"
      );
      return;
    }

    for (const saved of result.messages) {
      addMessage(saved.role, saved.content);
    }
  }

  async function sendMessage(value) {
    if (!value || sending || !conversationId) return;

    sending = true;
    const sendButton = form.querySelector("button[type='submit']");
    sendButton.disabled = true;

    addMessage("user", value);
    input.value = "";
    status.textContent = aiName + " is thinking...";

    try {
      const result = await api(
        "/api/personal-ai/conversations/" + conversationId + "/messages",
        {
          method: "POST",
          body: JSON.stringify({ message: value })
        }
      );

      addMessage(
        "assistant",
        result.message || "The assistant returned no text.",
        result.aiName || aiName
      );

      status.textContent = "Connected. Your conversation is saved.";
    } catch (error) {
      addMessage("assistant", error.message);
      status.textContent = "Message could not be sent. Please try again.";
    } finally {
      sending = false;
      sendButton.disabled = false;
      input.focus();
    }
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    sendMessage(input.value.trim());
  });

  document.querySelector("#gantryNewChat").addEventListener("click", async () => {
    try {
      status.textContent = "Starting a new conversation...";
      await createConversation();
      status.textContent = "New conversation ready.";
      input.focus();
    } catch (error) {
      addMessage("assistant", error.message);
      status.textContent = "Could not start a new conversation.";
    }
  });

  document.querySelector("#gantryClear").addEventListener("click", async () => {
    try {
      status.textContent = "Starting a fresh conversation...";
      await createConversation();
      status.textContent =
        "Fresh conversation ready. Previous conversations remain saved.";
    } catch (error) {
      addMessage("assistant", error.message);
      status.textContent = "Could not start a fresh conversation.";
    }
  });

  document.querySelector("#gantryVoice").addEventListener("click", () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      status.textContent =
        "Voice recognition is not supported by this browser. Try Chrome.";
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = navigator.language || "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;

    status.textContent = "Listening... Speak now.";

    recognition.onresult = event => {
      input.value = event.results[0][0].transcript;
      status.textContent = "Voice captured. Sending to " + aiName + "...";
      form.requestSubmit();
    };

    recognition.onerror = event => {
      status.textContent = "Voice input issue: " + event.error;
    };

    recognition.onend = () => {
      if (status.textContent === "Listening... Speak now.") {
        status.textContent = "Voice input ended.";
      }
    };

    try {
      recognition.start();
    } catch (error) {
      status.textContent = "Could not start microphone: " + error.message;
    }
  });

  try {
    const result = await api("/api/personal-ai/conversations");

    if (result.conversations && result.conversations.length > 0) {
      conversationId = result.conversations[0].id;
      await loadConversationHistory();
    } else {
      await createConversation();
    }

    connectionStatus.textContent = aiName + " connected";
    status.textContent = "Connected. Your conversation is saved.";
  } catch (error) {
    connectionStatus.textContent = "Personal AI connection issue";
    addMessage("assistant", error.message);
    status.textContent = "Could not initialize the conversation.";
  }
}


async function telepathyPage(status = {}) {
  const token = localStorage.getItem("gv_session_token");

  app.innerHTML = `
    <section class="gantry-shell">
      <header class="gantry-header">
        <h1>GANTRY TELEPATHY</h1>
        <p>Private Founder Communication Interface</p>
      </header>

      <button data-route="gantry">← GANTRY Personal AI</button>

      <section class="workspace-card">
        <h2>Neural Interface</h2>
        <p>Operating mode: Simulation</p>
        <p>Hardware connection: Not connected</p>
        <p>Real neural decoding: Not available</p>
        <p id="telepathyStatus">Service authorization verified.</p>
        <button id="telepathyTest" type="button">Run Simulated Neural Test</button>
        <p id="telepathyResult" aria-live="polite"></p>
      </section>

      <section class="workspace-card">
        <h2>Communication Settings</h2>
        <p>Outgoing communication: Voice and text</p>
        <p>Incoming communication: Earpiece-ready; not paired</p>
        <p>Hardware pairing: Not configured</p>
        <p>Messages require your confirmation before any future sending.</p>
      </section>

      <section class="workspace-card">
        <h2>Outgoing Communication</h2>
        <h3>GANTRY Synthetic Voice Studio</h3>
        <p>Choose a browser-provided synthetic voice. This voice identifies itself as GANTRY.</p>
        <label for="telepathyVoice">GANTRY voice</label>
        <select id="telepathyVoice">
          <option value="">Loading available voices...</option>
        </select>
        <label for="telepathyVoiceRate">Speaking speed</label>
        <input id="telepathyVoiceRate" type="range" min="0.75" max="1.25" step="0.05" value="1">
        <span id="telepathyVoiceRateValue">1.00x</span>
        <button id="telepathyVoicePreview" type="button">Preview GANTRY Voice</button>
        <p id="telepathyVoiceStatus" aria-live="polite"></p>
        <label for="telepathyDraft">Compose a message for Sol-A6B1</label>
        <textarea id="telepathyDraft" rows="4" placeholder="Enter the message you want Sol-A6B1 to prepare..."></textarea>
        <button id="telepathyPrepare" type="button">Prepare Message</button>
        <p id="telepathyPreview" aria-live="polite">No message prepared.</p>
        <button id="telepathyApprove" type="button" disabled>Approve Draft Locally</button>
        <button id="telepathySpeak" type="button" disabled>Speak Draft</button>
        <p id="telepathyComposeStatus" aria-live="polite"></p>
        <hr>
        <h3>GANTRY Multilingual Communication</h3>
        <label for="telepathyLanguage">Language GANTRY should speak</label>
        <select id="telepathyLanguage">
          <option value="English|en-US">English</option>
          <option value="Spanish|es-ES">Spanish</option>
          <option value="French|fr-FR">French</option>
          <option value="German|de-DE">German</option>
          <option value="Italian|it-IT">Italian</option>
          <option value="Portuguese|pt-PT">Portuguese</option>
          <option value="Japanese|ja-JP">Japanese</option>
          <option value="Chinese (Mandarin)|zh-CN">Chinese (Mandarin)</option>
          <option value="Korean|ko-KR">Korean</option>
          <option value="Arabic|ar-SA">Arabic</option>
          <option value="Hindi|hi-IN">Hindi</option>
        </select>
        <button id="telepathySpeakSelectedText" type="button">Translate and Speak Selected Language</button>
        <p id="telepathyTranslationStatus" aria-live="polite"></p>
        <label for="telepathyTranslatedText">Translation preview</label>
        <textarea id="telepathyTranslatedText" rows="4" readonly placeholder="Translation appears here..."></textarea>
        <button id="telepathySpeakTranslation" type="button" disabled>Speak Translation</button>
      </section>

      <section class="workspace-card">
        <h2>Incoming Communication Test</h2>
        <label for="telepathyIncoming">Enter a simulated incoming reply</label>
        <textarea id="telepathyIncoming" rows="3" placeholder="Type a test reply here..."></textarea>
        <button id="telepathyPlayIncoming" type="button">Play Incoming Reply</button>
        <p id="telepathyIncomingStatus" aria-live="polite"></p>
        <p>Audio uses your phone's current audio output. Connect your earpiece manually to test private listening.</p>
      </section>

      <section class="workspace-card" id="gantryNeuralIntelligence">
        <h2>GANTRY NEURAL INTELLIGENCE</h2>
        <p>Private Founder Neural Research Laboratory</p>

        <h3>Research Programs</h3>
        <ul>
          <li>Brain-computer interface hardware integration</li>
          <li>Neural signal detection and analysis</li>
          <li>Trained neural-signal recognition</li>
          <li>Experimental neural-signal-to-text research</li>
          <li>Future hands-free neural communication</li>
        </ul>

        <h3>Hardware Integration</h3>
        <p id="neuralHardwareStatus">No neural-interface hardware connected.</p>

        <h3>Research Status</h3>
        <p>Development mode: Experimental simulation</p>
        <p>Live neural signal decoding: Not available</p>
        <p>Neural data access: Requires compatible hardware and informed participant authorization.</p>

        <button id="neuralResearchTest" type="button">Run Neural Research Simulation</button>
        <p id="neuralResearchResult" aria-live="polite"></p>

        <p><strong>Security:</strong> Founder-only research workspace. No other access level is authorized.</p>
      </section>

      <section class="workspace-card" id="gantryDeviceManager">
        <h2>GANTRY Universal Device Manager</h2>
        <p>Private founder-controlled device connections</p>

        <h3>Wi-Fi Connectivity</h3>
        <p id="wifiDeviceStatus">Network status not checked.</p>
        <button id="checkWifiDevices" type="button">Check Phone Network</button>

        <h3>Bluetooth Devices</h3>
        <p id="bluetoothDeviceStatus">No device selection started.</p>
        <button id="pairNeuralDevice" type="button">Select Compatible BLE Device</button>

        <h3>Ear Devices</h3>
        <p id="earDeviceStatus">Earpiece pairing instructions are available below.</p>
        <button id="earDeviceHelp" type="button" aria-expanded="false">Show Earpiece Instructions</button>
        <div id="earDeviceInstructions" hidden>
          <p>1. Open Android Settings.</p>
          <p>2. Select Connected devices.</p>
          <p>3. Select Pair new device.</p>
          <p>4. Choose your own earpiece.</p>
          <p>5. Return to Gantry to test audio.</p>
          <button id="closeEarInstructions" type="button">Close Instructions</button>
        </div>

        <h3>Connected Device</h3>
        <p id="connectedDeviceStatus">No device selected.</p>
      </section>

      <p><strong>Privacy:</strong> Simulation only. No brain signals are being recorded, read, or decoded. Draft approval does not deliver a message to anyone.</p>
    </section>
  `;

  const testButton = document.querySelector("#telepathyTest");
  const resultBox = document.querySelector("#telepathyResult");


  const draftInput = document.querySelector("#telepathyDraft");
  const preview = document.querySelector("#telepathyPreview");
  const prepareButton = document.querySelector("#telepathyPrepare");
  const approveButton = document.querySelector("#telepathyApprove");
  const speakButton = document.querySelector("#telepathySpeak");
  const composeStatus = document.querySelector("#telepathyComposeStatus");
  const incomingInput = document.querySelector("#telepathyIncoming");
  const incomingStatus = document.querySelector("#telepathyIncomingStatus");

  let preparedDraft = "";

  const voiceSelect = document.querySelector("#telepathyVoice");
  const voiceRate = document.querySelector("#telepathyVoiceRate");
  const voiceRateValue = document.querySelector("#telepathyVoiceRateValue");
  const voiceStatus = document.querySelector("#telepathyVoiceStatus");

  function loadGantryVoices() {
    const voices = window.speechSynthesis.getVoices();
    const previousVoice = voiceSelect.value;

    voiceSelect.innerHTML = "";

    if (!voices.length) {
      const option = document.createElement("option");
      option.value = "";
      option.textContent = "No browser voices available yet";
      voiceSelect.appendChild(option);
      voiceStatus.textContent = "Waiting for Android/browser voices.";
      return;
    }

    voices.forEach((voice, index) => {
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = voice.name + " (" + voice.lang + ")";
      voiceSelect.appendChild(option);
    });

    if (voices.some((voice, index) => String(index) === previousVoice)) {
      voiceSelect.value = previousVoice;
    } else {
      const preferred = voices.findIndex(voice =>
        /^en/i.test(voice.lang) && /google|english/i.test(voice.name)
      );
      const fallback = voices.findIndex(voice => /^en/i.test(voice.lang));
      voiceSelect.value = String(preferred >= 0 ? preferred : fallback >= 0 ? fallback : 0);
    }

    voiceStatus.textContent = voices.length + " browser voice(s) available.";
  }

  function speakTelepathyText(value, statusElement, languageCode = "") {
    if (!("speechSynthesis" in window) ||
        !("SpeechSynthesisUtterance" in window)) {
      statusElement.textContent = "Text-to-speech is not supported by this browser.";
      return;
    }

    const text = String(value || "").trim();
    if (!text) {
      statusElement.textContent = "There is no text to speak.";
      return;
    }

    const synth = window.speechSynthesis;
    const voices = synth.getVoices();
    const requestedLanguage = String(languageCode || "").trim().toLowerCase();

    let selectedVoice = null;

    if (requestedLanguage) {
      selectedVoice = voices.find(v =>
        String(v.lang || "").toLowerCase() === requestedLanguage
      );

      if (!selectedVoice) {
        const baseLanguage = requestedLanguage.split("-")[0];
        selectedVoice = voices.find(v =>
          String(v.lang || "").toLowerCase().split("-")[0] === baseLanguage
        );
      }

      if (!selectedVoice) {
        statusElement.textContent =
          "No installed speech voice supports " + requestedLanguage +
          ". Install or enable that language's text-to-speech voice on your phone.";
        return;
      }
    } else {
      selectedVoice = voices[Number(voiceSelect.value)] || null;
    }

    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    if (selectedVoice) utterance.voice = selectedVoice;
    if (requestedLanguage) utterance.lang = requestedLanguage;
    else if (selectedVoice) utterance.lang = selectedVoice.lang;

    utterance.rate = Number(voiceRate.value);

    utterance.onstart = () => {
      statusElement.textContent =
        "GANTRY speaking in " +
        (selectedVoice ? selectedVoice.lang : "the selected voice") + ".";
    };

    utterance.onend = () => {
      statusElement.textContent = "GANTRY voice playback finished.";
    };

    utterance.onerror = (event) => {
      statusElement.textContent =
        "Speech playback error: " + (event.error || "unknown error");
    };

    synth.speak(utterance);
  }


  // GANTRY multilingual translation and speech handlers
  const languageSelect = document.querySelector("#telepathyLanguage");
  const translatedText = document.querySelector("#telepathyTranslatedText");
  const translationStatus = document.querySelector("#telepathyTranslationStatus");
  const speakSelectedButton = document.querySelector("#telepathySpeakSelectedText");
  const speakTranslationButton = document.querySelector("#telepathySpeakTranslation");

  async function translateGantryText(text, targetLanguage) {
    const token = localStorage.getItem("gv_session_token");
    if (!token) throw new Error("Please sign in to GANTRY Personal AI first.");

    const response = await fetch("/api/personal-ai/telepathy/translate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + token
      },
      body: JSON.stringify({ text, targetLanguage })
    });

    const result = await response.json();
    if (!response.ok || !result.success || !result.translatedText) {
      throw new Error(result.error || "Translation request failed.");
    }

    return result.translatedText;
  }

  speakSelectedButton.addEventListener("click", async () => {
    const originalText = draftInput.value.trim();
    const [targetLanguage, languageCode] = languageSelect.value.split("|");

    if (!originalText) {
      translationStatus.textContent = "Enter a message first.";
      return;
    }

    speakSelectedButton.disabled = true;
    speakTranslationButton.disabled = true;
    translationStatus.textContent = "Preparing " + targetLanguage + " speech...";

    try {
      let spokenText = originalText;

      if (targetLanguage !== "English") {
        spokenText = await translateGantryText(originalText, targetLanguage);
      }

      translatedText.value = spokenText;
      translationStatus.textContent = "Ready in " + targetLanguage + ". Starting speech.";

      speakTelepathyText(spokenText, translationStatus, languageCode);
      speakTranslationButton.disabled = false;
    } catch (error) {
      translationStatus.textContent = error.message || "Translation failed.";
    } finally {
      speakSelectedButton.disabled = false;
    }
  });

  speakTranslationButton.addEventListener("click", () => {
    const [targetLanguage, languageCode] = languageSelect.value.split("|");
    const text = translatedText.value.trim();

    if (!text) {
      translationStatus.textContent = "Translate a message first.";
      return;
    }

    speakTelepathyText(text, translationStatus, languageCode);
  });

  loadGantryVoices();
  window.speechSynthesis.addEventListener("voiceschanged", loadGantryVoices);

  voiceRate.addEventListener("input", () => {
    voiceRateValue.textContent = Number(voiceRate.value).toFixed(2) + "x";
  });

  document.querySelector("#telepathyVoicePreview").addEventListener("click", () => {
    speakTelepathyText("Hello. I am GANTRY, your personal artificial intelligence assistant.", voiceStatus);
  });

  prepareButton.addEventListener("click", () => {
    preparedDraft = draftInput.value.trim();

    if (!preparedDraft) {
      preview.textContent = "Enter a message before preparing it.";
      approveButton.disabled = true;
      speakButton.disabled = true;
      return;
    }

    preview.textContent = "Draft preview: " + preparedDraft;
    composeStatus.textContent = "Draft prepared locally. It has not been sent.";
    approveButton.disabled = false;
    speakButton.disabled = false;
  });

  approveButton.addEventListener("click", () => {
    if (!preparedDraft) return;
    composeStatus.textContent = "Draft approved locally. No recipient has been contacted and no message was delivered.";
  });

  speakButton.addEventListener("click", () => {
    speakTelepathyText(preparedDraft, composeStatus);
  });

  document.querySelector("#telepathyPlayIncoming").addEventListener("click", () => {
    speakTelepathyText(incomingInput.value, incomingStatus);
  });


  // GANTRY private device connection handlers
  const wifiStatus = document.querySelector("#wifiDeviceStatus");
  const bluetoothStatus = document.querySelector("#bluetoothDeviceStatus");
  const earStatus = document.querySelector("#earDeviceStatus");
  const connectedStatus = document.querySelector("#connectedDeviceStatus");

  const earHelp = document.querySelector("#earDeviceHelp");
  const earInstructions = document.querySelector("#earDeviceInstructions");

  document.querySelector("#checkWifiDevices").addEventListener("click", () => {
    wifiStatus.textContent = navigator.onLine
      ? "Phone network connection is available. Gantry is not scanning the warehouse network."
      : "Phone network connection is unavailable.";
  });

  document.querySelector("#pairNeuralDevice").addEventListener("click", async () => {
    if (!navigator.bluetooth) {
      bluetoothStatus.textContent = "Web Bluetooth is unavailable. Use Android Bluetooth Settings for audio devices.";
      return;
    }

    try {
      bluetoothStatus.textContent = "Select a Bluetooth Low Energy device you own.";

      const device = await navigator.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: [
          "battery_service",
          "device_information",
          "heart_rate",
          "health_thermometer",
          "environmental_sensing"
        ]
      });

      if (!device.name || !device.name.trim()) {
        connectedStatus.textContent = "Unidentified device.";
        bluetoothStatus.textContent = "Device has no advertised name. No connection attempted.";
        return;
      }

      connectedStatus.textContent = "Selected: " + device.name;
      bluetoothStatus.textContent = "Connecting to " + device.name + "...";

      if (!device.gatt) {
        throw new Error("No Bluetooth GATT interface was provided.");
      }

      const server = await device.gatt.connect();
      if (!server.connected) {
        throw new Error("Connection could not be verified.");
      }

      const services = await server.getPrimaryServices();
      const known = {
        "0000180f-0000-1000-8000-00805f9b34fb": "Battery",
        "0000180a-0000-1000-8000-00805f9b34fb": "Device information",
        "0000180d-0000-1000-8000-00805f9b34fb": "Heart rate",
        "00001809-0000-1000-8000-00805f9b34fb": "Health thermometer",
        "0000181a-0000-1000-8000-00805f9b34fb": "Environmental sensing"
      };

      const found = services.map(service =>
        known[service.uuid.toLowerCase()] || "Other service: " + service.uuid
      );

      connectedStatus.textContent = "Bluetooth connected: " + device.name;

      bluetoothStatus.textContent = found.length
        ? "Connected. Discovered services: " + found.join(", ") +
          ". Device capabilities require further verification."
        : "Connected, but no permitted services were discovered. Device type remains unidentified.";

      device.addEventListener("gattserverdisconnected", () => {
        connectedStatus.textContent = "Disconnected: " + device.name;
        bluetoothStatus.textContent = "Bluetooth connection ended.";
      });

    } catch (error) {
      connectedStatus.textContent = "No verified Bluetooth connection.";
      bluetoothStatus.textContent =
        error.name === "NotFoundError"
          ? "No device selected."
          : "Connection or service discovery failed: " + error.message;
    }
  });

  earHelp.addEventListener("click", () => {
    earInstructions.hidden = false;
    earHelp.setAttribute("aria-expanded", "true");
    earStatus.textContent = "Pairing instructions opened.";
  });

  document.querySelector("#closeEarInstructions").addEventListener("click", () => {
    earInstructions.hidden = true;
    earHelp.setAttribute("aria-expanded", "false");
    earStatus.textContent = "Pairing instructions closed.";
  });

  testButton.addEventListener("click", async () => {
    testButton.disabled = true;
    resultBox.textContent = "Running simulated test...";

    try {
      const response = await fetch("/api/personal-ai/telepathy/simulate", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({})
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Simulation failed.");
      }

      resultBox.textContent = result.message;
    } catch (error) {
      resultBox.textContent = error.message;
    } finally {
      testButton.disabled = false;
    }
  });
}


async function invitationCenterPage() {
  const token = localStorage.getItem("gv_session_token");

  if (!token) {
    app.innerHTML = `
      <main>
        <h2>Founder Invitation Center</h2>
        <p>Founder sign-in is required.</p>
        <button data-route="login-gantry">Founder Sign In</button>
        <button data-route="home">Return Home</button>
      </main>`;
    return;
  }

  app.innerHTML = `
    <main>
      <h2>Founder Invitation Center</h2>
      <p>Manage Personal AI, Level 5, and Black Label Founder invitations.</p>

      <section class="workspace-card">
        <h3>Create Invitation</h3>
        <form id="personalInvitationForm">
          <label>Invitation type</label>
          <select name="inviteType" required>
            <option value="personal_ai">Personal AI</option>
            <option value="level5">Level 5 — Invitation Only</option>
            <option value="founder_black_label">Black Label Founder</option>
          </select>

          <label>Contact method</label>
          <select name="contactType" required>
            <option value="email">Email</option>
            <option value="phone">Phone / SMS</option>
          </select>

          <label>Email address or phone number</label>
          <input name="contactValue" required
            placeholder="Email or international phone number">

          <label>Invitation expires in days</label>
          <input name="expiresInDays" type="number"
            min="1" max="30" value="7" required>

          <button type="submit">Create Invitation</button>
        </form>
        <p id="invitationMessage" aria-live="polite"></p>
        <div id="invitationTokenArea"></div>
      </section>

      <section class="workspace-card">
        <h3>Invitation Records</h3>
        <button id="refreshInvitations" type="button">Refresh Records</button>
        <div id="invitationRecords">Loading invitations...</div>
      </section>
      <section class="workspace-card">
        <h3>Pending Applications</h3>
        <p>Review restricted-access applications. Approval decisions are final.</p>
        <button id="refreshApprovals" type="button">Refresh Applications</button>
        <div id="invitationApprovals">Loading applications...</div>
      </section>

      <button data-route="home">Return to Main Command Center</button>
    </main>`;

  const message = document.querySelector("#invitationMessage");
  const records = document.querySelector("#invitationRecords");
  const tokenArea = document.querySelector("#invitationTokenArea");
  const approvals = document.querySelector("#invitationApprovals");

  async function loadInvitations() {
    records.textContent = "Loading invitations...";

    try {
      const response = await fetch("/api/invitations", {
        headers: { Authorization: "Bearer " + token }
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Founder authorization required.");
      }

      records.replaceChildren();

      if (!result.invitations || result.invitations.length === 0) {
        records.textContent = "No invitations have been created yet.";
        return;
      }

      for (const invitation of result.invitations) {
        const item = document.createElement("article");
        item.className = "workspace-card";

        const details = document.createElement("p");
        details.textContent =
          invitation.invite_type + " | " +
          invitation.contact_type + ": " +
          invitation.contact_value + " | Status: " +
          invitation.status + " | Expires: " +
          invitation.expires_at;

        item.appendChild(details);

        if (invitation.status === "pending") {
          const revoke = document.createElement("button");
          revoke.type = "button";
          revoke.textContent = "Revoke Invitation";
          revoke.addEventListener("click", async () => {
            if (!confirm("Revoke this invitation?")) return;

            revoke.disabled = true;
            try {
              const revokeResponse = await fetch(
                "/api/invitations/" +
                encodeURIComponent(invitation.reference) +
                "/revoke",
                {
                  method: "POST",
                  headers: { Authorization: "Bearer " + token }
                }
              );

              const revokeResult = await revokeResponse.json();
              if (!revokeResponse.ok) {
                throw new Error(revokeResult.error || "Could not revoke invitation.");
              }

              message.textContent = "Invitation revoked.";
              await loadInvitations();
            } catch (error) {
              message.textContent = error.message;
              revoke.disabled = false;
            }
          });
          item.appendChild(revoke);
        }

        records.appendChild(item);
      }
    } catch (error) {
      records.textContent = error.message;
    }
  }


  async function loadApprovals() {
    approvals.textContent = "Loading applications...";

    try {
      const response = await fetch("/api/invitations/approvals", {
        headers: { Authorization: "Bearer " + token }
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Could not load applications.");
      }

      approvals.replaceChildren();

      const applications = Array.isArray(result.applications)
        ? result.applications
        : [];

      if (applications.length === 0) {
        approvals.textContent = "No pending applications.";
        return;
      }

      for (const application of applications) {
        const item = document.createElement("article");
        item.className = "workspace-card";

        const details = document.createElement("p");
        details.textContent =
          "Application #" + application.id +
          " | Type: " + application.approval_type +
          " | Applicant: " + application.email +
          " | Status: " + application.status +
          " | Submitted: " + application.created_at;

        item.appendChild(details);

        for (const decision of ["approved", "declined"]) {
          const button = document.createElement("button");
          button.type = "button";
          button.textContent =
            decision === "approved" ? "Approve Application" : "Decline Application";

          button.addEventListener("click", async () => {
            const action = decision === "approved" ? "approve" : "decline";
            if (!confirm("Are you sure you want to " + action +
              " application #" + application.id + "?")) return;

            button.disabled = true;

            try {
              const decisionResponse = await fetch(
                "/api/invitations/approvals/" +
                encodeURIComponent(application.id) + "/decision",
                {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: "Bearer " + token
                  },
                  body: JSON.stringify({ decision })
                }
              );

              const decisionResult = await decisionResponse.json();

              if (!decisionResponse.ok || !decisionResult.success) {
                throw new Error(
                  decisionResult.error || "Application decision failed."
                );
              }

              message.textContent =
                "Application #" + application.id + " " + decision + ".";
              await loadApprovals();
            } catch (error) {
              message.textContent = error.message;
              button.disabled = false;
            }
          });

          item.appendChild(button);
        }

        approvals.appendChild(item);
      }
    } catch (error) {
      approvals.textContent = error.message;
    }
  }

  document.querySelector("#personalInvitationForm")
    .addEventListener("submit", async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const data = new FormData(form);

      message.textContent = "Creating invitation...";
      tokenArea.replaceChildren();

      try {
        const response = await fetch("/api/invitations", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token
          },
          body: JSON.stringify({
            inviteType: data.get("inviteType"),
            contactType: data.get("contactType"),
            contactValue: data.get("contactValue"),
            expiresInDays: Number(data.get("expiresInDays"))
          })
        });

        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.error || "Invitation creation failed.");
        }

        message.textContent =
          "Invitation created. Delivery status: " +
          (result.deliveryStatus || "not sent") +
          ". No email or text message has been sent.";

        if (result.activationToken) {
          const heading = document.createElement("h4");
          heading.textContent = "Secure invitation link — share this with the invited recipient";
          const tokenField = document.createElement("textarea");
          tokenField.readOnly = true;
          tokenField.rows = 3;
          tokenField.value = window.location.origin + "/#/accept-invitation?token=" +
            encodeURIComponent(result.activationToken);
          tokenField.setAttribute("aria-label", "One-time invitation link");
          const copy = document.createElement("button");
          copy.type = "button";
          copy.textContent = "Copy invitation link";
          copy.addEventListener("click", async () => {
            try {
              await navigator.clipboard.writeText(tokenField.value);
              message.textContent = "Invitation link copied. Share it only with the invited recipient.";
            } catch {
              tokenField.focus();
              tokenField.select();
              message.textContent = "Select and copy the invitation link. Share it only with the invited recipient.";
            }
          });
          tokenArea.append(heading, tokenField, copy);
        }

        form.reset();
        await loadInvitations();
      } catch (error) {
        message.textContent = error.message;
      }
    });

  document.querySelector("#refreshInvitations")
    .addEventListener("click", loadInvitations);

  document.querySelector("#refreshApprovals")
    .addEventListener("click", loadApprovals);

  await loadInvitations();
  await loadApprovals();
}

async function navigateAfterAuth(route) {
  const nextHash = "#" + route;
  if (location.hash === nextHash) {
    await render();
    return;
  }
  location.hash = route;
}

function invitationAcceptancePage(token) {
  app.innerHTML = `
    <main class="workspace-card">
      <p class="gantry-small">GANTRY PERSONAL AI · SECURE INVITATION</p>
      <h1>Accept your invitation</h1>
      <p class="muted">Create your personal GANTRY account using the email address that received this invitation.</p>
      <p id="invitationStatus" role="status" aria-live="polite">Checking invitation…</p>
      <form id="invitationAcceptForm" hidden>
        <label for="invitationEmail">Invited email address</label>
        <input id="invitationEmail" name="email" type="email" autocomplete="email" maxlength="254" required>
        <label for="invitationPassword">Create password</label>
        <input id="invitationPassword" name="password" type="password" autocomplete="new-password" minlength="12" maxlength="128" required>
        <p class="muted">Use 12–128 characters. Keep your password private.</p>
        <button type="submit">Create my GANTRY account</button>
      </form>
      <p><a href="/">Return to GANTRY</a></p>
    </main>`;

  const status = document.getElementById("invitationStatus");
  const form = document.getElementById("invitationAcceptForm");
  if (!/^[a-f0-9]{64}$/i.test(token || "")) {
    status.textContent = "This invitation link is incomplete or invalid. Ask the sender for a new link.";
    return;
  }

  fetch("/api/invitations/validate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token })
  }).then(async response => {
    const result = await response.json();
    if (!response.ok || !result.valid) throw new Error(result.error || "Invitation could not be validated.");
    status.textContent = result.inviteType === "personal_ai"
      ? "Invitation verified. You can create your Personal AI account."
      : "Invitation verified. This invitation requires additional founder approval after registration.";
    form.hidden = false;
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const submit = form.querySelector('button[type="submit"]');
      submit.disabled = true;
      status.textContent = "Creating your account…";
      const data = new FormData(form);
      try {
        const accepted = await fetch("/api/invitations/accept", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token,
            email: String(data.get("email") || "").trim(),
            password: String(data.get("password") || "")
          })
        });
        const outcome = await accepted.json();
        if (!accepted.ok || !outcome.success) throw new Error(outcome.error || "Account creation failed.");
        if (outcome.session?.token) {
          localStorage.setItem("gv_session_token", outcome.session.token);
          status.textContent = "Your GANTRY Personal AI account is active. Opening your workspace…";
          location.hash = "gantry";
        } else {
          status.textContent = outcome.notice || "Your application was submitted for founder approval. Restricted access has not been granted.";
          form.hidden = true;
        }
      } catch (error) {
        status.textContent = error.message || "Account creation failed. Please try again.";
        submit.disabled = false;
      }
    });
  }).catch(error => {
    status.textContent = error.message || "This invitation is invalid, expired, revoked, or already used.";
  });
}

async function render() {
  const route = location.hash.slice(1) || "home";

  if (route === "home") return home();
  if (route === "portal") return organizationPortalPage();
  if (route === "agency") return agencyAccessPage();
  if (route === "gantry") {
    const token = localStorage.getItem("gv_session_token");
    if (!token) return accountPage("gantry", "login");

    try {
      const response = await fetch("/api/personal-ai/me", {
        headers: { Authorization: "Bearer " + token }
      });

      if (response.status === 401 || response.status === 403) {
        redirectToSignIn("Please sign in again");
        return accountPage("gantry", "login");
      }
      if (!response.ok) throw new Error("Personal AI session expired or access denied.");

      const result = await response.json();
      return renderPersonalAI(app, result.personalAI || {});
    } catch (error) {
      redirectToSignIn("Please sign in again");
      return accountPage("gantry", "login");
    }
  }

  if (route === "messaging") return messagingPage();
  if (route === "invitations") return invitationCenterPage();

  if (route === "telepathy") {
    const token = localStorage.getItem("gv_session_token");

    if (!token) return accountPage("telepathy", "login");

    try {
      const response = await fetch("/api/personal-ai/telepathy/status", {
        headers: { Authorization: "Bearer " + token }
      });

      const result = await response.json();

      if (!response.ok) {
        app.innerHTML = `
          <main>
            <h2>GANTRY TELEPATHY</h2>
            <p>Access denied: ${result.error || "Founder authorization required."}</p>
            <button data-route="home">Return to dashboard</button>
          </main>`;
        return;
      }

      return telepathyPage(result.telepathy);
    } catch (error) {
      app.innerHTML = `
        <main>
          <h2>GANTRY TELEPATHY</h2>
          <p>Could not connect to the Telepathy service.</p>
          <button data-route="home">Return to dashboard</button>
        </main>`;
      return;
    }
  }

  if (route.startsWith("register-")) {
    return accountPage(route.slice(9), "register");
  }

  if (route.startsWith("login-")) {
    return accountPage(route.slice(6), "login");
  }

  if (["company", "employee"].includes(route)) {
    const token = localStorage.getItem("gv_session_token");

    if (!token) return accountPage(route, "login");

    try {
      const response = await fetch("/api/auth/me", {
        headers: { Authorization: "Bearer " + token }
      });

      if (!response.ok) throw new Error("Session expired.");

      const result = await response.json();

      if (result.user.workspace !== route) {
        throw new Error("Workspace access denied.");
      }

      return workspacePage(route);

    } catch (error) {
      localStorage.removeItem("gv_session_token");
      return accountPage(route, "login");
    }
  }

  workspacePage(route);
}

app.addEventListener("click", e => {
  const organizationLogin = e.target.closest("[data-org-login]");
  if (organizationLogin) {
    localStorage.setItem("gv_selected_org_login", organizationLogin.dataset.orgLogin);
    location.hash = "portal";
    return;
  }

  if (e.target.closest("#gantryPairPhone")) {
    connectPhone();
    return;
  }

  if (e.target.closest("#gantryDisconnectPhone")) {
    disconnectPhone();
    return;
  }

  if (e.target.closest("#gantryImportContacts")) {
    importPhoneContacts();
    return;
  }

  if (e.target.closest("#gantryExportContacts")) {
    const message = document.getElementById("gantryContactStatus");
    if (message) message.textContent = "Coming soon: contact export is not available yet.";
    return;
  }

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

async function phoneApi(path, options = {}) {
  const token = localStorage.getItem("gv_session_token");
  if (!token) throw new Error("Please sign in to GANTRY first.");

  const response = await fetch(path, {
    ...options,
    headers: {
      Authorization: "Bearer " + token,
      ...(options.body ? {"Content-Type": "application/json"} : {})
    }
  });

  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.error || "Phone request failed.");
  }
  return result;
}

async function refreshPhoneDevices() {
  const status = document.getElementById("gantryPhoneStatus");
  if (!status) return;

  if (!localStorage.getItem("gv_session_token")) {
    status.textContent = "Sign in to GANTRY to connect this phone.";
    return;
  }

  status.textContent = "Checking connection...";

  try {
    const result = await phoneApi("/api/phone/devices");
    const device = result.devices.find(d => d.status === "active");

    if (!device) {
      status.textContent = "No phone companion connected.";
      return;
    }

    status.textContent = "Connected: " + device.device_name;

    document.getElementById("gantryContactsPermission").textContent =
      device.contacts_permission;
    document.getElementById("gantrySmsPermission").textContent =
      device.sms_permission;
    const notificationDisplay =
      document.getElementById("gantryNotificationPermission");

    if (notificationDisplay) {
      try {
        let permission;

        if (Capacitor.getPlatform() === "android") {
          permission =
            (await LocalNotifications.checkPermissions()).display;
        } else {
          permission = !("Notification" in window)
            ? "unsupported"
            : Notification.permission === "default"
              ? "not requested"
              : Notification.permission;
        }

        notificationDisplay.textContent = permission;
      } catch {
        notificationDisplay.textContent = "unavailable";
      }
    }
  } catch (error) {
    status.textContent = error.message;
  }
}

async function requestPhoneNotifications() {
  const display =
    document.getElementById("gantryNotificationPermission");
  const status = document.getElementById("gantryPhoneStatus");

  try {
    let permission;

    if (Capacitor.getPlatform() === "android") {
      const current = await LocalNotifications.checkPermissions();

      const result = current.display === "granted"
        ? current
        : await LocalNotifications.requestPermissions();

      permission = result.display;
    } else if ("Notification" in window) {
      permission = await Notification.requestPermission();
    } else {
      permission = "unsupported";
    }

    if (display) display.textContent = permission;

    if (permission === "prompt" ||
        permission === "prompt-with-rationale") {
      if (status) {
        status.textContent = "Notification permission was not decided.";
      }
      return;
    }

    if (permission === "unsupported") {
      if (status) status.textContent = "Notifications are unsupported.";
      return;
    }

    const result = await phoneApi("/api/phone/devices");
    const device = result.devices.find(d => d.status === "active");

    if (!device) {
      if (status) {
        status.textContent = "Connect this phone before saving permissions.";
      }
      return;
    }

    const savedPermission =
      permission === "granted" ? "granted" : "denied";

    await phoneApi(
      "/api/phone/devices/" + encodeURIComponent(device.id) + "/permissions",
      {
        method: "PATCH",
        body: JSON.stringify({ notifications: savedPermission })
      }
    );

    if (status) {
      status.textContent = "Notification permission updated.";
    }

    await refreshPhoneDevices();
  } catch (error) {
    if (status) {
      status.textContent =
        "Notification permission update failed: " + error.message;
    }
  }
}

async function connectPhone() {
  const status = document.getElementById("gantryPhoneStatus");
  if (!status) return;

  status.textContent = "Connecting...";

  try {
    const existing = await phoneApi("/api/phone/devices");
    const active = existing.devices.find(d => d.status === "active");

    if (active) {
      status.textContent = "Connected: " + active.device_name;
      return;
    }

    const platform = /Android/i.test(navigator.userAgent)
      ? "android" : "web";

    const result = await phoneApi("/api/phone/devices", {
      method: "POST",
      body: JSON.stringify({
        deviceName: platform === "android"
          ? "This Android phone" : "This web device",
        platform
      })
    });

    status.textContent = "Connected: " + result.device.device_name;
    await refreshPhoneDevices();

  } catch (error) {
    status.textContent = error.message;
  }
}

async function disconnectPhone() {
  const status = document.getElementById("gantryPhoneStatus");
  if (!status) return;

  status.textContent = "Disconnecting...";

  try {
    const result = await phoneApi("/api/phone/devices");
    const device = result.devices.find(d => d.status === "active");

    if (!device) {
      status.textContent = "No active phone connection.";
      return;
    }

    await phoneApi("/api/phone/devices/" + encodeURIComponent(device.id), {
      method: "DELETE"
    });

    status.textContent = "Phone disconnected.";

  } catch (error) {
    status.textContent = error.message;
  }
}









async function importPhoneContacts() {
  const message = document.getElementById("gantryContactStatus");
  const consent = document.getElementById("gantryContactSync");

  if (!message) return;

  if (!consent || !consent.checked) {
    message.textContent = "Please enable contact synchronization first.";
    return;
  }

  try {
    message.textContent = "Checking GANTRY phone connection...";

    const existing = await phoneApi("/api/phone/devices");
    const device = existing.devices.find(d => d.status === "active");

    if (!device) {
      message.textContent = "Connect this phone before importing.";
      return;
    }

    message.textContent = "Choose a contact from your phone...";

    const picked = await Contacts.pickContact();

    const displayName =
      picked.displayName ||
      picked.name?.formatted ||
      [
        picked.name?.givenName,
        picked.name?.familyName
      ].filter(Boolean).join(" ");

    const selected = [{
      name: displayName ? [displayName] : [],
      email: (picked.emails || [])
        .map(item => item.value)
        .filter(Boolean),
      tel: (picked.phoneNumbers || [])
        .map(item => item.value)
        .filter(Boolean)
    }];

    if (!selected[0].name.length &&
        !selected[0].email.length &&
        !selected[0].tel.length) {
      message.textContent = "The selected contact has no usable details.";
      return;
    }

    message.textContent = "Securely saving selected contact...";

    const result = await phoneApi("/api/phone/contacts", {
      method: "POST",
      body: JSON.stringify({
        deviceId: device.id,
        contacts: selected
      })
    });

    message.textContent =
      result.imported + " contact securely imported.";

    await refreshPhoneDevices();
  } catch (error) {
    message.textContent =
      "Contact import failed: " + (error.message || "Unknown error");
  }
}

function bindPhoneControls() {
  const connect = document.getElementById("gantryPairPhone");
  const disconnect = document.getElementById("gantryDisconnectPhone");

  if (connect) {
    connect.onclick = function() {
      const status = document.getElementById("gantryPhoneStatus");
      if (status) status.textContent = "Connect button detected. Contacting GANTRY...";
      connectPhone();
    };
  }

  if (disconnect) {
    disconnect.onclick = function() {
      disconnectPhone();
    };
  }

  const notifications = document.getElementById("gantryRequestNotifications");
  if (notifications) {
    notifications.onclick = function() {
      requestPhoneNotifications();
    };
  }

  const smsButton = document.getElementById("gantrySmsCompose");
  if (smsButton) {
    smsButton.onclick = function() {
      const status = document.getElementById("gantrySmsStatus");
      const number = (document.getElementById("gantrySmsNumber")?.value || "").trim();
      const body = (document.getElementById("gantrySmsBody")?.value || "").trim();
      if (!body) {
        if (status) status.textContent = "Type the message text first.";
        return;
      }
      const target = number ? "sms:" + encodeURIComponent(number) : "sms:";
      window.location.href = target + "?body=" + encodeURIComponent(body);
      if (status) status.textContent = "Opening the SMS composer. Press Send in Messages.";
    };
  }
}
