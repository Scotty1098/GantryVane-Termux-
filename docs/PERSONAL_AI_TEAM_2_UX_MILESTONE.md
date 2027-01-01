# GANTRY Personal AI — Team 2 UX milestone

## Ownership and isolation

Team 2 owns the Personal AI user-facing experience. This milestone is isolated on `feature/personal-ai-user-experience`, created from `main`. It does not change server APIs, provider adapters, orchestration, credentials, production data, hosting, or deployment.

## Implemented in this milestone

- Moves press-to-talk, voice replies, and Hey Gantry controls from the desktop-oriented sidebar into the assistant conversation area so they remain visible on mobile.
- Adds accessible labels and live status semantics to the voice controls.
- Describes Hey Gantry accurately as experimental foreground-only listening; it is not an operating-system wake word and does not run in the background.
- Makes workspace navigation horizontally scrollable on narrow screens, adds visible selected-state semantics, and supports left/right keyboard navigation.
- Adds an install action when the browser exposes the standard PWA install prompt. Native Capacitor installs are not shown the PWA prompt.
- Keeps existing conversation, notes, memory, files, goals, timer, Bluetooth, Phone, Music Center, and AI World behavior intact.

## Existing backend capabilities reused

- Conversation creation and chat use the existing Personal AI conversation APIs.
- Notes, memories, files, goals, export/import, and translation continue using the current `/api/personal-ai/*` APIs.
- No new backend endpoints are called by this UX layer.

## Backend contracts still needed (not implemented here)

### Tasks and reminders

- `GET /api/personal-ai/tasks?status=&limit=&cursor=` — return the authenticated owner’s tasks.
- `POST /api/personal-ai/tasks` — accept `{ title, description?, dueAt?, priority?, reminderAt? }`.
- `PATCH /api/personal-ai/tasks/:id` — accept only mutable fields `{ title?, description?, dueAt?, priority?, status?, reminderAt? }`.
- `DELETE /api/personal-ai/tasks/:id` — owner-scoped soft delete or archive; preserve audit history.
- `POST /api/personal-ai/tasks/:id/reminders/test` is not required for the first release; reminder delivery should be a separately permissioned notification service.

### Calendar

- `GET /api/personal-ai/calendar/events?from=&to=&cursor=`.
- `POST /api/personal-ai/calendar/events` with `{ title, description?, startAt, endAt, timeZone, location?, allDay? }`.
- `PATCH /api/personal-ai/calendar/events/:id` and `DELETE /api/personal-ai/calendar/events/:id` with strict owner scoping.
- External calendar sync requires a separate OAuth/consent contract and must not be represented as connected until tested.

### Preferences

- A user-owned preferences contract is needed for cross-device persistence of assistant mode, language, voice replies, and accessibility choices. The current voice-reply toggle remains local to the browser.

## Known limitations

- Browser/Capacitor speech recognition behavior depends on OS, browser, installed plugin, and granted microphone/speech permissions.
- The wake phrase is not a true always-on or background wake-word service.
- Calendar and task/reminder screens are not added because their backend contracts are not present in the verified main branch.
- PWA install UI appears only when the browser emits `beforeinstallprompt`; iOS and some browsers do not expose that event.
- This is a UI enhancement layer; no Android device or real Play Store installation test has been performed.

## Validation

- Automated helper tests cover honest wake-phrase labels and mobile navigation breakpoint behavior.
- The repository CI build/test workflows are required to verify the full application after this branch is pushed.
