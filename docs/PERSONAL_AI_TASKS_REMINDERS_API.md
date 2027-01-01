# GANTRY Personal AI Tasks and Reminders API

All routes require the existing bearer session token in the `Authorization` header. Records are scoped to the authenticated account.

## Tasks

- `GET /api/personal-ai/tasks` — list the signed-in user's tasks.
- `POST /api/personal-ai/tasks` — create a task.
- `PATCH /api/personal-ai/tasks/:id` — update task fields.
- `DELETE /api/personal-ai/tasks/:id` — delete a task and its linked reminders.

Create payload:

```json
{
  "title": "Prepare project review",
  "details": "Collect the latest build results",
  "priority": "normal",
  "dueAt": "2027-01-05T17:00:00-08:00"
}
```

- `title`: required, 1–160 characters.
- `details`: optional, up to 2,000 characters.
- `priority`: `low`, `normal` (default), or `high`.
- `dueAt`: optional ISO-compatible date string or `null`.

Task statuses: `todo`, `in_progress`, `completed`, `archived`.

## Reminders

- `GET /api/personal-ai/reminders` — list the signed-in user's reminders.
- `POST /api/personal-ai/reminders` — create a reminder.
- `PATCH /api/personal-ai/reminders/:id` — update title, time, or status.
- `DELETE /api/personal-ai/reminders/:id` — delete a reminder.

Create payload:

```json
{
  "title": "Review project prototype",
  "remindAt": "2027-01-05T17:00:00-08:00",
  "taskId": 123
}
```

- `title`: required, 1–160 characters.
- `remindAt`: required ISO-compatible date string.
- `taskId`: optional task ID owned by the same signed-in account.

Reminder statuses: `scheduled`, `completed`, `dismissed`.

## Important delivery boundary

These endpoints persist reminder schedules and return `delivery: "scheduled-record-only"`. They do not send push notifications, schedule background jobs, or guarantee that a reminder will fire. A client may use the returned reminder records to schedule local OS notifications, with permission, or a separately reviewed server notification service can be added later.

## Integration notes

- Use JSON request bodies and bearer authentication.
- PATCH is permitted by the API CORS policy.
- A task or reminder belonging to another account is returned as not found.
- Date values are normalized to UTC ISO strings in storage.
- Tasks and reminders are included in the Personal AI export/import payload. Imported reminders are restored as standalone reminders rather than linked to imported task IDs.
