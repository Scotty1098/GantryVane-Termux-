import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const ui = await readFile(new URL("../app/src/personal-ai-ui.js", import.meta.url), "utf8");
const controller = await readFile(new URL("../app/src/personal-ai-tasks.js", import.meta.url), "utf8");
const collaborationUi = await readFile(new URL("../app/src/personal-ai-collaboration.js", import.meta.url), "utf8");
const timer = await readFile(new URL("../app/src/timer.js", import.meta.url), "utf8");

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

test("Android reminders can schedule and cancel local notifications without claiming browser background delivery", () => {
  assert.match(controller, /@capacitor\/local-notifications/);
  assert.match(controller, /checkPermissions\(\)/);
  assert.match(controller, /requestPermissions\(\)/);
  assert.match(controller, /LocalNotifications/);
  assert.match(controller, /scheduleReminderNotification/);
  assert.match(controller, /cancelReminderNotification/);
  assert.match(controller, /reminders\.filter\(item => Number\(item\.task_id\)/);
  assert.match(controller, /gv_reminder_notifications_enabled/);
  assert.match(ui, /Android app users can enable local reminder notifications/);
  assert.match(ui, /background alerts are not supported there/);
  assert.match(controller, /delivery === "scheduled-record-only"/);
});


test("notification permission is not requested automatically at app startup", () => {
  assert.match(timer, /LocalNotifications\.checkPermissions\(\)/);
  assert.match(timer, /Background timer alerts are off until you enable device notifications/);
  assert.match(controller, /requestPermissions\(\)/);
});
\ntest("Personal AI exposes the multi-agent collaboration workspace", () => {
  assert.match(ui, /data-gantry-tab="collaboration"/);
  assert.match(ui, /id="gantryCollaborationPanel"/);
  assert.match(ui, /bindCollaborationPanel\(\)/);
  assert.match(ui, /from "\.\/personal-ai-collaboration\.js"/);
});

test("collaboration workspace uses owner-scoped agent and task APIs", () => {
  for (const route of [
    "/api/personal-ai/collaboration/agents",
    "/api/personal-ai/collaboration/tasks",
    "/assignment",
    "/review"
  ]) assert.ok(collaborationUi.includes(route), "missing collaboration route " + route);
  assert.match(collaborationUi, /Authorization:\s*"Bearer "\s*\+\s*token/);
  assert.match(collaborationUi, /Test connection/);
});

test("collaboration UI preserves human review and no-external-action boundary", () => {
  assert.match(collaborationUi, /Human review required/);
  assert.match(collaborationUi, /does not execute external actions/);
  assert.match(collaborationUi, /outputs are proposals/i);
  assert.match(collaborationUi, /not live-verified until you test it/i);
  assert.match(collaborationUi, /Agent handoffs/);
  assert.match(collaborationUi, /Collaboration audit trail/);

});

test("assistant chat can explicitly delegate work to assigned specialists", () => {
  assert.match(ui, /delegationRequest = value\.match/);
  assert.match(ui, /collaborationController\.delegateTask\(delegatedTask\)/);
  assert.match(ui, /showTab\("collaboration"\)/);
  assert.match(collaborationUi, /return \{ delegateTask \}/);
});
