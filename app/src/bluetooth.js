import { bluetoothSupport } from "../../shared/device-support.mjs";
import {
  decodeAdvertisement,
  deviceType,
  displayName,
  resolvedName
} from "../../shared/bluetooth-names.mjs";

const devices = new Map();
let showUnnamed = false;

function setStatus(text) {
  const node = document.getElementById("gantryBluetoothStatus");
  if (node) node.textContent = text;
}

function visibleDevices() {
  return [...devices.values()]
    .filter(device => showUnnamed || device.name || device.bonded)
    .sort((a, b) => Number(b.bonded) - Number(a.bonded) || String(displayName(a)).localeCompare(displayName(b)));
}

function renderDevices() {
  const list = document.getElementById("gantryBluetoothList");
  if (!list) return;
  list.replaceChildren();
  const rows = visibleDevices();
  if (!rows.length) {
    list.textContent = devices.size
      ? "No named devices yet. Turn on Show unnamed devices to see nearby advertisements."
      : "No Bluetooth devices listed yet.";
    return;
  }
  for (const device of rows) {
    const row = document.createElement("p");
    const signal = typeof device.rssi === "number" ? `${device.rssi} dBm` : "signal unknown";
    row.textContent = `${displayName(device)} · ${device.type} · ${signal} · ${device.bonded ? "paired" : device.connected ? "connected" : "found"} · ${device.note}`;
    list.appendChild(row);
  }
}

function upsertDevice(partial) {
  const current = devices.get(partial.id) || {};
  const name = partial.name || current.name || "";
  const next = {
    ...current,
    ...partial,
    name,
    type: deviceType(name, {
      appearance: partial.appearance ?? current.appearance,
      uuids: partial.uuids || current.uuids,
      manufacturerData: partial.manufacturerData || current.manufacturerData
    })
  };
  devices.set(partial.id, next);
  renderDevices();
}

async function refreshAudioRoute() {
  const status = document.getElementById("gantryAudioRoute");
  if (!status) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
    status.textContent = "This browser cannot list audio devices. Spoken replies use the system default output.";
    return;
  }
  try {
    const list = await navigator.mediaDevices.enumerateDevices();
    const outputs = list.filter(item => item.kind === "audiooutput");
    const inputs = list.filter(item => item.kind === "audioinput");
    const bluetoothOut = outputs.find(item => /bluetooth|headset|buds|airpods|car/i.test(item.label));
    const bluetoothIn = inputs.find(item => /bluetooth|headset|buds|airpods|car/i.test(item.label));
    status.textContent = bluetoothOut || bluetoothIn
      ? `Bluetooth audio route detected: ${(bluetoothOut || bluetoothIn).label}. Voice input, spoken replies, and timer alerts follow the system Bluetooth route. If a headset disconnects, audio returns to the phone speaker.`
      : "No Bluetooth headset name is visible yet. Pair a headset in system settings. The app follows the phone or car audio route and updates when devices change.";
  } catch (error) {
    status.textContent = "Audio device list unavailable: " + error.message;
  }
}

async function loadBondedDevices() {
  const { BleClient } = await import("@capacitor-community/bluetooth-le");
  const bonded = await BleClient.getBondedDevices();
  for (const device of bonded || []) {
    upsertDevice({
      id: device.deviceId,
      name: device.name || "",
      uuids: device.uuids || [],
      bonded: true,
      connected: false,
      rssi: null,
      note: "Paired in Android Bluetooth settings."
    });
  }
}

async function scanNative() {
  const { BleClient } = await import("@capacitor-community/bluetooth-le");
  setStatus("Requesting Bluetooth permission…");
  await BleClient.initialize({ androidNeverForLocation: true });
  await loadBondedDevices();
  setStatus("Scanning for nearby Bluetooth Low Energy devices…");
  await BleClient.requestLEScan({ allowDuplicates: true }, result => {
    const id = result.device.deviceId;
    const advertised = decodeAdvertisement(result.rawAdvertisement);
    upsertDevice({
      id,
      name: resolvedName(result),
      uuids: result.uuids || result.device.uuids || [],
      manufacturerData: result.manufacturerData || {},
      appearance: advertised.appearance,
      rssi: result.rssi,
      bonded: Boolean(devices.get(id) && devices.get(id).bonded),
      connected: Boolean(devices.get(id) && devices.get(id).connected),
      note: "Nearby advertisement. This app does not control the device."
    });
  });
  setTimeout(() => {
    BleClient.stopLEScan().catch(() => {});
    setStatus(devices.size ? "Scan finished. Paired devices are listed first." : "Scan finished. No BLE advertisements were received.");
  }, 6000);
}

async function connectNative(id) {
  const { BleClient } = await import("@capacitor-community/bluetooth-le");
  await BleClient.connect(id, () => {
    const device = devices.get(id);
    if (device) {
      device.connected = false;
      device.note = "Disconnected.";
      renderDevices();
    }
    setStatus("Bluetooth device disconnected.");
  });
  const device = devices.get(id);
  if (device) {
    device.connected = true;
    device.note = "GATT connected. No device-specific controls are claimed.";
    renderDevices();
  }
  setStatus("Connected to " + (device ? displayName(device) : id) + ". This confirms a BLE link only.");
}

async function scanWeb() {
  if (!navigator.bluetooth) {
    setStatus(bluetoothSupport().message);
    return;
  }
  setStatus("Choose a Bluetooth Low Energy device you own.");
  const device = await navigator.bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: ["battery_service", "device_information"]
  });
  const id = device.id || device.name || "web-device";
  upsertDevice({
    id,
    name: device.name || "",
    connected: false,
    bonded: false,
    note: "Selected in the browser picker.",
    device
  });
  if (!device.gatt) {
    setStatus("The browser did not provide a GATT connection for this device.");
    return;
  }
  const server = await device.gatt.connect();
  const current = devices.get(id);
  current.connected = Boolean(server.connected);
  current.note = server.connected
    ? "GATT connected. Battery or device-information services may be readable; no other control is claimed."
    : "Connection was not verified.";
  device.addEventListener("gattserverdisconnected", () => {
    current.connected = false;
    current.note = "Disconnected.";
    renderDevices();
    setStatus("Bluetooth connection ended.");
  });
  renderDevices();
  setStatus(current.note);
}

export function bluetoothPanelHtml() {
  const support = bluetoothSupport();
  return `
    <section class="workspace-card" id="gantryBluetoothPanel">
      <h2>Bluetooth devices</h2>
      <p class="gantry-small">${support.message}</p>
      <p class="gantry-small">On Android 12 and newer the app asks for Nearby devices permission. Older Android versions ask for location because Bluetooth scans require it. Headsets, earbuds, and car audio are paired in system Bluetooth settings.</p>
      <p id="gantryAudioRoute" class="gantry-small">Checking audio route…</p>
      <button id="gantryBluetoothScan" type="button">Scan for Bluetooth devices</button>
      <button id="gantryBluetoothConnect" type="button">Connect first listed device</button>
      <label class="gantry-small"><input id="gantryShowUnnamed" type="checkbox"> Show unnamed devices</label>
      <p id="gantryBluetoothStatus" class="gantry-small">No scan started.</p>
      <div id="gantryBluetoothList" class="gantry-small">No Bluetooth devices listed yet.</div>
      <p class="gantry-small">Local-network discovery runs only when you press Scan network. Nothing is uploaded.</p>
      <button id="gantryLanScan" type="button">Scan network</button>
      <label class="gantry-small">Manual device address <input id="gantryDeviceIp" placeholder="192.168.1.20"></label>
      <button id="gantryLanProbe" type="button">Check address</button>
      <div id="gantryLanList" class="gantry-small">No network devices listed yet.</div>
    </section>
  `;
}

function lanType(serviceType) {
  const text = String(serviceType || "").toLowerCase();
  if (text.includes("octoprint") || text.includes("moonraker") || text.includes("printer") || text.includes("ipp")) return "printer · can print";
  if (text.includes("googlecast") || text.includes("airplay")) return "media · can play audio";
  return "network device";
}

async function scanLan() {
  const list = document.getElementById("gantryLanList");
  if (!list) return;
  list.textContent = "Scanning the local network…";
  const found = [];
  const native = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform();
  if (!native) {
    list.textContent = "Network discovery needs the Android app. You can still type a local address.";
    return;
  }
  try {
    const { ZeroConf } = await import("capacitor-zeroconf");
    const types = ["_octoprint._tcp.", "_moonraker._tcp.", "_ipp._tcp.", "_printer._tcp.", "_http._tcp.", "_googlecast._tcp.", "_airplay._tcp."];
    const handles = [];
    for (const type of types) {
      const handle = await ZeroConf.addListener("discover", event => {
        if (event.action !== "resolved" && event.action !== "added") return;
        const service = event.service || {};
        found.push(`${service.name || "Unnamed"} · ${lanType(service.type || type)} · ${(service.ipv4Addresses || [])[0] || service.hostname || ""}`);
        list.textContent = found.join("\n");
      });
      handles.push(handle);
      await ZeroConf.watch({ type, domain: "local." });
    }
    setTimeout(() => {
      handles.forEach(handle => handle.remove && handle.remove());
      ZeroConf.unwatch({ type: "_http._tcp.", domain: "local." }).catch(() => {});
      if (!found.length) list.textContent = "Scan finished. No advertised printers or media devices were found.";
    }, 5000);
  } catch (error) {
    list.textContent = error && error.message ? error.message : "Network scan failed.";
  }
}

async function probeAddress() {
  const input = document.getElementById("gantryDeviceIp");
  const list = document.getElementById("gantryLanList");
  const host = input && input.value.trim();
  if (!host || !list) {
    if (list) list.textContent = "Type a local device address first.";
    return;
  }
  list.textContent = "Checking " + host + "…";
  try {
    const response = await fetch("http://" + host + "/", { method: "GET" });
    list.textContent = host + " answered with HTTP " + response.status + ". If this is a printer, open Print and choose its type.";
  } catch {
    list.textContent = host + " did not answer a browser request. On Android, Print can still try the local printer connection.";
  }
}

export function bindBluetoothPanel() {
  refreshAudioRoute();
  if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
    navigator.mediaDevices.addEventListener("devicechange", refreshAudioRoute);
  }
  const scan = document.getElementById("gantryBluetoothScan");
  const connect = document.getElementById("gantryBluetoothConnect");
  const unnamed = document.getElementById("gantryShowUnnamed");
  const lanScan = document.getElementById("gantryLanScan");
  const lanProbe = document.getElementById("gantryLanProbe");
  if (unnamed) {
    unnamed.addEventListener("change", () => {
      showUnnamed = unnamed.checked;
      renderDevices();
    });
  }
  if (lanScan) lanScan.addEventListener("click", () => { void scanLan(); });
  if (lanProbe) lanProbe.addEventListener("click", () => { void probeAddress(); });
  if (!scan || !connect) return;
  scan.addEventListener("click", async () => {
    try {
      if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
        await scanNative();
      } else {
        await scanWeb();
      }
    } catch (error) {
      setStatus(error && error.message ? error.message : "Bluetooth scan was cancelled or blocked.");
    }
  });
  connect.addEventListener("click", async () => {
    const first = visibleDevices()[0] || [...devices.values()].sort((a, b) => Number(b.bonded) - Number(a.bonded))[0];
    if (!first) {
      setStatus("Scan first, then connect a device you own.");
      return;
    }
    try {
      if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
        await connectNative(first.id);
      } else if (first.device && first.device.gatt) {
        await first.device.gatt.connect();
        first.connected = true;
        renderDevices();
        setStatus("Connected to " + displayName(first) + ".");
      } else {
        setStatus("That browser device cannot open a GATT connection.");
      }
    } catch (error) {
      setStatus(error && error.message ? error.message : "Bluetooth connect failed.");
    }
  });
}

export { decodeAdvertisement, resolvedName, deviceType };
