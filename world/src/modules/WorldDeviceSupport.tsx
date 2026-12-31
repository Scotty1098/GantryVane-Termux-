import { useEffect, useRef, useState } from 'react'

type XRSessionLike = { end: () => Promise<void>; addEventListener: (name: string, fn: () => void) => void }
type XRSystemLike = { isSessionSupported: (mode: 'immersive-vr') => Promise<boolean>; requestSession: (mode: 'immersive-vr', options?: object) => Promise<XRSessionLike> }
type NavigatorWithXR = Navigator & { xr?: XRSystemLike }

export function WorldDeviceSupport() {
  const [controllers, setControllers] = useState<string[]>([])
  const [vrState, setVrState] = useState('Checking headset support…')
  const [vrReady, setVrReady] = useState(false)
  const [immersive, setImmersive] = useState(false)
  const sessionRef = useRef<XRSessionLike | null>(null)

  useEffect(() => {
    const refresh = () => {
      const pads = Array.from(navigator.getGamepads?.() ?? []).filter((pad): pad is Gamepad => Boolean(pad && pad.connected))
      setControllers(pads.map((pad) => pad.id || 'Bluetooth game controller'))
    }
    const connected = () => refresh()
    const disconnected = () => refresh()
    window.addEventListener('gamepadconnected', connected)
    window.addEventListener('gamepaddisconnected', disconnected)
    let frame = 0
    const poll = () => { refresh(); frame = requestAnimationFrame(poll) }
    frame = requestAnimationFrame(poll)

    const xr = (navigator as NavigatorWithXR).xr
    if (!xr) {
      setVrState('WebXR unavailable in this browser. Try a compatible headset browser.')
    } else {
      void xr.isSessionSupported('immersive-vr').then((supported) => {
        setVrReady(supported)
        setVrState(supported ? 'VR headset support detected' : 'No compatible immersive VR headset detected')
      }).catch(() => setVrState('Could not check VR headset support'))
    }

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('gamepadconnected', connected)
      window.removeEventListener('gamepaddisconnected', disconnected)
      void sessionRef.current?.end()
    }
  }, [])

  const enterVr = async () => {
    const xr = (navigator as NavigatorWithXR).xr
    if (!xr) return
    try {
      const session = await xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] })
      sessionRef.current = session
      setImmersive(true)
      setVrState('Immersive VR session active')
      session.addEventListener('end', () => {
        sessionRef.current = null
        setImmersive(false)
        setVrState('VR session ended')
      })
    } catch {
      setVrState('VR could not start. Check headset permissions and browser compatibility.')
    }
  }

  return (
    <section className="panel world-device-panel" aria-label="Controller and VR connections">
      <div className="row world-device-heading"><div><h3>Controllers & VR</h3><p className="muted">Connect a Bluetooth gamepad or compatible VR headset.</p></div><span className="world-device-live">DEVICE SUPPORT</span></div>
      <div className="world-device-grid">
        <div><strong>🎮 Game controllers</strong><p className="muted">{controllers.length ? controllers.join(' · ') : 'No controller detected. Pair your DualSense or another gamepad in device Bluetooth settings, then press a button.'}</p><span className="muted">Browser Gamepad API · {controllers.length} connected</span></div>
        <div><strong>🥽 VR headsets</strong><p className="muted">{vrState}</p><button className="primary" disabled={!vrReady || immersive} onClick={() => void enterVr()}>{immersive ? 'VR Connected' : 'Connect / Enter VR'}</button></div>
      </div>
      <p className="muted world-device-footnote">Supports compatible WebXR headsets and standard gamepads. PS VR2 may require its supported PC adapter/browser setup; headset support depends on the device and browser.</p>
    </section>
  )
}
