import { useEffect, useRef, useState } from 'react'
import { recordEvent, saveNote } from '../lib/aiLog'
import { learnedProblem, loadLearned, parseKeywords, upsertLearned } from '../lib/learning'
import {
  HYPOTHESES,
  LIFE_EPOCHS,
  LIFE_GUIDES,
  LIFE_NOTE,
  clamp,
  epochAt,
  epochProgress,
  formatLifeAge,
  type LifeEnergy,
  type LifePlace,
  type LifeView,
} from '../lib/originsOfLife'
import { loadVoicePrefs, speakAloud, stopSpeech } from '../lib/voice'

function note(title: string, body: string): string {
  const saved = saveNote({ title: title.slice(0, 80), body: body.slice(0, 2000), category: 'Learning', author: 'User', pinned: false, sourceRef: 'origins-of-life' })
  return typeof saved === 'string' ? saved : 'Saved to AI Notes.'
}

function teach(question: string, answer: string): string {
  const draft = { title: question.slice(0, 120), keywords: parseKeywords(question), answer, category: 'General' as const, source: 'Origins of Life', enabled: true }
  const problem = learnedProblem(draft)
  if (problem) return problem
  const existing = loadLearned().find((entry) => entry.title === draft.title)
  upsertLearned(existing ? { ...draft, id: existing.id } : draft)
  recordEvent('Learning', 'Origins of Life', `Saved local Q&A: ${draft.title}`)
  return `Saved “${draft.title}” to local Chat memory.`
}

export function OriginsOfLifeHub() {
  const [progress, setProgress] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [view, setView] = useState<LifeView>('scene')
  const [place, setPlace] = useState<LifePlace>('ocean')
  const [energy, setEnergy] = useState<LifeEnergy>('thermal')
  const [status, setStatus] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const progressRef = useRef(0)
  const playRef = useRef(false)
  const speedRef = useRef(1)
  const drawRef = useRef({ view, place, energy })
  const epoch = epochAt(progress)

  useEffect(() => {
    progressRef.current = progress
    playRef.current = playing
    speedRef.current = speed
    drawRef.current = { view, place, energy }
  }, [progress, playing, speed, view, place, energy])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let frame = 0
    let last = performance.now()
    let lastHud = last
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      if (playRef.current) {
        const next = Math.min(1, progressRef.current + dt * 0.035 * speedRef.current)
        progressRef.current = next
        if (now - lastHud > 80 || next >= 1) {
          lastHud = now
          setProgress(next)
        }
        if (next >= 1) {
          playRef.current = false
          setPlaying(false)
        }
      }
      const ctx = canvas.getContext('2d')
      if (ctx) drawLife(ctx, canvas, progressRef.current, drawRef.current, now)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  const inspect = (index: number) => {
    setPlaying(false)
    setProgress(epochProgress(index))
  }

  return (
    <div className="stack">
      <div className="banner warn"><strong>{LIFE_NOTE}</strong></div>
      <p className="muted">Free for Everyone — Open Independent Prototype. Mainstream scientific research overview only. No agency logos, no wet-lab procedures, and no claim to prove or disprove religious or philosophical beliefs. The path from non-living chemistry to the first cell has not been reproduced start to finish in a lab. Panspermia would move that question elsewhere.</p>
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/cosmic-origins' }}>Open Cosmic Origins</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/space' }}>Open Space Astrobiology</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/terraforming' }}>Open Terraforming Lab</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/world?section=fossils' }}>Open Dinosaur Fossil Sites</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/world?section=village' }}>Open Values & Traditions</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/world?section=village' }}>Open KJV Bible Study Reader</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/world?section=village' }}>Open World Architect & Mythic Lore</button>
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Origins Timeline Visualizer</h2>
        <canvas
          ref={canvasRef}
          className="world-canvas"
          width={640}
          height={360}
          aria-label="Origins of life timeline visualizer"
          onClick={(event) => {
            const canvas = canvasRef.current
            if (!canvas) return
            const rect = canvas.getBoundingClientRect()
            const x = ((event.clientX - rect.left) / rect.width) * canvas.width
            inspect(clamp(Math.floor((x / canvas.width) * LIFE_EPOCHS.length), 0, LIFE_EPOCHS.length - 1))
          }}
        />
        <div className="row">
          <button className="primary" onClick={() => setPlaying((value) => !value)}>{playing ? 'Pause' : 'Play'}</button>
          <button className="ghost" onClick={() => { setPlaying(false); setProgress(0) }}>Reset</button>
          {[0.5, 1, 2, 4].map((item) => (
            <button key={item} className={`chip ${speed === item ? 'active' : ''}`} onClick={() => setSpeed(item)}>{item}×</button>
          ))}
        </div>
        <label className="field">Logarithmic geologic time scrubber · {formatLifeAge(progress)}
          <input type="range" min={0} max={1000} value={Math.round(progress * 1000)} onChange={(event) => { setPlaying(false); setProgress(Number(event.target.value) / 1000) }} />
        </label>
        <div className="row">
          {LIFE_EPOCHS.map((item, index) => (
            <button key={item.id} className={`chip ${epoch.id === item.id ? 'active' : ''}`} onClick={() => inspect(index)}>{item.title}</button>
          ))}
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Epoch Telemetry HUD</h2>
        <div className="hud-grid">
          <div className="card">Age {epoch.ageLabel} · sketch {formatLifeAge(progress)}</div>
          <div className="card">Atmospheric O₂ {epoch.oxygen}</div>
          <div className="card">State {epoch.state}</div>
          <div className="card">Habitat {epoch.habitat}</div>
        </div>
        <span className="evidence-badge">{epoch.badge}</span>
        <span className="evidence-badge">{epoch.epochLabel}</span>
        <p>{epoch.summary}</p>
        <div className="row">
          <button className="ghost" onClick={() => speakAloud(`${epoch.title}. ${epoch.summary}`, loadVoicePrefs())}>Read Aloud</button>
          <button className="ghost" onClick={() => stopSpeech()}>Stop</button>
          <button className="ghost" onClick={() => {
            setStatus(note(epoch.title, `${epoch.ageLabel}. ${epoch.summary} Badge: ${epoch.badge}.`))
            recordEvent('Learning', 'Origins of Life', `Saved epoch ${epoch.title}.`)
          }}>Save Epoch to AI Notes</button>
          <button className="ghost" onClick={() => setStatus(teach(epoch.title, epoch.summary))}>Add Q&A to Teach GantryVane</button>
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Conceptual Mode & Environment Explorer</h2>
        <p className="muted">Qualitative educational diagram only. This is not a biochemical engine and does not describe laboratory procedures.</p>
        <div className="row">
          <button className={`chip ${view === 'scene' ? 'active' : ''}`} onClick={() => setView('scene')}>Epoch Scene</button>
          <button className={`chip ${view === 'protocell' ? 'active' : ''}`} onClick={() => setView('protocell')}>Protocell Diagram</button>
          <button className={`chip ${view === 'tree' ? 'active' : ''}`} onClick={() => setView('tree')}>Tree of Life</button>
        </div>
        <div className="row">
          <button className={`chip ${place === 'vent' ? 'active' : ''}`} onClick={() => setPlace('vent')}>Hydrothermal Vent</button>
          <button className={`chip ${place === 'pool' ? 'active' : ''}`} onClick={() => setPlace('pool')}>Tidal Pool</button>
          <button className={`chip ${place === 'ocean' ? 'active' : ''}`} onClick={() => setPlace('ocean')}>Warm Shallow Ocean</button>
        </div>
        <div className="row">
          <button className={`chip ${energy === 'thermal' ? 'active' : ''}`} onClick={() => setEnergy('thermal')}>Thermal Gradient</button>
          <button className={`chip ${energy === 'uv' ? 'active' : ''}`} onClick={() => setEnergy('uv')}>UV + Lightning</button>
          <button className={`chip ${energy === 'mineral' ? 'active' : ''}`} onClick={() => setEnergy('mineral')}>Mineral Catalysts</button>
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Origin Hypotheses Comparison</h2>
        {HYPOTHESES.map((card) => (
          <article className="card stack" key={card.id}>
            <strong>{card.title}</strong>
            <p style={{ margin: 0 }}><strong>What It Explains.</strong> {card.explains}</p>
            <p style={{ margin: 0 }}><strong>What Remains Open.</strong> {card.open}</p>
          </article>
        ))}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Evidence Notes</h2>
        {LIFE_GUIDES.map((card) => (
          <article className="card stack" key={card.id}>
            <strong>{card.title}</strong>
            <p style={{ margin: 0 }}>{card.body}</p>
          </article>
        ))}
      </section>
      {status && <p className="muted">{status}</p>}
    </div>
  )
}

function drawLife(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  progress: number,
  params: { view: LifeView; place: LifePlace; energy: LifeEnergy },
  now: number,
) {
  ctx.fillStyle = '#071018'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const epoch = epochAt(progress)
  if (params.view === 'protocell') drawProtocell(ctx, now)
  else if (params.view === 'tree') drawTree(ctx)
  else drawScene(ctx, canvas, epoch.id, params, now)
  ctx.fillStyle = '#d7e6ff'
  ctx.font = '12px sans-serif'
  ctx.fillText(`${epoch.title} · ${epoch.epochLabel}`, 12, 18)
  const slot = canvas.width / LIFE_EPOCHS.length
  const index = LIFE_EPOCHS.findIndex((item) => item.id === epoch.id)
  for (let i = 0; i < LIFE_EPOCHS.length; i += 1) {
    ctx.fillStyle = i === index ? '#3dd6c6' : 'rgba(215,230,255,0.35)'
    ctx.fillRect(i * slot + 4, canvas.height - 16, slot - 8, 6)
  }
}

function drawScene(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  epochId: string,
  params: { place: LifePlace; energy: LifeEnergy },
  now: number,
) {
  const sky = epochId === 'hadean' ? '#3f1d1d' : epochId === 'oxygen' ? '#16324f' : '#0f2740'
  ctx.fillStyle = sky
  ctx.fillRect(0, 28, canvas.width, 150)
  ctx.fillStyle = params.place === 'vent' ? '#123044' : '#1d4e6b'
  ctx.fillRect(0, 178, canvas.width, 150)
  if (params.place === 'vent') {
    ctx.fillStyle = '#78716c'
    ctx.beginPath()
    ctx.moveTo(280, 320)
    ctx.lineTo(320, 190)
    ctx.lineTo(360, 320)
    ctx.fill()
  }
  if (params.place === 'pool') {
    ctx.strokeStyle = '#f0b429'
    ctx.strokeRect(180, 200, 280, 90)
  }
  const count = epochId === 'hadean' || epochId === 'prebiotic' ? 18 : 28
  for (let i = 0; i < count; i += 1) {
    const x = (i * 47 + now / 30) % canvas.width
    const y = 190 + ((i * 19) % 110)
    ctx.fillStyle = epochId === 'microbes' || epochId === 'oxygen' ? '#34d399' : '#f8fafc'
    ctx.beginPath()
    ctx.arc(x, y, epochId === 'cambrian' || epochId === 'land' ? 4 : 2.2, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = '#d7e6ff'
  const energyLabel = params.energy === 'thermal' ? 'Thermal gradient' : params.energy === 'uv' ? 'UV and lightning sketch' : 'Mineral catalyst sketch'
  ctx.fillText(`${params.place === 'vent' ? 'Hydrothermal vent' : params.place === 'pool' ? 'Tidal pool' : 'Warm shallow ocean'} · ${energyLabel}`, 12, 42)
}

function drawProtocell(ctx: CanvasRenderingContext2D, now: number) {
  ctx.strokeStyle = '#67e8f9'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(320, 180, 78, 0, Math.PI * 2)
  ctx.stroke()
  ctx.lineWidth = 1
  ctx.strokeStyle = '#f0b429'
  ctx.beginPath()
  for (let i = 0; i < 40; i += 1) {
    const x = 270 + i * 2.4
    const y = 180 + Math.sin(i / 2 + now / 400) * 16
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()
  ctx.fillStyle = '#d7e6ff'
  ctx.fillText('Conceptual vesicle and template strand', 190, 290)
  ctx.fillText('Not a laboratory recipe', 230, 308)
}

function drawTree(ctx: CanvasRenderingContext2D) {
  ctx.strokeStyle = '#d7e6ff'
  ctx.beginPath()
  ctx.moveTo(320, 300)
  ctx.lineTo(320, 210)
  ctx.lineTo(180, 120)
  ctx.moveTo(320, 210)
  ctx.lineTo(320, 110)
  ctx.moveTo(320, 210)
  ctx.lineTo(470, 120)
  ctx.stroke()
  ctx.fillStyle = '#d7e6ff'
  ctx.fillText('Bacteria', 150, 108)
  ctx.fillText('Archaea', 296, 98)
  ctx.fillText('Eukaryotes', 440, 108)
  ctx.fillText('Educational tree sketch', 240, 330)
}
