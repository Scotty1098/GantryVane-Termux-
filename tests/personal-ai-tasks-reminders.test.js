const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { withServer, json } = require("./helpers");

async function register(baseUrl, email) {
  const result = await json(baseUrl, "/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "correct-horse-battery" })
  });
  assert.equal(result.response.status, 201);
  return result.body.token;
}

function auth(token) {
  return { Authorization: "Bearer " + token, "Content-Type": "application/json" };
}

describe("Personal AI tasks and reminders API", () => {
  it("creates, updates, lists, and deletes owner-scoped tasks", async () => {
    await withServer(async ({ baseUrl }) => {
      const tokenA = await register(baseUrl, "tasks-a@example.com");
      const tokenB = await register(baseUrl, "tasks-b@example.com");

      const created = await json(baseUrl, "/api/personal-ai/tasks", {
        method: "POST",
        headers: auth(tokenA),
        body: JSON.stringify({
          title: "Prepare project review",
          details: "Collect the latest build results",
          priority: "high",
          dueAt: "2027-01-05T17:00:00-08:00"
        })
      });
      assert.equal(created.response.status, 201);
      assert.equal(created.body.task.priority, "high");
      assert.equal(created.body.task.due_at, "2027-01-06T01:00:00.000Z");

      const list = await json(baseUrl, "/api/personal-ai/tasks", {
        headers: auth(tokenA)
      });
      assert.equal(list.response.status, 200);
      assert.equal(list.body.tasks.length, 1);

      const update = await json(baseUrl, "/api/personal-ai/tasks/" + created.body.task.id, {
        method: "PATCH",
        headers: auth(tokenA),
        body: JSON.stringify({ status: "completed", priority: "normal" })
      });
      assert.equal(update.response.status, 200);
      assert.equal(update.body.task.status, "completed");

      const privateRead = await json(baseUrl, "/api/personal-ai/tasks/" + created.body.task.id, {
        headers: auth(tokenB)
      });
      assert.equal(privateRead.response.status, 404);

      const invalid = await json(baseUrl, "/api/personal-ai/tasks", {
        method: "POST",
        headers: auth(tokenA),
        body: JSON.stringify({ title: "Bad date", dueAt: "not-a-date" })
      });
      assert.equal(invalid.response.status, 400);

      const deleted = await json(baseUrl, "/api/personal-ai/tasks/" + created.body.task.id, {
        method: "DELETE",
        headers: auth(tokenA)
      });
      assert.equal(deleted.response.status, 200);
      assert.equal(deleted.body.deleted, true);
    });
  });

  it("stores reminders against only the signed-in user's tasks and makes no delivery claim", async () => {
    await withServer(async ({ baseUrl }) => {
      const tokenA = await register(baseUrl, "reminders-a@example.com");
      const tokenB = await register(baseUrl, "reminders-b@example.com");

      const task = await json(baseUrl, "/api/personal-ai/tasks", {
        method: "POST",
        headers: auth(tokenA),
        body: JSON.stringify({ title: "Review prototype" })
      });
      assert.equal(task.response.status, 201);

      const foreignTask = await json(baseUrl, "/api/personal-ai/reminders", {
        method: "POST",
        headers: auth(tokenB),
        body: JSON.stringify({
          title: "Do not attach to another user's task",
          taskId: task.body.task.id,
          remindAt: "2027-01-04T10:00:00Z"
        })
      });
      assert.equal(foreignTask.response.status, 404);

      const created = await json(baseUrl, "/api/personal-ai/reminders", {
        method: "POST",
        headers: auth(tokenA),
        body: JSON.stringify({
          title: "Review prototype",
          taskId: task.body.task.id,
          remindAt: "2027-01-04T10:00:00Z"
        })
      });
      assert.equal(created.response.status, 201);
      assert.equal(created.body.reminder.task_id, task.body.task.id);
      assert.equal(created.body.delivery, "scheduled-record-only");

      const updated = await json(baseUrl, "/api/personal-ai/reminders/" + created.body.reminder.id, {
        method: "PATCH",
        headers: auth(tokenA),
        body: JSON.stringify({ status: "completed" })
      });
      assert.equal(updated.response.status, 200);
      assert.equal(updated.body.reminder.status, "completed");

      const list = await json(baseUrl, "/api/personal-ai/reminders", {
        headers: auth(tokenA)
      });
      assert.equal(list.response.status, 200);
      assert.equal(list.body.reminders.length, 1);
      assert.equal(list.body.delivery, "scheduled-record-only");
    });
  });

  it("exports and imports tasks and reminders without reusing another account's IDs", async () => {
    await withServer(async ({ baseUrl }) => {
      const tokenA = await register(baseUrl, "portable-a@example.com");
      const tokenB = await register(baseUrl, "portable-b@example.com");
      const task = await json(baseUrl, "/api/personal-ai/tasks", {
        method: "POST",
        headers: auth(tokenA),
        body: JSON.stringify({
          title: "Portable task",
          details: "Export this task",
          status: "todo",
          priority: "high",
          dueAt: "2027-01-08T12:00:00Z"
        })
      });
      assert.equal(task.response.status, 201);
      const reminder = await json(baseUrl, "/api/personal-ai/reminders", {
        method: "POST",
        headers: auth(tokenA),
        body: JSON.stringify({
          title: "Portable reminder",
          remindAt: "2027-01-08T11:00:00Z",
          taskId: task.body.task.id
        })
      });
      assert.equal(reminder.response.status, 201);

      const exported = await json(baseUrl, "/api/personal-ai/export", {
        headers: auth(tokenA)
      });
      assert.equal(exported.response.status, 200);
      assert.equal(exported.body.data.tasks.length, 1);
      assert.equal(exported.body.data.reminders.length, 1);

      const imported = await json(baseUrl, "/api/personal-ai/import", {
        method: "POST",
        headers: auth(tokenB),
        body: JSON.stringify({ data: exported.body.data })
      });
      assert.equal(imported.response.status, 200);
      assert.deepEqual(imported.body.imported, {
        memories: 0,
        notes: 0,
        goals: 0,
        tasks: 1,
        reminders: 1
      });

      const tasksB = await json(baseUrl, "/api/personal-ai/tasks", {
        headers: auth(tokenB)
      });
      const remindersB = await json(baseUrl, "/api/personal-ai/reminders", {
        headers: auth(tokenB)
      });
      assert.equal(tasksB.body.tasks.length, 1);
      assert.equal(tasksB.body.tasks[0].title, "Portable task");
      assert.equal(remindersB.body.reminders.length, 1);
      assert.equal(remindersB.body.reminders[0].title, "Portable reminder");
      assert.equal(remindersB.body.reminders[0].task_id, null);
    });
  });

  it("returns the exact records created by concurrent requests from the same account", async () => {
    await withServer(async ({ baseUrl }) => {
      const token = await register(baseUrl, "concurrent-tasks@example.com");
      const [first, second] = await Promise.all([
        json(baseUrl, "/api/personal-ai/tasks", {
          method: "POST",
          headers: auth(token),
          body: JSON.stringify({ title: "Concurrent task A" })
        }),
        json(baseUrl, "/api/personal-ai/tasks", {
          method: "POST",
          headers: auth(token),
          body: JSON.stringify({ title: "Concurrent task B" })
        })
      ]);
      assert.equal(first.response.status, 201);
      assert.equal(second.response.status, 201);
      assert.equal(first.body.task.title, "Concurrent task A");
      assert.equal(second.body.task.title, "Concurrent task B");
      assert.notEqual(first.body.task.id, second.body.task.id);

      const [reminderA, reminderB] = await Promise.all([
        json(baseUrl, "/api/personal-ai/reminders", {
          method: "POST",
          headers: auth(token),
          body: JSON.stringify({ title: "Reminder A", remindAt: "2027-01-08T09:00:00Z" })
        }),
        json(baseUrl, "/api/personal-ai/reminders", {
          method: "POST",
          headers: auth(token),
          body: JSON.stringify({ title: "Reminder B", remindAt: "2027-01-08T10:00:00Z" })
        })
      ]);
      assert.equal(reminderA.response.status, 201);
      assert.equal(reminderB.response.status, 201);
      assert.equal(reminderA.body.reminder.title, "Reminder A");
      assert.equal(reminderB.body.reminder.title, "Reminder B");
      assert.notEqual(reminderA.body.reminder.id, reminderB.body.reminder.id);
    });
  });
});
