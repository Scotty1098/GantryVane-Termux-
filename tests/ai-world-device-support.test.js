import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { detectAIWorldDeviceSupport } from '../shared/ai-world-device-support.mjs'

describe('AI World device support detection', () => {
  it('routes PlayStation VR to a dedicated platform client', () => {
    const support = detectAIWorldDeviceSupport({ navigator: { userAgent: 'Mozilla/5.0 PlayStation VR' } })
    assert.equal(support.family, 'playstation-vr')
    assert.equal(support.entryPath, 'playstation-native-client')
    assert.equal(support.immersiveBrowserEntry, false)
  })

  it('detects WebXR on a Quest browser without claiming runtime certification', () => {
    const support = detectAIWorldDeviceSupport({ navigator: { userAgent: 'OculusBrowser/30 Quest 3', xr: {} } })
    assert.equal(support.family, 'meta-quest')
    assert.equal(support.entryPath, 'webxr')
    assert.equal(support.status, 'webxr-api-detected')
    assert.match(support.message, /session availability will be checked/)
  })

  it('keeps PICO browser fallback distinct from immersive support', () => {
    const support = detectAIWorldDeviceSupport({ navigator: { userAgent: 'PICO Browser' } })
    assert.equal(support.family, 'pico')
    assert.equal(support.entryPath, 'browser-3d-fallback')
    assert.equal(support.immersiveBrowserEntry, false)
  })

  it('identifies the native visionOS path when WebXR is absent', () => {
    const support = detectAIWorldDeviceSupport({ navigator: { userAgent: 'Apple Vision Pro' } })
    assert.equal(support.family, 'apple-vision')
    assert.equal(support.entryPath, 'visionos-native-client')
  })

  it('identifies the OpenXR path for PC VR when WebXR is absent', () => {
    const support = detectAIWorldDeviceSupport({ navigator: { userAgent: 'Valve Index SteamVR' } })
    assert.equal(support.family, 'pc-vr')
    assert.equal(support.entryPath, 'openxr-native-client')
  })

  it('falls back to standard web access on an ordinary browser', () => {
    const support = detectAIWorldDeviceSupport({ navigator: { userAgent: 'Mozilla/5.0 Desktop' } })
    assert.equal(support.family, 'desktop-or-mobile')
    assert.equal(support.entryPath, 'standard-web')
  })
})
