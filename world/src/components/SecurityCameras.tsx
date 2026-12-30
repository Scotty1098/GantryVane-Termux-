import { useEffect, useRef, useState } from 'react'
import { recordEvent } from '../lib/aiLog'
import {
  CAMERA_NOTE,
  CAMERA_PROTOCOLS,
  DEMO_CAMERAS,
  HARDENING_ITEMS,
  cameraPlanProblem,
  type CameraPlan,
  type CameraProtocol,
} from '../lib/cameras'
import { loadJson, saveJson, uid } from '../lib/storage'

type CamStatus = 'Off' | 'Active Locally' | 'Unavailable / Denied'

const PLAN_KEY = 'fl-camera-plans'
const HARDEN_KEY = 'fl-camera-hardening'

export function SecurityCameras() {
  const [status, setStatus] = useState<CamStatus>('Off')
  const [devices, setDevices] = useState<{ id: string; label: string }[]>([])
  const [deviceId, setDeviceId] = useState('')
  const [mirror, setMirror] = useState(true)
  const [mask, setMask] = useState(false)
  const [motion, setMotion] = useState<string[]>([])
  const [plans, setPlans] = useState<CameraPlan[]>(() => loadJson(PLAN_KEY, []))
  const [draft, setDraft] = useState({ label: '', zone: '', protocol: 'Local Webcam' as CameraProtocol, note: '' })
  const [editing, setEditing] = useState('')
  const [checks, setChecks] = useState<Record<string, boolean>>(() => loadJson(HARDEN_KEY, {}))
  const [message, setMessage] = useState('')
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const canvasRefs = useRef<Record<string, HTMLCanvasElement | null>>({})

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setStatus('Off')
  }

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
  }, [])

  useEffect(() => {
    let frame = 0
    const draw = (now: number) => {
      for (const camera of DEMO_CAMERAS) {
        const canvas = canvasRefs.current[camera.id]
        const ctx = canvas?.getContext('2d')
        if (!canvas || !ctx) continue
        ctx.fillStyle = '#101820'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        if (mask) {
          ctx.fillStyle = '#334155'
          ctx.fillRect(0, 0, canvas.width, canvas.height)
          ctx.fillStyle = '#d7e6ff'
          ctx.fillText('Privacy mask', 12, 24)
        } else {
          const x = 20 + ((now / 30) % (canvas.width - 50))
          ctx.fillStyle = '#3dd6c6'
          ctx.fillRect(x, 48, 28, 18)
          ctx.fillStyle = '#d7e6ff'
          ctx.fillText('Demo / Sample', 12, 24)
        }
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [mask])

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('Unavailable / Denied')
      setMessage('This browser does not expose a local camera API.')
      return
    }
    stopCamera()
    try {
      const pending = navigator.mediaDevices.getUserMedia({
        audio: false,
        video: deviceId ? { deviceId: { exact: deviceId } } : true,
      })
      const stream = await Promise.race([
        pending,
        new Promise<MediaStream>((_, reject) => {
          window.setTimeout(() => reject(new Error('camera-timeout')), 8000)
        }),
      ]).catch((error: unknown) => {
        void pending.then((late) => late.getTracks().forEach((track) => track.stop())).catch(() => undefined)
        throw error
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play().catch(() => undefined)
      }
      const listed = await navigator.mediaDevices.enumerateDevices()
      setDevices(listed.filter((item) => item.kind === 'videoinput').map((item, index) => ({ id: item.deviceId, label: item.label || `Camera ${index + 1}` })))
      setStatus('Active Locally')
      setMessage('Local preview is active in this browser only. Nothing is uploaded or recorded to a cloud.')
    } catch {
      stopCamera()
      setStatus('Unavailable / Denied')
      setMessage('Camera permission was denied or no camera was found.')
    }
  }

  const snapshot = () => {
    const video = videoRef.current
    if (!video || status !== 'Active Locally') {
      setMessage('Start the local camera before taking a snapshot.')
      return
    }
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth || 640
    canvas.height = video.videoHeight || 360
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    if (mirror) {
      ctx.translate(canvas.width, 0)
      ctx.scale(-1, 1)
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    canvas.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'gantryvane-local-snapshot.png'
      link.click()
      URL.revokeObjectURL(url)
    }, 'image/png')
  }

  const persistPlans = (next: CameraPlan[]) => {
    setPlans(next)
    saveJson(PLAN_KEY, next)
  }

  return (
    <section className="panel stack" id="security-cameras">
      <h2 style={{ margin: 0 }}>Security Cameras</h2>
      <div className="banner warn"><strong>{CAMERA_NOTE}</strong></div>
      <p className="muted">Authorized personal devices only. No camera scanning, default-password lists, or remote login forms.</p>
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/devices' }}>Open Device Hub</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/security?section=triage' }}>Open Incident, Scam & Anomaly Triage</button>
      </div>

      <h3 style={{ margin: 0 }}>Opt-In Local Camera Preview</h3>
      <p>The webcam stays off until you start it. The feed stays strictly local in this browser. There is no upload and no cloud recording.</p>
      <div className="row">
        <button className="primary" onClick={() => void startCamera()}>Start Camera</button>
        <button className="ghost" onClick={stopCamera}>Stop Camera</button>
        <label className="row"><input type="checkbox" checked={mirror} onChange={(event) => setMirror(event.target.checked)} /> Mirror</label>
        <button className="ghost" onClick={snapshot}>Snapshot PNG</button>
        {devices.length > 0 && (
          <select value={deviceId} onChange={(event) => setDeviceId(event.target.value)}>
            <option value="">Default camera</option>
            {devices.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        )}
      </div>
      <p>Status: {status}{status === 'Active Locally' ? ' · Live local indicator' : ''}</p>
      <video ref={videoRef} className="world-canvas" muted playsInline style={{ transform: mirror ? 'scaleX(-1)' : undefined, display: status === 'Active Locally' ? 'block' : 'none' }} />

      <h3 style={{ margin: 0 }}>Simulated Camera Monitor Grid</h3>
      <p className="muted">Demo / Sample tiles only. No real footage or addresses.</p>
      <label className="row"><input type="checkbox" checked={mask} onChange={(event) => setMask(event.target.checked)} /> Privacy mask</label>
      <div className="grid grid-2">
        {DEMO_CAMERAS.map((camera) => (
          <article className="card stack" key={camera.id}>
            <strong>{camera.name}</strong>
            <span className="evidence-badge">{camera.status}</span>
            <canvas
              className="world-canvas"
              width={320}
              height={160}
              ref={(node) => { canvasRefs.current[camera.id] = node }}
            />
          </article>
        ))}
      </div>
      <button className="ghost" onClick={() => {
        const entry = `${new Date().toLocaleTimeString()} · Demo motion on ${DEMO_CAMERAS[motion.length % DEMO_CAMERAS.length].name}`
        setMotion((current) => [entry, ...current].slice(0, 12))
        recordEvent('Notes', 'Security Cameras', 'Logged a simulated demo motion event.')
      }}>Log simulated motion event</button>
      {motion.map((item) => <div className="card" key={item}>{item}</div>)}
      <button className="ghost" onClick={() => { window.location.hash = '#/notes' }}>Open AI Log & Notes</button>

      <h3 style={{ margin: 0 }}>Safe Camera Connection Planner</h3>
      <p className="muted">Metadata only. Do not paste passwords, tokens, or RTSP URLs that contain credentials.</p>
      <div className="row">
        <input value={draft.label} onChange={(event) => setDraft({ ...draft, label: event.target.value })} placeholder="Camera label" />
        <input value={draft.zone} onChange={(event) => setDraft({ ...draft, zone: event.target.value })} placeholder="Zone or room" />
        <select value={draft.protocol} onChange={(event) => setDraft({ ...draft, protocol: event.target.value as CameraProtocol })}>
          {CAMERA_PROTOCOLS.map((item) => <option key={item}>{item}</option>)}
        </select>
      </div>
      <input value={draft.note} onChange={(event) => setDraft({ ...draft, note: event.target.value })} placeholder="Status note" />
      <button className="ghost" onClick={() => {
        const problem = cameraPlanProblem(draft)
        if (problem) { setMessage(problem); return }
        const nextPlan = { id: editing || uid('cam'), label: draft.label.trim(), zone: draft.zone.trim(), protocol: draft.protocol, note: draft.note.trim() }
        persistPlans(editing ? plans.map((item) => item.id === editing ? nextPlan : item) : [nextPlan, ...plans].slice(0, 20))
        setDraft({ label: '', zone: '', protocol: 'Local Webcam', note: '' })
        setEditing('')
        setMessage('Saved camera plan metadata locally.')
      }}>{editing ? 'Save camera plan' : 'Add camera plan'}</button>
      {plans.map((plan) => (
        <article className="card row" key={plan.id}>
          <span>{plan.label} · {plan.zone} · {plan.protocol} · {plan.note || 'No status note'}</span>
          <button className="ghost" onClick={() => { setEditing(plan.id); setDraft(plan) }}>Edit</button>
          <button className="ghost" onClick={() => persistPlans(plans.filter((item) => item.id !== plan.id))}>Remove</button>
        </article>
      ))}

      <h3 style={{ margin: 0 }}>Defensive Camera Hardening</h3>
      {HARDENING_ITEMS.map((item) => (
        <label className="check-row" key={item}>
          <input type="checkbox" checked={Boolean(checks[item])} onChange={() => {
            const next = { ...checks, [item]: !checks[item] }
            setChecks(next)
            saveJson(HARDEN_KEY, next)
          }} />
          {item}
        </label>
      ))}
      <div className="card stack">
        <strong>Future connection blueprint</strong>
        <p>A later connector would keep camera credentials on a local gateway or authenticated backend. The browser would receive only an HTTPS WebRTC or HLS relay after sign-in. Raw RTSP, ONVIF, and cloud-vendor logins would stay off this static page. No vendor logos or affiliations are claimed.</p>
      </div>
      {message && <p className="muted">{message}</p>}
    </section>
  )
}
