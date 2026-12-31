import { execFileSync } from "node:child_process";
import fs from "node:fs";

function git(args) {
  try {
    return execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "unavailable";
  }
}

const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
const branch = git(["branch", "--show-current"]);
const status = git(["status", "--short"]);
const head = git(["rev-parse", "--short", "HEAD"]);
const changed = status || "working tree clean";

console.log(`# GANTRY engineering handoff

Repository: Scotty1098/GantryVane-Termux-
Branch: ${branch}
Commit: ${head}
Node engine: ${process.version}
Package version: ${pkg.version}

## Application boundaries
- GANTRY Personal AI and GANTRY AI World are connected but separate applications.
- Preserve their separate product, app, service, and data boundaries.
- Do not reset, migrate, or delete production data.
- Do not change billing, production secrets, DNS, or deployment targets.

## Current local working-tree status
${changed}

## Validation commands
- npm ci
- npm run doctor
- npm test
- npm run build

## Agent instructions
You are an engineering collaborator for GANTRY. Inspect the current repository and open pull requests before proposing changes. Work on a dedicated feature branch. Make narrow, reviewable changes. Never print, request, commit, or expose secrets. Report exact files changed, tests actually run, failures, assumptions, and risks. Open a pull request rather than merging or deploying. Do not claim access to systems you have not actually accessed.

## Credentials
No credentials or environment variable values are included in this handoff.
`);
