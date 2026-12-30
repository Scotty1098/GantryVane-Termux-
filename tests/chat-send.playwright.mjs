import { chromium } from "playwright";
import { startServer } from "../server/index.js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "gantry-chat-"));
process.env.DATA_DIR = dataDir;
process.env.NODE_ENV = "test";
process.env.HOST = "127.0.0.1";

const server = await startServer({ port: 0, host: "127.0.0.1" });
const baseUrl = "http://127.0.0.1:" + server.port;
const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });

try {
  const registered = await fetch(baseUrl + "/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "chat-ui@example.com", password: "correct-horse-battery" })
  }).then(response => response.json());

  await page.addInitScript(token => {
    localStorage.setItem("gv_session_token", token);
    localStorage.setItem("gv_onboarding_done", "1");
  }, registered.token);

  await page.goto(baseUrl + "/#gantry", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#gantryMessageInput", { timeout: 10000 });
  await page.fill("#gantryMessageInput", "Hello from the send button");
  await page.click("#gantrySendButton");
  await page.locator("#gantryMessages .gantry-message.user p", { hasText: "Hello from the send button" }).waitFor({ timeout: 10000 });
  await page.locator("#gantryMessages .gantry-message.assistant p").nth(1).waitFor({ timeout: 15000 });

  await page.fill("#gantryMessageInput", "Hello from Enter");
  await page.press("#gantryMessageInput", "Enter");
  await page.locator("#gantryMessages .gantry-message.user p", { hasText: "Hello from Enter" }).waitFor({ timeout: 10000 });

  await page.evaluate(() => localStorage.setItem("gv_session_token", "cd".repeat(32)));
  await page.fill("#gantryMessageInput", "This session is gone");
  await page.click("#gantrySendButton");
  await page.waitForURL(/login-gantry/, { timeout: 8000 });
  const notice = await page.locator("#accountMessage").textContent();
  if (!notice || !notice.includes("Please sign in again")) {
    throw new Error("Expired session did not show Please sign in again. Saw: " + notice);
  }

  await page.evaluate(token => localStorage.setItem("gv_session_token", token), registered.token);
  await page.goto(baseUrl + "/#gantry", { waitUntil: "domcontentloaded" });
  await page.locator("#gantrySendButton").waitFor({ timeout: 10000 });
  const onboarding = page.locator("#gantryOnboardingDone");
  if (await onboarding.isVisible()) await onboarding.click();
  for (const tab of ["Chat", "Timer", "Bluetooth", "Math", "Code", "Terminal", "Print", "Tools"]) {
    await page.getByRole("button", { name: tab, exact: true }).click();
    const visible = await page.locator("button:visible").count();
    if (!visible) throw new Error("No visible buttons on " + tab);
  }
  await page.getByRole("button", { name: "Math", exact: true }).click();
  await page.fill("#gantryMathInput", "2+2");
  await page.click("#gantryMathEval");
  await page.locator("#gantryMathOut").filter({ hasText: "4" }).waitFor({ timeout: 8000 });
  await page.getByRole("button", { name: "Timer", exact: true }).click();
  await page.click("#gantryTimerForm button[type='submit']");
  await page.locator("#gantryTimerList").filter({ hasText: /10|Timer/ }).waitFor({ timeout: 5000 });

  console.log("Chat send and session redirect passed.");
} finally {
  await browser.close();
  await server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
}
