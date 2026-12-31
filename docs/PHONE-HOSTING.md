# Host GANTRY from an Android phone (Termux)

This is a temporary testing host. The phone must stay powered on, connected to the internet, and running Termux.

## 1. Prepare Termux

```bash
pkg update && pkg upgrade
pkg install nodejs-lts git
```

Clone the repository or update your existing checkout, then enter the repository folder:

```bash
git clone https://github.com/Scotty1098/GantryVane-Termux-.git
cd GantryVane-Termux-
npm ci
```

If you already have the repository, update it with `git pull` after checking out the intended branch.

## 2. Start the phone server

```bash
npm run phone:server
```

The launcher builds GANTRY Personal AI and GANTRY AI World, then starts the combined Express server on port 3000. It stores SQLite data under `$HOME/.gantryvane/data` when `DATABASE_URL` is not configured. If `DATABASE_URL` is configured, the app uses that PostgreSQL database instead.

Do not put database passwords or API keys in Git. Keep secrets in Termux's private shell environment or a private environment file excluded from Git.

## 3. Optional temporary tester link

A separate Termux session can run a Cloudflare quick tunnel after installing a trusted Android/Termux-compatible `cloudflared` binary:

```bash
cloudflared tunnel --url http://127.0.0.1:3000
```

Cloudflare prints a temporary HTTPS URL. Personal AI is at the root URL; AI World is at the same URL followed by `/world/`. The URL changes when the tunnel restarts and stops working when the phone server or tunnel stops.

Anyone with the URL can reach the sign-in page. Testers should create their own accounts; never share founder credentials.

## Important limitations

- This is a testing host, not a production service-level guarantee.
- Android battery optimization, network changes, overheating, or Termux being closed can interrupt service.
- Keep the phone plugged in and allow Termux to run in the background while testing.
- Back up `$HOME/.gantryvane/data` if local SQLite storage is used.
- Do not expose debug endpoints, secrets, or database credentials.
- Use a persistent named tunnel and custom domain only after the phone-hosted test is stable.
