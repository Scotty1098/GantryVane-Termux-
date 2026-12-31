# Host GANTRY from an Android phone (Termux)

This is a temporary testing host. The phone must stay powered on, connected to the internet, and running Termux.

## 1. Prepare Termux

```bash
pkg update && pkg upgrade
pkg install nodejs-lts git
```

Clone the repository (or update your existing checkout), then enter the repository folder:

```bash
git clone https://github.com/Scotty1098/GantryVane-Termux-.git
cd GantryVane-Termux-
git checkout migration/railway-hosting
npm ci
```

If you already have the repository, use `git pull` after checking out the branch instead of cloning again.

## 2. Start the phone server

```bash
npm run phone:server
```

The launcher builds both web apps and starts the combined Express server on port 3000. It stores SQLite data under `$HOME/.gantryvane/data` when DATABASE_URL is not configured. If DATABASE_URL is configured, the app uses that PostgreSQL database instead.

Do not put database passwords or API keys in Git. Keep secrets in Termux's private shell environment or a private environment file that is excluded from Git.

## 3. Share a temporary public link

Open a second Termux session while the server is still running. Install `cloudflared` using a trusted Android/Termux-compatible ARM64 build, then check:

```bash
cloudflared --version
```

Start a temporary public tunnel:

```bash
cloudflared tunnel --url http://127.0.0.1:3000
```

Cloudflare prints a temporary `https://….trycloudflare.com` URL. Share that link with testers. Personal AI is at the root URL; AI World is at the same URL followed by `/world/`.

The temporary URL changes when the tunnel is restarted. The link stops working when the tunnel or phone server stops. Anyone with the URL can reach the sign-in page, so testers should create their own accounts and should not receive founder credentials.

## Important

- This is a testing host, not a production SLA. Android battery optimization, network changes, overheating, or Termux being closed can interrupt service.
- Keep the phone plugged in and disable battery optimization for Termux while testing.
- Back up `$HOME/.gantryvane/data` if local SQLite storage is used. Do not delete it.
- Use a persistent named Cloudflare Tunnel and a domain hostname only after the phone server is stable.
- Do not expose debug endpoints, secrets, or database credentials.
