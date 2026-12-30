# AI World assignment and tutor APIs

These endpoints are the contract for the main app Education tab. Tutoring is free and exempt from the AI World paywall. Personal AI assignment requires a signed-in session.

## GET /api/world/assign-personal-ai

Auth: `Authorization: Bearer <session>`

Idempotent. Returns the existing binding, or creates one on first call. Safe to retry.

```json
{
  "success": true,
  "created": false,
  "binding": {
    "residentId": "aria",
    "residentName": "Aria",
    "residentRole": "Personal companion",
    "displayName": "Aria-C6A3",
    "avatarKey": "ab12",
    "look": "ab12",
    "voice": "default",
    "personality": "Personal companion",
    "worldLife": { "district": "academy", "era": "present", "participating": true },
    "simulated": true,
    "conscious": false,
    "updatedAt": "2026-12-30 06:00:00"
  }
}
```

The user's Personal AI profile name, avatar, voice, and personality override the resident defaults. The resident keeps its world life. Public Live Notes never include user PII.

## POST /api/world/assign-personal-ai

Auth required. Creates or updates only the caller's binding.

```json
{
  "residentId": "coding-mentor",
  "displayName": "Rin",
  "avatarKey": "look-1",
  "look": "look-1",
  "voice": "calm",
  "personality": "Patient coding tutor"
}
```

Response shape matches GET.

## GET /api/world/tutors?subject=&lang=

Public list. No paywall.

```json
{
  "success": true,
  "free": true,
  "paywallExempt": true,
  "tutors": [
    {
      "id": "mathematician",
      "name": "Pavel Novak",
      "role": "Mathematician",
      "subject": "math",
      "languages": ["en", "es", "fr"],
      "avatar": { "style": "realistic", "key": "mathematician", "color": "#a9b7ff" },
      "voice": "mathematician-voice",
      "free": true,
      "simulated": true,
      "conscious": false
    }
  ]
}
```

`subject` accepts aliases such as `math`, `coding`, `science`, `languages`. `lang` filters to supported tutor languages.

## POST /api/world/tutors/:id/teach

Auth required. Free. Rate-limited and daily-capped.

Request: `{ "message": "Explain fractions", "lang": "en" }`

```json
{
  "success": true,
  "free": true,
  "tutor": { "id": "mathematician", "name": "Pavel Novak" },
  "reply": "Step 1: ...",
  "sources": [{ "title": "AI World knowledge catalog", "url": "/api/world/catalog" }],
  "progress": {
    "tutorId": "mathematician",
    "subject": "math",
    "lang": "en",
    "experienceHours": 0.25,
    "certifications": [],
    "lastStep": "Step 1: ...",
    "updatedAt": "2026-12-30 06:00:00"
  }
}
```

## POST /api/world/tutors/:id/quiz

Auth required. Free. Same tutor caps.

```json
{
  "success": true,
  "free": true,
  "quiz": {
    "question": "In one sentence, what is a core idea in math?",
    "hint": "Answer in your own words.",
    "sources": [{ "title": "AI World knowledge catalog", "url": "/api/world/catalog" }]
  }
}
```

## GET /api/world/tutors/progress

Auth required. Returns the caller's tutor progress only.

```json
{
  "success": true,
  "progress": [
    {
      "tutorId": "mathematician",
      "subject": "math",
      "lang": "en",
      "experienceHours": 0.5,
      "certifications": [],
      "lastStep": "Quiz offered",
      "updatedAt": "2026-12-30 06:00:00"
    }
  ]
}
```
