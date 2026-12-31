const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const hub = read("world/src/modules/WorldHub.tsx");
const schools = read("world/src/modules/SchoolPanel.tsx");
const bank = read("world/src/modules/BankPanel.tsx");
const spaceport = read("world/src/modules/SpaceportPanel.tsx");

function actionBlock(start, end) {
  const from = hub.indexOf(start);
  assert.notEqual(from, -1, `missing action start: ${start}`);
  const to = hub.indexOf(end, from);
  assert.notEqual(to, -1, `missing action end: ${end}`);
  return hub.slice(from, to);
}

describe("AI World selected-object action regressions", () => {
  const selection = actionBlock(
    '<section className="card stack" role="status" aria-live="polite" aria-label="Selected world object">',
    "</section>\\n      )}"
  );

  it("keeps selection inspection accessible and provides a clear-selection control", () => {
    assert.match(selection, /aria-live="polite"/);
    assert.match(selection, /aria-label="Selected world object"/);
    assert.match(selection, /Clear selection/);
    assert.match(selection, /setSelectedWorldObject\\(null\\)/);
  });

  it("routes school objects to the existing school panel", () => {
    assert.match(selection, /selectedWorldObject\\.kind === 'school'/);
    assert.match(selection, /section=schools/);
    assert.match(selection, /getElementById\\('schools-panel'\\)/);
    assert.match(schools, /id="schools-panel"/);
    assert.match(selection, /Opened the existing school simulation\\./);
  });

  it("routes workplace objects to the jobs simulation", () => {
    assert.match(selection, /\\['workshop', 'market', 'restaurant', 'hall'\\]\\.includes\\(selectedWorldObject\\.kind\\)/);
    assert.match(selection, /setShowJobs\\(true\\)/);
    assert.match(selection, /section=jobs/);
    assert.match(hub, /<JobsBoard\\b/);
    assert.match(selection, /Opened the existing jobs and workplace simulation\\./);
  });

  it("routes airport objects to the existing airport panel", () => {
    assert.match(selection, /\\['terminal', 'runway', 'hangar', 'seaplane'\\]\\.includes\\(selectedWorldObject\\.kind\\)/);
    assert.match(selection, /getElementById\\('airports-panel'\\)/);
    assert.match(hub, /id="airports-panel"/);
    assert.match(selection, /Opened the existing fictional airport and passenger-flight simulation\\./);
  });

  it("routes bank objects to the existing virtual banking panel", () => {
    assert.match(selection, /selectedWorldObject\\.kind === 'bank'/);
    assert.match(selection, /section=bank/);
    assert.match(selection, /getElementById\\('bank-panel'\\)/);
    assert.match(bank, /id="bank-panel"/);
    assert.match(selection, /Opened the existing virtual world banking simulation\\./);
  });

  it("routes highbay and mission objects to the fictional spaceport panel", () => {
    assert.match(selection, /\\['highbay', 'mission'\\]\\.includes\\(selectedWorldObject\\.kind\\)/);
    assert.match(selection, /getElementById\\('spaceport-panel'\\)/);
    assert.match(spaceport, /id="spaceport-panel"/);
    assert.match(selection, /All launch activity is simulated\\./);
  });

  it("routes station objects to the fictional safety panel with an explicit real-world boundary", () => {
    assert.match(selection, /selectedWorldObject\\.kind === 'station'/);
    assert.match(selection, /section=safety/);
    assert.match(selection, /getElementById\\('safety-panel'\\)/);
    assert.match(hub, /id="safety-panel"/);
    assert.match(selection, /not emergency dispatch or a real police service/i);
  });

  it("does not imply that unconnected medical or research objects invoke real services", () => {
    assert.match(selection, /This location is selectable, but it does not yet have a dedicated connected simulation panel/);
    assert.match(selection, /No real-world medical, laboratory, or emergency service is being invoked/);
  });
});
