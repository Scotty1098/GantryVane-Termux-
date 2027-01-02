const test = require("node:test");
const assert = require("node:assert/strict");
const { getDonationUrl, donationPage } = require("../server/donations");

test("donation URL accepts only HTTPS links without embedded credentials", () => {
  assert.equal(getDonationUrl("https://ko-fi.com/gantryvane"), "https://ko-fi.com/gantryvane");
  assert.equal(getDonationUrl("http://example.com"), null);
  assert.equal(getDonationUrl("javascript:alert(1)"), null);
  assert.equal(getDonationUrl("https://user:pass@example.com"), null);
  assert.equal(getDonationUrl("not a url"), null);
  assert.equal(getDonationUrl(""), null);
});

test("donation page does not imply donations are available without a provider", () => {
  const html = donationPage(null);
  assert.match(html, /Donations are not open yet/);
  assert.doesNotMatch(html, /Make an optional donation/);
});

test("donation page explains that donations do not unlock features", () => {
  const html = donationPage("https://ko-fi.com/gantryvane");
  assert.match(html, /donations do not unlock features/i);
  assert.match(html, /rel="noopener noreferrer"/);
  assert.match(html, /https:\/\/ko-fi\.com\/gantryvane/);
});
