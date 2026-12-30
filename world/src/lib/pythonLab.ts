export type PythonTemplate = {
  id: string
  name: string
  script: string
}

export type PythonFinding = {
  id: string
  line: number
  severity: 'high' | 'medium' | 'low'
  title: string
  tip: string
}

export type PythonBuilderOptions = {
  typeHints: boolean
  loggingSetup: boolean
  tryExcept: boolean
  docstring: boolean
  mainGuard: boolean
}

export const PYTHON_TEMPLATES: PythonTemplate[] = [
  {
    id: 'cli',
    name: 'CLI with argparse',
    script: `"""Sample command-line helper."""

import argparse


def main() -> None:
    parser = argparse.ArgumentParser(description="Count lines in a text file")
    parser.add_argument("path", help="Path to a local text file")
    args = parser.parse_args()
    with open(args.path, encoding="utf-8") as handle:
        print(sum(1 for _ in handle))


if __name__ == "__main__":
    main()
`,
  },
  {
    id: 'csv',
    name: 'CSV helper',
    script: `"""Summarize a local CSV file."""

import csv
from pathlib import Path


def summarize(path: Path) -> None:
    with path.open(newline="", encoding="utf-8") as handle:
        rows = list(csv.DictReader(handle))
    print(f"Rows: {len(rows)}")
    if rows:
        print("Columns:", ", ".join(rows[0].keys()))


if __name__ == "__main__":
    summarize(Path("sample.csv"))
`,
  },
  {
    id: 'fastapi',
    name: 'FastAPI JSON sketch',
    script: `"""JSON API sketch. This prototype does not start a server."""

from fastapi import FastAPI

app = FastAPI()


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "source": "sample"}
`,
  },
  {
    id: 'robotics',
    name: 'Async robotics loop',
    script: `"""Sample async control loop. No hardware is connected."""

import asyncio


async def read_sensor() -> float:
    return 1.0


async def control_loop(steps: int = 3) -> None:
    for step in range(steps):
        reading = await read_sensor()
        print(f"step={step} reading={reading}")
        await asyncio.sleep(0)


if __name__ == "__main__":
    asyncio.run(control_loop())
`,
  },
  {
    id: 'ev',
    name: 'EV range calculator',
    script: `"""Educational EV range estimate."""


def range_miles(kwh: float, wh_per_mile: float) -> float:
    if kwh <= 0 or wh_per_mile <= 0:
        raise ValueError("Capacity and consumption must be positive")
    return (kwh * 1000) / wh_per_mile


if __name__ == "__main__":
    print(round(range_miles(75, 280), 1))
`,
  },
  {
    id: 'pytest',
    name: 'pytest starter',
    script: `"""Unit test starter. Run pytest on your own machine."""


def add(left: int, right: int) -> int:
    return left + right


def test_add() -> None:
    assert add(2, 3) == 5
`,
  },
  {
    id: 'logs',
    name: 'Defensive log analyzer',
    script: `"""Count failed-login lines in a local log. Defensive review only."""

from pathlib import Path


def count_failures(path: Path) -> int:
    text = path.read_text(encoding="utf-8")
    return sum(1 for line in text.splitlines() if "failed login" in line.lower())


if __name__ == "__main__":
    print(count_failures(Path("auth.log")))
`,
  },
]

export const PYTHON_ECOSYSTEM = [
  { title: 'Python 3 core', body: 'The standard library covers files, CSV, JSON, argparse, asyncio, and pathlib. Start here before adding packages.' },
  { title: 'MicroPython / CircuitPython', body: 'Small Python flavors for microcontrollers and electronics. They run on a board, not in this browser prototype.' },
  { title: 'NumPy / SciPy / pandas', body: 'Engineering and science stacks for arrays, numeric methods, and tables. Install them in a local environment when you need them.' },
  { title: 'PyTorch / JAX', body: 'AI and ML libraries for model training and array transforms. This studio does not train or host models.' },
  { title: 'FastAPI / Django', body: 'Web backend frameworks. A production service would run on a server. This page only drafts a sketch.' },
  { title: 'pytest', body: 'The usual Python test runner. Keep tests local and review failures before changing production code.' },
]

export const PYTHON_CHEATSHEET = [
  { title: 'Indentation', body: 'Python uses 4-space indents to mark blocks. A colon starts a block: if, for, while, def, and class.' },
  { title: 'Functions', body: 'def main() -> None: defines a function. Type hints are optional notes for readers and checkers.' },
  { title: 'Collections', body: 'Lists use [], dicts use {}, and tuples use (). Prefer pathlib.Path for file paths.' },
  { title: 'Errors', body: 'Catch a specific error, such as except ValueError:. A bare except: hides failures and is flagged by the checker.' },
  { title: 'Main guard', body: 'if __name__ == "__main__": runs the script only when the file is executed, not when it is imported.' },
  { title: 'Virtual environments', body: 'Create a local venv on your machine before installing packages. This prototype does not install anything.' },
]

function lineNumber(script: string, index: number): number {
  return script.slice(0, index).split('\n').length
}

export function checkPythonScript(script: string): PythonFinding[] {
  const findings: PythonFinding[] = []
  const rules: { id: string; severity: PythonFinding['severity']; title: string; tip: string; pattern: RegExp }[] = [
    {
      id: 'eval',
      severity: 'high',
      title: 'eval(',
      tip: 'eval runs text as code. Parse the expected format instead, such as JSON or a small allowlist.',
      pattern: /\beval\s*\(/,
    },
    {
      id: 'exec',
      severity: 'high',
      title: 'exec(',
      tip: 'exec runs text as code. Keep program logic in reviewed functions.',
      pattern: /\bexec\s*\(/,
    },
    {
      id: 'pickle',
      severity: 'high',
      title: 'pickle.load',
      tip: 'Unpickling untrusted data can execute code. Use JSON or another data-only format.',
      pattern: /\bpickle\.loads?\s*\(/,
    },
    {
      id: 'shell',
      severity: 'high',
      title: 'subprocess with shell=True',
      tip: 'shell=True passes the command through a shell. Call a program with an argument list and shell=False.',
      pattern: /subprocess\.[A-Za-z_]+\([\s\S]{0,180}?shell\s*=\s*True/,
    },
    {
      id: 'os-system',
      severity: 'high',
      title: 'os.system',
      tip: 'os.system runs a shell command. Prefer a direct library call, or subprocess with an argument list.',
      pattern: /\bos\.system\s*\(/,
    },
    {
      id: 'sql',
      severity: 'high',
      title: 'SQL string interpolation',
      tip: 'Do not build SQL with f-strings, %, format, or +. Use query parameters.',
      pattern: /(execute|executemany)\s*\(\s*(f['"]|['"][^'"]*(%s|%d|\.format|\{)|.+\+)/,
    },
    {
      id: 'bare-except',
      severity: 'medium',
      title: 'Bare except',
      tip: 'except: catches every failure, including interrupts. Catch the specific exception you can handle.',
      pattern: /^\s*except\s*:/m,
    },
    {
      id: 'secret',
      severity: 'high',
      title: 'Hardcoded secret or API key',
      tip: 'Remove keys and passwords from the script. Load them from the environment on the machine that runs it.',
      pattern: /(api[_-]?key|secret|password|token)\s*=\s*['"][^'"]{6,}['"]|AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9]{16,}/i,
    },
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

  const yamlPattern = /yaml\.load\s*\(/g
  for (const match of script.matchAll(yamlPattern)) {
    const lineStart = script.lastIndexOf('\n', match.index) + 1
    const lineEnd = script.indexOf('\n', match.index)
    const line = script.slice(lineStart, lineEnd === -1 ? undefined : lineEnd)
    if (!line.includes('SafeLoader') && !line.includes('safe_load')) {
      findings.push({
        id: `yaml-${match.index}`,
        line: lineNumber(script, match.index),
        severity: 'high',
        title: 'yaml.load without SafeLoader',
        tip: 'Use yaml.safe_load, or pass Loader=yaml.SafeLoader. yaml.load without a safe loader can construct arbitrary objects.',
      })
    }
  }

  return findings
}

export function applyPythonBuilder(script: string, options: PythonBuilderOptions): string {
  let next = script.trimEnd() + '\n'
  if (options.docstring && !next.includes('"""') && !next.includes("'''")) {
    next = `"""Sample script drafted in GantryVane."""\n\n${next}`
  }
  if (options.loggingSetup && !next.includes('import logging')) {
    next = `import logging\n\nlogging.basicConfig(level=logging.INFO)\nlogger = logging.getLogger(__name__)\n\n${next}`
  }
  if (options.typeHints && !next.includes('->')) {
    next += `\ndef describe(value: str) -> str:\n    return value\n`
  }
  if (options.tryExcept && !next.includes('try:')) {
    next += `\ntry:\n    pass\nexcept ValueError as exc:\n    print(f"Handled error: {exc}")\n`
  }
  if (options.mainGuard && !next.includes('if __name__ == "__main__":')) {
    next += `\nif __name__ == "__main__":\n    pass\n`
  }
  return next
}
