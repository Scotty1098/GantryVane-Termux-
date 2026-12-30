import { useEffect, useState } from 'react'
import { api } from '../lib/api'

type Device = { id: string; kind: string; name: string; host: string; enabled: boolean; hasSecret: boolean }

export function DeviceBridgePanel() {
  const [devices, setDevices] = useState<Device[]>([])
  const [status, setStatus] = useState('Founder device bridge. Devices start disabled.')
  const [kind, setKind] = useState('octoprint')
  const [name, setName] = useState('Workshop printer')
  const [host, setHost] = useState('192.168.1.40')
  const [secret, setSecret] = useState('')
  const [emergency, setEmergency] = useState(false)

  async function load() {
    const result = await api<{ devices: Device[]; emergencyStop: boolean }>('/api/device-bridge')
    if (!result.ok) {
      setStatus(result.error)
      return
    }
    setDevices(result.data.devices)
    setEmergency(result.data.emergencyStop)
    setStatus(result.data.emergencyStop ? 'Emergency Stop is active.' : 'Device bridge ready. Secrets stay on the server.')
  }

  useEffect(() => {
    void load()
  }, [])

  async function addDevice() {
    const result = await api('/api/device-bridge/devices', {
      method: 'POST',
      body: { kind, name, host, secret },
    })
    setSecret('')
    setStatus(result.ok ? 'Device saved disabled. Enable it before any action.' : result.error)
    await load()
  }

  async function toggle(device: Device) {
    const result = await api('/api/device-bridge/devices/' + device.id + '/enable', {
      method: 'POST',
      body: { enabled: !device.enabled },
    })
    setStatus(result.ok ? device.name + ' updated.' : result.error)
    await load()
  }

  async function previewStatus(device: Device) {
    const preview = await api<{ previewId: string; confirmToken: string; params: Record<string, unknown>; summary: string }>(
      '/api/device-bridge/devices/' + device.id + '/preview',
      { method: 'POST', body: { action: 'status', params: {} } },
    )
    if (!preview.ok) {
      setStatus(preview.error)
      return
    }
    const confirmed = window.confirm('Confirm ' + preview.data.summary + '?')
    if (!confirmed) {
      setStatus('Action cancelled before confirm.')
      return
    }
    const result = await api('/api/device-bridge/confirm', {
      method: 'POST',
      body: { previewId: preview.data.previewId, confirmToken: preview.data.confirmToken, params: preview.data.params },
    })
    setStatus(result.ok ? 'Status action finished.' : result.error)
  }

  async function stopAll() {
    const result = await api('/api/device-bridge/emergency-stop', { method: 'POST', body: {} })
    setStatus(result.ok ? 'Emergency Stop halted queued and in-flight actions.' : result.error)
    await load()
  }

  async function clearStop() {
    const result = await api('/api/device-bridge/emergency-stop/clear', { method: 'POST', body: {} })
    setStatus(result.ok ? 'Emergency Stop cleared. Devices stay disabled until you enable them.' : result.error)
    await load()
  }

  return (
    <section className="panel stack">
      <h2 style={{ margin: 0 }}>Founder device bridge</h2>
      <p className="muted">OctoPrint, Moonraker, Bambu LAN, Home Assistant, local HTTP/MQTT, Bluetooth, and phone hardware. Every action needs a preview and a single-use confirm. Weapons, vehicles, industrial PLCs, and employer equipment stay blocked.</p>
      <p className="muted">{status}</p>
      <div className="row">
        <select value={kind} onChange={(event) => setKind(event.target.value)}>
          {['octoprint', 'moonraker', 'bambu', 'homeassistant', 'http', 'mqtt', 'ble', 'phone'].map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Device name" />
        <input value={host} onChange={(event) => setHost(event.target.value)} placeholder="LAN host" />
        <input value={secret} onChange={(event) => setSecret(event.target.value)} placeholder="Server-only secret" type="password" />
        <button className="primary" onClick={() => void addDevice()}>Save disabled device</button>
        <button className="ghost" onClick={() => void stopAll()}>Emergency Stop</button>
        <button className="ghost" onClick={() => void clearStop()}>Clear Emergency Stop</button>
      </div>
      {emergency && <p>Emergency Stop is active. Clear it after the area is safe.</p>}
      {devices.map((device) => (
        <div className="card stack" key={device.id}>
          <strong>{device.name}</strong>
          <span className="muted">{device.kind} · {device.host || 'local'} · {device.enabled ? 'enabled' : 'disabled'} · secret {device.hasSecret ? 'stored on server' : 'none'}</span>
          <div className="row">
            <button className="ghost" onClick={() => void toggle(device)}>{device.enabled ? 'Disable' : 'Enable'}</button>
            <button className="ghost" onClick={() => void previewStatus(device)}>Preview status</button>
          </div>
        </div>
      ))}
    </section>
  )
}
