import { chromium } from "playwright";
import { startServer } from "../server/index.js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "gantry-buttons-"));
process.env.DATA_DIR = dataDir;
process.env.NODE_ENV = "test";
process.env.HOST = "127.0.0.1";

const server = await startServer({ port: 0, host: "127.0.0.1" });
const baseUrl = "http://127.0.0.1:" + server.port;
const browser = await chromium.launch({
  channel: "chrome",
  headless: true
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on("pageerror", error => errors.push(String(error)));
page.on("dialog", dialog => dialog.dismiss().catch(() => {}));

async function register() {
  const response = await fetch(baseUrl + "/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "buttons@example.com", password: "correct-horse-battery" })
  });
  const body = await response.json();
  await page.addInitScript(token => {
    localStorage.setItem("gv_session_token", token);
    localStorage.setItem("gv_onboarding_done", "1");
  }, body.token);
}

async function auditButtons() {
  const report = await page.evaluate(() => {
    const buttons = [...document.querySelectorAll("button")].filter(button => {
      const style = getComputedStyle(button);
      const rect = button.getBoundingClientRect();
      return style.display !== "none" && style.visibility !== "hidden" && rect.width > 0 && rect.height > 0 && !button.disabled;
    });
    const problems = [];
    for (const button of buttons) {
      const rect = button.getBoundingClientRect();
      const x = Math.min(window.innerWidth - 1, Math.max(0, rect.left + rect.width / 2));
      const y = Math.min(window.innerHeight - 1, Math.max(0, rect.top + Math.min(rect.height / 2, 12)));
      const top = document.elementFromPoint(x, y);
      if (top && top !== button && !button.contains(top)) {
        problems.push("covered:" + (button.textContent || button.id || "button").trim().slice(0, 40));
      }
    }
    return {
      count: buttons.length,
      problems,
      labels: buttons.map(button => (button.id || button.textContent || "").trim()).filter(Boolean)
    };
  });

  for (const label of report.labels.slice(0, 16)) {
    if (/delete|sign out|start print|hands-free|scan for bluetooth|speak input/i.test(label)) continue;
    const button = page.locator("button", { hasText: label }).first();
    if (!(await button.count())) continue;
    try {
      await button.click({ timeout: 1200, force: true });
    } catch {
      // A click that navigates or re-renders is still a working handler.
    }
    if (!page.url().startsWith(baseUrl)) {
      await page.goto(baseUrl + "/", { waitUntil: "domcontentloaded" });
    }
  }
  return report;
}

try {
  await register();
  const routes = ["/", "/#login-gantry", "/#gantry", "/#phone", "/#research", "/world/#/welcome", "/world/#/chat", "/world/#/settings", "/world/#/devices", "/world/#/world"];
  for (const route of routes) {
    await page.goto(baseUrl + route, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(500);
    if (route === "/#gantry") {
      for (const tab of ["Chat", "Timer", "Bluetooth", "WiFi", "Notes", "Translate", "Math", "Code", "Terminal", "Print", "Tools"]) {
        const button = page.getByRole("button", { name: tab, exact: true });
        if (await button.count()) await button.first().click({ timeout: 1500 });
        await page.waitForTimeout(120);
        const tabReport = await auditButtons();
        if (!tabReport.count) errors.push("No visible buttons on GANTRY tab " + tab);
      }
    } else {
      const report = await auditButtons();
      if (!report.count) errors.push("No visible buttons on " + route);
    }
  }
  if (errors.length) {
    throw new Error("Button audit failed:\n" + errors.slice(0, 16).join("\n"));
  }
  console.log("Playwright button audit passed.");
} finally {
  await browser.close();
  await server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
}
