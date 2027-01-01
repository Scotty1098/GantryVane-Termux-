// Combines the build outputs into dist/, using the same URLs as server/index.js:
//   app/src/dist -> /            (Personal AI)
//   world/dist   -> /world/      (AI World)
//   agency-demo  -> /agency-demo/
import fs from "node:fs";
import path from "node:path";

const out = "dist";

fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join("app", "src", "dist"), out, { recursive: true });
fs.cpSync(path.join("world", "dist"), path.join(out, "world"), { recursive: true });
fs.cpSync("agency-demo", path.join(out, "agency-demo"), { recursive: true });
