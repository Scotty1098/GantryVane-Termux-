import { useCallback, useEffect, useState } from 'react'

type Device = { id: string; name: string; deviceType: string; manufacturer: string; model: string; location: string; protocol: string; connectionState: string; safetyClass: string }
type WorkOrder = { id: string; kind: string; symptom: string; status: string; diagnosis: string; proposedCode: string; approvalState: string; createdAt: number }

const DEVICE_TYPES = [
  ['warehouse_robot', 'Warehouse robot / AMR / AGV'],
  ['industrial_robot', 'Industrial robot arm'],
  ['conveyor', 'Conveyor / sortation system'],
  ['plc', 'PLC / industrial controller'],
  ['cnc', 'CNC / manufacturing machine'],
  ['sensor', 'Sensor / camera / scanner'],
  ['tesla_vehicle', 'Tesla vehicle'],
  ['personal_ai_device', 'Personal AI device / phone'],
  ['other', 'Other machine or device'],
]
const PROTOCOLS = [['simulation','Simulation'],['manual','Manual inventory'],['vendor_api','Vendor API (not connected)'],['edge_gateway','Secure edge gateway (not connected)'],['opcua','OPC UA (not connected)'],['mqtt','MQTT (not connected)'],['ros2','ROS 2 (not connected)']]

export function DeviceOperationsCenter() {
  const [devices, setDevices] = useState<Device[]>([])
  const [selected, setSelected] = useState('')
  const [orders, setOrders] = useState<WorkOrder[]>([])
  const [name, setName] = useState('')
  const [deviceType, setDeviceType] = useState('warehouse_robot')
  const [manufacturer, setManufacturer] = useState('')
  const [model, setModel] = useState('')
  const [location, setLocation] = useState('')
  const [protocol, setProtocol] = useState('simulation')
  const [symptom, setSymptom] = useState('')
  const [generateCode, setGenerateCode] = useState(true)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('Connect a supported integration later, or create a simulated equipment profile to begin testing.')

  const token = () => localStorage.getItem('gv_session_token') || ''
  const headers = () => ({ 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() })
  const loadDevices = useCallback(async () => {
    if (!token()) { setNotice('Sign in to save private equipment profiles and diagnostic work orders.'); return }
    try {
      const response = await fetch('/api/devices', { headers: headers() })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Unable to load devices.')
      setDevices(data.devices || [])
      if (!selected && data.devices?.length) setSelected(data.devices[0].id)
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Unable to load devices.') }
  }, [selected])

  const loadOrders = useCallback(async (id: string) => {
    if (!id || !token()) { setOrders([]); return }
    try {
      const response = await fetch('/api/devices/' + encodeURIComponent(id) + '/work-orders', { headers: headers() })
      const data = await response.json()
      if (response.ok) setOrders(data.workOrders || [])
    } catch { /* keep the last visible report */ }
  }, [])

  useEffect(() => { void loadDevices() }, [loadDevices])
  useEffect(() => {
    if (!selected) { setOrders([]); return }
    void loadOrders(selected)
    const interval = window.setInterval(() => { void loadOrders(selected) }, 5000)
    return () => window.clearInterval(interval)
  }, [selected, loadOrders])

  const addDevice = async () => {
    if (!name.trim() || !token()) { setNotice('Enter a device name and sign in first.'); return }
    setBusy(true)
    try {
      const response = await fetch('/api/devices', { method: 'POST', headers: headers(), body: JSON.stringify({ name, deviceType, manufacturer, model, location, protocol }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Could not save equipment.')
      setDevices((current) => [data.device, ...current]); setSelected(data.device.id); setName(''); setNotice('Equipment profile saved privately. Connection is not active.')
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not save equipment.') }
    finally { setBusy(false) }
  }

  const diagnose = async () => {
    if (!selected || !symptom.trim()) { setNotice('Select equipment and describe the fault or symptom.'); return }
    setBusy(true)
    try {
      const response = await fetch('/api/devices/' + encodeURIComponent(selected) + '/diagnose', { method: 'POST', headers: headers(), body: JSON.stringify({ symptom, generateCode }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Could not start diagnostic.')
      setSymptom(''); setNotice('AI diagnostic queued. It will appear below when the report is ready.')
      await loadOrders(selected)
      window.setTimeout(() => { void loadOrders(selected) }, 2500)
      window.setTimeout(() => { void loadOrders(selected) }, 6500)
      window.setTimeout(() => { void loadOrders(selected) }, 12000)
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Diagnostic failed.') }
    finally { setBusy(false) }
  }

  return <section className="device-ops">
    <style>{\`
      .device-ops{max-width:1400px;margin:auto;padding:1rem;color:#e7f4ff}.device-ops *{box-sizing:border-box}.do-head{display:flex;justify-content:space-between;gap:1rem;flex-wrap:wrap}.do-eyebrow{letter-spacing:.18em;color:#70caff;font-size:.68rem;font-weight:800}.do-head h2{margin:.3rem 0}.do-head p,.do-muted{color:#a9bfd4;font-size:.84rem;line-height:1.5}.do-grid{display:grid;grid-template-columns:minmax(250px,.85fr) minmax(0,1.5fr);gap:1rem;margin-top:1rem}.do-card{background:linear-gradient(145deg,#0c2238,#06111e);border:1px solid #28516e;border-radius:13px;padding:1rem;min-width:0}.do-card h3{margin:.1rem 0 .8rem}.do-field{display:grid;gap:.3rem;margin:.6rem 0}.do-field label{font-size:.76rem;color:#a9c9e0}.do-field input,.do-field select,.do-field textarea{width:100%;background:#071625;color:#e9f6ff;border:1px solid #315b78;border-radius:7px;padding:.7rem}.do-field textarea{min-height:90px;resize:vertical}.do-btn{border:1px solid #3e91c5;background:#0c4165;color:white;border-radius:8px;padding:.7rem .9rem;font-weight:750;cursor:pointer}.do-btn:disabled{opacity:.5}.do-list{display:grid;gap:.45rem}.do-list button{background:#081b2c;border:1px solid #294d68;color:#d8edff;border-radius:8px;padding:.7rem;text-align:left;cursor:pointer}.do-list button.active{border-color:#67c8ff;background:#103653}.do-list small{display:block;color:#91aec5;margin-top:.2rem}.do-warning{margin-top:1rem;padding:.8rem;border:1px solid #9b7537;background:#2a210f;color:#ffe2a5;border-radius:9px;font-size:.78rem;line-height:1.5}.do-status{margin-top:1rem;background:#092a40;border-left:3px solid #53baf3;padding:.8rem;border-radius:6px;font-size:.82rem}.do-report{border-top:1px solid #29475d;padding:.9rem 0}.do-report pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:380px;overflow:auto;background:#030b13;padding:.8rem;border-radius:7px;font-size:.77rem;line-height:1.5}.do-code{border:1px solid #6b5a32;background:#211c10;padding:.7rem;border-radius:8px}.do-pill{font-size:.7rem;border:1px solid #315e7b;padding:.2rem .5rem;border-radius:99px;color:#b9e2ff}@media(max-width:780px){.do-grid{grid-template-columns:1fr}}
    \`}</style>
    <header className="do-head"><div><div className="do-eyebrow">GANTRY INDUSTRIAL INTELLIGENCE</div><h2>Robotics, Machines & Vehicle Operations</h2><p>One equipment workspace for warehouse robots, industrial machines, Tesla vehicles and Personal AI devices. Register equipment, describe faults, and have GANTRY prepare diagnostics and code proposals for review.</p></div><span className="do-pill">Read-only / simulation-first</span></header>
    <div className="do-grid">
      <aside className="do-card">
        <h3>Equipment registry</h3>
        <div className="do-list">{devices.length ? devices.map((device) => <button key={device.id} className={selected === device.id ? 'active' : ''} onClick={() => setSelected(device.id)}><strong>{device.name}</strong><small>{DEVICE_TYPES.find(([id]) => id === device.deviceType)?.[1] || device.deviceType} · {device.connectionState}</small></button>) : <p className="do-muted">No equipment profiles yet. Add a simulation to try the workflow.</p>}</div>
        <h3 style={{marginTop:'1.2rem'}}>Register equipment</h3>
        <div className="do-field"><label>Equipment name</label><input value={name} onChange={event=>setName(event.target.value)} placeholder="e.g. Warehouse AMR 01"/></div>
        <div className="do-field"><label>Equipment type</label><select value={deviceType} onChange={event=>setDeviceType(event.target.value)}>{DEVICE_TYPES.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></div>
        <div className="do-field"><label>Manufacturer</label><input value={manufacturer} onChange={event=>setManufacturer(event.target.value)} placeholder="Manufacturer"/></div>
        <div className="do-field"><label>Model</label><input value={model} onChange={event=>setModel(event.target.value)} placeholder="Model / revision"/></div>
        <div className="do-field"><label>Location</label><input value={location} onChange={event=>setLocation(event.target.value)} placeholder="Warehouse, lab, vehicle, etc."/></div>
        <div className="do-field"><label>Integration type</label><select value={protocol} onChange={event=>setProtocol(event.target.value)}>{PROTOCOLS.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></div>
        <button className="do-btn" disabled={busy} onClick={addDevice}>Save equipment profile</button>
      </aside>
      <main className="do-card">
        <h3>AI diagnostics & engineering</h3>
        <p className="do-muted">Select equipment and enter an observed symptom, alarm code, maintenance note, or fault description. GANTRY will separate facts from hypotheses and recommend evidence to collect.</p>
        <div className="do-field"><label>Reported symptom / alarm / fault evidence</label><textarea value={symptom} onChange={event=>setSymptom(event.target.value)} placeholder="Example: AMR reports intermittent wheel encoder fault. Occurs after a long shift. No raw telemetry attached."/></div>
        <label style={{display:'flex',gap:'.5rem',alignItems:'center',fontSize:'.82rem',margin:'.8rem 0'}}><input type="checkbox" checked={generateCode} onChange={event=>setGenerateCode(event.target.checked)}/> Ask AI to draft code/configuration changes when appropriate</label>
        <button className="do-btn" disabled={busy || !selected || !symptom.trim()} onClick={diagnose}>{busy ? 'Working…' : 'Run AI diagnostic'}</button>
        <div className="do-status" role="status">{notice}</div>
        <h3 style={{marginTop:'1.3rem'}}>Work orders & diagnostic reports</h3>
        {!orders.length && <p className="do-muted">No diagnostic work orders for this equipment yet.</p>}
        {orders.map((order)=><article className="do-report" key={order.id}><strong>{order.kind === 'diagnosis_and_code_proposal' ? 'Diagnosis + code proposal' : 'Diagnostic report'}</strong><span className="do-pill" style={{marginLeft:'.5rem'}}>{order.status}</span><p className="do-muted">{order.symptom}</p>{order.diagnosis && <pre>{order.diagnosis}</pre>}{order.proposedCode && <div className="do-code"><strong>Code draft · review only</strong><pre>{order.proposedCode}</pre></div>}{order.approvalState !== 'not_requested' && <p className="do-muted">Approval: {order.approvalState}</p>}</article>)}
      </main>
    </div>
    <div className="do-warning"><strong>Safety boundary:</strong> This build stores equipment profiles and generates AI diagnostic reports and code drafts from information users provide. It does not connect to or control physical equipment, move robots, drive Tesla vehicles, change PLC/CNC programs, or deploy code. Real integrations require vendor-approved APIs or a secured on-site edge gateway, device-specific permissions, signed commands, independent safety interlocks, test/simulation environments, audit trails, and explicit qualified human approval. Emergency stops and certified safety systems must remain independent of GANTRY.</div>
  </section>
}
