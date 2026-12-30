import { useEffect, useRef, useState } from 'react'
import { CodeEditor } from '../components/CodeEditor'
import { createSandbox, type SandboxHandle } from '../lib/sandbox'
import { stepSandboxHover } from '../lib/hoverPhysics'
import { pickSection } from '../lib/sectionJump'

type SimId = 'rover' | 'ev' | 'hover' | 'code'

const DEFAULT_CONTROL = `function control(state) {
  const steer = state.obstacleAhead ? 0.7 : 0
  const throttle = state.obstacleAhead ? 0.25 : 0.7
  return { throttle, steer }
}`

type RoverState = { x: number; y: number; heading: number; battery: number }
type EvState = { x: number; soc: number; distance: number }
type HoverState = { alt: number; vel: number; integral: number; prev: number }
type BotState = { x: number; y: number; heading: number; throttle: number; steer: number }

const OBSTACLES = [
  { x: 0.34, y: 0.32, r: 0.045 },
  { x: 0.52, y: 0.62, r: 0.055 },
  { x: 0.72, y: 0.28, r: 0.042 },
  { x: 0.8, y: 0.68, r: 0.05 },
]

function scaledObstacles(width: number, height: number) {
  const scale = Math.min(width, height)
  return OBSTACLES.map((item) => ({
    x: item.x * width,
    y: item.y * height,
    r: item.r * scale,
  }))
}

function freshRover(): RoverState {
  return { x: 70, y: 220, heading: 0, battery: 100 }
}
function freshEv(): EvState {
  return { x: 40, soc: 100, distance: 0 }
}
function freshHover(): HoverState {
  return { alt: 2, vel: 0, integral: 0, prev: 0 }
}
function freshBot(): BotState {
  return { x: 60, y: 180, heading: 0, throttle: 0, steer: 0 }
}

export function SimSandbox() {
  const [sim, setSim] = useState<SimId>(() => pickSection(['rover', 'ev', 'hover'] as const, 'rover'))
  const [running, setRunning] = useState(false)
  const [resetCount, setResetCount] = useState(0)
  const [telemetry, setTelemetry] = useState<Record<string, string>>({})
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const runningRef = useRef(false)
  const hostRef = useRef<HTMLDivElement>(null)
  const sandboxRef = useRef<SandboxHandle | null>(null)
  const [controlCode, setControlCode] = useState(DEFAULT_CONTROL)
  const [codeStatus, setCodeStatus] = useState('Load the controller, then start the sandbox.')

  const [roverSpeed, setRoverSpeed] = useState(1.4)
  const [evType, setEvType] = useState('car')
  const [evKwh, setEvKwh] = useState(75)
  const [evSpeed, setEvSpeed] = useState(62)
  const [regen, setRegen] = useState(true)
  const [hoverTarget, setHoverTarget] = useState(8)
  const [kp, setKp] = useState(1.4)
  const [ki, setKi] = useState(0.15)
  const [kd, setKd] = useState(0.8)

  const roverRef = useRef(freshRover())
  const evRef = useRef(freshEv())
  const hoverRef = useRef(freshHover())
  const botRef = useRef(freshBot())
  const paramsRef = useRef({ sim, roverSpeed, evType, evKwh, evSpeed, regen, hoverTarget, kp, ki, kd })

  useEffect(() => {
    runningRef.current = running
  }, [running])

  useEffect(() => {
    paramsRef.current = { sim, roverSpeed, evType, evKwh, evSpeed, regen, hoverTarget, kp, ki, kd }
  }, [sim, roverSpeed, evType, evKwh, evSpeed, regen, hoverTarget, kp, ki, kd])

  useEffect(() => {
    if (!hostRef.current) return
    const sandbox = createSandbox(hostRef.current)
    sandboxRef.current = sandbox
    return () => sandbox.destroy()
  }, [])

  useEffect(() => {
    roverRef.current = freshRover()
    evRef.current = freshEv()
    hoverRef.current = freshHover()
    botRef.current = freshBot()
  }, [resetCount, sim])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let frame = 0
    let last = performance.now()
    let lastTelemetry = 0

    const resize = () => {
      const width = canvas.clientWidth || 640
      canvas.width = width
      canvas.height = Math.round(width * 0.56)
    }
    resize()

    const drawGrid = () => {
      ctx.fillStyle = '#0a1016'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.strokeStyle = '#1c2a38'
      for (let x = 0; x < canvas.width; x += 28) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, canvas.height)
        ctx.stroke()
      }
    }

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const params = paramsRef.current
      drawGrid()

      if (params.sim === 'rover') {
        const rover = roverRef.current
        const obstacles = scaledObstacles(canvas.width, canvas.height)
        if (runningRef.current) {
          const lookX = rover.x + Math.cos(rover.heading) * 46
          const lookY = rover.y + Math.sin(rover.heading) * 46
          const hit = obstacles.some((item) => Math.hypot(item.x - lookX, item.y - lookY) < item.r + 16)
          const nearWall = rover.x < 42 || rover.x > canvas.width - 42 || rover.y < 42 || rover.y > canvas.height - 42
          if (hit || nearWall) {
            const target = Math.atan2(canvas.height / 2 - rover.y, canvas.width / 2 - rover.x)
            let diff = target - rover.heading
            while (diff > Math.PI) diff -= Math.PI * 2
            while (diff < -Math.PI) diff += Math.PI * 2
            rover.heading += Math.max(-1.1 * dt, Math.min(1.1 * dt, diff))
          } else {
            rover.heading += 0.08 * dt
          }
          rover.x += Math.cos(rover.heading) * params.roverSpeed * 40 * dt
          rover.y += Math.sin(rover.heading) * params.roverSpeed * 40 * dt
          rover.x = Math.max(16, Math.min(canvas.width - 16, rover.x))
          rover.y = Math.max(16, Math.min(canvas.height - 16, rover.y))
          rover.battery = Math.max(0, rover.battery - dt * 1.6)
        }
        obstacles.forEach((item) => {
          ctx.fillStyle = '#334155'
          ctx.beginPath()
          ctx.arc(item.x, item.y, item.r, 0, Math.PI * 2)
          ctx.fill()
        })
        ctx.save()
        ctx.translate(rover.x, rover.y)
        ctx.rotate(rover.heading)
        ctx.fillStyle = '#3dd6c6'
        ctx.fillRect(-14, -9, 28, 18)
        ctx.restore()
        if (now - lastTelemetry > 120) {
          const nearest = Math.min(...obstacles.map((item) => Math.hypot(item.x - rover.x, item.y - rover.y) - item.r))
          setTelemetry({
            Speed: `${params.roverSpeed.toFixed(1)} m/s`,
            Heading: `${Math.round((((rover.heading * 180) / Math.PI) % 360 + 360) % 360)}°`,
            Clearance: `${nearest.toFixed(1)} px`,
            Battery: `${rover.battery.toFixed(0)}%`,
          })
        }
      }

      if (params.sim === 'ev') {
        const ev = evRef.current
        const massFactor =
          params.evType === 'car' ? 1 : params.evType === 'truck' ? 1.25 : params.evType === 'semi' ? 1.8 : params.evType === 'trailer' ? 2.05 : 1.45
        const whPerMile = (240 + params.evSpeed * 1.6) * massFactor
        const packKwh = Number.isFinite(params.evKwh) && params.evKwh > 0 ? params.evKwh : 0
        if (runningRef.current && packKwh > 0) {
          const braking = Math.sin(ev.distance / 40) < -0.7
          const drain = (whPerMile / (packKwh * 1000)) * params.evSpeed * dt * 8
          const regenGain = params.regen && braking ? drain * 0.35 : 0
          ev.soc = Math.max(0, ev.soc - drain + regenGain)
          ev.distance += params.evSpeed * dt * 0.4
          ev.x = 40 + ((ev.distance * 8) % Math.max(80, canvas.width - 80))
        }
        ctx.fillStyle = '#1f2937'
        ctx.fillRect(0, canvas.height * 0.62, canvas.width, 28)
        ctx.fillStyle = '#f0b429'
        ctx.fillRect(ev.x, canvas.height * 0.62 - 18, params.evType === 'train' ? 70 : 42, 18)
        if (now - lastTelemetry > 120) {
          const range = packKwh > 0 ? ((ev.soc / 100) * packKwh * 1000) / whPerMile : Number.NaN
          setTelemetry({
            Vehicle: params.evType,
            Speed: `${params.evSpeed} mph`,
            SOC: Number.isFinite(ev.soc) ? `${ev.soc.toFixed(1)}%` : 'n/a',
            Range: Number.isFinite(range) ? `${range.toFixed(0)} mi` : 'Enter a battery size above 0',
            Regen: params.regen ? 'on' : 'off',
          })
        }
      }

      if (params.sim === 'hover') {
        const hover = hoverRef.current
        if (runningRef.current) {
          Object.assign(hover, stepSandboxHover(hover, params.hoverTarget, params.kp, params.ki, params.kd, dt, now))
        }
        const y = canvas.height - 30 - hover.alt * 14
        ctx.fillStyle = '#3dd6c6'
        ctx.beginPath()
        ctx.ellipse(canvas.width / 2, y, 28, 10, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#f0b429'
        ctx.beginPath()
        ctx.moveTo(canvas.width / 2, y + 10)
        ctx.lineTo(canvas.width / 2, y + 28)
        ctx.stroke()
        if (now - lastTelemetry > 120) {
          setTelemetry({
            Altitude: Number.isFinite(hover.alt) ? `${hover.alt.toFixed(2)} m` : 'n/a',
            Target: Number.isFinite(params.hoverTarget) ? `${params.hoverTarget.toFixed(1)} m` : 'n/a',
            Velocity: Number.isFinite(hover.vel) ? `${hover.vel.toFixed(2)} m/s` : 'n/a',
            Error: Number.isFinite(params.hoverTarget - hover.alt) ? `${(params.hoverTarget - hover.alt).toFixed(2)} m` : 'n/a',
          })
        }
      }

      if (params.sim === 'code') {
        const bot = botRef.current
        const obstacle = { x: canvas.width * 0.62, y: canvas.height * 0.42, r: 22 }
        if (runningRef.current) {
          bot.heading += bot.steer * 2.2 * dt
          bot.x += Math.cos(bot.heading) * bot.throttle * 70 * dt
          bot.y += Math.sin(bot.heading) * bot.throttle * 70 * dt
          if (bot.x < 16 || bot.x > canvas.width - 16) bot.heading = Math.PI - bot.heading
          if (bot.y < 16 || bot.y > canvas.height - 16) bot.heading = -bot.heading
        }
        ctx.fillStyle = '#334155'
        ctx.beginPath()
        ctx.arc(obstacle.x, obstacle.y, obstacle.r, 0, Math.PI * 2)
        ctx.fill()
        ctx.save()
        ctx.translate(bot.x, bot.y)
        ctx.rotate(bot.heading)
        ctx.fillStyle = '#7dd3fc'
        ctx.fillRect(-12, -8, 24, 16)
        ctx.restore()
        if (now - lastTelemetry > 120) {
          setTelemetry({
            X: bot.x.toFixed(0),
            Y: bot.y.toFixed(0),
            Throttle: bot.throttle.toFixed(2),
            Steer: bot.steer.toFixed(2),
          })
        }
      }

      if (now - lastTelemetry > 120) lastTelemetry = now
      frame = requestAnimationFrame(loop)
    }

    frame = requestAnimationFrame(loop)
    window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
    }
  }, [])

  useEffect(() => {
    if (sim !== 'code' || !running) return
    let cancelled = false
    const tick = async () => {
      const canvas = canvasRef.current
      const bot = botRef.current
      if (!canvas || cancelled) return
      const obstacle = { x: canvas.width * 0.62, y: canvas.height * 0.42 }
      const aheadX = bot.x + Math.cos(bot.heading) * 50
      const aheadY = bot.y + Math.sin(bot.heading) * 50
      try {
        const result = await sandboxRef.current?.tick({
          x: bot.x,
          y: bot.y,
          heading: bot.heading,
          obstacleAhead: Math.hypot(obstacle.x - aheadX, obstacle.y - aheadY) < 46,
        })
        if (cancelled) return
        if (result?.error) {
          setCodeStatus(result.error)
          return
        }
        bot.throttle = result?.throttle ?? 0
        bot.steer = result?.steer ?? 0
        setCodeStatus(`Controller throttle ${bot.throttle.toFixed(2)}, steer ${bot.steer.toFixed(2)}`)
      } catch (error) {
        setCodeStatus(error instanceof Error ? error.message : 'Controller error')
        setRunning(false)
      }
    }
    const id = window.setInterval(() => void tick(), 280)
    void tick()
    return () => {
      cancelled = true
      window.clearInterval(id)
    }
  }, [sim, running])

  const reset = () => {
    setRunning(false)
    setResetCount((value) => value + 1)
    setTelemetry({})
  }

  return (
    <div className="stack">
      <div className="banner">
        Live HTML5 canvas tests with start, pause, and reset. Educational physics only. The code-driven sandbox accepts throttle and steer from a restricted iframe runner.
      </div>
      <div className="row">
        {([
          ['rover', 'Rover'],
          ['ev', 'Electric vehicle'],
          ['hover', 'Hover PID'],
          ['code', 'Code-driven sandbox'],
        ] as [SimId, string][]).map(([id, label]) => (
          <button
            key={id}
            className={`chip ${sim === id ? 'active' : ''}`}
            onClick={() => {
              setSim(id)
              setRunning(false)
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="grid grid-2">
        <section className="panel stack">
          <div className="canvas-wrap">
            <canvas ref={canvasRef} />
          </div>
          <div className="row">
            <button className="primary" onClick={() => setRunning(true)}>Start</button>
            <button className="ghost" onClick={() => setRunning(false)}>Pause</button>
            <button className="ghost" onClick={reset}>Reset</button>
          </div>
        </section>
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Controls & telemetry</h2>
          {sim === 'rover' && (
            <label className="field">
              Cruise speed
              <input type="range" min={0.4} max={2.4} step={0.1} value={roverSpeed} onChange={(event) => setRoverSpeed(Number(event.target.value))} />
            </label>
          )}
          {sim === 'ev' && (
            <>
              <label className="field">
                Vehicle
                <select value={evType} onChange={(event) => setEvType(event.target.value)}>
                  <option value="car">Car</option>
                  <option value="truck">Truck</option>
                  <option value="semi">Semi</option>
                  <option value="trailer">Trailer combo</option>
                  <option value="train">Electric train</option>
                </select>
              </label>
              <label className="field">
                Battery kWh
                <input type="number" value={evKwh} onChange={(event) => setEvKwh(Number(event.target.value))} />
              </label>
              <label className="field">
                Speed mph
                <input type="range" min={20} max={80} value={evSpeed} onChange={(event) => setEvSpeed(Number(event.target.value))} />
              </label>
              <label className="check-row">
                <input type="checkbox" checked={regen} onChange={(event) => setRegen(event.target.checked)} />
                Regenerative braking
              </label>
            </>
          )}
          {sim === 'hover' && (
            <>
              <label className="field">
                Target altitude
                <input type="range" min={2} max={14} step={0.5} value={hoverTarget} onChange={(event) => setHoverTarget(Number(event.target.value))} />
              </label>
              <label className="field">Kp<input type="number" step={0.1} value={kp} onChange={(event) => setKp(Number(event.target.value))} /></label>
              <label className="field">Ki<input type="number" step={0.05} value={ki} onChange={(event) => setKi(Number(event.target.value))} /></label>
              <label className="field">Kd<input type="number" step={0.1} value={kd} onChange={(event) => setKd(Number(event.target.value))} /></label>
            </>
          )}
          <div ref={hostRef} />
          {sim === 'code' && (
            <>
              <CodeEditor label="Controller function" value={controlCode} onChange={setControlCode} minHeight={180} />
              <button
                className="ghost"
                onClick={() => {
                  void sandboxRef.current?.loadControl(controlCode).then((result) => {
                    setCodeStatus(result.error ?? 'Controller loaded in the sandboxed runner.')
                  })
                }}
              >
                Load controller
              </button>
              <p className="muted">{codeStatus}</p>
            </>
          )}
          <div className="telemetry">
            {Object.entries(telemetry).map(([key, value]) => (
              <div className="metric" key={key}>
                <span>{key}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
