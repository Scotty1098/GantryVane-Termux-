const portals = [
  ["AI Command Center","brain-circuit","ai"],
  ["Employee Portal","users","employee"],
  ["Company Portal","building","company"],
  ["Government Portal","landmark","government"],
  ["Military Portal","shield","military"],
  ["Research Portal","microscope","research"],
  ["Vatican Archive","library","vatican"],
  ["World Religions Lab","book-open","religions"],
  ["Scientific Evidence Lab","flask","evidence"],
  ["World Origins","globe","origins"],
  ["Universal Timeline","clock","timeline"],
  ["3D/4D Time Navigator","orbit","time"]
];

const app = document.querySelector("#app");

function home() {
  app.innerHTML = `
    <header>
      <h1>GANTRYVANE</h1>
      <p>Advanced Innovation, Research & AI World</p>
    </header>
    <h2>Main Command Center</h2>
    <p class="muted">Select a portal to enter its independent workspace.</p>
    <div class="cards">
      ${portals.map(p => `
        <button class="portal" data-route="${p[2]}">
          <strong>${p[0]}</strong>
          <p>Open independent workspace →</p>
        </button>
      `).join("")}
    </div>
  `;
}

function portalPage(id) {
  const portal = portals.find(p => p[2] === id);
  if (!portal) return home();

  app.innerHTML = `
    <header><h1>GANTRYVANE</h1><p>${portal[0]}</p></header>
    <button class="back" data-route="home">← Main Command Center</button>
    <main>
      <h2>${portal[0]}</h2>
      <p>Welcome to your ${portal[0]} workspace.</p>
      <h3>Account Access</h3>
      <button data-route="register-${id}">Create Account</button>
      <button data-route="login-${id}">Sign In</button>
      <hr>
      <h3>Workspace</h3>
      <p class="muted">Your portal workspace is ready for its service integrations.</p>
      ${id === "vatican" || id === "religions" || id === "evidence" ||
        id === "origins" || id === "timeline" ?
        `<h3>Research Center</h3>
         <p>Investigate historical records, scientific evidence and competing explanations.</p>
         <input id="research" placeholder="Enter a research question">
         <button data-action="research">Research</button>
         <p id="result"></p>` : ""}
    </main>
  `;
}

function accountPage(id, mode) {
  const portal = portals.find(p => p[2] === id);
  if (!portal) return home();

  app.innerHTML = `
    <header><h1>GANTRYVANE</h1><p>${portal[0]} Account Center</p></header>
    <button data-route="${id}">← Back to Portal</button>
    <main>
      <h2>${mode === "register" ? "Create Account" : "Sign In"}</h2>
      <form id="accountForm">
        ${mode === "register" ?
          '<input name="name" placeholder="Full name" required>' : ""}
        <input name="email" type="email" placeholder="Email address" required>
        <input name="password" type="password" placeholder="Password" required minlength="8">
        <button type="submit">${mode === "register" ? "Register" : "Sign In"}</button>
      </form>
      <p id="accountMessage" class="muted"></p>
      <p>Account services require a secure server connection before credentials can be accepted.</p>
    </main>
  `;

  document.querySelector("#accountForm").addEventListener("submit", event => {
    event.preventDefault();
    document.querySelector("#accountMessage").textContent =
      "Account interface ready. Secure account creation and authentication must be connected to the backend before use.";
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

document.addEventListener("click", event => {
  const routeButton = event.target.closest("[data-route]");
  if (routeButton) {
    location.hash = routeButton.dataset.route;
    return;
  }

  const action = event.target.closest("[data-action]");
  if (action?.dataset.action === "research") {
    const question = document.querySelector("#research")?.value.trim();
    document.querySelector("#result").textContent = question
      ? "Research request prepared: " + question +
        ". Connect the AI research service to retrieve verified sources."
      : "Enter a research question first.";
  }
});

window.addEventListener("hashchange", render);
render();
