const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

describe("bluetooth and vr compatibility", () => {
  it("reports unsupported bluetooth and PlayStation VR honestly", async () => {
    const { bluetoothSupport, vrCompatibility, tileHeight } = await import("../shared/device-support.mjs");

    const noBluetooth = bluetoothSupport({ navigator: {} });
    assert.equal(noBluetooth.canScan, false);
    assert.match(noBluetooth.message, /not supported/i);

    const psvr = vrCompatibility({ navigator: { userAgent: "PlayStation VR2", xr: null } });
    assert.equal(psvr.mode, "unsupported");
    assert.match(psvr.message, /console VR headset/i);

    const desktop = vrCompatibility({ navigator: { userAgent: "Chrome", xr: null } });
    assert.equal(desktop.mode, "stereo");

    assert.ok(tileHeight("hall") > tileHeight("road"));
  });
});
