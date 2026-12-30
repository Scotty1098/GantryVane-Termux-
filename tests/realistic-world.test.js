const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");

function detectQualityTier(input) {
  if (input.immersiveVr || input.headset) return "high";
  const memory = input.deviceMemory ?? 4;
  const cores = input.hardwareConcurrency ?? 4;
  if (input.width <= 480 || memory <= 3 || cores <= 4) return "low";
  if (memory <= 6 || cores <= 6 || input.width < 1100) return "medium";
  return "high";
}

describe("realistic AI World assets", () => {
  it("ships adult-only licensed residents, LOD files, and quality tiers", () => {
    const licenses = fs.readFileSync(path.join(root, "world/assets/LICENSES.md"), "utf8");
    assert.match(licenses, /MIT License/);
    assert.match(licenses, /CC0/);
    assert.match(licenses, /Child avatars/);
    assert.doesNotMatch(licenses, /Female_Child_01\.low/);

    const lowDir = path.join(root, "world/public/assets/residents/low");
    const files = fs.readdirSync(lowDir);
    assert.equal(files.length, 20);
    assert.equal(files.some(name => /child/i.test(name)), false);

    const sample = fs.readFileSync(path.join(lowDir, "Female_Adult_01.low.glb"));
    const text = sample.toString("latin1");
    assert.match(text, /EXT_meshopt_compression/);
    assert.ok(fs.existsSync(path.join(root, "world/public/assets/residents/mid/Female_Adult_01.mid.glb")));

    assert.equal(detectQualityTier({ width: 390, deviceMemory: 4, hardwareConcurrency: 8 }), "low");
    assert.equal(detectQualityTier({ width: 1280, deviceMemory: 8, hardwareConcurrency: 8 }), "high");
    assert.equal(detectQualityTier({ width: 1280, immersiveVr: true }), "high");
    assert.equal(detectQualityTier({ width: 900, deviceMemory: 8, hardwareConcurrency: 8 }), "medium");
  });
});
