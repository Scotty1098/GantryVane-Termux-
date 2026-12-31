const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(
  path.join(__dirname, "..", "app", "src", "script.js"),
  "utf8"
);

describe("public announcements home page", () => {
  it("renders a public announcements section with stable mount points", () => {
    assert.match(source, /aria-labelledby="gvAnnouncementsHeading"/);
    assert.match(source, /id="gvAnnouncementList"/);
    assert.match(source, /id="gvAnnouncementEditor"/);
  });

  it("loads announcements when the home page renders", () => {
    const homeStart = source.indexOf("function home()");
    const homeEnd = source.indexOf("async function loadFounderAnnouncements()", homeStart);
    assert.notEqual(homeStart, -1);
    assert.notEqual(homeEnd, -1);
    const home = source.slice(homeStart, homeEnd);
    assert.match(home, /loadFounderAnnouncements\(\)/);
  });

  it("replaces the founder editor before adding a new form", () => {
    const loaderStart = source.indexOf("async function loadFounderAnnouncements()");
    const loaderEnd = source.indexOf("async function loadEmployeeWorkspace()", loaderStart);
    assert.notEqual(loaderStart, -1);
    assert.notEqual(loaderEnd, -1);
    const loader = source.slice(loaderStart, loaderEnd);
    assert.match(loader, /editor\.replaceChildren\(\)/);
    assert.match(loader, /editor\.appendChild\(form\)/);
  });
});
