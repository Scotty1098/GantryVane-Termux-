export const WATCH_BANNER = 'SIMULATED EDUCATIONAL DEMO — Scripted Coding Walkthroughs (Not Live Model Inference or Shell Execution)'
export const PAIR_BANNER = 'SIMULATED PAIR-CODING DEMO — Not Live Grok or Live Multi-Agent Inference'
export const PAIR_ROLES = {
  planner: 'Grok Prototype (Planner / Reviewer)',
  builder: 'GantryVane AI (Builder / Tester)',
} as const
export type PairRole = (typeof PAIR_ROLES)[keyof typeof PAIR_ROLES]

export const WATCH_PHASES = [
  'Understand Task',
  'Plan',
  'Write Code',
  'Static Check',
  'Mock Test',
  'Catch & Fix Bug',
  'Final Review',
] as const

export type WatchPhase = (typeof WATCH_PHASES)[number]
export type WatchStatus = 'INFO' | 'PASS' | 'WARN' | 'FIXED'

export type WatchStep = {
  phase: WatchPhase
  title: string
  explanation: string
  code: string
  console: string[]
  status: WatchStatus
  fixLines: number[]
  role?: PairRole
}

export type WatchSession = {
  id: string
  title: string
  language: string
  filename: string
  summary: string
  steps: WatchStep[]
}

function step(phase: WatchPhase, title: string, explanation: string, code: string, status: WatchStatus, consoleLines: string[], fixLines: number[] = [], role?: PairRole): WatchStep {
  return { phase, title, explanation, code, status, console: consoleLines, fixLines, role }
}

export function pairRoleFor(stepItem: WatchStep): PairRole {
  if (stepItem.role) return stepItem.role
  if (stepItem.phase === 'Write Code' || stepItem.phase === 'Mock Test' || stepItem.phase === 'Catch & Fix Bug') return PAIR_ROLES.builder
  return PAIR_ROLES.planner
}

const TS_BUG = `export function orbitalDeltaV(isp: number, mass0: number, massF: number): number {
  return isp * 9.80665 * Math.log(mass0 / massF)
}
`

const TS_FIXED = `export function orbitalDeltaV(isp: number, mass0: number, massF: number): number | null {
  if (![isp, mass0, massF].every(Number.isFinite)) return null
  if (isp <= 0 || massF <= 0 || mass0 <= massF) return null
  const deltaV = isp * 9.80665 * Math.log(mass0 / massF)
  return Number.isFinite(deltaV) ? deltaV : null
}
`

const PY_BUG = `def thermal_alert(temp_c, threshold_c=60):
    if temp_c >= threshold_c:
        return "ALERT"
    return "OK"
`

const PY_FIXED = `def thermal_alert(temp_c, threshold_c=60, hysteresis_c=3, armed=True):
    if not armed:
        return "OK"
    if temp_c >= threshold_c:
        return "ALERT"
    if temp_c >= threshold_c - hysteresis_c:
        return "HOLD"
    return "OK"
`

const HTML_BUG = `<section class="solar-card">
  <img src="sun.svg">
  <h2>Solar status</h2>
  <p class="pulse">Array output is a local estimate.</p>
</section>
`

const HTML_FIXED = `<main>
  <section class="solar-card" aria-labelledby="solar-title">
    <img src="sun.svg" alt="Simple sun mark for the solar estimate card">
    <h2 id="solar-title">Solar status</h2>
    <p class="pulse">Array output is a local estimate.</p>
  </section>
</main>
<style>
  @media (prefers-reduced-motion: reduce) {
    .pulse { animation: none; }
  }
</style>
`

const RUST_BUG = `#![forbid(unsafe_code)]

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Estop {
    Running,
    Stopped,
}

fn apply(state: Estop, pressed: bool) -> Estop {
    if pressed { Estop::Stopped } else { state }
}
`

const RUST_FIXED = `#![forbid(unsafe_code)]

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Estop {
    Running,
    Stopped,
}

fn apply(state: Estop, pressed: bool, reset: bool) -> Estop {
    match (state, pressed, reset) {
        (_, true, _) => Estop::Stopped,
        (Estop::Stopped, false, true) => Estop::Running,
        (current, false, _) => current,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn press_stops_and_reset_needs_clear_button() {
        assert_eq!(apply(Estop::Running, true, false), Estop::Stopped);
        assert_eq!(apply(Estop::Stopped, false, false), Estop::Stopped);
        assert_eq!(apply(Estop::Stopped, false, true), Estop::Running);
    }
}
`

const GO_BUG = `package main

import (
    "net/http"
)

func health(w http.ResponseWriter, r *http.Request) {
    w.Write([]byte("ok"))
}

func main() {
    http.HandleFunc("/health", health)
    http.ListenAndServe(":8080", nil)
}
`

const GO_FIXED = `package main

import (
    "log"
    "net/http"
    "time"
)

func health(w http.ResponseWriter, r *http.Request) {
    if r.Method != http.MethodGet {
        http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
        return
    }
    w.Header().Set("Content-Type", "text/plain; charset=utf-8")
    if _, err := w.Write([]byte("ok")); err != nil {
        log.Printf("health write failed: %v", err)
    }
}

func main() {
    mux := http.NewServeMux()
    mux.HandleFunc("/health", health)
    server := &http.Server{
        Addr:              ":8080",
        Handler:           mux,
        ReadHeaderTimeout: 5 * time.Second,
        ReadTimeout:       10 * time.Second,
        WriteTimeout:      10 * time.Second,
        IdleTimeout:       60 * time.Second,
    }
    if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
        log.Fatal(err)
    }
}
`

const ASM_SOURCE = `count = 0
while photo_eye:
    count = count + 1
print count
`

const ASM_ASM = `; GV-16 conveyor photo-eye counter
LOAD photo
ADD count
STORE count
PRINT count
HALT
`

const ASM_HEX = `10 37
20 01
11 20
30 20
FF 00
`

const ASM_BIN = `00010000 00110111
00100000 00000001
00010001 00100000
00110000 00100000
11111111 00000000
`

export const WATCH_SESSIONS: WatchSession[] = [
  {
    id: 'ts-delta-v',
    title: 'Safe Orbital Δv Calculator',
    language: 'TypeScript',
    filename: 'orbitalDeltaV.ts',
    summary: 'Catches NaN, Infinity, and zero-mass edge cases, then fixes the calculator.',
    steps: [
      step('Understand Task', 'Name the edge cases', 'The calculator must return a finite delta-v or refuse bad inputs. Zero final mass, swapped masses, NaN, and Infinity are unsafe to treat as real results.', '', 'INFO', ['Task: safe educational delta-v helper. No live telemetry.']),
      step('Plan', 'Guard first, then compute', 'Plan: reject non-finite numbers, reject non-positive final mass, reject mass ratios that are not greater than 1, then return a finite result.', '', 'INFO', ['Plan recorded. No code executed.']),
      step('Write Code', 'Draft the rocket equation', 'The first draft uses the Tsiolkovsky form. It does not yet reject bad masses.', TS_BUG, 'INFO', ['Draft written in the replay editor.']),
      step('Static Check', 'Look for missing guards', 'A static read shows Math.log can receive 0, a negative ratio, or NaN. The return type also hides failure.', TS_BUG, 'WARN', ['WARN: no finite-number guard', 'WARN: massF <= 0 is unchecked', 'WARN: return type is always number']),
      step('Mock Test', 'Replay sample inputs', 'Mock tests are pre-authored. They are not a live test runner.', TS_BUG, 'WARN', ['MOCK orbitalDeltaV(300, 1000, 500) -> 2039.6 PASS', 'MOCK orbitalDeltaV(300, 1000, 0) -> Infinity WARN', 'MOCK orbitalDeltaV(NaN, 1000, 500) -> NaN WARN']),
      step('Catch & Fix Bug', 'Add finite and mass guards', 'The fix returns null for unsafe inputs and keeps the educational equation for valid masses.', TS_FIXED, 'FIXED', ['FIXED: non-finite inputs return null', 'FIXED: zero or swapped masses return null', 'PASS: valid sample still returns a finite delta-v'], [2, 3, 4, 5]),
      step('Final Review', 'Keep the helper educational', 'The final helper is a classroom calculator. It is not flight software and does not command a vehicle.', TS_FIXED, 'PASS', ['PASS: review complete', 'Note: simulated walkthrough only']),
    ],
  },
  {
    id: 'py-thermal',
    title: 'Battery Thermal Alert Monitor',
    language: 'Python',
    filename: 'thermal_alert.py',
    summary: 'Adds a missing threshold hysteresis guard during review.',
    steps: [
      step('Understand Task', 'Watch a sample temperature', 'The monitor should flag a high sample temperature and avoid chattering around the threshold. It reads sample numbers only.', '', 'INFO', ['Task: defensive sample monitor. No real battery commands.']),
      step('Plan', 'Add hysteresis and an armed flag', 'Plan: alert at the threshold, hold near the threshold, and stay OK when the monitor is disarmed.', '', 'INFO', ['Plan recorded.']),
      step('Write Code', 'Draft a single threshold', 'The first draft alerts at 60 C and clears as soon as the sample drops below 60 C.', PY_BUG, 'INFO', ['Draft written.']),
      step('Static Check', 'Hysteresis is missing', 'A static read finds no hysteresis and no armed flag, so a noisy sample can chatter.', PY_BUG, 'WARN', ['WARN: no hysteresis_c', 'WARN: no armed guard']),
      step('Mock Test', 'Replay a noisy sample', 'Mock samples hover around the threshold. The draft flips between ALERT and OK.', PY_BUG, 'WARN', ['MOCK 60.0 -> ALERT PASS', 'MOCK 59.6 -> OK WARN', 'MOCK 60.1 -> ALERT WARN']),
      step('Catch & Fix Bug', 'Add hold band and armed flag', 'The review adds a 3 C hold band and an armed flag so the sample monitor stays stable.', PY_FIXED, 'FIXED', ['FIXED: HOLD band added', 'FIXED: disarmed monitor returns OK', 'PASS: noisy sample no longer chatters'], [1, 2, 3, 6, 7]),
      step('Final Review', 'Keep it sample-only', 'The final monitor is defensive sample logic. It does not send commands to a real battery, charger, or vehicle.', PY_FIXED, 'PASS', ['PASS: review complete']),
    ],
  },
  {
    id: 'html-solar',
    title: 'Accessible Solar Status Card',
    language: 'HTML/CSS',
    filename: 'solar-card.html',
    summary: 'Adds semantic landmarks, alt text, and a reduced-motion media query.',
    steps: [
      step('Understand Task', 'Make the card readable', 'The solar status card should use landmarks, describe its image, and respect reduced motion.', '', 'INFO', ['Task: accessible local status card.']),
      step('Plan', 'Landmarks, alt, motion query', 'Plan: wrap the card in main, label the section, add alt text, and stop the pulse animation when reduced motion is requested.', '', 'INFO', ['Plan recorded.']),
      step('Write Code', 'Draft the card', 'The first draft shows the card but leaves out alt text, a landmark, and a motion query.', HTML_BUG, 'INFO', ['Draft written.']),
      step('Static Check', 'Accessibility gaps', 'A static read finds a missing alt attribute, no main landmark, and an always-on pulse class.', HTML_BUG, 'WARN', ['WARN: img missing alt', 'WARN: no main landmark', 'WARN: pulse ignores reduced motion']),
      step('Mock Test', 'Checklist review', 'The mock checklist is pre-authored. It is not a live accessibility scanner.', HTML_BUG, 'WARN', ['MOCK landmark check WARN', 'MOCK alt check WARN', 'MOCK reduced-motion check WARN']),
      step('Catch & Fix Bug', 'Add the missing accessibility pieces', 'The fix adds main, a labelled section, alt text, and a reduced-motion rule.', HTML_FIXED, 'FIXED', ['FIXED: alt text added', 'FIXED: main landmark added', 'FIXED: reduced-motion query added'], [1, 3, 4, 10, 11, 12]),
      step('Final Review', 'Keep the card local', 'The final card is a local educational status display. It is not a live solar inverter readout.', HTML_FIXED, 'PASS', ['PASS: review complete']),
    ],
  },
  {
    id: 'rust-estop',
    title: 'Robotics E-Stop State Machine',
    language: 'Rust',
    filename: 'estop.rs',
    summary: 'Uses forbid(unsafe_code), enum transitions, and unit tests.',
    steps: [
      step('Understand Task', 'Stop and stay stopped', 'An emergency stop should enter Stopped and stay there until a deliberate reset after the button is clear.', '', 'INFO', ['Task: classroom state machine. No real robot control.']),
      step('Plan', 'Enum, match, tests', 'Plan: forbid unsafe code, model Running and Stopped, and test press, hold, and reset.', '', 'INFO', ['Plan recorded.']),
      step('Write Code', 'Draft a one-way stop', 'The first draft stops on press but has no reset rule and no tests.', RUST_BUG, 'INFO', ['Draft written.']),
      step('Static Check', 'Reset path is missing', 'A static read finds no reset input and no unit tests.', RUST_BUG, 'WARN', ['WARN: reset transition missing', 'WARN: no unit tests']),
      step('Mock Test', 'Replay transitions', 'Mock transitions show the draft cannot return to Running after a stop.', RUST_BUG, 'WARN', ['MOCK press -> Stopped PASS', 'MOCK reset while stopped -> still Stopped WARN']),
      step('Catch & Fix Bug', 'Add reset rule and tests', 'The fix adds a reset input, keeps the machine stopped until reset, and adds unit tests.', RUST_FIXED, 'FIXED', ['FIXED: reset requires a clear button', 'FIXED: unit tests added', 'PASS: press, hold, and reset cases'], [8, 9, 10, 11, 12, 16, 17, 18, 19, 20]),
      step('Final Review', 'Keep unsafe code forbidden', 'The final sketch forbids unsafe code and stays a classroom state machine.', RUST_FIXED, 'PASS', ['PASS: review complete', '#![forbid(unsafe_code)] remains in place']),
    ],
  },
  {
    id: 'go-health',
    title: 'Hardened HTTP Health Endpoint',
    language: 'Go',
    filename: 'health.go',
    summary: 'Adds server timeouts and graceful error handling.',
    steps: [
      step('Understand Task', 'A small health check', 'The endpoint should answer GET /health and refuse other methods. The server should not hang without timeouts.', '', 'INFO', ['Task: local teaching server sketch. Not deployed by this tab.']),
      step('Plan', 'Timeouts and method check', 'Plan: check the method, set timeouts, and log a write error instead of ignoring it.', '', 'INFO', ['Plan recorded.']),
      step('Write Code', 'Draft a bare listener', 'The first draft writes ok and starts a server with no timeouts.', GO_BUG, 'INFO', ['Draft written.']),
      step('Static Check', 'Timeouts and errors missing', 'A static read finds no method check, ignored write error, and no server timeouts.', GO_BUG, 'WARN', ['WARN: ListenAndServe has no timeouts', 'WARN: write error ignored', 'WARN: any method is accepted']),
      step('Mock Test', 'Replay request cases', 'Mock cases are pre-authored. This tab does not start a real server.', GO_BUG, 'WARN', ['MOCK GET /health -> ok PASS', 'MOCK POST /health -> still ok WARN', 'MOCK slow client -> no timeout WARN']),
      step('Catch & Fix Bug', 'Add timeouts and method handling', 'The fix adds GET-only handling, write-error logging, and read, write, and idle timeouts.', GO_FIXED, 'FIXED', ['FIXED: non-GET returns 405', 'FIXED: server timeouts added', 'FIXED: write error is logged'], [9, 10, 11, 12, 16, 17, 24, 25, 26, 27, 28]),
      step('Final Review', 'Keep it a sketch', 'The final sketch is teaching code. This tab does not compile or run a Go server.', GO_FIXED, 'PASS', ['PASS: review complete']),
    ],
  },
  {
    id: 'gv16-counter',
    title: 'Conveyor Photo-Eye Counter',
    language: 'Toy Assembly (GV-16)',
    filename: 'photo-eye.gv16',
    summary: 'Shows Source, Assembly, Hex, and Binary steps for a toy counter.',
    steps: [
      step('Understand Task', 'Count photo-eye pulses', 'The toy counter should add one when the classroom photo-eye sketch is active. It does not drive a real belt.', '', 'INFO', ['Task: GV-16 teaching pipeline.']),
      step('Plan', 'Source to binary', 'Plan: write a tiny source sketch, then show assembly, hex, and binary for the same idea.', '', 'INFO', ['Plan recorded.']),
      step('Write Code', 'Show the source sketch', 'The source step is a classroom counter, not a production PLC program.', ASM_SOURCE, 'INFO', ['Source sketch shown.']),
      step('Static Check', 'Map source to assembly', 'The assembly view uses the toy GV-16 mnemonics from Machine Code Lab.', ASM_ASM, 'PASS', ['PASS: source mapped to toy assembly', 'Note: not real x86 or ARM']),
      step('Mock Test', 'Show hex words', 'Hex is a teaching view of the same toy instructions.', ASM_HEX, 'PASS', ['PASS: hex view ready', 'MOCK count step is deterministic']),
      step('Catch & Fix Bug', 'Show binary and halt', 'The binary view includes a halt word so the toy sketch does not run forever in the lesson.', ASM_BIN, 'FIXED', ['FIXED: halt word shown in binary', 'PASS: pipeline stages stay aligned'], [5]),
      step('Final Review', 'Keep the ISA educational', 'The final walkthrough stays inside the toy GV-16 teaching ISA. It does not execute native machine code on this device.', ASM_BIN, 'PASS', ['PASS: review complete', 'Open Machine Code Lab for the interactive toy CPU']),
    ],
  },
]

const PACK_BUG = `export function previewLessonPack(raw: string) {
  const pack = JSON.parse(raw)
  return pack.lessons.length
}
`

const PACK_FIXED = `export function previewLessonPack(raw: string): { ok: true; count: number } | { ok: false; error: string } {
  if (raw.length > 200_000) return { ok: false, error: 'Pack is larger than 200 KB.' }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, error: 'Not valid JSON.' }
  }
  if (!parsed || typeof parsed !== 'object') return { ok: false, error: 'Schema is not valid.' }
  const pack = parsed as { format?: unknown; version?: unknown; lessons?: unknown }
  if (pack.format !== 'gantryvane-lesson-pack' || pack.version !== 1 || !Array.isArray(pack.lessons)) {
    return { ok: false, error: 'Use gantryvane-lesson-pack version 1.' }
  }
  if (pack.lessons.length < 1 || pack.lessons.length > 12) return { ok: false, error: 'A pack needs 1 to 12 lessons.' }
  return { ok: true, count: pack.lessons.length }
}
`

const PID_BUG = `export function hoverPid(error: number, integral: number, kp: number, ki: number) {
  const nextIntegral = integral + error
  return { output: kp * error + ki * nextIntegral, integral: nextIntegral }
}
`

const PID_FIXED = `export function hoverPid(error: number, integral: number, kp: number, ki: number, limit = 1) {
  if (![error, integral, kp, ki, limit].every(Number.isFinite) || limit <= 0) {
    return { output: 0, integral: 0 }
  }
  const tentative = integral + error
  const unsaturated = kp * error + ki * tentative
  const output = Math.max(-limit, Math.min(limit, unsaturated))
  const windingUp = (unsaturated > limit && error > 0) || (unsaturated < -limit && error < 0)
  return { output, integral: windingUp ? integral : tentative }
}
`

export const PAIR_SESSIONS: WatchSession[] = [
  {
    id: 'pair-pack-validator',
    title: 'Safe Lesson Pack JSON Validator',
    language: 'TypeScript',
    filename: 'previewLessonPack.ts',
    summary: 'Pair replay: strict schema check, rejects unsafe or oversized fields, then mock tests pass.',
    steps: [
      step('Understand Task', 'Outline the validator', 'Grok Prototype outlines a local lesson-pack preview: parse JSON, check the schema, and reject oversized text. No live model call.', '', 'INFO', ['Planner: define schema and size limits.'], [], PAIR_ROLES.planner),
      step('Plan', 'List reject cases', 'Grok Prototype flags missing format, wrong version, empty lessons, and oversized packs as reject cases.', '', 'INFO', ['Planner: reject unsafe or oversized fields.'], [], PAIR_ROLES.planner),
      step('Write Code', 'Type the first draft', 'GantryVane AI types a short draft that parses JSON and returns a lesson count.', PACK_BUG, 'INFO', ['Builder: draft typed in the replay editor.'], [], PAIR_ROLES.builder),
      step('Static Check', 'Review the draft', 'Grok Prototype reviews the draft and flags missing schema checks and no size limit.', PACK_BUG, 'WARN', ['WARN: no size limit', 'WARN: format and version unchecked', 'WARN: JSON.parse errors uncaught'], [], PAIR_ROLES.planner),
      step('Mock Test', 'Run mock checks', 'GantryVane AI runs deterministic mock checks. They are pre-authored, not a live test runner.', PACK_BUG, 'WARN', ['MOCK valid pack -> count PASS', 'MOCK oversized text -> accepted WARN', 'MOCK bad JSON -> throws WARN'], [], PAIR_ROLES.builder),
      step('Catch & Fix Bug', 'Patch the flagged issues', 'GantryVane AI patches the validator with JSON.parse guards, schema checks, and a 200 KB limit.', PACK_FIXED, 'FIXED', ['FIXED: oversized packs rejected', 'FIXED: schema and version required', 'PASS: valid pack preview count'], [2, 3, 7, 8, 9, 12, 13, 14], PAIR_ROLES.builder),
      step('Final Review', 'Sign off the validator', 'Grok Prototype signs off. The helper is a local teaching validator and does not call a live API. GantryVane AI prints the final diff summary.', PACK_FIXED, 'PASS', ['PASS: review complete', 'Diff summary: added size, schema, and parse guards'], [], PAIR_ROLES.planner),
    ],
  },
  {
    id: 'pair-hover-pid',
    title: 'Hover PID Anti-Windup Fix',
    language: 'TypeScript',
    filename: 'hoverPid.ts',
    summary: 'Pair replay: catches integral wind-up and a NaN clamp bug, then checks a stable altitude trace.',
    steps: [
      step('Understand Task', 'Name the hover risks', 'Grok Prototype outlines a classroom hover PID: keep altitude error bounded and refuse non-finite inputs.', '', 'INFO', ['Planner: educational hover loop only.'], [], PAIR_ROLES.planner),
      step('Plan', 'Require clamp and anti-windup', 'Grok Prototype flags integral wind-up and NaN output as the review targets.', '', 'INFO', ['Planner: clamp output and freeze integral when saturated.'], [], PAIR_ROLES.planner),
      step('Write Code', 'Type the first PID step', 'GantryVane AI types a short PID draft that always accumulates integral error.', PID_BUG, 'INFO', ['Builder: draft typed.'], [], PAIR_ROLES.builder),
      step('Static Check', 'Flag wind-up and NaN', 'Grok Prototype reviews the draft: no output clamp, no anti-windup, and NaN can pass through.', PID_BUG, 'WARN', ['WARN: integral wind-up possible', 'WARN: output not clamped', 'WARN: NaN inputs unchecked'], [], PAIR_ROLES.planner),
      step('Mock Test', 'Replay a saturated step', 'GantryVane AI runs mock altitude samples. The draft keeps growing the integral after saturation.', PID_BUG, 'WARN', ['MOCK small error -> finite PASS', 'MOCK saturated error -> integral grows WARN', 'MOCK NaN error -> NaN WARN'], [], PAIR_ROLES.builder),
      step('Catch & Fix Bug', 'Patch clamp and anti-windup', 'GantryVane AI adds finite checks, output clamping, and anti-windup so a saturated step does not keep winding the integral.', PID_FIXED, 'FIXED', ['FIXED: NaN inputs return a safe zero', 'FIXED: output clamped', 'FIXED: integral freezes while saturated', 'PASS: mock altitude trace stays bounded'], [2, 3, 4, 6, 7, 8], PAIR_ROLES.builder),
      step('Final Review', 'Sign off the hover helper', 'Grok Prototype signs off the classroom helper. It is not certified flight-controller code. GantryVane AI prints the final diff summary.', PID_FIXED, 'PASS', ['PASS: review complete', 'Diff summary: added finite guard, clamp, and anti-windup'], [], PAIR_ROLES.planner),
    ],
  },
]

export function sessionById(id: string, pair = false): WatchSession {
  const list = pair ? PAIR_SESSIONS : WATCH_SESSIONS
  return list.find((item) => item.id === id) ?? list[0]
}

export function lineDiff(previous: string, current: string): { text: string; kind: 'same' | 'add' | 'del' }[] {
  const before = previous.split('\n')
  const after = current.split('\n')
  const rows: { text: string; kind: 'same' | 'add' | 'del' }[] = []
  const max = Math.max(before.length, after.length)
  for (let index = 0; index < max; index += 1) {
    const left = before[index]
    const right = after[index]
    if (left === right && right !== undefined) rows.push({ text: right, kind: 'same' })
    else {
      if (left !== undefined) rows.push({ text: left, kind: 'del' })
      if (right !== undefined) rows.push({ text: right, kind: 'add' })
    }
  }
  return rows
}
