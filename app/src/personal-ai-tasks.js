const TOKEN_KEY = "gv_session_token";

async function request(path, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) throw new Error("Please sign in to manage your tasks and reminders.");
  const headers = { Authorization: "Bearer " + token, ...(options.headers || {}) };
  if (options.body) headers["Content-Type"] = "application/json";
  let response;
  try {
    response = await fetch(path, { ...options, headers });
  } catch {
    throw new Error("Could not reach GANTRY. Check your connection and try again.");
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "The request could not be completed.");
  return result;
}

function dateValue(value) {
  if (!value) return "No due date";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString();
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

export function bindTasksRemindersPanel() {
  const panel = document.querySelector("#gantryTasksPanel");
  if (!panel || panel.dataset.bound === "true") return;
  panel.dataset.bound = "true";

  const taskForm = panel.querySelector("#gantryTaskForm");
  const reminderForm = panel.querySelector("#gantryReminderForm");
  const taskList = panel.querySelector("#gantryTaskList");
  const reminderList = panel.querySelector("#gantryReminderList");
  const status = panel.querySelector("#gantryTasksStatus");
  const taskSelect = panel.querySelector("#gantryReminderTask");

  let tasks = [];
  let reminders = [];
  let notificationsEnabled = localStorage.getItem("gv_reminder_notifications_enabled") === "1";

  async function getNotificationPlugin() {
    if (!window.Capacitor?.isNativePlatform?.()) return null;
    try {
      const module = await import("@capacitor/local-notifications");
      return module.LocalNotifications;
    } catch {
      return null;
    }
  }

  function notificationId(reminderId) {
    const id = 100000 + Number(reminderId);
    return Number.isSafeInteger(id) && id > 100000 && id <= 2147483647 ? id : null;
  }

  async function scheduleReminderNotification(reminder, requestPermission = false) {
    const plugin = await getNotificationPlugin();
    if (!plugin || reminder.status !== "scheduled") return false;
    const at = new Date(reminder.remind_at);
    const id = notificationId(reminder.id);
    if (!id || Number.isNaN(at.getTime()) || at.getTime() <= Date.now()) return false;

    try {
      let permission = await plugin.checkPermissions();
      if (permission.display !== "granted" && requestPermission) {
        permission = await plugin.requestPermissions();
      }
      if (permission.display !== "granted") return false;
      await plugin.schedule({
        notifications: [{
          id,
          title: "GANTRY reminder",
          body: reminder.title,
          schedule: { at },
          extra: { reminderId: Number(reminder.id) }
        }]
      });
      return true;
    } catch {
      return false;
    }
  }

  async function cancelReminderNotification(reminderId) {
    const plugin = await getNotificationPlugin();
    const id = notificationId(reminderId);
    if (!plugin || !id) return;
    try { await plugin.cancel({ notifications: [{ id }] }); } catch {}
  }

  function report(message, isError = false) {
    status.textContent = message;
    status.dataset.state = isError ? "error" : "ready";
  }

  function renderTasks() {
    taskList.replaceChildren();
    taskSelect.replaceChildren(element("option", "No linked task"));
    taskSelect.firstChild.value = "";
    if (!tasks.length) {
      taskList.appendChild(element("p", "No tasks yet. Add your first task above.", "gantry-small"));
      return;
    }
    for (const task of tasks) {
      const card = element("article", undefined, "gantry-panel");
      const heading = element("h3", task.title);
      const meta = element("p", dateValue(task.due_at), "gantry-small");
      const detail = element("p", task.details || "No additional details.");
      const state = element("p", "Status: " + task.status.replace("_", " ") + " · Priority: " + task.priority, "gantry-small");
      const actions = element("div", undefined, "gantry-timer-actions");
      if (task.status !== "completed" && task.status !== "archived") {
        const done = element("button", "Complete");
        done.type = "button";
        done.addEventListener("click", async () => {
          done.disabled = true;
          try { await request("/api/personal-ai/tasks/" + task.id, { method: "PATCH", body: JSON.stringify({ status: "completed" }) }); await refresh(); report("Task completed."); }
          catch (error) { report(error.message, true); done.disabled = false; }
        });
        actions.appendChild(done);
      }
      const archive = element("button", task.status === "archived" ? "Archived" : "Archive");
      archive.type = "button";
      archive.disabled = task.status === "archived";
      archive.addEventListener("click", async () => {
        archive.disabled = true;
        try { await request("/api/personal-ai/tasks/" + task.id, { method: "PATCH", body: JSON.stringify({ status: "archived" }) }); await refresh(); report("Task archived."); }
        catch (error) { report(error.message, true); archive.disabled = false; }
      });
      const remove = element("button", "Delete");
      remove.type = "button";
      remove.addEventListener("click", async () => {
        if (!window.confirm("Delete this task and its linked reminders?")) return;
        remove.disabled = true;
        try {
          await request("/api/personal-ai/tasks/" + task.id, { method: "DELETE" });
          for (const reminder of reminders.filter(item => Number(item.task_id) === Number(task.id))) {
            await cancelReminderNotification(reminder.id);
          }
          await refresh();
          report("Task and its linked reminders deleted.");
        }
        catch (error) { report(error.message, true); remove.disabled = false; }
      });
      actions.append(archive, remove);
      card.append(heading, meta, detail, state, actions);
      taskList.appendChild(card);
      const option = element("option", task.title);
      option.value = String(task.id);
      taskSelect.appendChild(option);
    }
  }

  const notificationButton = element("button", "Enable device notifications");
  notificationButton.type = "button";
  notificationButton.id = "gantryEnableReminderNotifications";
  notificationButton.addEventListener("click", async () => {
    notificationButton.disabled = true;
    try {
      const plugin = await getNotificationPlugin();
      if (!plugin) {
        report("Background reminder notifications require the installed Android app.", true);
        return;
      }
      const permission = await plugin.requestPermissions();
      if (permission.display !== "granted") {
        report("Notification permission was not granted. Your reminders remain saved, but Android will not alert you.", true);
        return;
      }
      notificationsEnabled = true;
      localStorage.setItem("gv_reminder_notifications_enabled", "1");
      let scheduled = 0;
      for (const reminder of reminders) {
        if (await scheduleReminderNotification(reminder)) scheduled += 1;
      }
      report(scheduled + " future reminder notification(s) scheduled on this device.");
    } catch {
      report("Could not enable device notifications. Your reminders remain saved.", true);
    } finally {
      notificationButton.disabled = false;
    }
  });
  if (window.Capacitor?.isNativePlatform?.()) {
    reminderList.before(notificationButton);
  }

  function renderReminders() {
    reminderList.replaceChildren();
    if (!reminders.length) {
      reminderList.appendChild(element("p", "No reminders yet.", "gantry-small"));
      return;
    }
    for (const reminder of reminders) {
      const card = element("article", undefined, "gantry-panel");
      card.append(
        element("h3", reminder.title),
        element("p", dateValue(reminder.remind_at), "gantry-small"),
        element("p", "Status: " + reminder.status + (reminder.task_id ? " · Linked to task #" + reminder.task_id : ""), "gantry-small")
      );
      const actions = element("div", undefined, "gantry-timer-actions");
      for (const [label, nextStatus] of [["Mark done", "completed"], ["Dismiss", "dismissed"]]) {
        if (reminder.status !== "scheduled") continue;
        const button = element("button", label);
        button.type = "button";
        button.addEventListener("click", async () => {
          button.disabled = true;
          try { await request("/api/personal-ai/reminders/" + reminder.id, { method: "PATCH", body: JSON.stringify({ status: nextStatus }) }); await cancelReminderNotification(reminder.id); await refresh(); report("Reminder updated."); }
          catch (error) { report(error.message, true); button.disabled = false; }
        });
        actions.appendChild(button);
      }
      const remove = element("button", "Delete");
      remove.type = "button";
      remove.addEventListener("click", async () => {
        remove.disabled = true;
        try { await request("/api/personal-ai/reminders/" + reminder.id, { method: "DELETE" }); await cancelReminderNotification(reminder.id); await refresh(); report("Reminder deleted."); }
        catch (error) { report(error.message, true); remove.disabled = false; }
      });
      actions.appendChild(remove);
      card.appendChild(actions);
      reminderList.appendChild(card);
    }
  }

  async function refresh() {
    report("Loading tasks and reminders…");
    try {
      const [taskResult, reminderResult] = await Promise.all([
        request("/api/personal-ai/tasks"),
        request("/api/personal-ai/reminders")
      ]);
      tasks = Array.isArray(taskResult.tasks) ? taskResult.tasks : [];
      reminders = Array.isArray(reminderResult.reminders) ? reminderResult.reminders : [];
      renderTasks();
      renderReminders();
      if (notificationsEnabled) {
        for (const reminder of reminders) await scheduleReminderNotification(reminder);
      }
      const deliveryNote = reminderResult.delivery === "scheduled-record-only"
        ? (window.Capacitor?.isNativePlatform?.()
          ? (notificationsEnabled
            ? "Android local reminder notifications are enabled on this device."
            : "Enable device notifications to receive Android alerts while the app is closed.")
          : "This browser saves reminder schedules but cannot guarantee background alerts.")
        : "";
      report("Your tasks and reminder records are up to date. " + deliveryNote);
    } catch (error) {
      report(error.message, true);
      taskList.replaceChildren(element("p", error.message, "gantry-small"));
      reminderList.replaceChildren(element("p", "Reminders could not be loaded.", "gantry-small"));
    }
  }

  taskForm.addEventListener("submit", async event => {
    event.preventDefault();
    const data = new FormData(taskForm);
    const submit = taskForm.querySelector("button[type=submit]");
    submit.disabled = true;
    try {
      await request("/api/personal-ai/tasks", {
        method: "POST",
        body: JSON.stringify({
          title: String(data.get("title") || "").trim(),
          details: String(data.get("details") || "").trim(),
          priority: data.get("priority"),
          dueAt: data.get("dueAt") ? new Date(data.get("dueAt")).toISOString() : null
        })
      });
      taskForm.reset();
      await refresh();
      report("Task saved.");
    } catch (error) { report(error.message, true); }
    finally { submit.disabled = false; }
  });

  reminderForm.addEventListener("submit", async event => {
    event.preventDefault();
    const data = new FormData(reminderForm);
    const submit = reminderForm.querySelector("button[type=submit]");
    submit.disabled = true;
    try {
      const remindAt = data.get("remindAt");
      if (!remindAt) throw new Error("Choose a date and time for the reminder.");
      const created = await request("/api/personal-ai/reminders", {
        method: "POST",
        body: JSON.stringify({
          title: String(data.get("title") || "").trim(),
          remindAt: new Date(remindAt).toISOString(),
          taskId: data.get("taskId") ? Number(data.get("taskId")) : null
        })
      });
      if (notificationsEnabled && created.reminder) {
        const scheduled = await scheduleReminderNotification(created.reminder);
        if (!scheduled) report("Reminder saved, but its Android notification could not be scheduled.");
      }
      reminderForm.reset();
      await refresh();
      if (!notificationsEnabled) report("Reminder saved. Enable device notifications to receive Android alerts while the app is closed.");
    } catch (error) { report(error.message, true); }
    finally { submit.disabled = false; }
  });

  panel.querySelector("#gantryTasksRefresh").addEventListener("click", refresh);
  refresh();
}
