const fs = require("fs");
const path = require("path");

const APP_VERSION = "1.3.3";
const VERSION_CODE = 7;
const MIN_VERSION_CODE = Number(process.env.MIN_VERSION_CODE || 7);
const CRITICAL_UPDATE = process.env.CRITICAL_UPDATE === "1";

function readBuildHash() {
  const candidates = [
    path.join(__dirname, "../app/src/dist/build-hash.json"),
    path.join(__dirname, "../world/dist/build-hash.json")
  ];
  for (const file of candidates) {
    try {
      const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
      if (parsed && parsed.buildHash) return String(parsed.buildHash);
    } catch {
      // Missing build hash is fine in tests and local source runs.
    }
  }
  return process.env.BUILD_HASH || "dev";
}

module.exports = {
  APP_VERSION,
  VERSION_CODE,
  MIN_VERSION_CODE,
  CRITICAL_UPDATE,
  readBuildHash
};
