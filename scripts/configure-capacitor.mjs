import fs from "node:fs";

const configPath = new URL("../capacitor.config.json", import.meta.url);
const config = JSON.parse(fs.readFileSync(configPath, "utf8"));

const configuredUrl = String(process.env.GANTRY_APP_SERVER_URL || "").trim();
if (configuredUrl) {
  const parsed = new URL(configuredUrl);
  if (parsed.protocol !== "https:") {
    throw new Error("GANTRY_APP_SERVER_URL must use HTTPS.");
  }

  config.server = {
    ...(config.server || {}),
    url: parsed.origin,
    cleartext: false,
    allowNavigation: [parsed.host]
  };
}

fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + "\n");
console.log(
  "Capacitor app server:",
  config.server?.url || "bundled local app"
);
