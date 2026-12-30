export function last4(id) {
  const compact = String(id || "").replace(/[^a-zA-Z0-9]/g, "");
  return compact.slice(-4) || "????";
}

export function hexToBytes(raw) {
  const clean = String(raw || "").replace(/[^0-9a-f]/gi, "");
  if (!clean || clean.length % 2) return new Uint8Array();
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

export function decodeAdvertisement(raw) {
  if (!raw) return { name: "", appearance: null };
  try {
    const bytes = typeof raw === "string" && /^[0-9a-f]+$/i.test(raw.replace(/\s/g, ""))
      ? hexToBytes(raw)
      : Uint8Array.from(typeof raw === "string" ? atob(raw) : [], ch => ch.charCodeAt(0));
    let offset = 0;
    let name = "";
    let appearance = null;
    while (offset < bytes.length) {
      const length = bytes[offset];
      if (!length) break;
      const type = bytes[offset + 1];
      const data = bytes.slice(offset + 2, offset + 1 + length);
      if (type === 0x08 || type === 0x09) {
        name = new TextDecoder().decode(data).replace(/\0/g, "").trim();
      }
      if (type === 0x19 && data.length >= 2) {
        appearance = data[0] | (data[1] << 8);
      }
      offset += length + 1;
    }
    return { name, appearance };
  } catch {
    return { name: "", appearance: null };
  }
}

function appearanceType(appearance) {
  if (appearance == null) return "";
  if (appearance >= 64 && appearance < 128) return "phone";
  if (appearance >= 128 && appearance < 192) return "computer";
  if (appearance >= 192 && appearance < 256) return "watch";
  if (appearance >= 832 && appearance < 896) return "headset · can play audio";
  if (appearance >= 960 && appearance < 1024) return "sensor";
  if (appearance >= 3136 && appearance < 3200) return "pulse sensor";
  return "";
}

function uuidType(uuids) {
  const text = (uuids || []).join(" ").toLowerCase();
  if (/110a|110b|110e|111e|1108|1124/.test(text)) return "headset · can play audio";
  if (/1812/.test(text)) return "VR controller";
  if (/180d|181a/.test(text)) return "sensor";
  if (/1816|1818/.test(text)) return "fitness sensor";
  if (/printer|fff0/.test(text)) return "printer · can print";
  return "";
}

function manufacturerType(manufacturerData) {
  const ids = Object.keys(manufacturerData || {}).map(key => Number(key));
  if (ids.includes(0x004c)) return "Apple accessory";
  if (ids.includes(0x00e0)) return "Google accessory";
  if (ids.includes(0x0075)) return "Samsung accessory";
  return "";
}

export function deviceType(name, extras = {}) {
  const text = String(name || "").toLowerCase();
  if (/head|bud|airpod|audio|speaker|car|buds/.test(text)) return "headset · can play audio";
  if (/watch|band/.test(text)) return "watch";
  if (/quest|pico|vive|controller|game|vr/.test(text)) return "VR controller";
  if (/print|octo|bambu|prusa/.test(text)) return "printer · can print";
  if (/sensor|thermo|heart/.test(text)) return "sensor";
  return appearanceType(extras.appearance)
    || uuidType(extras.uuids)
    || manufacturerType(extras.manufacturerData)
    || "Bluetooth device";
}

export function resolvedName(result) {
  const advertised = decodeAdvertisement(result && result.rawAdvertisement);
  return String(
    (result && result.localName)
    || (result && result.device && result.device.name)
    || advertised.name
    || ""
  ).trim();
}

export function displayName(device) {
  if (device && device.name) return device.name;
  return "Unnamed device (…" + last4(device && device.id) + ")";
}
