export type BashTemplate = {
  id: string
  name: string
  script: string
}

export type BashFinding = {
  id: string
  line: number
  severity: 'high' | 'medium' | 'low'
  title: string
  tip: string
}

export type BashBuilderOptions = {
  strictMode: boolean
  usageBlock: boolean
  timestampLog: boolean
  dryRun: boolean
}

const SHEBANG = '#!/usr/bin/env bash'

export const BASH_TEMPLATES: BashTemplate[] = [
  {
    id: 'strict',
    name: 'Strict boilerplate',
    script: `${SHEBANG}
set -euo pipefail

main() {
  echo "Ready. Replace this with your own safe steps."
}

main "$@"
`,
  },
  {
    id: 'backup',
    name: 'Folder backup',
    script: `${SHEBANG}
set -euo pipefail

SOURCE_DIR="\${1:-./notes}"
ARCHIVE_DIR="\${2:-./backups}"
STAMP="$(date +%Y%m%d-%H%M%S)"

mkdir -p "$ARCHIVE_DIR"
tar -czf "$ARCHIVE_DIR/backup-$STAMP.tar.gz" "$SOURCE_DIR"
echo "Wrote $ARCHIVE_DIR/backup-$STAMP.tar.gz"
`,
  },
  {
    id: 'search',
    name: 'File search and count',
    script: `${SHEBANG}
set -euo pipefail

ROOT="\${1:-.}"
PATTERN="\${2:-*.md}"

count="$(find "$ROOT" -type f -name "$PATTERN" | wc -l | tr -d ' ')"
echo "Matched $count files under $ROOT for $PATTERN"
find "$ROOT" -type f -name "$PATTERN" | head -n 20
`,
  },
  {
    id: 'csv',
    name: 'CSV summary',
    script: `${SHEBANG}
set -euo pipefail

FILE="\${1:-sample.csv}"

if [[ ! -f "$FILE" ]]; then
  echo "Missing file: $FILE" >&2
  exit 1
fi

lines="$(wc -l < "$FILE" | tr -d ' ')"
echo "Rows including header: $lines"
echo "Header:"
head -n 1 "$FILE"
`,
  },
  {
    id: 'log',
    name: 'Log timestamp check',
    script: `${SHEBANG}
set -euo pipefail

LOG_FILE="\${1:-app.log}"

if [[ ! -f "$LOG_FILE" ]]; then
  echo "Missing log: $LOG_FILE" >&2
  exit 1
fi

echo "Last 5 lines from $LOG_FILE"
tail -n 5 "$LOG_FILE"
echo "Checked at $(date -u +%Y-%m-%dT%H:%M:%SZ)"
`,
  },
  {
    id: 'health',
    name: 'Health-check curl',
    script: `${SHEBANG}
set -euo pipefail

URL="\${1:-https://example.com/health}"

# Review the URL before you run this on your own machine.
curl --fail --silent --show-error --max-time 10 "$URL"
echo
echo "Health check finished for $URL"
`,
  },
  {
    id: 'git',
    name: 'Git status summary',
    script: `${SHEBANG}
set -euo pipefail

echo "Branch: $(git rev-parse --abbrev-ref HEAD)"
echo "Status:"
git status --short
echo "Diff stat:"
git diff --stat
`,
  },
]

export const BASH_CHEATSHEET = [
  { title: 'Variables', body: 'name="GantryVane" and echo "$name". Quote expansions so spaces stay inside one argument.' },
  { title: 'Loops', body: 'for file in "$dir"/*.txt; do echo "$file"; done. Use while IFS= read -r line; do ...; done < "$file" for lines.' },
  { title: 'Conditionals', body: 'if [[ -f "$path" ]]; then echo "found"; else echo "missing"; fi. [[ ]] is the safer test form.' },
  { title: 'Pipes', body: 'producer | consumer sends stdout onward. pipefail makes the script fail if any command in the pipe fails.' },
  { title: 'Exit codes', body: '0 means success. Non-zero means failure. exit 1 stops the script. $? holds the last status.' },
  { title: 'Redirection', body: '> writes a file, >> appends, 2> captures errors, and 2>&1 sends errors to the same place as normal output.' },
]

function lineNumber(script: string, index: number): number {
  return script.slice(0, index).split('\n').length
}

function unquotedVariableLines(script: string): number[] {
  const lines = script.split('\n')
  const hits: number[] = []
  lines.forEach((line, index) => {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) return
    let quote: '"' | "'" | null = null
    for (let i = 0; i < line.length; i += 1) {
      const char = line[i]
      if (quote) {
        if (char === quote && line[i - 1] !== '\\') quote = null
        continue
      }
      if (char === '"' || char === "'") {
        quote = char
        continue
      }
      if (char === '$' && /[A-Za-z_{]/.test(line[i + 1] ?? '')) {
        hits.push(index + 1)
        break
      }
    }
  })
  return hits
}

export function checkBashScript(script: string): BashFinding[] {
  const findings: BashFinding[] = []
  const firstLine = script.split('\n').find((line) => line.trim()) ?? ''
  if (firstLine.trim() !== SHEBANG && !firstLine.startsWith('#!')) {
    findings.push({
      id: 'shebang',
      line: 1,
      severity: 'medium',
      title: 'Missing shebang',
      tip: 'Start the script with #!/usr/bin/env bash so the intended shell is explicit.',
    })
  } else if (!firstLine.includes('bash')) {
    findings.push({
      id: 'shebang-bash',
      line: 1,
      severity: 'low',
      title: 'Shebang is not Bash',
      tip: 'Use #!/usr/bin/env bash if this script depends on Bash features.',
    })
  }

  if (!/^set -euo pipefail$/m.test(script)) {
    findings.push({
      id: 'strict',
      line: 1,
      severity: 'medium',
      title: 'Missing set -euo pipefail',
      tip: 'Add set -euo pipefail near the top so unset variables, failed commands, and failed pipes stop the script.',
    })
  }

  const rules: { id: string; severity: BashFinding['severity']; title: string; tip: string; pattern: RegExp }[] = [
    {
      id: 'rm-rf',
      severity: 'high',
      title: 'Destructive rm -rf',
      tip: 'Avoid rm -rf in shared scripts. Delete a named path only after a dry run and a human review.',
      pattern: /\brm\s+(-[a-zA-Z]*r[a-zA-Z]*f[a-zA-Z]*|-[a-zA-Z]*f[a-zA-Z]*r[a-zA-Z]*|-r\s+-f|-f\s+-r)\b/,
    },
    {
      id: 'sudo',
      severity: 'high',
      title: 'sudo command',
      tip: 'Do not bake sudo into a shared script. Ask a person to run privileged steps separately.',
      pattern: /\bsudo\b/,
    },
    {
      id: 'chmod-777',
      severity: 'high',
      title: 'chmod 777',
      tip: 'chmod 777 makes a file writable by everyone. Use the narrowest permission that still works.',
      pattern: /\bchmod\s+(?:-[a-zA-Z]+\s+)*777\b/,
    },
    {
      id: 'curl-sh',
      severity: 'high',
      title: 'curl piped to a shell',
      tip: 'Do not pipe downloaded text into sh or bash. Download, inspect, then run a reviewed local file.',
      pattern: /\bcurl\b[^|\n]*\|\s*(?:sudo\s+)?(?:ba)?sh\b/,
    },
    {
      id: 'secret',
      severity: 'high',
      title: 'Possible hardcoded secret or token',
      tip: 'Remove tokens, passwords, and API keys from the script. Load secrets from the environment on the machine that runs it.',
      pattern: /(api[_-]?key|secret|password|token)\s*=\s*['"][^'"]{6,}['"]|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{16,}/i,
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

  for (const line of unquotedVariableLines(script)) {
    findings.push({
      id: `unquoted-${line}`,
      line,
      severity: 'medium',
      title: 'Unquoted variable',
      tip: 'Quote the expansion, for example "$name", so spaces and glob characters are not split.',
    })
  }

  return findings
}

export function applyBashBuilder(script: string, options: BashBuilderOptions): string {
  let next = script.trimEnd() + '\n'
  if (options.strictMode) {
    if (!next.startsWith('#!')) next = `${SHEBANG}\n${next}`
    if (!/^set -euo pipefail$/m.test(next)) {
      next = next.replace(/^(#![^\n]*\n)/, `$1set -euo pipefail\n`)
      if (!/^set -euo pipefail$/m.test(next)) next = `set -euo pipefail\n${next}`
    }
  }
  if (options.usageBlock && !next.includes('usage()')) {
    next += `
usage() {
  echo "Usage: $0 [--dry-run]"
}
`
  }
  if (options.timestampLog && !next.includes('log()')) {
    next += `
log() {
  echo "[$(date -u +%Y-%m-%dT%H:%M:%SZ)] $*"
}
`
  }
  if (options.dryRun && !next.includes('DRY_RUN')) {
    next += `
DRY_RUN=0
if [[ "\${1:-}" == "--dry-run" ]]; then
  DRY_RUN=1
fi
`
  }
  return next
}
