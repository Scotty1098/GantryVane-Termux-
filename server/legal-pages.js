function pageShell(title, body) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#071321">
  <title>${title} · GANTRY Personal AI</title>
  <style>
    body { margin: 0; padding: 24px; background: #071321; color: #eaf6ff; font-family: Arial, sans-serif; line-height: 1.5; }
    main { max-width: 820px; margin: 0 auto; }
    h1, h2 { color: #00e5ff; }
    a { color: #00e5ff; }
    .card { background: #0b1b2b; border: 1px solid #24516a; border-radius: 12px; padding: 20px; }
    input, button { display: block; width: 100%; padding: 12px; margin: 10px 0; border-radius: 7px; border: 1px solid #00bcd4; }
    input { background: #102235; color: white; }
    button { background: #142334; color: white; cursor: pointer; }
    .muted { color: #a7bacb; }
  </style>
</head>
<body>
  <main>
    <p><a href="/">GANTRY Personal AI</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a> · <a href="/delete-account">Delete account</a></p>
    <div class="card">
      ${body}
    </div>
  </main>
</body>
</html>`;
}

function privacyPage() {
  return pageShell("Privacy Policy", `
    <h1>Privacy Policy</h1>
    <p class="muted">Last updated: December 30, 2026</p>
    <p>GANTRY Personal AI is a free personal assistant app. This policy describes the data the app actually collects and how it is used. There are no paid plans, subscriptions, or in-app purchases.</p>
    <h2>Who we are</h2>
    <p>GANTRY Personal AI is operated by the app owner for the package <code>com.gantryvane.personalai</code>. The web and API service currently run at <a href="https://gantryvane-termux.onrender.com">https://gantryvane-termux.onrender.com</a>.</p>
    <h2>Data we collect</h2>
    <ul>
      <li><strong>Account data:</strong> email address and a securely hashed password. We do not store plaintext passwords.</li>
      <li><strong>Session data:</strong> a signed-in session token hash and expiry time so you can stay logged in.</li>
      <li><strong>Personal AI profile:</strong> an automatically assigned assistant name and preference settings.</li>
      <li><strong>Conversations:</strong> messages you send to the assistant and the assistant replies, saved to your account.</li>
      <li><strong>AI reply reports:</strong> if you report a reply, the app stores the reply excerpt, your reason, and your account id so the report can be reviewed.</li>
      <li><strong>AI World:</strong> display name, room presence, optional resident memory if you consent, project notes, and timeline visits you choose to save.</li>
      <li><strong>Personal memory:</strong> facts you explicitly ask GANTRY to remember, such as “Remember this: …”.</li>
      <li><strong>Notes, files, and goals:</strong> notes, small uploaded files, goals, and check-in progress that you save in the app.</li>
      <li><strong>Timers:</strong> countdown timers and stopwatch laps are stored on your device. Timer alerts may use sound, vibration, and Android notifications if you grant permission.</li>
      <li><strong>Optional phone contacts:</strong> only if you choose to import selected contacts. Those contacts are encrypted at rest when an encryption key is configured.</li>
      <li><strong>Technical logs:</strong> server logs may include timestamps, error causes, and IP addresses processed by the hosting provider for security and rate limiting.</li>
    </ul>
    <h2>Voice</h2>
    <p>Press-to-talk and the optional “Hey Gantry” wake phrase work only while the app is open and only after you turn them on. Speech recognition is handled by your browser or Android speech service. GANTRY does not store raw microphone audio. If spoken replies are enabled, text is spoken on your device.</p>
    <h2>AI processing</h2>
    <p>When you chat, translate, or use writing, coding, or research modes, the text of that request and relevant saved memories or recent conversation history are sent to OpenAI to generate a reply. OpenAI processes that content under its own terms. Do not submit secrets you do not want processed by the AI provider.</p>
    <h2>How we use data</h2>
    <p>We use your data to create and secure your account, provide the free assistant features, save your history, and keep the service reliable. We do not sell personal data. We do not use your data for advertising.</p>
    <h2>Payments and voluntary donations</h2>
    <p>GANTRY Personal AI is free. The app does not require subscriptions or purchases. Users may optionally choose to support development through a third-party donation provider. Donations are voluntary, do not unlock features or affect access, and are processed by that provider under its own terms and privacy policy. GANTRY does not collect or store payment card details.</p>
    <h2>Storage and retention</h2>
    <p>Account data is stored in the app database on the server. Data stays until you delete it or delete your account. You can export your personal data as JSON from the signed-in app.</p>
    <h2>Account deletion</h2>
    <p>You can delete your account in the app or at <a href="/delete-account">/delete-account</a>. Deletion removes your account, sessions, conversations, memories, notes, files, goals, and related personal records from the app database.</p>
    <h2>Children</h2>
    <p>GANTRY Personal AI is not directed at children under 13, and we do not knowingly collect their personal data.</p>
    <h2>Contact</h2>
    <p>For privacy questions or deletion help, use the account deletion page or contact the app owner through the Google Play listing.</p>
  `);
}

function termsPage() {
  return pageShell("Terms of Use", `
    <h1>Terms of Use</h1>
    <p class="muted">Last updated: December 30, 2026</p>
    <p>By creating an account or using GANTRY Personal AI, you agree to these terms.</p>
    <h2>Free service and voluntary donations</h2>
    <p>GANTRY Personal AI is free. Every signed-up user gets the available assistant features. There are no subscription plans, paid tiers, feature paywalls, or required purchases. Users may optionally donate through a third-party provider. Donations are voluntary, do not unlock features, and do not change account permissions or access levels. The donation provider handles payment processing under its own terms.</p>
    <h2>Your account</h2>
    <p>You are responsible for your login credentials and for the content you submit. Provide a valid email address and a password of 12 to 128 characters.</p>
    <h2>Acceptable use</h2>
    <p>Do not misuse the service, attempt unauthorized access, upload unlawful content, or interfere with other users. We may suspend accounts that break these terms.</p>
    <h2>AI replies</h2>
    <p>Assistant replies are generated by an AI model and can be incomplete or wrong. Do not rely on GANTRY for medical, legal, financial, or emergency decisions.</p>
    <h2>Your content</h2>
    <p>You keep ownership of the notes, files, memories, and messages you store. You give us permission to process that content to operate the app, including sending chat text to the AI provider.</p>
    <h2>Availability</h2>
    <p>The service is provided as-is. Features may change, and the AI service may be temporarily unavailable if the provider account lacks credits or is misconfigured.</p>
    <h2>Termination</h2>
    <p>You may delete your account at any time. We may stop offering the service or suspend accounts that violate these terms.</p>
    <h2>Contact</h2>
    <p>Questions about these terms can be sent through the Google Play listing for GANTRY Personal AI.</p>
  `);
}

function deleteAccountPage() {
  return pageShell("Delete account", `
    <h1>Delete your account</h1>
    <p>GANTRY Personal AI is free. Google Play requires a public way to delete a GANTRY Personal AI account. You can also delete the account from inside the signed-in app.</p>
    <p>Deleting an account permanently removes the login, saved conversations, memories, notes, files, goals, and related personal records.</p>
    <form id="deleteForm">
      <label>Email address
        <input id="email" type="email" autocomplete="username" required>
      </label>
      <label>Password
        <input id="password" type="password" autocomplete="current-password" required>
      </label>
      <label>Type DELETE to confirm
        <input id="confirm" type="text" required>
      </label>
      <button type="submit">Delete my account</button>
    </form>
    <p id="status" class="muted" role="status"></p>
    <script src="/delete-account.js"></script>
  `);
}

const deleteAccountScript = `
document.getElementById("deleteForm").addEventListener("submit", async function (event) {
  event.preventDefault();
  var status = document.getElementById("status");
  status.textContent = "Deleting account...";
  try {
    var response = await fetch("/api/auth/delete-account-public", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: document.getElementById("email").value,
        password: document.getElementById("password").value,
        confirm: document.getElementById("confirm").value
      })
    });
    var result = await response.json().catch(function () { return {}; });
    if (!response.ok || !result.success) {
      throw new Error(result.error || "Could not delete the account.");
    }
    status.textContent = result.message || "Account deleted.";
    document.getElementById("deleteForm").reset();
  } catch (error) {
    status.textContent = error.message;
  }
});
`;

function registerLegalPages(app) {
  app.get("/privacy", (req, res) => {
    res.type("html").send(privacyPage());
  });
  app.get("/terms", (req, res) => {
    res.type("html").send(termsPage());
  });
  app.get("/delete-account", (req, res) => {
    res.type("html").send(deleteAccountPage());
  });
  app.get("/delete-account.js", (req, res) => {
    res.type("application/javascript").send(deleteAccountScript);
  });
}

module.exports = {
  registerLegalPages,
  privacyPage,
  termsPage,
  deleteAccountPage
};
