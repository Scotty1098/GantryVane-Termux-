import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const ui = await readFile(new URL("../app/src/personal-ai-ui.js", import.meta.url), "utf8");
const controller = await readFile(new URL("../app/src/personal-ai-tasks.js", import.meta.url), "utf8");

test("Personal AI exposes the Tasks and Reminders workspace", () => {
  assert.match(ui, /data-gantry-tab="tasks"/);
  assert.match(ui, /id="gantryTasksPanel"/);
  assert.match(ui, /bindTasksRemindersPanel\(\)/);
  assert.match(ui, /from "\.\/personal-ai-tasks\.js"/);
});

test("tasks UI uses the authenticated owner-scoped API routes", () => {
  for (const route of [
    "/api/personal-ai/tasks",
    "/api/personal-ai/tasks/",
    "/api/personal-ai/reminders",
    "/api/personal-ai/reminders/"
  ]) assert.ok(controller.includes(route), "missing API route " + route);
  assert.match(controller, /Authorization:\s*"Bearer "\s*\+\s*token/);
});

test("task and reminder controls cover their supported lifecycle", () => {
  assert.match(controller, /status:\s*"completed"/);
  assert.match(controller, /status:\s*"archived"/);
  assert.match(controller, /\["Mark done",\s*"completed"\]/);
  assert.match(controller, /\["Dismiss",\s*"dismissed"\]/);
  assert.match(controller, /method:\s*"DELETE"/);
});

test("reminder UI does not claim notification delivery is active", () => {
  assert.match(controller, /delivery === "scheduled-record-only"/);
  assert.match(controller, /delivery is not active yet/);
  assert.match(ui, /does not deliver notifications or guarantee an alert/);
});
