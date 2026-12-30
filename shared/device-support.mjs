export function bluetoothSupport(env = globalThis) {
  const native = Boolean(env.Capacitor && env.Capacitor.isNativePlatform && env.Capacitor.isNativePlatform());
  const webBluetooth = Boolean(env.navigator && env.navigator.bluetooth);
  return {
    native,
    webBluetooth,
    canScan: native || webBluetooth,
    message: native
      ? "Android can scan nearby Bluetooth Low Energy devices after you grant Bluetooth permission."
      : webBluetooth
        ? "This browser supports Web Bluetooth. Scanning starts only after you press Scan."
        : "Bluetooth scanning is not supported here. Pair headsets in the system Bluetooth settings, then return to the app."
  };
}

export function vrCompatibility(env = globalThis) {
  const ua = String(env.navigator && env.navigator.userAgent || "");
  const xr = Boolean(env.navigator && env.navigator.xr);
  if (/PlayStation|PSVR|OculusBrowser\/.*Quest/i.test(ua) && /PlayStation|PSVR/i.test(ua)) {
    return {
      mode: "unsupported",
      headset: "Console VR headset",
      message: "This console VR headset has no web browser that can run WebXR, so AI World VR cannot start on that headset."
    };
  }
  if (/Quest|OculusBrowser/i.test(ua)) {
    return { mode: xr ? "webxr" : "stereo", headset: "Standalone VR headset", message: "This standalone headset browser can use WebXR when immersive VR is available." };
  }
  if (/Pico|PICO/i.test(ua)) {
    return { mode: xr ? "webxr" : "stereo", headset: "Pico", message: "Pico browser can use WebXR when immersive VR is available." };
  }
  if (/Vision|Apple Vision/i.test(ua)) {
    return { mode: xr ? "webxr" : "unsupported", headset: "Spatial headset", message: xr ? "This headset browser reports WebXR." : "This spatial headset needs a browser with WebXR for immersive VR." };
  }
  if (xr) {
    return { mode: "webxr", headset: "WebXR headset", message: "This browser reports WebXR. PC VR headsets need a SteamVR-compatible browser." };
  }
  return {
    mode: "stereo",
    headset: "Phone or desktop",
    message: "WebXR is not available here. AI World can still open a stereo phone-in-headset view on this screen."
  };
}

export function tileHeight(tile) {
  const tall = new Set(["hall", "apartment", "school", "clinic", "library", "tower", "highbay", "terminal", "station", "chapel", "bank"]);
  const mid = new Set(["cottage", "duplex", "ecohome", "courtyard", "workshop", "market", "restaurant", "greenhouse", "hangar", "mission"]);
  if (tall.has(tile)) return 2.4;
  if (mid.has(tile)) return 1.4;
  if (tile === "mountain" || tile === "foothill") return 1.8;
  if (tile === "trees" || tile === "orchard") return 1.1;
  return 0.15;
}

export function tileColor(tile) {
  if (["water", "creek", "falls"].includes(tile)) return 0x2b6f9c;
  if (["trees", "park", "garden", "orchard", "forest"].includes(tile)) return 0x2f7d4a;
  if (["road", "lane", "street", "avenue", "highway", "bridge"].includes(tile)) return 0x6b7280;
  if (["hall", "school", "clinic", "library", "chapel"].includes(tile)) return 0xd6b36a;
  if (tile === "empty") return 0x1d3b2a;
  return 0x8aa0b8;
}
