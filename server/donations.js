function getDonationUrl(value = process.env.GANTRY_DONATION_URL) {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function donationPage(donationUrl) {
  const action = donationUrl
    ? `<a class="donate" href="${escapeHtml(donationUrl)}" target="_blank" rel="noopener noreferrer">Make an optional donation ↗</a>`
    : '<p class="notice">Donations are not open yet. GANTRY Personal AI remains completely free while the voluntary support option is being prepared.</p>';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#071321">
<title>Support GANTRY · GANTRY Personal AI</title>
<style>
*{box-sizing:border-box}body{margin:0;padding:24px;background:#071321;color:#eaf6ff;font:16px/1.6 Arial,sans-serif}
main{max-width:720px;margin:8vh auto;padding:28px;background:#0b1b2b;border:1px solid #24516a;border-radius:16px}
h1{color:#00d5f2}a{color:#64e5f5}.donate{display:inline-block;margin:16px 0;padding:13px 18px;border:1px solid #00bcd4;border-radius:10px;background:#10384d;color:#fff;text-decoration:none;font-weight:700}
.notice{padding:14px;background:#10283a;border-radius:8px;color:#c6d6e2}.muted{color:#a7bacb}
</style>
</head>
<body><main>
<p><a href="/">← GANTRY Personal AI</a></p>
<h1>Keep GANTRY free for everyone</h1>
<p>GANTRY Personal AI is free to use. There are no subscriptions, paid tiers, or feature paywalls.</p>
<h2>Optional community support</h2>
<p>If you choose, you can make a voluntary donation to help support hosting, AI services, maintenance, and continued development. Donating is never required.</p>
<p><strong>Donations do not unlock features, change access levels, or provide special treatment.</strong> Everyone receives the same publicly available features.</p>
${action}
<p class="muted">Donations, when enabled, are processed by the external provider shown after you continue. Review that provider's terms and privacy information before paying. GANTRY does not collect or store your card details.</p>
</main></body></html>`;
}

function registerDonationsRoutes(app) {
  app.get("/donate", (req, res) => {
    res.type("html").send(donationPage(getDonationUrl()));
  });
  app.get("/api/donations/config", (req, res) => {
    res.json({ success: true, donationsAvailable: Boolean(getDonationUrl()) });
  });
}

module.exports = { getDonationUrl, donationPage, registerDonationsRoutes };
