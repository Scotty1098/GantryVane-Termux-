export function detectAIWorldDeviceSupport(env = globalThis) {
  const navigator = env.navigator || {}
  const userAgent = String(navigator.userAgent || '')
  const webxrApiAvailable = Boolean(navigator.xr)

  if (/PlayStation|PSVR/i.test(userAgent)) {
    return {
      family: 'playstation-vr',
      entryPath: 'playstation-native-client',
      webxrApiAvailable,
      immersiveBrowserEntry: false,
      status: 'platform-client-required',
      message: 'PlayStation VR requires a dedicated PlayStation client and platform approval. The headset browser is not a supported AI World entry path.'
    }
  }

  if (/Quest|OculusBrowser/i.test(userAgent)) {
    return {
      family: 'meta-quest',
      entryPath: webxrApiAvailable ? 'webxr' : 'browser-3d-fallback',
      webxrApiAvailable,
      immersiveBrowserEntry: webxrApiAvailable,
      status: webxrApiAvailable ? 'webxr-api-detected' : 'browser-fallback-only',
      message: webxrApiAvailable
        ? 'WebXR is detected. Immersive session availability will be checked when you enter VR.'
        : 'A 3D browser fallback may be available, but immersive VR has not been detected in this browser.'
    }
  }

  if (/Pico|PICO/i.test(userAgent)) {
    return {
      family: 'pico',
      entryPath: webxrApiAvailable ? 'webxr' : 'browser-3d-fallback',
      webxrApiAvailable,
      immersiveBrowserEntry: webxrApiAvailable,
      status: webxrApiAvailable ? 'webxr-api-detected' : 'browser-fallback-only',
      message: webxrApiAvailable
        ? 'WebXR is detected. Immersive session availability will be checked when you enter VR.'
        : 'A 3D browser fallback may be available, but immersive VR has not been detected in this browser.'
    }
  }

  if (/Vision|Apple Vision/i.test(userAgent)) {
    return {
      family: 'apple-vision',
      entryPath: webxrApiAvailable ? 'webxr' : 'visionos-native-client',
      webxrApiAvailable,
      immersiveBrowserEntry: webxrApiAvailable,
      status: webxrApiAvailable ? 'webxr-api-detected' : 'platform-client-required',
      message: webxrApiAvailable
        ? 'WebXR is detected. Immersive session availability will be checked when you enter VR.'
        : 'A dedicated visionOS client may be required. This browser has not reported WebXR support.'
    }
  }

  if (/Vive|SteamVR|Valve Index|OpenXR/i.test(userAgent)) {
    return {
      family: 'pc-vr',
      entryPath: webxrApiAvailable ? 'webxr' : 'openxr-native-client',
      webxrApiAvailable,
      immersiveBrowserEntry: webxrApiAvailable,
      status: webxrApiAvailable ? 'webxr-api-detected' : 'platform-client-required',
      message: webxrApiAvailable
        ? 'WebXR is detected. Confirm the PC VR browser is connected to a compatible runtime before entering.'
        : 'This PC VR setup needs a compatible WebXR browser or a dedicated OpenXR client.'
    }
  }

  return {
    family: 'desktop-or-mobile',
    entryPath: webxrApiAvailable ? 'webxr' : 'standard-web',
    webxrApiAvailable,
    immersiveBrowserEntry: webxrApiAvailable,
    status: webxrApiAvailable ? 'webxr-api-detected' : 'standard-web-only',
    message: webxrApiAvailable
      ? 'WebXR is detected. Immersive session availability will be checked when you enter VR.'
      : 'Standard desktop or mobile web access is available. No immersive WebXR API was detected.'
  }
}
