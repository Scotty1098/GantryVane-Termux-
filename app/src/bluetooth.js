import { bluetoothSupport } from "../../shared/device-support.mjs";

const devices = new Map();

function deviceType(name) {
  const text = String(name || "").toLowerCase();
  if (/head|bud|airpod|audio|speaker|car/.test(text)) return "audio · can play audio";
  if (/watch|band/.test(text)) return "watch";
  if (/pad|controller|game/.test(text)) return "controller";
  if (/print|octo|bambu|prusa/.test(text)) return "printer · can print";
  if (/sensor|thermo|heart/.test(text)) return "sensor";
  return "Bluetooth device";
}

function setStatus(text) {
  const node = document.getElementById("gantryBluetoothStatus");
  if (node) node.textContent = text;
}

function renderDevices() {
  const list = document.getElementById("gantryBluetoothList");
  if (!list) return;
  list.replaceChildren();
  if (!devices.size) {
    list.textContent = "No Bluetooth devices listed yet.";
    return;
  }
  for (const device of devices.values()) {
    const row = document.createElement("p");
    row.textContent = `${device.name || "Unnamed device"} · ${deviceType(device.name)} · ${device.connected ? "connected" : "found"} · ${device.note}`;
    list.appendChild(row);
  }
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

async function scanNative() {
  const { BleClient } = await import("@capacitor-community/bluetooth-le");
  await BleClient.initialize({ androidNeverForLocation: true });
  setStatus("Scanning for nearby Bluetooth Low Energy devices…");
  await BleClient.requestLEScan({}, result => {
    const id = result.device.deviceId;
    devices.set(id, {
      id,
      name: result.device.name || result.localName || "Unnamed BLE device",
      connected: false,
      note: "Nearby advertisement only. This app does not control the device."
    });
    renderDevices();
  });
  setTimeout(() => {
    BleClient.stopLEScan().catch(() => {});
    setStatus(devices.size ? "Scan finished. Select Connect on a listed device you own." : "Scan finished. No BLE advertisements were received.");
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
  setStatus("Connected to " + (device ? device.name : id) + ". This confirms a BLE link only.");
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
  devices.set(id, {
    id,
    name: device.name || "Unnamed device",
    connected: false,
    note: "Selected in the browser picker.",
    device
  });
  renderDevices();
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
      <p class="gantry-small">Headsets, earbuds, and car audio are paired in system Bluetooth settings. This screen scans BLE devices and can open a GATT connection. It does not pretend to control unknown hardware.</p>
      <p id="gantryAudioRoute" class="gantry-small">Checking audio route…</p>
      <button id="gantryBluetoothScan" type="button">Scan for Bluetooth devices</button>
      <button id="gantryBluetoothConnect" type="button">Connect first listed device</button>
      <p id="gantryBluetoothStatus" class="gantry-small">No scan started.</p>
      <div id="gantryBluetoothList" class="gantry-small">No Bluetooth devices listed yet.</div>
      <p class="gantry-small">Coming soon: local-network discovery for printers and other devices. Discovery will run only when you open this screen, and nothing will be uploaded.</p>
      <label class="gantry-small">Manual device address <input id="gantryDeviceIp" placeholder="192.168.1.20"></label>
    </section>
  `;
}

export function bindBluetoothPanel() {
  refreshAudioRoute();
  if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
    navigator.mediaDevices.addEventListener("devicechange", refreshAudioRoute);
  }
  const scan = document.getElementById("gantryBluetoothScan");
  const connect = document.getElementById("gantryBluetoothConnect");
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
    const first = [...devices.values()][0];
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
        setStatus("Connected to " + first.name + ".");
      } else {
        setStatus("That browser device cannot open a GATT connection.");
      }
    } catch (error) {
      setStatus(error && error.message ? error.message : "Bluetooth connect failed.");
    }
  });
}
