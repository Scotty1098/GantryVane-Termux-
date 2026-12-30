import { submitBugReport } from "../../shared/bug-capture.mjs";

export function bugReportHtml() {
  return `
    <div class="gantry-panel" id="gantryBugPanel">
      <strong>Report a bug</strong>
      <textarea id="gantryBugDescription" rows="3" maxlength="2000" placeholder="What went wrong?"></textarea>
      <input id="gantryBugShot" type="file" accept="image/*">
      <button id="gantryBugSend" type="button">Send bug report</button>
      <p id="gantryBugStatus" class="gantry-small">Reports omit emails, tokens, and message contents.</p>
    </div>
  `;
}

export function bindBugReport() {
  const button = document.querySelector("#gantryBugSend");
  if (!button) return;
  button.addEventListener("click", async () => {
    const status = document.querySelector("#gantryBugStatus");
    const description = document.querySelector("#gantryBugDescription").value.trim();
    const file = document.querySelector("#gantryBugShot").files[0];
    if (!description) {
      status.textContent = "Describe the bug first.";
      return;
    }
    try {
      let screenshot = "";
      if (file) {
        screenshot = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || "").slice(0, 300000));
          reader.onerror = () => reject(new Error("Could not read the screenshot."));
          reader.readAsDataURL(file);
        });
      }
      await submitBugReport({ description, screenshot });
      status.textContent = "Bug report sent.";
    } catch (error) {
      status.textContent = error.message;
    }
  });
}
