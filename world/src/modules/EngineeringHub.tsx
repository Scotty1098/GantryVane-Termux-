import { useMemo, useState } from 'react'
import { cushionPressurePa, hoverThrustToWeight } from '../lib/hoverPhysics'
import { pickSection } from '../lib/sectionJump'

function finite(value: number): boolean {
  return Number.isFinite(value)
}

function positive(value: number): boolean {
  return Number.isFinite(value) && value > 0
}

function show(value: number, digits: number, suffix = ''): string {
  return Number.isFinite(value) ? `${value.toFixed(digits)}${suffix}` : 'Enter a valid positive value'
}

export function EngineeringHub() {
  const [topic, setTopic] = useState<'robotics' | 'ev' | 'hover'>(() => pickSection(['robotics', 'ev', 'hover'] as const, 'robotics'))
  const [wheel, setWheel] = useState(0.08)
  const [rpm, setRpm] = useState(120)
  const [track, setTrack] = useState(0.32)
  const [leftRpm, setLeftRpm] = useState(100)
  const [rightRpm, setRightRpm] = useState(130)
  const [kp, setKp] = useState(1.2)
  const [error, setError] = useState(4)
  const [kwh, setKwh] = useState(90)
  const [whMile, setWhMile] = useState(310)
  const [payload, setPayload] = useState(1.15)
  const [regenEff, setRegenEff] = useState(0.62)
  const [brakeKj, setBrakeKj] = useState(180)
  const [chargerKw, setChargerKw] = useState(150)
  const [weight, setWeight] = useState(1800)
  const [area, setArea] = useState(6.5)
  const [thrust, setThrust] = useState(14000)
  const [mass, setMass] = useState(900)

  const robot = useMemo(() => {
    const speed = finite(wheel) && finite(rpm) ? (rpm / 60) * 2 * Math.PI * wheel : Number.NaN
    const vL = finite(leftRpm) && finite(wheel) ? (leftRpm / 60) * 2 * Math.PI * wheel : Number.NaN
    const vR = finite(rightRpm) && finite(wheel) ? (rightRpm / 60) * 2 * Math.PI * wheel : Number.NaN
    const v = (vL + vR) / 2
    const omega = finite(track) && track !== 0 ? (vR - vL) / track : Number.NaN
    const pid = finite(kp) && finite(error) ? kp * error : Number.NaN
    return { speed, v, omega, pid }
  }, [wheel, rpm, track, leftRpm, rightRpm, kp, error])

  const ev = useMemo(() => {
    const range = positive(kwh) && positive(whMile) && positive(payload) ? (kwh * 1000) / (whMile * payload) : Number.NaN
    const recovered = finite(brakeKj) && finite(regenEff) ? (brakeKj * regenEff) / 3600 : Number.NaN
    const chargeHours = positive(kwh) && positive(chargerKw) ? kwh / chargerKw : Number.NaN
    return { range, recovered, chargeHours }
  }, [kwh, whMile, payload, regenEff, brakeKj, chargerKw])

  const hover = useMemo(() => {
    const pressure = cushionPressurePa(weight, area)
    const twr = hoverThrustToWeight(thrust, mass)
    return { pressure, twr }
  }, [weight, area, thrust, mass])

  return (
    <div className="stack">
      <div className="banner">Educational engineering notes and calculators. Results are simplified estimates, not certified design values.</div>
      <div className="row">
        <button className={`chip ${topic === 'robotics' ? 'active' : ''}`} onClick={() => setTopic('robotics')}>Robotics</button>
        <button className={`chip ${topic === 'ev' ? 'active' : ''}`} onClick={() => setTopic('ev')}>Electric transport</button>
        <button className={`chip ${topic === 'hover' ? 'active' : ''}`} onClick={() => setTopic('hover')}>Hover vehicles</button>
      </div>

      {topic === 'robotics' && (
        <div className="grid grid-2">
          <section className="panel stack">
            <h2 style={{ margin: 0 }}>Knowledge cards</h2>
            <div className="card"><strong>Kinematics</strong><p>Wheel speed is rpm converted to radians per second times radius. Differential drive uses left and right wheel speeds for linear and angular velocity.</p></div>
            <div className="card"><strong>Sensors</strong><p>LIDAR measures range by time of flight or phase shift. An IMU reports acceleration and rotation rate. Fusion helps when wheels slip.</p></div>
            <div className="card"><strong>PID and actuators</strong><p>PID combines present error, accumulated error, and error change. Motors, servos, and drivers must stay inside current and thermal limits.</p></div>
            <div className="card"><strong>ROS concepts</strong><p>Nodes publish and subscribe to topics. Transforms describe sensor frames. A planner proposes a path and a controller tracks it.</p></div>
          </section>
          <section className="panel stack">
            <h2 style={{ margin: 0 }}>Calculators</h2>
            <label className="field">Wheel radius m<input type="number" step={0.01} value={wheel} onChange={(e) => setWheel(Number(e.target.value))} /></label>
            <label className="field">Wheel rpm<input type="number" value={rpm} onChange={(e) => setRpm(Number(e.target.value))} /></label>
            <div className="metric"><span>Wheel linear speed</span><strong>{show(robot.speed, 2, ' m/s')}</strong></div>
            <label className="field">Track width m<input type="number" step={0.01} value={track} onChange={(e) => setTrack(Number(e.target.value))} /></label>
            <label className="field">Left rpm<input type="number" value={leftRpm} onChange={(e) => setLeftRpm(Number(e.target.value))} /></label>
            <label className="field">Right rpm<input type="number" value={rightRpm} onChange={(e) => setRightRpm(Number(e.target.value))} /></label>
            <div className="metric"><span>Body speed / yaw rate</span><strong>{show(robot.v, 2, ' m/s')} · {show(robot.omega, 2, ' rad/s')}</strong></div>
            <label className="field">Kp<input type="number" step={0.1} value={kp} onChange={(e) => setKp(Number(e.target.value))} /></label>
            <label className="field">Error<input type="number" value={error} onChange={(e) => setError(Number(e.target.value))} /></label>
            <div className="metric"><span>P-only output</span><strong>{show(robot.pid, 2)}</strong></div>
          </section>
        </div>
      )}

      {topic === 'ev' && (
        <div className="grid grid-2">
          <section className="panel stack">
            <h2 style={{ margin: 0 }}>Knowledge cards</h2>
            <div className="card"><strong>Battery and payload</strong><p>Usable kWh divided by Wh per mile gives a first range estimate. Payload, trailer drag, speed, and HVAC raise consumption for cars, trucks, semis, and trailers.</p></div>
            <div className="card"><strong>Regen and charging</strong><p>Regen recovers part of braking energy. DC fast-charge power usually tapers as the pack fills, so a constant-kW estimate is optimistic near the top of the curve.</p></div>
            <div className="card"><strong>Rail</strong><p>Battery trains carry energy onboard and suit unelectrified segments. Catenary trains draw continuous wayside power and avoid large onboard packs, at the cost of overhead infrastructure.</p></div>
          </section>
          <section className="panel stack">
            <h2 style={{ margin: 0 }}>Calculators</h2>
            <button className="ghost" onClick={() => { window.location.hash = '#/battery-lab' }}>Open Battery Lab</button>
            <label className="field">Usable kWh<input type="number" value={kwh} onChange={(e) => setKwh(Number(e.target.value))} /></label>
            <label className="field">Wh per mile<input type="number" value={whMile} onChange={(e) => setWhMile(Number(e.target.value))} /></label>
            <label className="field">Payload / tow factor<input type="number" step={0.01} value={payload} onChange={(e) => setPayload(Number(e.target.value))} /></label>
            <div className="metric"><span>Estimated range</span><strong>{show(ev.range, 0, ' miles')}</strong></div>
            <label className="field">Brake energy kJ<input type="number" value={brakeKj} onChange={(e) => setBrakeKj(Number(e.target.value))} /></label>
            <label className="field">Regen efficiency<input type="number" step={0.01} value={regenEff} onChange={(e) => setRegenEff(Number(e.target.value))} /></label>
            <div className="metric"><span>Recovered energy</span><strong>{show(ev.recovered, 3, ' kWh')}</strong></div>
            <label className="field">Charger kW<input type="number" value={chargerKw} onChange={(e) => setChargerKw(Number(e.target.value))} /></label>
            <div className="metric"><span>Ideal full-charge time</span><strong>{show(ev.chargeHours, 2, ' h')}</strong></div>
          </section>
        </div>
      )}

      {topic === 'hover' && (
        <div className="grid grid-2">
          <section className="panel stack">
            <h2 style={{ margin: 0 }}>Knowledge cards</h2>
            <div className="card"><strong>Hovercraft cushion</strong><p>Cushion pressure is roughly weight divided by cushion area. Lift fans must also replace air leaking under the skirt, so power is more than a static pressure number.</p></div>
            <div className="card"><strong>eVTOL thrust-to-weight</strong><p>Hover needs thrust greater than weight, plus margin for control, wind, and one-motor-out cases on multi-rotor layouts.</p></div>
            <div className="card"><strong>Stability</strong><p>Altitude and attitude loops need sensors, actuators, and enough control authority. Extra mass or weak motors shrink that margin quickly.</p></div>
          </section>
          <section className="panel stack">
            <h2 style={{ margin: 0 }}>Calculators</h2>
            <button className="ghost" onClick={() => { window.location.hash = '#/hover-vehicles' }}>Open Hover Vehicles</button>
            <label className="field">Vehicle weight N<input type="number" value={weight} onChange={(e) => setWeight(Number(e.target.value))} /></label>
            <label className="field">Cushion area m²<input type="number" step={0.1} value={area} onChange={(e) => setArea(Number(e.target.value))} /></label>
            <div className="metric"><span>Approx. cushion pressure</span><strong>{show(hover.pressure, 1, ' Pa')}</strong></div>
            <label className="field">Total thrust N<input type="number" value={thrust} onChange={(e) => setThrust(Number(e.target.value))} /></label>
            <label className="field">Mass kg<input type="number" value={mass} onChange={(e) => setMass(Number(e.target.value))} /></label>
            <div className="metric"><span>Thrust-to-weight</span><strong>{show(hover.twr, 2)}</strong></div>
          </section>
        </div>
      )}
    </div>
  )
}
