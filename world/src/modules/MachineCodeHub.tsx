import { useEffect, useMemo, useRef, useState } from 'react'
import { recordEvent, saveNote } from '../lib/aiLog'
import { learnedProblem, loadLearned, parseKeywords, upsertLearned } from '../lib/learning'
import {
  DEFAULT_SENSORS,
  MACHINE_NOTE,
  MACHINE_PRESETS,
  MAX_CYCLES,
  REFERENCE_CARDS,
  SENSOR_ADDR,
  assemblyText,
  asciiBytes,
  compileSource,
  convertWord,
  createCpu,
  hexText,
  illustrationFor,
  importForgeSnippet,
  pascalForce,
  runCpu,
  stepCpu,
  walkthroughMarkdown,
  writeSensors,
  type CpuState,
  type MachineSuite,
  type SensorName,
} from '../lib/machineCode'
import { loadJson } from '../lib/storage'
import { loadVoicePrefs, speakAloud, stopSpeech } from '../lib/voice'
import type { LanguageSpec } from '../lib/languageForge'

const SUITES: { id: MachineSuite; label: string }[] = [
  { id: 'core', label: 'Core Programs' },
  { id: 'warehouse', label: 'Warehouse Robotics' },
  { id: 'hydraulic', label: 'Hydraulic System' },
  { id: 'conveyor', label: 'Conveyor Line' },
]

const SENSOR_CONTROLS: { name: SensorName; label: string; min: number; max: number; unit: string; flag?: boolean }[] = [
  { name: 'distance', label: 'Ultrasonic / ToF Distance', min: 0, max: 255, unit: 'cm' },
  { name: 'proximity', label: 'LiDAR / Beam-Break Proximity', min: 0, max: 1, unit: 'flag', flag: true },
  { name: 'shelf', label: 'Optical / Barcode Shelf Sensor', min: 0, max: 1, unit: 'flag', flag: true },
  { name: 'weight', label: 'Weight / Load Cell', min: 0, max: 255, unit: 'kg' },
  { name: 'temperature', label: 'Temperature / Thermal Sensor', min: 0, max: 120, unit: '°C' },
  { name: 'battery', label: 'Battery Level', min: 0, max: 100, unit: '%' },
  { name: 'imu', label: 'IMU Tilt / Bump Flag', min: 0, max: 1, unit: 'flag', flag: true },
  { name: 'estop', label: 'Hardware E-Stop Loop', min: 0, max: 1, unit: 'flag', flag: true },
  { name: 'pressure', label: 'Line Pressure', min: 0, max: 250, unit: 'bar' },
  { name: 'fluidtemp', label: 'Hydraulic Fluid Temperature', min: 0, max: 120, unit: '°C' },
  { name: 'reservoir', label: 'Reservoir Fluid Level', min: 0, max: 100, unit: '%' },
  { name: 'stroke', label: 'Cylinder Position / Stroke', min: 0, max: 100, unit: '%' },
  { name: 'valve', label: 'Directional Valve State', min: 0, max: 2, unit: '0 neutral, 1 extend, 2 retract' },
  { name: 'relief', label: 'Relief Valve / E-Stop Interlock', min: 0, max: 1, unit: 'flag', flag: true },
  { name: 'beltspeed', label: 'Belt Motor Speed', min: 0, max: 100, unit: '%' },
  { name: 'photo', label: 'Photo-Eye / Optical Gate', min: 0, max: 1, unit: 'flag', flag: true },
  { name: 'jam', label: 'Jam / Stall Fault', min: 0, max: 1, unit: 'flag', flag: true },
  { name: 'binfull', label: 'Downstream Bin-Full', min: 0, max: 1, unit: 'flag', flag: true },
  { name: 'diverter', label: 'Diverter Gate Position', min: 0, max: 1, unit: '0 Lane A, 1 Lane B', flag: true },
  { name: 'pullcord', label: 'Pull-Cord / E-Stop Interlock', min: 0, max: 1, unit: 'flag', flag: true },
]

function note(title: string, body: string): string {
  const saved = saveNote({ title: title.slice(0, 80), body: body.slice(0, 2000), category: 'Coding', author: 'User', pinned: false, sourceRef: 'machine-code' })
  return typeof saved === 'string' ? saved : 'Saved to AI Notes.'
}

function download(filename: string, text: string, type: string) {
  const blob = new Blob([text], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function teach(question: string, answer: string): string {
  const draft = { title: question.slice(0, 120), keywords: parseKeywords(question), answer, category: 'Coding' as const, source: 'Machine Code Lab', enabled: true }
  const problem = learnedProblem(draft)
  if (problem) return problem
  const existing = loadLearned().find((entry) => entry.title === draft.title)
  upsertLearned(existing ? { ...draft, id: existing.id } : draft)
  recordEvent('Learning', 'Machine Code Lab', `Saved local Q&A: ${draft.title}`)
  return `Saved “${draft.title}” to local Chat memory.`
}

function bits(value: number, width: number): string {
  return (value >>> 0).toString(2).padStart(width, '0')
}

export function MachineCodeHub() {
  const [suite, setSuite] = useState<MachineSuite>('core')
  const [source, setSource] = useState(MACHINE_PRESETS[0].source)
  const [presetId, setPresetId] = useState(MACHINE_PRESETS[0].id)
  const [sensors, setSensors] = useState<Record<SensorName, number>>({ ...DEFAULT_SENSORS })
  const [cpu, setCpu] = useState<CpuState>(() => createCpu([], DEFAULT_SENSORS))
  const [running, setRunning] = useState(false)
  const [speed, setSpeed] = useState(4)
  const [unsigned, setUnsigned] = useState(42)
  const [ascii, setAscii] = useState('GV')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const floorRef = useRef<HTMLCanvasElement | null>(null)
  const hydroRef = useRef<HTMLCanvasElement | null>(null)
  const beltRef = useRef<HTMLCanvasElement | null>(null)
  const cpuRef = useRef(cpu)
  const runRef = useRef(false)
  const compiled = useMemo(() => compileSource(source), [source])
  const activeAsm = compiled.ok ? compiled.assembly[Math.min(cpu.pc, Math.max(0, compiled.assembly.length - 1))] : null
  const illustration = illustrationFor(activeAsm?.text ?? 'HALT')
  const converted = convertWord(unsigned)
  const asciiRows = asciiBytes(ascii)
  const force = pascalForce(sensors.pressure, 0.01)
  const cards = REFERENCE_CARDS.filter((card) => `${card.title} ${card.body}`.toLowerCase().includes(query.trim().toLowerCase()))
  const motor = cpu.output.includes(0) || cpu.output.includes(22) ? 'HALTED' : cpu.output.includes(1) || cpu.output.includes(20) ? 'ON' : 'IDLE'
  const beltState = cpu.output.includes(22) || sensors.pullcord === 1 ? 'E-STOP' : cpu.output.includes(21) || sensors.jam === 1 || sensors.binfull === 1 ? 'PAUSED' : cpu.output.includes(20) ? 'RUNNING' : 'PAUSED'
  const reliefOpen = cpu.output.includes(15) || sensors.pressure > 180 || sensors.relief === 1
  const pumpOn = cpu.output.includes(10) && !cpu.output.includes(11) && !reliefOpen
  const laneA = cpu.output.filter((value) => value === 4 || value === 23).length
  const laneB = cpu.output.filter((value) => value === 5 || value === 24).length
  const picked = cpu.output.filter((value) => value === 2).length

  useEffect(() => { cpuRef.current = cpu }, [cpu])
  useEffect(() => { runRef.current = running }, [running])

  useEffect(() => {
    if (!compiled.ok) return
    setCpu(createCpu(compiled.words, sensors))
    setRunning(false)
  }, [compiled, sensors])

  useEffect(() => {
    if (!running || !compiled.ok) return
    const timer = window.setInterval(() => {
      setCpu((current) => {
        const next = stepCpu(writeSensors(current, sensors), compiled.words)
        if (next.halted) setRunning(false)
        return next
      })
    }, Math.max(40, 420 - speed * 36))
    return () => window.clearInterval(timer)
  }, [running, speed, compiled, sensors])

  useEffect(() => {
    const draw = () => {
      const floor = floorRef.current?.getContext('2d')
      if (floor && floorRef.current) drawFloor(floor, floorRef.current, cpuRef.current, sensors, motor, picked)
      const hydro = hydroRef.current?.getContext('2d')
      if (hydro && hydroRef.current) drawHydro(hydro, hydroRef.current, sensors, pumpOn, reliefOpen, cpuRef.current)
      const belt = beltRef.current?.getContext('2d')
      if (belt && beltRef.current) drawBelt(belt, beltRef.current, sensors, beltState, laneA, laneB, cpuRef.current)
    }
    draw()
    const frame = window.setInterval(draw, 200)
    return () => window.clearInterval(frame)
  }, [sensors, motor, picked, pumpOn, reliefOpen, beltState, laneA, laneB])

  const loadPreset = (id: string) => {
    const preset = MACHINE_PRESETS.find((item) => item.id === id)
    if (!preset) return
    setPresetId(preset.id)
    setSuite(preset.suite)
    setSource(preset.source)
  }

  const setSensor = (name: SensorName, value: number) => {
    const control = SENSOR_CONTROLS.find((item) => item.name === name)
    const next = Math.max(control?.min ?? 0, Math.min(control?.max ?? 255, Math.round(value)))
    setSensors((current) => ({ ...current, [name]: Number.isFinite(next) ? next : current[name] }))
  }

  return (
    <div className="stack">
      <div className="banner warn"><strong>{MACHINE_NOTE}</strong></div>
      <p className="muted">Free for Everyone — Open Independent Prototype. Pure TypeScript toy compiler and bounded CPU. No eval, no native binaries, and no device hardware access.</p>
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/programming' }}>Open Programming</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/language-lab' }}>Open Language Forge</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/math' }}>Open Mathematics</button>
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Live 4-Stage Pipeline</h2>
        <div className="row">{SUITES.map((item) => <button key={item.id} className={`chip ${suite === item.id ? 'active' : ''}`} onClick={() => setSuite(item.id)}>{item.label}</button>)}</div>
        <div className="row">
          {MACHINE_PRESETS.filter((item) => item.suite === suite).map((item) => (
            <button key={item.id} className={`chip ${presetId === item.id ? 'active' : ''}`} onClick={() => loadPreset(item.id)}>{item.label}</button>
          ))}
        </div>
        <label className="field">Source Code
          <textarea value={source} onChange={(event) => setSource(event.target.value)} rows={8} spellCheck={false} />
        </label>
        <button className="ghost" onClick={() => {
          const draft = loadJson<LanguageSpec | null>('fl-language-forge-draft', null)
          const snippet = loadJson<string>('fl-language-forge-source', draft?.samples[0] ?? '')
          if (!snippet.trim() || !draft) {
            setStatus('Open Language Forge, run or edit a sample, then import a compatible snippet.')
            return
          }
          const imported = importForgeSnippet(snippet, draft.keywords)
          setSource(imported.source)
          setStatus(imported.note)
        }}>Import Language Forge snippet</button>
        <p className="muted">Compatible snippets use let, set, print, if, while, repeat, integers, and end. Custom Language Forge keywords are mapped when the draft is available.</p>
        {!compiled.ok && compiled.error && <p>Line {compiled.error.line}, column {compiled.error.col}: {compiled.error.message}</p>}

        <h3 style={{ margin: 0 }}>Stage 1: Source Code</h3>
        <pre className="console">{compiled.sourceLines.map((line, index) => `${cpu.sourceLine === index + 1 ? '>' : ' '} ${index + 1} ${line}`).join('\n')}</pre>
        <h3 style={{ margin: 0 }}>Stage 2: Intermediate Representation</h3>
        <pre className="console">{compiled.ir.map((line) => line.text).join('\n') || 'Compile a valid program to see IR.'}</pre>
        <h3 style={{ margin: 0 }}>Stage 3: Symbolic Assembly</h3>
        <pre className="console">{compiled.ok ? compiled.assembly.map((line, index) => `${cpu.pc === index ? '>' : ' '} ${line.text}`).join('\n') : '—'}</pre>
        <div className="hud-grid">
          <article className="card"><strong>ARM64-style illustration</strong><p>{illustration.arm}</p></article>
          <article className="card"><strong>RISC-V-style illustration</strong><p>{illustration.riscv}</p></article>
          <article className="card"><strong>x86-64-style illustration</strong><p>{illustration.x86}</p></article>
        </div>
        <p className="muted">Those three cards are educational illustrations only. They are not real assembler output.</p>
        <h3 style={{ margin: 0 }}>Stage 4: Machine Language</h3>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Address</th><th>Hex</th><th>Binary</th><th>Meaning</th></tr></thead>
            <tbody>
              {compiled.words.map((word) => (
                <tr key={word.address}>
                  <td>{word.address}</td>
                  <td>{word.hex}</td>
                  <td><BitGroups binary={word.binary} /></td>
                  <td>{word.meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Step-Through Virtual CPU</h2>
        <div className="row">
          <button className="primary" onClick={() => compiled.ok && setCpu((current) => stepCpu(writeSensors(current, sensors), compiled.words))}>Step (1 cycle)</button>
          <button className="ghost" onClick={() => compiled.ok && setCpu((current) => runCpu(writeSensors(current, sensors), compiled.words))}>Run Safely</button>
          <button className="ghost" onClick={() => setRunning(false)}>Pause</button>
          <button className="ghost" onClick={() => { setRunning(false); if (compiled.ok) setCpu(createCpu(compiled.words, sensors)) }}>Reset</button>
          <button className="ghost" onClick={() => setRunning(true)}>Animate</button>
        </div>
        <label className="field">Speed {speed}
          <input type="range" min={1} max={10} value={speed} onChange={(event) => setSpeed(Number(event.target.value))} />
        </label>
        <div className="row">
          {(['Fetch', 'Decode', 'Execute'] as const).map((phase) => <span key={phase} className={`chip ${cpu.phase === phase || (cpu.phase === 'Halted' && phase === 'Execute' && cpu.steps > 0) ? 'active' : ''}`}>{phase}</span>)}
        </div>
        <div className="hud-grid">
          <div className="card">PC {cpu.pc}</div>
          <div className="card">IR {cpu.ir.toString(16).toUpperCase().padStart(8, '0')}</div>
          <div className="card">Flags Z {cpu.zero ? 1 : 0} · N {cpu.negative ? 1 : 0}</div>
          <div className="card">Steps {cpu.steps} / {MAX_CYCLES}</div>
        </div>
        {cpu.error && <p>{cpu.error}</p>}
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Register</th><th>Decimal</th><th>Hex</th><th>Binary</th></tr></thead>
            <tbody>
              {cpu.registers.map((value, index) => (
                <tr key={index}><td>R{index}{index === 0 && suite === 'conveyor' ? ' / R_COUNT scratch' : ''}</td><td>{value}</td><td>{(value >>> 0).toString(16).toUpperCase()}</td><td>{bits(value, 16)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="hud-grid">
          {cpu.memory.map((value, address) => <div className="card" key={address}>{address}: {value}</div>)}
        </div>
        <pre className="console">{cpu.output.join('\n') || 'Output console is empty.'}</pre>
      </section>

      <section className="panel stack" id="robotic-sensors">
        <h2 style={{ margin: 0 }}>Robotic Sensors</h2>
        <p>Virtual sensor bank, memory-mapped into the toy CPU. Changing a slider updates the integer, hex, and binary register. Reset, then Step or Run Safely, so the compiled LOAD / CMP / JZ / JNZ path reads the new byte.</p>
        {SENSOR_CONTROLS.map((control) => {
          const value = sensors[control.name]
          return (
            <label className="field" key={control.name}>{control.label}: {value} {control.unit} · MMIO {SENSOR_ADDR[control.name]} · hex {value.toString(16).toUpperCase().padStart(2, '0')} · binary {bits(value, 8)}
              {control.flag ? (
                <button type="button" className={`chip ${value ? 'active' : ''}`} onClick={() => setSensor(control.name, value ? 0 : 1)}>{value ? 'On / 1' : 'Off / 0'}</button>
              ) : (
                <input type="range" min={control.min} max={control.max} value={value} onChange={(event) => setSensor(control.name, Number(event.target.value))} />
              )}
            </label>
          )
        })}
        <article className="card"><strong>Sensor-to-Binary Reference</strong><p>An ADC quantizes an analog voltage into digital bits. Memory-mapped I/O places those integers at fixed toy addresses. Real systems debounce noisy sensors, and safety-critical designs vote across redundant sensors while a hardware emergency stop stays independent of software.</p></article>
      </section>

      <section className="panel stack" id="warehouse-robotics">
        <h2 style={{ margin: 0 }}>Warehouse Robotics</h2>
        <p className="muted">Generic classroom floor. No vendor code, logos, or real PLC commands.</p>
        <div className="row">
          <button className={`chip ${sensors.proximity || sensors.distance < 30 ? 'active' : ''}`} onClick={() => { setSensor('proximity', sensors.proximity ? 0 : 1); setSensor('distance', sensors.distance < 30 ? 120 : 12) }}>Place Obstacle</button>
          <button className={`chip ${sensors.estop ? 'active' : ''}`} onClick={() => setSensor('estop', sensors.estop ? 0 : 1)}>Trigger E-Stop</button>
        </div>
        <canvas ref={floorRef} className="world-canvas" width={640} height={280} aria-label="Warehouse floor visualizer" />
        <p>Motor state: {motor}. Picked count: {picked}. Last output: {cpu.output.at(-1) ?? '—'}.</p>
        <article className="card"><strong>Educational Robotics Control Note</strong><p>Real warehouse bots combine path planning with deterministic safety controllers. Sensor debounce, independent e-stop hardware loops, and watchdog timers matter. This view only follows the toy CPU.</p></article>
      </section>

      <section className="panel stack" id="hydraulic-system">
        <h2 style={{ margin: 0 }}>Hydraulic System</h2>
        <canvas ref={hydroRef} className="world-canvas" width={640} height={280} aria-label="Hydraulic schematic visualizer" />
        <p>Pump {pumpOn ? 'ON' : 'OFF'} · Relief bypass {reliefOpen ? 'OPEN' : 'closed'} · Valve {sensors.valve === 1 ? 'Extend' : sensors.valve === 2 ? 'Retract' : 'Neutral'} · Stroke {sensors.stroke}%</p>
        <p>Pascal mini readout: {'error' in force ? force.error : `F = P · A → ${force.forceN.toFixed(0)} N at ${sensors.pressure} bar on a 0.01 m² educational piston.`}</p>
        <article className="card"><strong>Hydraulic Safety Note</strong><p>Mechanical relief valves, stored-energy hazards, lock-out/tag-out, and hose inspection sit outside this sketch. The lab does not command real hydraulics.</p></article>
      </section>

      <section className="panel stack" id="conveyor-line">
        <h2 style={{ margin: 0 }}>Conveyor Line</h2>
        <div className="row">
          <button className={`chip ${sensors.jam ? 'active' : ''}`} onClick={() => setSensor('jam', sensors.jam ? 0 : 1)}>Inject Jam</button>
          <button className={`chip ${sensors.binfull ? 'active' : ''}`} onClick={() => setSensor('binfull', sensors.binfull ? 0 : 1)}>Fill Bin</button>
          <button className={`chip ${sensors.pullcord ? 'active' : ''}`} onClick={() => setSensor('pullcord', sensors.pullcord ? 0 : 1)}>Pull E-Stop</button>
        </div>
        <canvas ref={beltRef} className="world-canvas" width={640} height={280} aria-label="Conveyor line visualizer" />
        <p>Motor {beltState}. Diverter bit {cpu.output.includes(24) || sensors.weight >= 50 ? 1 : 0}. Lane A {laneA}. Lane B {laneB}. R_COUNT {cpu.output.filter((value) => value === 20).length ? (cpu.memory[0] ?? 0) : 0}.</p>
        <article className="card"><strong>Conveyor Safety Note</strong><p>Guarding, pinch points, hardwired pull-cords, and lock-out/tag-out are real requirements. This animation is not a machine controller.</p></article>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Binary / Hex / Two&apos;s Complement / ASCII Converter</h2>
        <label className="field">Unsigned 0–65535
          <input type="number" min={0} max={65535} value={unsigned} onChange={(event) => setUnsigned(Number(event.target.value))} />
        </label>
        {'error' in converted ? <p>{converted.error}</p> : (
          <>
            <p>Signed {converted.signed} · Hex {converted.hex} · Binary {converted.binary}</p>
            <div className="row">
              {converted.binary.split('').map((bit, index) => (
                <button key={index} className={`chip ${bit === '1' ? 'active' : ''}`} onClick={() => {
                  const next = converted.binary.split('')
                  next[index] = bit === '1' ? '0' : '1'
                  setUnsigned(Number.parseInt(next.join(''), 2))
                }}>{bit}</button>
              ))}
            </div>
          </>
        )}
        <label className="field">ASCII text
          <input value={ascii} onChange={(event) => setAscii(event.target.value)} />
        </label>
        {'error' in asciiRows ? <p>{asciiRows.error}</p> : asciiRows.map((row) => <p key={`${row.char}-${row.hex}`}>{row.char} · {row.hex} · {row.binary}</p>)}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>How Real Chips Run Code</h2>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search compiler, fetch, endian, RISC, sandbox..." />
        {cards.map((card) => (
          <article className="card stack" key={card.id}>
            <strong>{card.title}</strong>
            <p style={{ margin: 0 }}>{card.body}</p>
            <div className="row">
              <button className="ghost" onClick={() => speakAloud(`${card.title}. ${card.body}`, loadVoicePrefs())}>Read Aloud</button>
              <button className="ghost" onClick={() => stopSpeech()}>Stop</button>
              <button className="ghost" onClick={() => setStatus(note(card.title, card.body))}>Save to AI Notes</button>
              <button className="ghost" onClick={() => setStatus(teach(card.title, card.body))}>Add Q&A to Teach GantryVane</button>
            </div>
          </article>
        ))}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Downloads</h2>
        <div className="row">
          <button className="ghost" onClick={() => compiled.ok && download('gantryvane-gv32.asm', assemblyText(compiled), 'text/plain')}>Download .asm</button>
          <button className="ghost" onClick={() => compiled.ok && download('gantryvane-gv32.hex', hexText(compiled), 'text/plain')}>Download .hex</button>
          <button className="ghost" onClick={() => compiled.ok && download('gantryvane-machine-walkthrough.md', walkthroughMarkdown(source, compiled), 'text/markdown')}>Download .md walkthrough</button>
          <button className="ghost" onClick={() => compiled.ok && setStatus(note('Machine code walkthrough', walkthroughMarkdown(source, compiled).slice(0, 2000)))}>Save Walkthrough to AI Notes</button>
        </div>
        <p className="muted">Downloads are educational GV-32 toy listings, not executable OS binaries.</p>
      </section>
      {status && <p className="muted">{status}</p>}
    </div>
  )
}

function BitGroups({ binary }: { binary: string }) {
  const colors = ['#f0b429', '#3dd6c6', '#7dd3fc', '#c4b5fd', '#f9a8d4']
  const parts = [binary.slice(0, 8), binary.slice(8, 12), binary.slice(12, 16), binary.slice(16, 20), binary.slice(20)]
  return <span>{parts.map((part, index) => <span key={index} style={{ color: colors[index], marginRight: 6 }}>{part}</span>)}</span>
}

function drawFloor(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, cpu: CpuState, sensors: Record<SensorName, number>, motor: string, picked: number) {
  ctx.fillStyle = '#101820'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#1f6b4a'
  ctx.fillRect(40, 40, 70, 180)
  ctx.fillStyle = '#d7e6ff'
  ctx.fillText('Shelves', 48, 32)
  ctx.fillStyle = '#3dd6c6'
  ctx.fillRect(500, 180, 90, 50)
  ctx.fillText('Dock', 520, 172)
  ctx.fillStyle = '#8aa0b8'
  ctx.fillRect(180, 200, 280, 28)
  ctx.fillText('Conveyor lane', 250, 192)
  if (sensors.distance < 30 || sensors.proximity === 1) {
    ctx.fillStyle = '#f0b429'
    ctx.fillRect(300, 110, 36, 36)
    ctx.fillText('Obstacle', 286, 102)
  }
  const steps = cpu.output.filter((value) => value === 1).length
  const x = cpu.output.includes(3) ? 520 : 120 + Math.min(6, steps) * 40
  ctx.fillStyle = motor === 'HALTED' ? '#f87171' : '#ffffff'
  ctx.beginPath()
  ctx.arc(x, 140, 12, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#d7e6ff'
  ctx.fillText(`Robot · motor ${motor} · picked ${picked}`, 16, 260)
}

function drawHydro(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, sensors: Record<SensorName, number>, pumpOn: boolean, reliefOpen: boolean, cpu: CpuState) {
  ctx.fillStyle = '#101820'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.strokeStyle = '#7dd3fc'
  ctx.strokeRect(30, 160, 90, 70)
  ctx.fillStyle = '#3dd6c6'
  ctx.fillRect(34, 226 - sensors.reservoir * 0.6, 82, sensors.reservoir * 0.6)
  ctx.fillStyle = '#d7e6ff'
  ctx.fillText('Reservoir', 40, 152)
  ctx.fillStyle = pumpOn ? '#f0b429' : '#6b7280'
  ctx.fillRect(160, 180, 50, 36)
  ctx.fillText(pumpOn ? 'Pump ON' : 'Pump OFF', 150, 172)
  ctx.strokeStyle = '#d7e6ff'
  ctx.strokeRect(250, 176, 70, 44)
  ctx.fillText(sensors.valve === 1 || cpu.output.includes(12) ? 'Extend' : sensors.valve === 2 ? 'Retract' : 'Valve', 258, 200)
  const stroke = Math.max(sensors.stroke, cpu.output.includes(12) ? 55 : 10)
  ctx.strokeRect(360, 150, 160, 40)
  ctx.fillStyle = '#f0b429'
  ctx.fillRect(364, 154, Math.max(8, stroke * 1.4), 32)
  ctx.fillStyle = '#d7e6ff'
  ctx.fillText('Piston', 400, 142)
  ctx.fillStyle = '#1f2937'
  ctx.fillRect(40, 30, 220, 18)
  ctx.fillStyle = sensors.pressure > 180 ? '#f87171' : '#3dd6c6'
  ctx.fillRect(40, 30, Math.min(220, sensors.pressure), 18)
  ctx.fillStyle = '#d7e6ff'
  ctx.fillText(`Pressure ${sensors.pressure} bar`, 40, 24)
  ctx.strokeStyle = reliefOpen ? '#f87171' : '#334155'
  ctx.beginPath()
  ctx.moveTo(185, 216)
  ctx.lineTo(185, 250)
  ctx.lineTo(70, 250)
  ctx.stroke()
  ctx.fillText(reliefOpen ? 'Relief bypass OPEN' : 'Relief bypass closed', 200, 254)
}

function drawBelt(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, sensors: Record<SensorName, number>, beltState: string, laneA: number, laneB: number, cpu: CpuState) {
  ctx.fillStyle = '#101820'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#334155'
  ctx.fillRect(20, 120, 420, 36)
  const shift = beltState === 'RUNNING' ? (cpu.steps * 8) % 24 : 0
  ctx.fillStyle = '#94a3b8'
  for (let x = 24; x < 430; x += 24) ctx.fillRect(x + shift, 132, 10, 12)
  ctx.strokeStyle = sensors.photo ? '#f0b429' : '#3dd6c6'
  ctx.beginPath()
  ctx.moveTo(180, 80)
  ctx.lineTo(180, 170)
  ctx.stroke()
  ctx.fillStyle = '#d7e6ff'
  ctx.fillText('Photo-eye', 150, 72)
  const heavy = sensors.weight >= 50 || cpu.output.includes(24)
  ctx.fillStyle = '#f0b429'
  ctx.fillRect(210, 124, 28, 28)
  ctx.strokeStyle = heavy ? '#f87171' : '#3dd6c6'
  ctx.beginPath()
  ctx.moveTo(440, 138)
  ctx.lineTo(heavy ? 560 : 560, heavy ? 200 : 70)
  ctx.stroke()
  ctx.fillStyle = '#d7e6ff'
  ctx.fillText(`Lane A light ${laneA}`, 500, 60)
  ctx.fillText(`Lane B heavy ${laneB}`, 500, 220)
  ctx.fillText(`Belt ${beltState}${sensors.jam ? ' · jam' : ''}${sensors.binfull ? ' · bin full' : ''}`, 20, 250)
}
