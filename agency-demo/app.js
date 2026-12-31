"use strict";
const form = document.querySelector("#login-form");
const loginPanel = document.querySelector("#login-panel");
const workspace = document.querySelector("#workspace");
const error = document.querySelector("#login-error");
const identity = document.querySelector("#identity");
const logout = document.querySelector("#logout");
let token = "";

function showWorkspace(user) {
  loginPanel.hidden = true;
  workspace.hidden = false;
  identity.textContent = user.email + " · " + user.role.replaceAll("-", " ");
}
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  error.textContent = "";
  const button = form.querySelector("button");
  button.disabled = true;
  try {
    const response = await fetch("/api/agency-demo/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: form.email.value, password: form.password.value })
    });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.error || "Sign-in failed");
    token = data.token;
    showWorkspace(data.user);
    form.reset();
  } catch (err) {
    error.textContent = err.message || "Unable to sign in. Please try again.";
  } finally {
    button.disabled = false;
  }
});
logout.addEventListener("click", async () => {
  if (token) {
    try { await fetch("/api/agency-demo/logout", { method: "POST", headers: { Authorization: "Bearer " + token } }); } catch {}
  }
  token = "";
  workspace.hidden = true;
  loginPanel.hidden = false;
});
