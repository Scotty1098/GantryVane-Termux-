import { useState } from 'react'
import { DeviceBridgePanel } from './DeviceBridgePanel'

type CheckResult = { label: string; detail: string }

export function DevicesHub() {
  const [results, setResults] = useState<CheckResult[]>([])
  const [preview, setPreview] = useState(false)

  const add = (label: string, detail: string) => {
    setResults((current) => [{ label, detail }, ...current].slice(0, 6))
  }

  const checkBluetooth = () => {
    const available = typeof navigator !== 'undefined' && 'bluetooth' in navigator
    add(
      'Web Bluetooth',
      available
        ? 'This browser exposes Web Bluetooth. A real pairing still needs your click, a compatible device, and permission. This demo does not scan the network by itself.'
        : 'Web Bluetooth is not available in this browser. Use the device maker’s app or system Bluetooth settings instead.',
    )
  }

  const requestBluetooth = async () => {
    const bluetooth = (navigator as Navigator & { bluetooth?: { requestDevice: (options: { acceptAllDevices: boolean }) => Promise<{ name?: string }> } }).bluetooth
    if (!bluetooth) {
      add('Bluetooth request', 'Web Bluetooth is unavailable here, so no device picker was opened.')
      return
    }
    try {
      const device = await bluetooth.requestDevice({ acceptAllDevices: true })
      add('Bluetooth request', `You selected ${device.name || 'an unnamed device'}. This prototype does not keep a live control session.`)
    } catch {
      add('Bluetooth request', 'The picker was cancelled or blocked. No device was connected.')
    }
  }

  const checkCameraApi = () => {
    const available = Boolean(navigator.mediaDevices?.getUserMedia)
    add(
      'Camera API',
      available
        ? 'This browser exposes camera access APIs. Permission is requested only if you start a preview.'
        : 'Camera APIs are not available in this browser.',
    )
  }

  const startPreview = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      add('Camera preview', 'Camera access is unavailable, so no preview started.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
      stream.getTracks().forEach((track) => track.stop())
      setPreview(true)
      add('Camera preview', 'Permission succeeded. The preview stream was stopped immediately. No video was uploaded.')
    } catch {
      setPreview(false)
      add('Camera preview', 'Camera permission was denied or no camera was found.')
    }
  }

  return (
    <div className="stack">
      <div className="banner warn">
        <strong>Local/Companion Ready (Demo Status).</strong> These cards are setup guides. GantryVane does not silently connect to cameras, TVs, computers, or other devices on your network.
      </div>
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/connections' }}>Open Cell Phones hub</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/security?section=cameras' }}>Open Security Cameras</button>
      </div>
      <div className="grid grid-2">
        <article className="card stack">
          <strong>Bluetooth / Wi-Fi cameras</strong>
          <p>Use the camera maker’s app to join the camera to your Wi-Fi, then confirm the live view in that app. Browser pages cannot discover arbitrary LAN cameras on their own.</p>
        </article>
        <article className="card stack">
          <strong>Computers</strong>
          <p>A companion desktop app or local agent would be required for file or screen sharing. This prototype only reports browser capabilities you choose to check.</p>
        </article>
        <article className="card stack">
          <strong>Laptops</strong>
          <p>Laptop setup is the same as other computers: keep the OS updated, use a firewall, and approve sharing only for software you installed yourself.</p>
        </article>
        <article className="card stack">
          <strong>Smart TVs</strong>
          <p>Casting or remote control needs the TV platform’s own protocol and your approval on the TV. This demo does not scan for or pair with TVs.</p>
        </article>
      </div>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>User-initiated capability checks</h2>
        <div className="row">
          <button className="ghost" onClick={checkBluetooth}>Check Web Bluetooth support</button>
          <button className="ghost" onClick={() => void requestBluetooth()}>Open Bluetooth picker</button>
          <button className="ghost" onClick={() => { window.location.href = '/#gantry' }}>Open GANTRY Bluetooth screen</button>
          <p className="muted">Headset audio is routed by the phone or computer after you pair the headset in system Bluetooth settings. Game controllers use the browser Gamepad API inside AI World VR. This page does not claim control of unknown devices.</p>
          <button className="ghost" onClick={checkCameraApi}>Check camera API</button>
          <button className="primary" onClick={() => void startPreview()}>Request camera permission</button>
        </div>
        {preview && <p className="muted">Last camera check succeeded and the stream was closed.</p>}
        {results.map((item) => (
          <div className="card" key={`${item.label}-${item.detail}`}>
            <strong>{item.label}</strong>
            <p>{item.detail}</p>
          </div>
        ))}
      </section>
      <DeviceBridgePanel />
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Security guidance</h2>
        <div className="card">Change default camera and TV passwords. Keep device firmware updated.</div>
        <div className="card">Put cameras on a separate network when you can, and turn off remote access you do not use.</div>
        <div className="card">Approve Bluetooth, camera, and screen-sharing prompts only when you started the action.</div>
      </section>
    </div>
  )
}
