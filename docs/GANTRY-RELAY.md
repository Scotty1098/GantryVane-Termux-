# GANTRY Relay (OpenAI only)

The relay sends a local project handoff file to the OpenAI Responses API and saves a Markdown engineering review. Gemini is not used or configured.

## Requirements

- Node.js 20 or newer (Node.js 24 is supported).
- An OpenAI API key with available API billing/credits.
- A local `handoff.txt` file in the repository root, or a different handoff path passed on the command line.

ChatGPT subscriptions and OpenAI API billing are separate. A valid key can still receive HTTP 429 when the API project has no credits or has reached its quota.

## Configure the key in Termux

Option A: export it for the current shell session:

```bash
read -r -s -p "OpenAI API key: " OPENAI_API_KEY
echo
export OPENAI_API_KEY
```

Option B: save it in a private local file (the file is ignored by Git):

```bash
umask 077
nano .openai-key
chmod 600 .openai-key
```

Paste only the secret key into the file, save, and exit. The relay reads this file if `OPENAI_API_KEY` is not set. Never commit or share the key.

## Run

```bash
npm run relay
```

Or provide another handoff file:

```bash
node relay.mjs path/to/handoff.txt
```

The report is saved as `relay-log-<timestamp>.md`. The relay does not edit source files, commit changes, or deploy anything.

## Troubleshooting

- **401:** the key is missing, invalid, revoked, or copied incorrectly.
- **429 / credit_balance_exhausted:** the key may be valid, but the API project has no available credits or has exceeded its quota. Check OpenAI API billing.
- **Handoff file not found:** create `handoff.txt` locally or pass a valid path.
