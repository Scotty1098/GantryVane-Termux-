import { useEffect, useRef, useState } from 'react'
import { recordEvent, saveNote } from '../lib/aiLog'
import {
  BRIEFING_CARDS,
  DIPOLE_TILT_DEG,
  EARTH_RADIUS_KM,
  PATHS,
  PRIORITIES,
  RADIATION_NOTE,
  STORMS,
  ZONES,
  beltIntensity,
  clampLatitude,
  clampSpeed,
  craftZone,
  pathMetrics,
  recommendedPath,
  samplePath,
  type PathId,
  type PriorityId,
  type StormLevel,
} from '../lib/radiationBelts'
import { loadVoicePrefs, speakAloud, stopSpeech } from '../lib/voice'

function note(title: string, body: string): string {
  const saved = saveNote({ title: title.slice(0, 80), body: body.slice(0, 2000), category: 'Space', author: 'User', pinned: false, sourceRef: 'space-gps' })
  return typeof saved === 'string' ? saved : 'Saved to AI Notes.'
}

function fmt(value: number, digits = 1): string {
  return Number.isFinite(value) ? value.toFixed(digits) : '—'
}

export function RadiationBeltPlanner() {
  const [pathId, setPathId] = useState<PathId>('polar')
  const [storm, setStorm] = useState<StormLevel>('calm')
  const [priority, setPriority] = useState<PriorityId>('exposure')
  const [latitude, setLatitude] = useState(72)
  const [speed, setSpeed] = useState(68)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const playRef = useRef(false)
  const progressRef = useRef(0)
  const drawRef = useRef({ pathId, storm, latitude, speed, priority })

  const metrics = pathMetrics(pathId, latitude, speed, storm)
  const advice = recommendedPath(priority, storm)
  const craft = craftZone(pathId, latitude, progress, storm)
  const rows = PATHS.map((path) => {
    const live = path.id === pathId
    return pathMetrics(path.id, live ? latitude : path.latitudeDeg, live ? speed : path.speed, storm)
  })

  useEffect(() => {
    playRef.current = playing
    progressRef.current = progress
    drawRef.current = { pathId, storm, latitude, speed, priority }
  }, [playing, progress, pathId, storm, latitude, speed, priority])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      if (playRef.current) {
        const next = Math.min(1, progressRef.current + dt * 0.12)
        progressRef.current = next
        setProgress(next)
        if (next >= 1) {
          playRef.current = false
          setPlaying(false)
        }
      }
      const ctx = canvas.getContext('2d')
      if (ctx) drawBelts(ctx, canvas, drawRef.current, progressRef.current)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  const choosePath = (next: PathId) => {
    const preset = PATHS.find((item) => item.id === next) ?? PATHS[0]
    setPathId(next)
    setLatitude(preset.latitudeDeg)
    setSpeed(preset.speed)
    setProgress(0)
    setPlaying(false)
  }

  const briefing = [
    RADIATION_NOTE,
    metrics.label,
    `Peak zone ${metrics.peakZone}. Transit ${metrics.transitLabel}. Relative belt exposure index ${metrics.exposureIndex} of 100.`,
    metrics.planeNote,
    metrics.timingNote,
    ...BRIEFING_CARDS.map((card) => `${card.title}. ${card.body}`),
  ].join(' ')

  return (
    <section className="panel stack" id="radiation-exit">
      <h2 style={{ margin: 0 }}>Earth Radiation-Belt Exit Path Planner (Van Allen Belts)</h2>
      <div className="banner warn"><strong>{RADIATION_NOTE}</strong></div>
      <p className="muted">Educational mission-design visualizer only. Not flight-certified guidance, dosimetry, or spacecraft commanding. No agency affiliation.</p>
      <div className="row">
        {PATHS.map((path) => (
          <button key={path.id} className={`chip ${pathId === path.id ? 'active' : ''}`} onClick={() => choosePath(path.id)}>{path.label}</button>
        ))}
      </div>
      <div className="row">
        {STORMS.map((item) => (
          <button key={item.id} className={`chip ${storm === item.id ? 'active' : ''}`} onClick={() => setStorm(item.id)}>{item.label}</button>
        ))}
      </div>
      <label className="field">Departure latitude {fmt(latitude, 0)}°
        <input type="range" min={0} max={85} value={latitude} onChange={(event) => setLatitude(clampLatitude(Number(event.target.value)))} />
      </label>
      <label className="field">Transit speed / thrust {fmt(speed, 0)}
        <input type="range" min={5} max={100} value={speed} onChange={(event) => setSpeed(clampSpeed(Number(event.target.value)))} />
      </label>
      <div className="row">
        {PRIORITIES.map((item) => (
          <button key={item.id} className={`chip ${priority === item.id ? 'active' : ''}`} onClick={() => setPriority(item.id)}>{item.label}</button>
        ))}
      </div>
      <div className="banner"><strong>{advice.badge}</strong><p style={{ margin: '6px 0 0' }}>{advice.detail}</p></div>
      <canvas ref={canvasRef} className="world-canvas" width={640} height={420} aria-label="Meridian cross-section of Earth radiation belts" />
      <div className="row">
        <button className="primary" onClick={() => setPlaying((value) => !value)}>{playing ? 'Pause' : 'Play'}</button>
        <button className="ghost" onClick={() => { setPlaying(false); setProgress(0) }}>Reset</button>
      </div>
      <div className="hud-grid">
        <div className="card">Peak Zone Crossed: {metrics.peakZone}</div>
        <div className="card">Transit Time: {metrics.transitLabel}</div>
        <div className="card">Relative Belt Exposure Index: {metrics.exposureIndex} / 100</div>
        <div className="card">Craft altitude {fmt(craft.altKm, 0)} km · {craft.zone}</div>
      </div>
      <p>{metrics.planeNote}</p>
      <p>{metrics.timingNote}</p>
      <p className="muted">Relative Belt Exposure Index is a 0–100 educational score. It is not mSv or rad.</p>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Path</th>
              <th>Peak zone</th>
              <th>Transit</th>
              <th>Exposure index</th>
              <th>Plane-change note</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.pathId}>
                <td>{row.label}{advice.pathId === row.pathId ? ' · recommended' : ''}</td>
                <td>{row.peakZone}</td>
                <td>{row.transitLabel}</td>
                <td>{row.exposureIndex}</td>
                <td>{row.pathId === 'polar' ? 'Higher inclination Δv trade-off' : row.pathId === 'spiral' ? 'Long dwell, shielding matters' : 'Lower plane-change demand'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="hud-grid">
        {ZONES.map((zone) => (
          <article className="card stack" key={zone.id}>
            <strong>{zone.label}</strong>
            <span>{zone.range}</span>
            <span className="muted">{zone.note}</span>
          </article>
        ))}
      </div>
      {BRIEFING_CARDS.map((card) => (
        <article className="card stack" key={card.id}>
          <strong>{card.title}</strong>
          <p style={{ margin: 0 }}>{card.body}</p>
        </article>
      ))}
      <div className="row">
        <button className="ghost" onClick={() => speakAloud(briefing, loadVoicePrefs())}>Read Aloud</button>
        <button className="ghost" onClick={() => stopSpeech()}>Stop</button>
        <button className="ghost" onClick={() => {
          const body = `${metrics.label}. Storm ${storm}. Latitude ${latitude}°. Speed ${speed}. Peak ${metrics.peakZone}. ${metrics.transitLabel}. Relative index ${metrics.exposureIndex}/100. ${metrics.planeNote} ${metrics.timingNote}`
          setStatus(note('Radiation-belt exit path', body))
          recordEvent('Space', 'Space GPS', 'Saved a radiation-belt exit path.')
        }}>Save Exit Path to AI Notes</button>
      </div>
      {status && <p className="muted">{status}</p>}
    </section>
  )
}

function drawBelts(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  state: { pathId: PathId; storm: StormLevel; latitude: number; speed: number; priority: PriorityId },
  progress: number,
) {
  const width = canvas.width
  const height = canvas.height
  const image = ctx.createImageData(width, height)
  const cx = width / 2
  const cy = height / 2 + 8
  const maxPx = 188
  const maxR = EARTH_RADIUS_KM + 82000
  const toKm = (px: number, py: number) => {
    const dx = px - cx
    const dy = cy - py
    const t = Math.hypot(dx, dy) / maxPx
    const radius = t * t * maxR
    if (!Number.isFinite(radius) || radius <= 0) return { xKm: 0, yKm: 0 }
    const scale = radius / Math.hypot(dx, dy || 1)
    return { xKm: dx * scale, yKm: dy * scale }
  }
  for (let py = 0; py < height; py += 1) {
    for (let px = 0; px < width; px += 1) {
      const point = toKm(px + 0.5, py + 0.5)
      const radius = Math.hypot(point.xKm, point.yKm)
      const index = (py * width + px) * 4
      if (radius < EARTH_RADIUS_KM) {
        image.data[index] = 18
        image.data[index + 1] = 52
        image.data[index + 2] = 92
        image.data[index + 3] = 255
        continue
      }
      const intensity = beltIntensity(point.xKm, point.yKm, state.storm)
      const glow = Math.min(1, intensity / 2.2)
      image.data[index] = Math.round(20 + glow * 220)
      image.data[index + 1] = Math.round(28 + glow * 90)
      image.data[index + 2] = Math.round(48 + (1 - glow) * 40)
      image.data[index + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)

  const project = (xKm: number, yKm: number) => {
    const radius = Math.hypot(xKm, yKm)
    const t = Math.sqrt(Math.max(0, radius) / maxR)
    const scale = radius > 0 ? (t * maxPx) / radius : 0
    return { x: cx + xKm * scale, y: cy - yKm * scale }
  }

  const tilt = (DIPOLE_TILT_DEG * Math.PI) / 180
  ctx.strokeStyle = '#f0b429'
  ctx.beginPath()
  ctx.moveTo(cx - Math.sin(tilt) * 150, cy + Math.cos(tilt) * 150)
  ctx.lineTo(cx + Math.sin(tilt) * 150, cy - Math.cos(tilt) * 150)
  ctx.stroke()

  const advice = recommendedPath(state.priority, state.storm)
  for (const path of PATHS) {
    const points = samplePath(path.id, path.id === state.pathId ? state.latitude : path.latitudeDeg, 90)
    ctx.strokeStyle = path.id === state.pathId ? '#ffffff' : advice.pathId === path.id ? '#3dd6c6' : 'rgba(215,230,255,0.35)'
    ctx.lineWidth = path.id === state.pathId ? 2.4 : 1.2
    ctx.beginPath()
    points.forEach((point, index) => {
      const pos = project(point.xKm, point.yKm)
      if (index === 0) ctx.moveTo(pos.x, pos.y)
      else ctx.lineTo(pos.x, pos.y)
    })
    ctx.stroke()
  }
  ctx.lineWidth = 1

  const chosen = samplePath(state.pathId, state.latitude, 90)
  const craftIndex = Math.round(Math.min(1, Math.max(0, progress)) * (chosen.length - 1))
  const craft = chosen[craftIndex] ?? chosen[0]
  const craftPos = project(craft.xKm, craft.yKm)
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.arc(craftPos.x, craftPos.y, 5, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#d7e6ff'
  ctx.font = '12px sans-serif'
  ctx.fillText('Meridian sketch. Radial spacing is compressed. Zone cards keep textbook kilometer ranges.', 12, 18)
  ctx.fillText('Inner belt · slot · outer belt. Dipole axis tilted about 11°.', 12, height - 14)
}
