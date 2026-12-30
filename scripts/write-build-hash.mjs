import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const files = [
  "app/src/dist/index.html",
  "world/dist/index.html"
];

const hash = crypto.createHash("sha256");
for (const file of files) {
  if (fs.existsSync(file)) hash.update(fs.readFileSync(file));
}
const buildHash = hash.digest("hex").slice(0, 16);
const payload = JSON.stringify({ buildHash, version: "1.3.2", versionCode: 6 }, null, 2);
fs.mkdirSync("app/src/dist", { recursive: true });
fs.writeFileSync(path.join("app/src/dist", "build-hash.json"), payload);
if (fs.existsSync("world/dist")) {
  fs.writeFileSync(path.join("world/dist", "build-hash.json"), payload);
}
console.log("Wrote build hash " + buildHash);
