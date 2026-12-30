import { useEffect, useRef, useState } from 'react'
import { recordEvent, saveNote } from '../lib/aiLog'
import {
  DIMENSIONS_HONESTY,
  DIMENSIONS_NOTE,
  HYPERCUBE_TABLE,
  THEORY_CARDS,
  clamp,
  hypercubeEdges,
  projectHypercube,
  scenarioSummary,
  sliceRadius,
  type DimMode,
  type RotationAngles,
  type SliceShape,
} from '../lib/dimensionsLab'
import { learnedProblem, loadLearned, parseKeywords, upsertLearned } from '../lib/learning'
import { loadVoicePrefs, speakAloud, stopSpeech } from '../lib/voice'

const SHAPES: { id: number; label: string }[] = [
  { id: 0, label: '0D Point' },
  { id: 1, label: '1D Line' },
  { id: 2, label: '2D Square' },
  { id: 3, label: '3D Cube' },
  { id: 4, label: '4D Tesseract' },
  { id: 5, label: '5D Penteract' },
]

const PLANES: { key: keyof RotationAngles; label: string }[] = [
  { key: 'xw', label: 'XW' },
  { key: 'yw', label: 'YW' },
  { key: 'zw', label: 'ZW' },
  { key: 'xy', label: 'XY' },
  { key: 'xz', label: 'XZ' },
  { key: 'yz', label: 'YZ' },
]

function note(title: string, body: string): string {
  const saved = saveNote({ title: title.slice(0, 80), body: body.slice(0, 2000), category: 'Learning', author: 'User', pinned: false, sourceRef: 'dimensions' })
  return typeof saved === 'string' ? saved : 'Saved to AI Notes.'
}

function teach(question: string, answer: string): string {
  const draft = { title: question.slice(0, 120), keywords: parseKeywords(question), answer, category: 'General' as const, source: 'Dimensions Lab', enabled: true }
  const problem = learnedProblem(draft)
  if (problem) return problem
  const existing = loadLearned().find((entry) => entry.title === draft.title)
  upsertLearned(existing ? { ...draft, id: existing.id } : draft)
  recordEvent('Learning', 'Dimensions Lab', `Saved local Q&A: ${draft.title}`)
  return `Saved “${draft.title}” to local Chat memory.`
}

export function DimensionsHub() {
  const [mode, setMode] = useState<DimMode>('geometry')
  const [dimension, setDimension] = useState(4)
  const [angles, setAngles] = useState<RotationAngles>({ xw: 28, yw: 18, zw: 12, xy: 20, xz: 16, yz: 10 })
  const [perspective, setPerspective] = useState(true)
  const [sliceShape, setSliceShape] = useState<SliceShape>('hypersphere')
  const [sliceAt, setSliceAt] = useState(0)
  const [zoom, setZoom] = useState(20)
  const [portalOpen, setPortalOpen] = useState(false)
  const [aperture, setAperture] = useState(54)
  const [hue, setHue] = useState(190)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [status, setStatus] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const playRef = useRef(false)
  const speedRef = useRef(1)
  const phaseRef = useRef(0)
  const drawRef = useRef({ mode, dimension, angles, perspective, sliceShape, sliceAt, zoom, portalOpen, aperture, hue, playing })
  const badge = mode === 'geometry' ? 'Established Math / Physics' : mode === 'compact' ? 'Theoretical / Unproven' : 'Fictional / Sci-Fi'
  const summary = scenarioSummary(mode, dimension, sliceShape, zoom, aperture)
  const stability = portalOpen ? clamp(100 - Math.abs(aperture - 54) * 0.8, 20, 100) : 0

  useEffect(() => {
    playRef.current = playing
    speedRef.current = speed
    drawRef.current = { mode, dimension, angles, perspective, sliceShape, sliceAt, zoom, portalOpen, aperture, hue, playing }
  }, [playing, speed, mode, dimension, angles, perspective, sliceShape, sliceAt, zoom, portalOpen, aperture, hue])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      if (playRef.current) {
        phaseRef.current += dt * speedRef.current
        if (drawRef.current.mode === 'geometry') {
          setAngles((current) => ({
            ...current,
            xw: ((current.xw + dt * 28 * speedRef.current + 180) % 360) - 180,
            yw: ((current.yw + dt * 18 * speedRef.current + 180) % 360) - 180,
          }))
        }
      }
      const ctx = canvas.getContext('2d')
      if (ctx) drawDimensions(ctx, canvas, drawRef.current, phaseRef.current)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <div className="stack">
      <div className="banner warn"><strong>{DIMENSIONS_NOTE}</strong></div>
      <div className="banner danger"><strong>{DIMENSIONS_HONESTY}</strong></div>
      <p className="muted">Free for Everyone — Open Independent Prototype. No official logos. Established math is labeled separately from unproven extra-dimension theories and fictional portals.</p>
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/time-travel' }}>Open Time Travel Lab</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/measurements?section=universes' }}>Open Other Universes</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/cosmic-origins' }}>Open Cosmic Origins</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/math' }}>Open Mathematics</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/knowledge' }}>Open Knowledge Hub</button>
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Dimensions Visualizer</h2>
        <div className="row">
          <button className={`chip ${mode === 'geometry' ? 'active' : ''}`} onClick={() => setMode('geometry')}>Higher-Dimensional Geometry</button>
          <button className={`chip ${mode === 'compact' ? 'active' : ''}`} onClick={() => setMode('compact')}>Compactified Extra Dimensions</button>
          <button className={`chip ${mode === 'portal' ? 'active' : ''}`} onClick={() => setMode('portal')}>Portal Concept</button>
        </div>
        <span className="evidence-badge">{badge}</span>
        {mode === 'portal' && <span className="evidence-badge">Fictional / Sci-Fi — Not Real Physics</span>}
        {mode === 'compact' && <span className="evidence-badge">Conceptual illustration — not proof</span>}
        <canvas ref={canvasRef} className="world-canvas" width={640} height={360} aria-label="Dimensions visualizer" />
        <div className="row">
          <button className="primary" onClick={() => setPlaying((value) => !value)}>{playing ? 'Pause' : 'Play'}</button>
          {[0.5, 1, 2, 4].map((item) => (
            <button key={item} className={`chip ${speed === item ? 'active' : ''}`} onClick={() => setSpeed(item)}>{item}×</button>
          ))}
        </div>

        {mode === 'geometry' && (
          <>
            <div className="row">
              {SHAPES.map((item) => (
                <button key={item.id} className={`chip ${dimension === item.id ? 'active' : ''}`} onClick={() => setDimension(item.id)}>{item.label}</button>
              ))}
            </div>
            {PLANES.map((plane) => (
              <label className="field" key={plane.key}>{plane.label} rotation {Math.round(angles[plane.key])}°
                <input type="range" min={-180} max={180} value={Math.round(angles[plane.key])} onChange={(event) => setAngles((current) => ({ ...current, [plane.key]: clamp(Number(event.target.value), -180, 180) }))} />
              </label>
            ))}
            <button className={`chip ${perspective ? 'active' : ''}`} onClick={() => setPerspective((value) => !value)}>{perspective ? 'Perspective on' : 'Perspective off'}</button>
            <h3 style={{ margin: 0 }}>Cross-Section Slicer</h3>
            <div className="row">
              <button className={`chip ${sliceShape === 'sphere' ? 'active' : ''}`} onClick={() => setSliceShape('sphere')}>3D Sphere</button>
              <button className={`chip ${sliceShape === 'hypersphere' ? 'active' : ''}`} onClick={() => setSliceShape('hypersphere')}>4D Hypersphere</button>
              <button className={`chip ${sliceShape === 'cube' ? 'active' : ''}`} onClick={() => setSliceShape('cube')}>Cube</button>
            </div>
            <label className="field">Slice position {sliceAt.toFixed(2)} · visible radius {sliceRadius(sliceShape, sliceAt).toFixed(2)}
              <input type="range" min={-120} max={120} value={Math.round(sliceAt * 100)} onChange={(event) => setSliceAt(clamp(Number(event.target.value) / 100, -1.2, 1.2))} />
            </label>
            <p className="muted">A Flatland-style slice shows only the part of a higher shape that meets a lower-dimensional plane. The circle or square grows, then shrinks, as the object passes through.</p>
          </>
        )}

        {mode === 'compact' && (
          <>
            <label className="field">Zoom from spacetime grid to curled loops {Math.round(zoom)}
              <input type="range" min={0} max={100} value={zoom} onChange={(event) => setZoom(clamp(Number(event.target.value), 0, 100))} />
            </label>
            <p>This mesh is an artistic Kaluza–Klein / Calabi–Yau–inspired illustration. It is not a particle-physics result and not evidence that extra dimensions exist.</p>
          </>
        )}

        {mode === 'portal' && (
          <>
            <div className="row">
              <button className="primary" onClick={() => setPortalOpen((value) => !value)}>{portalOpen ? 'Close aperture' : 'Open aperture'}</button>
            </div>
            <label className="field">Aperture radius {Math.round(aperture)}
              <input type="range" min={8} max={120} value={aperture} onChange={(event) => setAperture(clamp(Number(event.target.value), 8, 120))} />
            </label>
            <label className="field">Harmonic ring hue {Math.round(hue)}
              <input type="range" min={0} max={360} value={hue} onChange={(event) => setHue(clamp(Number(event.target.value), 0, 360))} />
            </label>
            <p>Visual stability indicator: {portalOpen ? `${Math.round(stability)} / 100` : 'closed'}. This meter is a story prop.</p>
            <article className="card">
              <strong>Reality check</strong>
              <p>No known real-world physics or technology opens a portal to another dimension. The aperture on this canvas is a fictional animation.</p>
            </article>
          </>
        )}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Exact Hypercube Geometry Table</h2>
        <span className="evidence-badge">Established Math / Physics</span>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>n</th><th>Shape</th><th>Vertices 2ⁿ</th><th>Edges n·2ⁿ⁻¹</th><th>Faces</th><th>3-cells</th></tr>
            </thead>
            <tbody>
              {HYPERCUBE_TABLE.map((row) => (
                <tr key={row.n}>
                  <td>{row.n}</td>
                  <td>{row.name}</td>
                  <td>{row.vertices}</td>
                  <td>{row.edges}</td>
                  <td>{row.faces}</td>
                  <td>{row.cells}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted">Counts follow the n-cube formulas: vertices 2ⁿ, edges n·2ⁿ⁻¹, k-faces C(n,k)·2ⁿ⁻ᵏ. Faces are 2-faces and 3-cells are cubic cells.</p>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Theory & Concept Comparison</h2>
        {THEORY_CARDS.map((card) => (
          <article className="card stack" key={card.id}>
            <strong>{card.title}</strong>
            <span className="evidence-badge">{card.badge}</span>
            <p style={{ margin: 0 }}><strong>What It Says.</strong> {card.says}</p>
            <p style={{ margin: 0 }}><strong>Current Evidence.</strong> {card.evidence}</p>
          </article>
        ))}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Scenario Tools</h2>
        <p>{summary}</p>
        <div className="row">
          <button className="ghost" onClick={() => speakAloud(summary, loadVoicePrefs())}>Read Aloud</button>
          <button className="ghost" onClick={() => stopSpeech()}>Stop</button>
          <button className="ghost" onClick={() => {
            setStatus(note('Dimensions Lab scenario', summary))
            recordEvent('Learning', 'Dimensions Lab', 'Saved a dimensions scenario.')
          }}>Save Scenario to AI Notes</button>
          <button className="ghost" onClick={() => setStatus(teach('Dimensions Lab scenario', summary))}>Add Q&A to Teach GantryVane</button>
        </div>
      </section>
      {status && <p className="muted">{status}</p>}
    </div>
  )
}

function drawDimensions(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  state: {
    mode: DimMode
    dimension: number
    angles: RotationAngles
    perspective: boolean
    sliceShape: SliceShape
    sliceAt: number
    zoom: number
    portalOpen: boolean
    aperture: number
    hue: number
    playing: boolean
  },
  phase: number,
) {
  ctx.fillStyle = '#071018'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  if (state.mode === 'geometry') drawGeometry(ctx, canvas, state)
  else if (state.mode === 'compact') drawCompact(ctx, canvas, state.zoom, phase)
  else drawPortal(ctx, canvas, state, phase)
}

function drawGeometry(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  state: { dimension: number; angles: RotationAngles; perspective: boolean; sliceShape: SliceShape; sliceAt: number },
) {
  const projected = projectHypercube(state.dimension, state.angles, state.perspective)
  const edges = hypercubeEdges(state.dimension)
  const cx = 230
  const cy = 175
  const scale = 62
  ctx.strokeStyle = '#67e8f9'
  ctx.fillStyle = '#f0b429'
  if (projected.length === 1) {
    ctx.beginPath()
    ctx.arc(cx, cy, 5, 0, Math.PI * 2)
    ctx.fill()
  }
  for (const [a, b] of edges) {
    const pa = projected[a]
    const pb = projected[b]
    if (!pa || !pb) continue
    ctx.beginPath()
    ctx.moveTo(cx + pa.x * scale, cy + pa.y * scale)
    ctx.lineTo(cx + pb.x * scale, cy + pb.y * scale)
    ctx.stroke()
  }
  for (const point of projected) {
    ctx.beginPath()
    ctx.arc(cx + point.x * scale, cy + point.y * scale, 3, 0, Math.PI * 2)
    ctx.fill()
  }
  const radius = sliceRadius(state.sliceShape, state.sliceAt) * 54
  ctx.strokeStyle = '#f0b429'
  ctx.beginPath()
  if (state.sliceShape === 'cube' && radius > 0) ctx.rect(470, 150, 70, 70)
  else ctx.arc(500, 185, Math.max(0, radius), 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = '#d7e6ff'
  ctx.font = '12px sans-serif'
  ctx.fillText('Projection', 16, 24)
  ctx.fillText('Cross-section', 450, 24)
  ctx.fillText(state.perspective ? 'Perspective projection' : 'Parallel projection', 16, canvas.height - 16)
}

function drawCompact(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, zoom: number, phase: number) {
  const t = clamp(zoom, 0, 100) / 100
  ctx.strokeStyle = `rgba(125,211,252,${0.42 - t * 0.28})`
  const gap = 42 - t * 22
  for (let x = 20; x < canvas.width; x += gap) {
    ctx.beginPath()
    ctx.moveTo(x, 30)
    ctx.lineTo(x, canvas.height - 20)
    ctx.stroke()
  }
  for (let y = 30; y < canvas.height; y += gap) {
    ctx.beginPath()
    ctx.moveTo(20, y)
    ctx.lineTo(canvas.width - 20, y)
    ctx.stroke()
  }
  if (t > 0.12) {
    const cx = canvas.width / 2
    const cy = canvas.height / 2 + 8
    const scale = 28 + t * 78
    ctx.strokeStyle = '#f0b429'
    for (let ring = 0; ring < 7; ring += 1) {
      ctx.beginPath()
      for (let step = 0; step <= 72; step += 1) {
        const u = (step / 72) * Math.PI * 2
        const v = ring * 0.7 + phase * 0.4
        const x = cx + Math.cos(u) * scale * (0.55 + 0.28 * Math.cos(3 * v))
        const y = cy + Math.sin(u) * scale * 0.42 + Math.sin(3 * u + v) * scale * 0.16 * t
        if (step === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
    ctx.strokeStyle = 'rgba(103,232,249,0.7)'
    for (let spoke = 0; spoke < 8; spoke += 1) {
      const a = spoke * (Math.PI / 4) + phase * 0.15
      ctx.beginPath()
      ctx.ellipse(cx + Math.cos(a) * scale * 0.35, cy + Math.sin(a) * scale * 0.18, 10 + t * 16, 5 + t * 8, a, 0, Math.PI * 2)
      ctx.stroke()
    }
  }
  ctx.fillStyle = '#d7e6ff'
  ctx.font = '12px sans-serif'
  ctx.fillText(t < 0.35 ? 'Macroscopic spacetime grid' : 'Illustrative curled compact loops — conceptual, not proof', 16, 22)
}

function drawPortal(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  state: { portalOpen: boolean; aperture: number; hue: number; playing: boolean },
  phase: number,
) {
  const cx = canvas.width / 2
  const cy = canvas.height / 2
  const radius = state.portalOpen ? clamp(state.aperture, 8, 120) : 10
  const shimmer = state.playing ? Math.sin(phase * 3) * 0.12 : 0
  for (let i = 4; i >= 1; i -= 1) {
    ctx.strokeStyle = `hsl(${state.hue} 80% ${40 + i * 8}%)`
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.ellipse(cx, cy, radius + i * 8, (radius + i * 8) * 0.72, shimmer, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.lineWidth = 1
  ctx.fillStyle = state.portalOpen ? `hsl(${state.hue} 70% 18%)` : '#0b1220'
  ctx.beginPath()
  ctx.ellipse(cx, cy, radius, radius * 0.72, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#d7e6ff'
  ctx.font = '12px sans-serif'
  ctx.fillText('Fictional aperture · not a real gate', 16, 22)
}
