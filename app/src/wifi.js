function nativePlatform() {
  return Boolean(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
}

async function plugin() {
  if (!nativePlatform()) return null;
  const { registerPlugin } = await import("@capacitor/core");
  return registerPlugin("WifiLan");
}

export function wifiPanelHtml() {
  return `
    <section class="workspace-card" id="gantryWifiPanel">
      <h2>WiFi</h2>
      <p class="gantry-small">See the current network and nearby networks. Joining uses Android's own approval dialog. GANTRY never stores WiFi passwords.</p>
      <p id="gantryWifiCurrent" class="gantry-small">Current network: checking…</p>
      <button id="gantryWifiScan" type="button">Scan nearby networks</button>
      <button id="gantryWifiSettings" type="button">Open WiFi settings</button>
      <p id="gantryWifiStatus" class="gantry-small">WiFi scan has not started.</p>
      <div id="gantryWifiList" class="gantry-small">No nearby networks listed yet.</div>
      <h3>Local network devices</h3>
      <p class="gantry-small">Discovery stays on this device. Results are sent to the server only if you share them.</p>
      <button id="gantryLanDiscover" type="button">Find devices on this WiFi</button>
      <p id="gantryLanDiscoverStatus" class="gantry-small">Local discovery has not started.</p>
      <div id="gantryLanDiscoverList" class="gantry-small">No local devices listed yet.</div>
    </section>
  `;
}

export async function bindWifiPanel() {
  const current = document.getElementById("gantryWifiCurrent");
  const status = document.getElementById("gantryWifiStatus");
  const list = document.getElementById("gantryWifiList");
  const lanStatus = document.getElementById("gantryLanDiscoverStatus");
  const lanList = document.getElementById("gantryLanDiscoverList");
  const scan = document.getElementById("gantryWifiScan");
  const settings = document.getElementById("gantryWifiSettings");
  const discover = document.getElementById("gantryLanDiscover");
  if (!scan) return;

  const native = await plugin();
  if (!native) {
    if (current) current.textContent = "Current network: WiFi details need the Android app. The browser can still open local device addresses.";
  } else {
    try {
      await native.requestAccess();
      const info = await native.currentNetwork();
      if (current) {
        current.textContent = info.connected
          ? `Current network: ${info.ssid || "hidden"} · signal ${info.rssi} dBm · IP ${info.ip || "unknown"}`
          : "Current network: not connected.";
      }
    } catch (error) {
      if (current) current.textContent = error.message || "Could not read the current WiFi network.";
    }
  }

  scan.addEventListener("click", async () => {
    if (!native) {
      status.textContent = "Nearby WiFi scan needs the Android app.";
      return;
    }
    try {
      status.textContent = "Requesting WiFi permission…";
      await native.requestAccess();
      const result = await native.scan();
      const networks = result.networks || [];
      list.replaceChildren();
      if (!networks.length) {
        list.textContent = "No nearby networks were returned.";
        status.textContent = "Scan finished.";
        return;
      }
      for (const network of networks) {
        const row = document.createElement("p");
        const join = document.createElement("button");
        join.type = "button";
        join.textContent = "Join " + network.ssid;
        join.addEventListener("click", async () => {
          try {
            const joined = await native.join({ ssid: network.ssid });
            status.textContent = joined.message || "Approve the Android WiFi dialog.";
          } catch (error) {
            status.textContent = error.message;
          }
        });
        row.textContent = `${network.ssid} · ${network.rssi} dBm · ${network.secure ? "secured" : "open"} `;
        row.appendChild(join);
        list.appendChild(row);
      }
      status.textContent = "Scan finished. Join uses the Android approval dialog.";
    } catch (error) {
      status.textContent = error.message || "WiFi scan failed.";
    }
  });

  settings.addEventListener("click", async () => {
    if (!native) {
      status.textContent = "Open WiFi settings is available in the Android app.";
      return;
    }
    await native.openSettings();
  });

  discover.addEventListener("click", async () => {
    lanStatus.textContent = "Looking for local devices…";
    const found = [];
    if (nativePlatform()) {
      try {
        const { ZeroConf } = await import("capacitor-zeroconf");
        const types = ["_http._tcp.", "_ipp._tcp.", "_printer._tcp.", "_octoprint._tcp.", "_googlecast._tcp."];
        for (const type of types) {
          await ZeroConf.addListener("discover", event => {
            const service = event.service || {};
            found.push(`${service.name || "Unnamed"} · ${(service.ipv4Addresses || [])[0] || service.hostname || ""}`);
            lanList.textContent = found.join("\n");
          });
          await ZeroConf.watch({ type, domain: "local." });
        }
      } catch (error) {
        lanStatus.textContent = error.message;
      }
    }
    const ip = current && /IP ([0-9.]+)/.exec(current.textContent || "");
    if (ip) {
      const parts = ip[1].split(".");
      const ports = [80, 443, 631, 8080, 5000];
      for (let host = 1; host <= 8; host += 1) {
        const address = `${parts[0]}.${parts[1]}.${parts[2]}.${host}`;
        for (const port of ports) {
          try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 400);
            await fetch(`http://${address}:${port}/`, { method: "GET", signal: controller.signal, mode: "no-cors" });
            clearTimeout(timer);
            found.push(`${address}:${port} · reachable on this WiFi`);
          } catch {
            // Closed ports are expected.
          }
        }
      }
    }
    lanList.textContent = found.length ? found.join("\n") : "No local devices answered. You can still type a printer address on the Print tab.";
    lanStatus.textContent = "Local discovery finished. Results stayed on this device.";
  });
}
