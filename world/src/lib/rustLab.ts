export type RustTemplate = {
  id: string
  name: string
  kind: 'rs' | 'toml'
  script: string
}

export type RustFinding = {
  id: string
  line: number
  severity: 'high' | 'medium' | 'low'
  title: string
  tip: string
}

export type RustBuilderOptions = {
  manifest: boolean
  forbidUnsafe: boolean
  deriveDebug: boolean
  testModule: boolean
}

export const CARGO_STARTER = `[package]
name = "gantryvane-sample"
version = "0.1.0"
edition = "2024"

[dependencies]
`

export const RUST_TEMPLATES: RustTemplate[] = [
  {
    id: 'cli',
    name: 'Safe CLI',
    kind: 'rs',
    script: `use std::env;
use std::fs;
use std::io;

fn read_file(path: &str) -> Result<String, io::Error> {
    fs::read_to_string(path)
}

fn main() -> Result<(), io::Error> {
    let path = env::args().nth(1).unwrap_or_else(|| "sample.txt".to_string());
    let text = read_file(&path)?;
    println!("bytes={}", text.len());
    Ok(())
}
`,
  },
  {
    id: 'state',
    name: 'State machine',
    kind: 'rs',
    script: `enum RelayState {
    Idle,
    Running { hop: u8 },
    Failed { reason: String },
}

fn describe(state: &RelayState) -> String {
    match state {
        RelayState::Idle => "waiting".to_string(),
        RelayState::Running { hop } => format!("hop {hop}"),
        RelayState::Failed { reason } => reason.clone(),
    }
}
`,
  },
  {
    id: 'nostd',
    name: 'no_std sketch',
    kind: 'rs',
    script: `#![no_std]
#![no_main]

// Embedded sketch only. This prototype does not flash a microcontroller.
#[no_mangle]
pub extern "C" fn gpio_next(pin_high: bool) -> u8 {
    if pin_high { 1 } else { 0 }
}
`,
  },
  {
    id: 'pid',
    name: 'Robotics PID',
    kind: 'rs',
    script: `struct Pid {
    kp: f64,
    ki: f64,
    kd: f64,
    integral: f64,
    previous: f64,
}

fn pid_step(pid: &mut Pid, error: f64, dt: f64) -> f64 {
    pid.integral += error * dt;
    let derivative = (error - pid.previous) / dt;
    pid.previous = error;
    pid.kp * error + pid.ki * pid.integral + pid.kd * derivative
}
`,
  },
  {
    id: 'ev',
    name: 'EV telemetry tests',
    kind: 'rs',
    script: `struct PackTelemetry {
    voltage: f64,
    state_of_charge: f64,
}

fn is_low(sample: &PackTelemetry) -> bool {
    sample.state_of_charge < 0.15
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn low_pack_is_flagged() {
        let sample = PackTelemetry { voltage: 320.0, state_of_charge: 0.10 };
        assert!(is_low(&sample));
    }
}
`,
  },
  {
    id: 'tokio',
    name: 'Tokio task sketch',
    kind: 'rs',
    script: `// Async sketch only. This prototype does not start a Tokio runtime.
async fn read_sample() -> Result<f64, &'static str> {
    Ok(1.0)
}

async fn run_once() -> Result<(), &'static str> {
    let value = read_sample().await?;
    println!("sample={value}");
    Ok(())
}
`,
  },
  {
    id: 'cargo',
    name: 'Cargo.toml starter',
    kind: 'toml',
    script: CARGO_STARTER,
  },
]

export const RUST_CHEATSHEET = [
  { title: 'Ownership and borrowing', body: 'Each value has one owner. Borrow with &T or &mut T instead of copying or moving unless you mean to.' },
  { title: 'Lifetimes', body: 'A lifetime says how long a borrow stays valid. Prefer owned values when a borrow would outlive its source.' },
  { title: 'Option, Result, and ?', body: 'Option is Some or None. Result is Ok or Err. The ? operator returns early on Err or None in a compatible function.' },
  { title: 'Traits and generics', body: 'Traits describe shared behavior. Generics keep one function working across types without turning checks off.' },
  { title: 'cargo clippy, test, and fmt', body: 'Run cargo fmt, cargo clippy, and cargo test on your machine. This browser does not invoke cargo.' },
  { title: 'no_std embedded', body: 'no_std builds without the standard library for microcontrollers. Flash and board setup happen outside this prototype.' },
  { title: 'Tokio async', body: 'Tokio runs async tasks. A sketch here does not start a runtime or open network sockets.' },
  { title: 'Axum web', body: 'Axum is a web framework on Tokio. A production service would run on a backend, not in this tab.' },
]

function lineNumber(script: string, index: number): number {
  return script.slice(0, index).split('\n').length
}

export function checkRustScript(script: string): RustFinding[] {
  const findings: RustFinding[] = []
  const rules: { id: string; severity: RustFinding['severity']; title: string; tip: string; pattern: RegExp }[] = [
    { id: 'unsafe', severity: 'high', title: 'unsafe block', tip: 'unsafe turns off some compiler checks. Prefer safe APIs, and add #![forbid(unsafe_code)] when the crate should reject unsafe.', pattern: /unsafe\s*\{/ },
    { id: 'unwrap', severity: 'medium', title: '.unwrap()', tip: 'unwrap panics on None or Err. Prefer ?, match, or unwrap_or_default.', pattern: /\.unwrap\s*\(/ },
    { id: 'transmute', severity: 'high', title: 'transmute', tip: 'transmute reinterprets bits and can cause undefined behavior. Use a safe conversion.', pattern: /\btransmute\b/ },
    { id: 'forget', severity: 'high', title: 'std::mem::forget', tip: 'forget skips destructors and can leak resources. Let the value drop normally.', pattern: /std::mem::forget|\bmem::forget\b/ },
    { id: 'shell', severity: 'high', title: 'Command::new("sh")', tip: 'Starting a shell can run untrusted text. Call a specific program with separate arguments.', pattern: /Command::new\s*\(\s*"sh"\s*\)/ },
    { id: 'todo', severity: 'medium', title: 'todo! or unimplemented!', tip: 'These macros panic at runtime. Return an error or finish the branch before shipping.', pattern: /\b(?:todo|unimplemented)!\s*\(/ },
    { id: 'println-secret', severity: 'high', title: 'println! of a secret', tip: 'Do not print passwords, tokens, or keys. Log a redacted status instead.', pattern: /println!\s*\([^)]*(?:password|secret|token|api[_-]?key)/i },
    { id: 'secret', severity: 'high', title: 'Hardcoded token or key', tip: 'Remove tokens and keys from source. Load them from the environment on the machine that runs the program.', pattern: /(api[_-]?key|secret|password|token)\s*=\s*"[^"]{6,}"|AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9]{16,}/i },
  ]

  for (const rule of rules) {
    const match = rule.pattern.exec(script)
    if (!match || match.index === undefined) continue
    findings.push({
      id: rule.id,
      line: lineNumber(script, match.index),
      severity: rule.severity,
      title: rule.title,
      tip: rule.tip,
    })
  }

  const expectPattern = /\.expect\s*\(\s*"([^"]*)"\s*\)/g
  for (const match of script.matchAll(expectPattern)) {
    const reason = match[1] ?? ''
    if (reason.trim().split(/\s+/).length < 3) {
      findings.push({
        id: `expect-${match.index}`,
        line: lineNumber(script, match.index ?? 0),
        severity: 'medium',
        title: '.expect( without a reason note',
        tip: 'expect panics. Prefer ?, or write a reason that says why the value must be present.',
      })
    }
  }
  if (/\.expect\s*\(/.test(script) && ![...script.matchAll(expectPattern)].length) {
    const index = script.search(/\.expect\s*\(/)
    findings.push({
      id: 'expect-bare',
      line: lineNumber(script, Math.max(0, index)),
      severity: 'medium',
      title: '.expect( without a reason note',
      tip: 'expect panics. Prefer ?, match, or unwrap_or_default, and include a clear reason if expect is truly required.',
    })
  }

  return findings
}

export function applyRustBuilder(script: string, options: RustBuilderOptions): string {
  if (options.manifest) return CARGO_STARTER
  let next = script.trimEnd() + '\n'
  if (options.forbidUnsafe && !next.includes('#![forbid(unsafe_code)]')) {
    next = `#![forbid(unsafe_code)]\n${next}`
  }
  if (options.deriveDebug && next.includes('struct ') && !next.includes('#[derive(Debug, Clone)]')) {
    next = next.replace(/struct /, '#[derive(Debug, Clone)]\nstruct ')
  }
  if (options.testModule && !next.includes('#[cfg(test)]')) {
    next += `\n#[cfg(test)]\nmod tests {\n    #[test]\n    fn sample_is_ready() {\n        assert!(true);\n    }\n}\n`
  }
  return next
}
