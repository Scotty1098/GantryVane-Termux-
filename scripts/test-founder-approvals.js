const readline = require("readline");

const EMAIL = "scotttitus52@gmail.com";
const BASE = "http://127.0.0.1:3000";

function hiddenInput(prompt) {
  return new Promise((resolve, reject) => {
    const input = process.stdin;
    if (!input.isTTY || !input.setRawMode) {
      reject(new Error("Run directly in Termux."));
      return;
    }

    let value = "";
    process.stderr.write(prompt);
    input.setRawMode(true);
    input.resume();

    function finish() {
      input.setRawMode(false);
      input.pause();
      input.removeListener("data", onData);
      process.stderr.write("\n");
      resolve(value);
    }

    function onData(data) {
      for (const char of data.toString("utf8")) {
        if (char === "\u0003") {
          input.setRawMode(false);
          input.pause();
          input.removeListener("data", onData);
          reject(new Error("Cancelled."));
          return;
        }
        if (char === "\r" || char === "\n") return finish();
        if (char === "\u007f" || char === "\b") {
          value = value.slice(0, -1);
        } else {
          value += char;
        }
      }
    }

    input.on("data", onData);
  });
}

async function main() {
  const password = await hiddenInput("Founder password: ");

  const login = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({email: EMAIL, password})
  });

  const data = await login.json();
  if (!login.ok || !data.success || !data.token) {
    throw new Error("Founder login failed. HTTP " + login.status);
  }

  const response = await fetch(`${BASE}/api/invitations/approvals`, {
    headers: {Authorization: `Bearer ${data.token}`}
  });

  const result = await response.json();

  console.log("Approval queue HTTP status:", response.status);
  console.log("Request successful:", result.success === true);

  if (!response.ok || !result.success) {
    throw new Error(result.error || "Approval queue request failed.");
  }

  const applications = Array.isArray(result.approvals)
    ? result.approvals
    : Array.isArray(result.applications)
      ? result.applications
      : [];

  console.log("Pending applications returned:", applications.length);
  console.log("Approval queue access verified.");
}

main().catch(error => {
  console.error("Test stopped:", error.message);
  process.exitCode = 1;
});
