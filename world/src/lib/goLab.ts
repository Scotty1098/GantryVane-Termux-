export type GoTemplate = {
  id: string
  name: string
  kind: 'go' | 'test' | 'mod'
  script: string
}

export type GoFinding = {
  id: string
  line: number
  severity: 'high' | 'medium' | 'low'
  title: string
  tip: string
}

export type GoBuilderOptions = {
  kind: 'go' | 'test' | 'mod'
  addContext: boolean
  packageMain: boolean
}

export const GO_MOD_STARTER = `module example.com/gantryvane-sample

go 1.22
`

export const GO_TEMPLATES: GoTemplate[] = [
  {
    id: 'cli',
    name: 'CLI with flag',
    kind: 'go',
    script: `package main

import (
	"flag"
	"fmt"
	"os"
)

func run() error {
	path := flag.String("file", "sample.txt", "input file")
	flag.Parse()
	if *path == "" {
		return fmt.Errorf("file path is required")
	}
	fmt.Println(*path)
	return nil
}

func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
`,
  },
  {
    id: 'http',
    name: 'HTTP JSON server',
    kind: 'go',
    script: `package main

import (
	"context"
	"encoding/json"
	"net/http"
	"time"
)

func health(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
	defer cancel()
	if err := ctx.Err(); err != nil {
		http.Error(w, "request cancelled", http.StatusGatewayTimeout)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	if err := json.NewEncoder(w).Encode(map[string]string{"status": "ok"}); err != nil {
		http.Error(w, "encode failed", http.StatusInternalServerError)
	}
}

func main() {
	mux := http.NewServeMux()
	mux.HandleFunc("/health", health)
	server := &http.Server{
		Addr:              ":8080",
		Handler:           mux,
		ReadHeaderTimeout: 2 * time.Second,
		ReadTimeout:       5 * time.Second,
		WriteTimeout:      5 * time.Second,
	}
	if err := server.ListenAndServe(); err != nil {
		return
	}
}
`,
  },
  {
    id: 'pool',
    name: 'Worker pool',
    kind: 'go',
    script: `package main

import "sync"

func runPool(jobs []int) []int {
	results := make([]int, len(jobs))
	var wg sync.WaitGroup
	ch := make(chan int)
	for _, job := range jobs {
		wg.Add(1)
		go func(value int) {
			defer wg.Done()
			ch <- value * 2
		}(job)
	}
	go func() {
		wg.Wait()
		close(ch)
	}()
	index := 0
	for value := range ch {
		results[index] = value
		index++
	}
	return results
}
`,
  },
  {
    id: 'ev',
    name: 'EV telemetry JSON',
    kind: 'go',
    script: `package main

import (
	"encoding/json"
	"fmt"
)

type PackTelemetry struct {
	Voltage        float64 \`json:"voltage"\`
	StateOfCharge  float64 \`json:"stateOfCharge"\`
}

func encodePack(sample PackTelemetry) (string, error) {
	body, err := json.Marshal(sample)
	if err != nil {
		return "", fmt.Errorf("encode pack: %w", err)
	}
	return string(body), nil
}
`,
  },
  {
    id: 'test',
    name: 'Unit test starter',
    kind: 'test',
    script: `package main

import "testing"

func TestAdd(t *testing.T) {
	if add(2, 3) != 5 {
		t.Fatal("expected 5")
	}
}

func add(left, right int) int {
	return left + right
}
`,
  },
  {
    id: 'robot',
    name: 'Robotics state machine',
    kind: 'go',
    script: `package main

type RobotState string

const (
	StateIdle   RobotState = "idle"
	StateActive RobotState = "active"
	StateFault  RobotState = "fault"
)

func nextState(state RobotState, fault bool) RobotState {
	if fault {
		return StateFault
	}
	if state == StateIdle {
		return StateActive
	}
	return state
}
`,
  },
  {
    id: 'mod',
    name: 'go.mod starter',
    kind: 'mod',
    script: GO_MOD_STARTER,
  },
]

export const GO_CHEATSHEET = [
  { title: 'gofmt, go vet, go test -race', body: 'Format with gofmt, check with go vet, and run go test -race on your machine. This browser does not invoke the Go toolchain.' },
  { title: 'Goroutines and channels', body: 'Start work with go func(), send results on a channel, and wait with sync.WaitGroup. Close the channel after the workers finish.' },
  { title: 'Interfaces', body: 'An interface names methods. Accept the smallest interface a function needs.' },
  { title: 'Error wrapping', body: 'Return errors instead of panicking. Wrap them with fmt.Errorf("context: %w", err) so callers can use errors.Is.' },
  { title: 'context', body: 'Pass context.Context as the first argument and honor cancellation and timeouts.' },
  { title: 'net/http and encoding/json', body: 'Use http.Server with timeouts. Encode JSON with encoding/json and check the returned error.' },
]

function lineNumber(script: string, index: number): number {
  return script.slice(0, index).split('\n').length
}

export function checkGoScript(script: string): GoFinding[] {
  const findings: GoFinding[] = []
  const rules: { id: string; severity: GoFinding['severity']; title: string; tip: string; pattern: RegExp }[] = [
    { id: 'shell', severity: 'high', title: 'exec.Command("sh"', tip: 'Starting a shell can run untrusted text. Call a specific program with separate arguments.', pattern: /exec\.Command\s*\(\s*"sh"/ },
    { id: 'tls', severity: 'high', title: 'InsecureSkipVerify: true', tip: 'Skipping certificate checks allows a fake server. Keep TLS verification on.', pattern: /InsecureSkipVerify\s*:\s*true/ },
    { id: 'ignored', severity: 'medium', title: 'Ignored error', tip: 'Do not discard errors with _ =. Check the error and return or log it.', pattern: /_\s*=\s*[A-Za-z_][A-Za-z0-9_.]*\s*\(/ },
    { id: 'panic', severity: 'medium', title: 'panic(', tip: 'panic stops the program. Return an error for expected failures.', pattern: /\bpanic\s*\(/ },
    { id: 'unsafe', severity: 'high', title: 'unsafe.', tip: 'unsafe bypasses Go memory safety. Prefer ordinary types and slices.', pattern: /\bunsafe\./ },
    { id: 'sql', severity: 'high', title: 'SQL string concatenation', tip: 'Do not build SQL by joining strings. Use query parameters.', pattern: /(Query|Exec)\s*\(\s*"[^"]*"\s*\+|fmt\.Sprintf\s*\(\s*"[^"]*(SELECT|INSERT|UPDATE|DELETE)/i },
    { id: 'rand', severity: 'medium', title: 'math/rand for security', tip: 'math/rand is not for secrets. Use crypto/rand for tokens and keys.', pattern: /math\/rand|"math\/rand"/ },
    { id: 'secret', severity: 'high', title: 'Hardcoded secret or token', tip: 'Remove tokens and keys from source. Load them from the environment on the machine that runs the program.', pattern: /(api[_-]?key|secret|password|token)\s*:?=\s*"[^"]{6,}"|AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9]{16,}/i },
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

  if (/http\.ListenAndServe\s*\(/.test(script)) {
    const index = script.search(/http\.ListenAndServe\s*\(/)
    findings.push({
      id: 'listen',
      line: lineNumber(script, Math.max(0, index)),
      severity: 'medium',
      title: 'ListenAndServe without timeouts',
      tip: 'http.ListenAndServe uses default timeouts. Prefer http.Server with ReadHeaderTimeout, ReadTimeout, and WriteTimeout.',
    })
  }

  return findings
}

export function applyGoBuilder(script: string, options: GoBuilderOptions): string {
  if (options.kind === 'mod') return GO_MOD_STARTER
  let next = script.trimEnd() + '\n'
  if (options.packageMain && !next.includes('package main')) {
    next = `package main\n\nimport "log"\n\n${next}`
  } else if (options.packageMain && !next.includes('"log"') && !next.includes('log.')) {
    next = next.replace('package main\n', 'package main\n\nimport "log"\n')
  }
  if (options.addContext && !next.includes('context.Context')) {
    next += `\nfunc withTimeout(ctx context.Context) context.Context {\n\treturn ctx\n}\n`
  }
  if (options.kind === 'test' && !next.includes('testing.T')) {
    next += `\nfunc TestSample(t *testing.T) {\n\tif false {\n\t\tt.Fatal("replace this sample assertion")\n\t}\n}\n`
  }
  return next
}
