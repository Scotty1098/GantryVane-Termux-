import { lanHostProblem, printSafetyProblem } from "../../shared/printer-safety.mjs";

const STORE_KEY = "gv_printer_secret";

async function deviceKey() {
  const existing = localStorage.getItem("gv_printer_key");
  if (existing) {
    const raw = Uint8Array.from(atob(existing), ch => ch.charCodeAt(0));
    return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
  }
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
  const raw = new Uint8Array(await crypto.subtle.exportKey("raw", key));
  localStorage.setItem("gv_printer_key", btoa(String.fromCharCode(...raw)));
  return key;
}

export async function savePrinterSecret(secret) {
  const key = await deviceKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(secret));
  localStorage.setItem(STORE_KEY, JSON.stringify({
    iv: btoa(String.fromCharCode(...iv)),
    data: btoa(String.fromCharCode(...new Uint8Array(cipher)))
  }));
}

export async function loadPrinterSecret() {
  const packed = localStorage.getItem(STORE_KEY);
  if (!packed) return "";
  const parsed = JSON.parse(packed);
  const key = await deviceKey();
  const iv = Uint8Array.from(atob(parsed.iv), ch => ch.charCodeAt(0));
  const data = Uint8Array.from(atob(parsed.data), ch => ch.charCodeAt(0));
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, data);
  return new TextDecoder().decode(plain);
}

async function lanFetch(url, options = {}) {
  const native = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform();
  if (native && window.Capacitor.Plugins && window.Capacitor.Plugins.CapacitorHttp) {
    const result = await window.Capacitor.Plugins.CapacitorHttp.request({
      url,
      method: options.method || "GET",
      headers: options.headers || {},
      data: options.body
    });
    return {
      ok: result.status >= 200 && result.status < 300,
      status: result.status,
      json: async () => typeof result.data === "string" ? JSON.parse(result.data || "{}") : (result.data || {}),
      text: async () => typeof result.data === "string" ? result.data : JSON.stringify(result.data || {})
    };
  }
  return fetch(url, options);
}

function baseUrl(host, port) {
  return `http://${host}${port ? ":" + port : ""}`;
}

export async function printerStatus(kind, host, secret) {
  const problem = lanHostProblem(host);
  if (problem) throw new Error(problem);
  if (kind === "octoprint") {
    const response = await lanFetch(baseUrl(host, 80) + "/api/printer", { headers: { "X-Api-Key": secret } });
    if (!response.ok) throw new Error("OctoPrint did not answer. Check the address and API key.");
    const data = await response.json();
    return {
      state: data.state && data.state.text ? data.state.text : "unknown",
      nozzle: data.temperature && data.temperature.tool0 ? data.temperature.tool0.actual : null,
      bed: data.temperature && data.temperature.bed ? data.temperature.bed.actual : null,
      progress: null
    };
  }
  if (kind === "moonraker") {
    const response = await lanFetch(baseUrl(host, 7125) + "/printer/info");
    if (!response.ok) throw new Error("Moonraker did not answer.");
    const data = await response.json();
    return { state: data.result && data.result.state ? data.result.state : "unknown", nozzle: null, bed: null, progress: null };
  }
  if (kind === "prusalink") {
    const response = await lanFetch(baseUrl(host, 80) + "/api/v1/status", { headers: { "X-Api-Key": secret } });
    if (!response.ok) throw new Error("PrusaLink did not answer.");
    const data = await response.json();
    return {
      state: data.printer && data.printer.state ? data.printer.state : "unknown",
      nozzle: data.printer && data.printer.temp_nozzle,
      bed: data.printer && data.printer.temp_bed,
      progress: data.job && data.job.progress
    };
  }
  if (kind === "bambu") {
    return {
      state: "Bambu LAN uses MQTT and FTPS. This app stores the access code on the device and can export the file. Direct Bambu cloud is not supported.",
      nozzle: null,
      bed: null,
      progress: null
    };
  }
  throw new Error("Choose a printer type.");
}

export async function uploadPrint(kind, host, secret, filename, contents) {
  const blocked = printSafetyProblem(filename);
  if (blocked) throw new Error(blocked);
  const problem = lanHostProblem(host);
  if (problem) throw new Error(problem);
  if (kind === "octoprint") {
    const response = await lanFetch(baseUrl(host, 80) + "/api/files/local", {
      method: "POST",
      headers: { "X-Api-Key": secret, "Content-Type": "application/octet-stream", "Content-Disposition": `attachment; filename="${filename}"` },
      body: contents
    });
    if (!response.ok) throw new Error("OctoPrint upload failed.");
    return "Uploaded to OctoPrint. Review the printer, then tap Start print.";
  }
  if (kind === "moonraker") {
    const response = await lanFetch(baseUrl(host, 7125) + "/server/files/upload", {
      method: "POST",
      headers: { "Content-Type": "application/octet-stream" },
      body: contents
    });
    if (!response.ok) throw new Error("Moonraker upload failed.");
    return "Uploaded to Moonraker. Review the printer, then tap Start print.";
  }
  if (kind === "prusalink") {
    const response = await lanFetch(baseUrl(host, 80) + "/api/v1/files/local/" + encodeURIComponent(filename), {
      method: "PUT",
      headers: { "X-Api-Key": secret, "Content-Type": "application/octet-stream" },
      body: contents
    });
    if (!response.ok) throw new Error("PrusaLink upload failed.");
    return "Uploaded to PrusaLink. Review the printer, then tap Start print.";
  }
  throw new Error("This printer type uses file export. Download the STL and slice it yourself.");
}

export async function startPrint(kind, host, secret, filename) {
  const blocked = printSafetyProblem(filename);
  if (blocked) throw new Error(blocked);
  if (kind === "octoprint") {
    const response = await lanFetch(baseUrl(host, 80) + "/api/files/local/" + encodeURIComponent(filename), {
      method: "POST",
      headers: { "X-Api-Key": secret, "Content-Type": "application/json" },
      body: JSON.stringify({ command: "select", print: true })
    });
    if (!response.ok) throw new Error("OctoPrint did not start the print.");
    return "OctoPrint start command sent.";
  }
  if (kind === "moonraker") {
    const response = await lanFetch(baseUrl(host, 7125) + "/printer/print/start?filename=" + encodeURIComponent(filename), { method: "POST" });
    if (!response.ok) throw new Error("Moonraker did not start the print.");
    return "Moonraker start command sent.";
  }
  if (kind === "prusalink") {
    const response = await lanFetch(baseUrl(host, 80) + "/api/v1/files/local/" + encodeURIComponent(filename), {
      method: "POST",
      headers: { "X-Api-Key": secret, "Content-Type": "application/json" },
      body: JSON.stringify({ command: "start" })
    });
    if (!response.ok) throw new Error("PrusaLink did not start the print.");
    return "PrusaLink start command sent.";
  }
  throw new Error("Start print is available after a supported printer upload.");
}

export async function pauseOrCancel(kind, host, secret, action) {
  if (kind === "octoprint") {
    const response = await lanFetch(baseUrl(host, 80) + "/api/job", {
      method: "POST",
      headers: { "X-Api-Key": secret, "Content-Type": "application/json" },
      body: JSON.stringify(action === "pause" ? { command: "pause", action: "pause" } : { command: "cancel" })
    });
    if (!response.ok) throw new Error("OctoPrint job command failed.");
    return "OctoPrint " + action + " sent.";
  }
  if (kind === "moonraker") {
    const path = action === "pause" ? "/printer/print/pause" : "/printer/print/cancel";
    const response = await lanFetch(baseUrl(host, 7125) + path, { method: "POST" });
    if (!response.ok) throw new Error("Moonraker job command failed.");
    return "Moonraker " + action + " sent.";
  }
  throw new Error("Pause and cancel are available for OctoPrint and Moonraker.");
}
