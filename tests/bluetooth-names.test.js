const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

describe("bluetooth naming helpers", () => {
  it("reads advertised names and labels unnamed devices", async () => {
    const { decodeAdvertisement, displayName, deviceType, resolvedName } = await import("../shared/bluetooth-names.mjs");
    const nameBytes = Buffer.from("Pixel Buds");
    const raw = Buffer.concat([
      Buffer.from([nameBytes.length + 1, 0x09]),
      nameBytes
    ]).toString("hex");
    assert.equal(decodeAdvertisement(raw).name, "Pixel Buds");
    assert.equal(resolvedName({ localName: "", device: { name: "" }, rawAdvertisement: raw }), "Pixel Buds");
    assert.equal(displayName({ id: "aa:bb:cc:dd:ee:12" }), "Unnamed device (…ee12)");
    assert.match(deviceType("Quest controller"), /VR controller/);
  });
});
