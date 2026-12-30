import { useEffect, useMemo, useRef, useState } from 'react'
import { recordEvent, saveNote } from '../lib/aiLog'
import { learnedProblem, loadLearned, parseKeywords, upsertLearned } from '../lib/learning'
import {
  MATH_NOTE,
  UNIT_GROUPS,
  addMatrix,
  angleBetween,
  binomialPmf,
  combinations,
  convertUnit,
  cross,
  determinant,
  dot,
  formatMatrix,
  formatNumber,
  histogram,
  integrate,
  invertMatrix,
  magnitude,
  matrixShape,
  multiplyMatrix,
  normalCdf,
  numericDerivative,
  parseDataset,
  permutations,
  solveLinear,
  solveQuadratic,
  solveSystem,
  summarize,
  transpose,
  type Matrix,
  type UnitGroup,
} from '../lib/mathLab'
import { FORMULA_CATEGORIES, FORMULAS } from '../lib/mathFormulas'
import { evaluateExpression, sampleExpression, type AngleMode } from '../lib/mathParser'
import { pickSection } from '../lib/sectionJump'
import { loadJson, saveJson, uid } from '../lib/storage'
import { loadVoicePrefs, speakAloud, stopSpeech } from '../lib/voice'
import { PresetBar } from '../components/PresetBar'

type Tab = 'calc' | 'graph' | 'solve' | 'stats' | 'matrix' | 'formulas' | 'quiz'
type HistoryItem = { id: string; expression: string; result: string; at: number }
type QuizState = { score: number; streak: number; best: number }

const HISTORY_KEY = 'fl-math-history'
const QUIZ_KEY = 'fl-math-quiz'
const KEYS = ['7', '8', '9', '/', 'sin(', '4', '5', '6', '*', 'cos(', '1', '2', '3', '-', 'tan(', '0', '.', '(', ')', '+', '^', 'sqrt(', 'pi', 'e', 'phi', 'log(', 'ln(', '!', 'C']

function download(filename: string, text: string, type: string) {
  const blob = new Blob([text], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function note(title: string, body: string): string {
  const saved = saveNote({ title: title.slice(0, 80), body: body.slice(0, 2000), category: 'Learning', author: 'User', pinned: false, sourceRef: 'math' })
  return typeof saved === 'string' ? saved : 'Saved to AI Notes.'
}

function teach(question: string, answer: string): string {
  const keyword = question.toLowerCase().replace(/[?]/g, '').slice(0, 80)
  const draft = { title: question.slice(0, 120), keywords: parseKeywords(keyword), answer, category: 'General' as const, source: 'Mathematics', enabled: true }
  const problem = learnedProblem(draft)
  if (problem) return problem
  const existing = loadLearned().find((entry) => entry.title === question)
  upsertLearned(existing ? { ...draft, id: existing.id } : draft)
  recordEvent('Learning', 'Math', `Saved local Q&A: ${question}`)
  return `Saved “${question}” to local Chat memory.`
}

function readMatrix(raw: string, size: number): Matrix | string {
  const rows = raw.trim().split(/\n+/).map((line) => line.trim().split(/[\s,]+/).map(Number))
  if (rows.length !== size || rows.some((row) => row.length !== size || row.some((value) => !Number.isFinite(value)))) return `Enter a ${size}×${size} matrix of finite numbers.`
  return rows
}

export function MathHub() {
  const [tab, setTab] = useState<Tab>(() => pickSection(['calc', 'graph', 'solve', 'stats', 'matrix', 'formulas', 'quiz'] as const, 'calc'))
  const [angle, setAngle] = useState<AngleMode>('deg')
  const [expr, setExpr] = useState('2 + 3 * 4')
  const [result, setResult] = useState('')
  const [status, setStatus] = useState('')
  const [history, setHistory] = useState<HistoryItem[]>(() => loadJson(HISTORY_KEY, []))
  const [funcs, setFuncs] = useState(['sin(x)', 'x^2 - 4', 'exp(-x^2)'])
  const [view, setView] = useState({ x: 0, y: 0, scale: 36 })
  const [hover, setHover] = useState('')
  const [dx, setDx] = useState('1')
  const [range, setRange] = useState({ a: '0', b: '1', method: 'simpson' as 'simpson' | 'trapezoid' })
  const [linear, setLinear] = useState({ a: '2', b: '3', c: '11' })
  const [quad, setQuad] = useState({ a: '1', b: '-3', c: '2' })
  const [systemSize, setSystemSize] = useState(2)
  const [system, setSystem] = useState('1 1\n1 -1')
  const [systemVec, setSystemVec] = useState('3\n1')
  const [solveOut, setSolveOut] = useState('')
  const [dataset, setDataset] = useState('2, 4, 4, 5, 7, 9')
  const [ncr, setNcr] = useState({ n: '5', r: '2' })
  const [binom, setBinom] = useState({ n: '10', k: '3', p: '0.5' })
  const [normal, setNormal] = useState({ x: '1', mean: '0', sd: '1' })
  const [probOut, setProbOut] = useState('')
  const [size, setSize] = useState(2)
  const [matA, setMatA] = useState('1 2\n3 4')
  const [matB, setMatB] = useState('0 1\n1 0')
  const [matOut, setMatOut] = useState('')
  const [vecA, setVecA] = useState('1, 0, 0')
  const [vecB, setVecB] = useState('0, 1, 0')
  const [vecOut, setVecOut] = useState('')
  const [unitGroup, setUnitGroup] = useState<UnitGroup>('length')
  const [unit, setUnit] = useState({ value: '1', from: 'm', to: 'ft' })
  const [unitOut, setUnitOut] = useState('')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [quiz, setQuiz] = useState<QuizState>(() => loadJson(QUIZ_KEY, { score: 0, streak: 0, best: 0 }))
  const [topic, setTopic] = useState('arithmetic')
  const [difficulty, setDifficulty] = useState('easy')
  const [problem, setProblem] = useState(() => makeProblem('arithmetic', 'easy'))
  const [guess, setGuess] = useState('')
  const [reveal, setReveal] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const histRef = useRef<HTMLCanvasElement | null>(null)
  const drag = useRef({ on: false, x: 0, y: 0 })

  const stats = useMemo(() => {
    const parsed = parseDataset(dataset)
    return typeof parsed === 'string' ? parsed : summarize(parsed)
  }, [dataset])

  const formulas = FORMULAS.filter((card) => (category === 'All' || card.category === category) && `${card.title} ${card.body} ${card.category}`.toLowerCase().includes(query.trim().toLowerCase()))

  const persistHistory = (next: HistoryItem[]) => {
    const clipped = next.slice(0, 40)
    setHistory(clipped)
    saveJson(HISTORY_KEY, clipped)
  }

  const runCalc = () => {
    const evaluated = evaluateExpression(expr, {}, angle)
    if (!evaluated.ok) {
      setResult(evaluated.error)
      setStatus(evaluated.error)
      return
    }
    const text = formatNumber(evaluated.value)
    setResult(text)
    persistHistory([{ id: uid('calc'), expression: expr, result: text, at: Date.now() }, ...history])
    recordEvent('Learning', 'Math', `Calculated ${expr} = ${text}`)
    setStatus('')
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || tab !== 'graph') return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const { width, height } = canvas
    ctx.fillStyle = '#0c1117'
    ctx.fillRect(0, 0, width, height)
    const toX = (x: number) => width / 2 + (x - view.x) * view.scale
    const toY = (y: number) => height / 2 - (y - view.y) * view.scale
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'
    ctx.lineWidth = 1
    const step = view.scale >= 24 ? 1 : 2
    for (let x = Math.floor(view.x - width / view.scale); x <= view.x + width / view.scale; x += step) {
      ctx.beginPath()
      ctx.moveTo(toX(x), 0)
      ctx.lineTo(toX(x), height)
      ctx.stroke()
    }
    for (let y = Math.floor(view.y - height / view.scale); y <= view.y + height / view.scale; y += step) {
      ctx.beginPath()
      ctx.moveTo(0, toY(y))
      ctx.lineTo(width, toY(y))
      ctx.stroke()
    }
    ctx.strokeStyle = '#d7e6ff'
    ctx.beginPath()
    ctx.moveTo(0, toY(0))
    ctx.lineTo(width, toY(0))
    ctx.moveTo(toX(0), 0)
    ctx.lineTo(toX(0), height)
    ctx.stroke()
    ctx.fillStyle = '#d7e6ff'
    ctx.font = '12px sans-serif'
    ctx.fillText('x', width - 14, toY(0) - 6)
    ctx.fillText('y', toX(0) + 6, 14)
    const colors = ['#3dd6c6', '#f0b429', '#7aa2ff']
    funcs.forEach((source, index) => {
      if (!source.trim()) return
      ctx.strokeStyle = colors[index]
      ctx.beginPath()
      let drawing = false
      let prev: number | null = null
      for (let px = 0; px <= width; px += 1) {
        const x = view.x + (px - width / 2) / view.scale
        const y = sampleExpression(source, x, angle)
        if (y === null || Math.abs(y) > 1e6 || (prev !== null && Math.abs(y - prev) > 40 / view.scale * 8)) {
          drawing = false
          prev = y
          continue
        }
        const py = toY(y)
        if (!drawing) {
          ctx.moveTo(px, py)
          drawing = true
        } else ctx.lineTo(px, py)
        prev = y
      }
      ctx.stroke()
    })
  }, [tab, funcs, view, angle])

  useEffect(() => {
    const canvas = histRef.current
    if (!canvas || tab !== 'stats' || typeof stats === 'string') return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const bins = histogram(stats.sorted, Math.min(8, Math.max(3, stats.count)))
    ctx.fillStyle = '#0c1117'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    const max = Math.max(...bins.map((bin) => bin.count), 1)
    bins.forEach((bin, index) => {
      const w = canvas.width / bins.length
      const h = (bin.count / max) * (canvas.height - 24)
      ctx.fillStyle = '#3dd6c6'
      ctx.fillRect(index * w + 4, canvas.height - h - 8, w - 8, h)
    })
  }, [tab, stats])

  const unitOptions = unitGroup === 'temperature' ? ['C', 'F', 'K'] : Object.keys(UNIT_GROUPS[unitGroup])

  return (
    <div className="stack">
      <div className="banner warn"><strong>{MATH_NOTE}</strong></div>
      <p className="muted">Free for Everyone — Open Independent Prototype. Calculations stay in this browser.</p>
      <PresetBar
        tabId="math"
        payload={{ tab, angle, expr, funcs, linear, quad, dataset, matA, matB }}
        onLoad={(payload) => {
          if (typeof payload.expr === 'string') setExpr(payload.expr)
          if (payload.angle === 'deg' || payload.angle === 'rad') setAngle(payload.angle)
          if (Array.isArray(payload.funcs)) setFuncs(payload.funcs.map(String).slice(0, 6))
          if (typeof payload.dataset === 'string') setDataset(payload.dataset)
          if (typeof payload.matA === 'string') setMatA(payload.matA)
          if (typeof payload.matB === 'string') setMatB(payload.matB)
        }}
      />
      <div className="row">
        {([
          ['calc', 'Calculator'],
          ['graph', 'Grapher'],
          ['solve', 'Solver'],
          ['stats', 'Statistics'],
          ['matrix', 'Matrices'],
          ['formulas', 'Formulas'],
          ['quiz', 'Practice'],
        ] as const).map(([id, label]) => (
          <button key={id} className={`tab ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}>{label}</button>
        ))}
        <button className={`chip ${angle === 'deg' ? 'active' : ''}`} onClick={() => setAngle('deg')}>Deg</button>
        <button className={`chip ${angle === 'rad' ? 'active' : ''}`} onClick={() => setAngle('rad')}>Rad</button>
      </div>

      {tab === 'calc' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Scientific Calculator & History</h2>
          <input value={expr} onChange={(event) => setExpr(event.target.value)} aria-label="Expression" />
          <div className="math-keys">
            {KEYS.map((key) => (
              <button key={key} className="ghost" onClick={() => {
                if (key === 'C') setExpr('')
                else setExpr((current) => current + key)
              }}>{key}</button>
            ))}
          </div>
          <div className="row">
            <button className="primary" onClick={runCalc}>Evaluate</button>
            <button className="ghost" onClick={() => { void navigator.clipboard?.writeText(result); setStatus('Copied the result.') }}>Copy</button>
            <button className="ghost" onClick={() => setStatus(note('Calculator result', `${expr} = ${result}`))}>Save to AI Notes</button>
          </div>
          <p>Result: {result || '—'}</p>
          {history.map((item) => (
            <div className="card" key={item.id}>{item.expression} = {item.result}</div>
          ))}
        </section>
      )}

      {tab === 'graph' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>2D Function Grapher</h2>
          {funcs.map((source, index) => (
            <label className="field" key={index}>{['f(x)', 'g(x)', 'h(x)'][index]}
              <input value={source} onChange={(event) => setFuncs((current) => current.map((item, i) => (i === index ? event.target.value : item)))} />
            </label>
          ))}
          <div className="row">
            {['sin(x)', 'x^2 - 4', 'exp(-x^2)'].map((preset) => (
              <button key={preset} className="chip" onClick={() => setFuncs([preset, funcs[1], funcs[2]])}>{preset}</button>
            ))}
            <button className="ghost" onClick={() => setView((current) => ({ ...current, scale: Math.min(120, current.scale * 1.2) }))}>Zoom in</button>
            <button className="ghost" onClick={() => setView((current) => ({ ...current, scale: Math.max(8, current.scale / 1.2) }))}>Zoom out</button>
            <button className="ghost" onClick={() => setView({ x: 0, y: 0, scale: 36 })}>Reset view</button>
          </div>
          <canvas
            ref={canvasRef}
            className="world-canvas"
            width={640}
            height={360}
            onPointerDown={(event) => { drag.current = { on: true, x: event.clientX, y: event.clientY } }}
            onPointerUp={() => { drag.current.on = false }}
            onPointerMove={(event) => {
              const canvas = canvasRef.current
              if (!canvas) return
              const rect = canvas.getBoundingClientRect()
              const px = ((event.clientX - rect.left) / rect.width) * canvas.width
              const py = ((event.clientY - rect.top) / rect.height) * canvas.height
              const x = view.x + (px - canvas.width / 2) / view.scale
              const y = view.y - (py - canvas.height / 2) / view.scale
              setHover(`x ${formatNumber(x)}, y ${formatNumber(y)}`)
              if (!drag.current.on) return
              const dxPx = event.clientX - drag.current.x
              const dyPx = event.clientY - drag.current.y
              drag.current = { on: true, x: event.clientX, y: event.clientY }
              setView((current) => ({ ...current, x: current.x - dxPx / current.scale, y: current.y + dyPx / current.scale }))
            }}
          />
          <p className="muted">{hover || 'Hover or tap the graph for coordinates.'}</p>
          <div className="row">
            <input value={dx} onChange={(event) => setDx(event.target.value)} aria-label="Derivative x" />
            <button className="ghost" onClick={() => {
              const x = Number(dx)
              const value = numericDerivative(funcs[0], x, angle)
              setStatus(typeof value === 'string' ? value : `f'(${formatNumber(x)}) ≈ ${formatNumber(value)}`)
            }}>Estimate f'(x)</button>
          </div>
          <div className="row">
            <input value={range.a} onChange={(event) => setRange({ ...range, a: event.target.value })} aria-label="Integral a" />
            <input value={range.b} onChange={(event) => setRange({ ...range, b: event.target.value })} aria-label="Integral b" />
            <select value={range.method} onChange={(event) => setRange({ ...range, method: event.target.value as 'simpson' | 'trapezoid' })}>
              <option value="simpson">Simpson</option>
              <option value="trapezoid">Trapezoidal</option>
            </select>
            <button className="ghost" onClick={() => {
              const value = integrate(funcs[0], Number(range.a), Number(range.b), angle, range.method)
              setStatus(typeof value === 'string' ? value : `Integral ≈ ${formatNumber(value)}`)
            }}>Estimate integral</button>
            <button className="ghost" onClick={() => setStatus(note('Graph snapshot', `Plotted ${funcs.filter(Boolean).join('; ')}. ${hover}`))}>Save Snapshot to AI Notes</button>
          </div>
        </section>
      )}

      {tab === 'solve' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Equation & Algebra Solver</h2>
          <h3 style={{ margin: 0 }}>Linear ax + b = c</h3>
          <div className="row">
            <input value={linear.a} onChange={(event) => setLinear({ ...linear, a: event.target.value })} aria-label="Linear a" />
            <input value={linear.b} onChange={(event) => setLinear({ ...linear, b: event.target.value })} aria-label="Linear b" />
            <input value={linear.c} onChange={(event) => setLinear({ ...linear, c: event.target.value })} aria-label="Linear c" />
            <button className="primary" onClick={() => {
              const nums = [linear.a, linear.b, linear.c].map(Number)
              if (nums.some((value) => !Number.isFinite(value))) { setSolveOut('Enter finite coefficients.'); return }
              const solved = solveLinear(nums[0], nums[1], nums[2])
              setSolveOut(`${solved.steps.join('\n')}\n${solved.answer}`)
            }}>Solve linear</button>
          </div>
          <h3 style={{ margin: 0 }}>Quadratic ax² + bx + c = 0</h3>
          <div className="row">
            <input value={quad.a} onChange={(event) => setQuad({ ...quad, a: event.target.value })} aria-label="Quadratic a" />
            <input value={quad.b} onChange={(event) => setQuad({ ...quad, b: event.target.value })} aria-label="Quadratic b" />
            <input value={quad.c} onChange={(event) => setQuad({ ...quad, c: event.target.value })} aria-label="Quadratic c" />
            <button className="primary" onClick={() => {
              const nums = [quad.a, quad.b, quad.c].map(Number)
              if (nums.some((value) => !Number.isFinite(value))) { setSolveOut('Enter finite coefficients.'); return }
              const solved = solveQuadratic(nums[0], nums[1], nums[2])
              setSolveOut(`${solved.steps.join('\n')}\n${solved.answer}`)
            }}>Solve quadratic</button>
          </div>
          <h3 style={{ margin: 0 }}>Linear system</h3>
          <div className="row">
            <button className={`chip ${systemSize === 2 ? 'active' : ''}`} onClick={() => { setSystemSize(2); setSystem('1 1\n1 -1'); setSystemVec('3\n1') }}>2×2</button>
            <button className={`chip ${systemSize === 3 ? 'active' : ''}`} onClick={() => { setSystemSize(3); setSystem('1 1 0\n0 1 1\n1 0 1'); setSystemVec('2\n2\n2') }}>3×3</button>
          </div>
          <textarea value={system} onChange={(event) => setSystem(event.target.value)} aria-label="System matrix" />
          <textarea value={systemVec} onChange={(event) => setSystemVec(event.target.value)} aria-label="System vector" />
          <button className="primary" onClick={() => {
            const matrix = readMatrix(system, systemSize)
            const vector = systemVec.trim().split(/[\s,]+/).map(Number)
            if (typeof matrix === 'string') { setSolveOut(matrix); return }
            if (vector.length !== systemSize || vector.some((value) => !Number.isFinite(value))) { setSolveOut('Enter a finite right-hand side.'); return }
            const solved = solveSystem(matrix, vector)
            setSolveOut(solved.error ?? `${solved.steps.join('\n')}\n${solved.answer}`)
          }}>Solve system</button>
          {solveOut && <pre className="card" style={{ whiteSpace: 'pre-wrap' }}>{solveOut}</pre>}
        </section>
      )}

      {tab === 'stats' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Statistics & Probability Lab</h2>
          <textarea value={dataset} onChange={(event) => setDataset(event.target.value)} aria-label="Dataset" />
          {typeof stats === 'string' ? <p>{stats}</p> : (
            <>
              <p>Count {stats.count} · Sum {formatNumber(stats.sum)} · Mean {formatNumber(stats.mean)} · Median {formatNumber(stats.median)}</p>
              <p>Mode {stats.modes.length ? stats.modes.map(formatNumber).join(', ') : 'none'} · Min {formatNumber(stats.min)} · Max {formatNumber(stats.max)} · Range {formatNumber(stats.range)}</p>
              <p>Q1 {formatNumber(stats.q1)} · Q3 {formatNumber(stats.q3)} · IQR {formatNumber(stats.iqr)}</p>
              <p>Sample variance {stats.sampleVar === null ? 'n/a' : formatNumber(stats.sampleVar)} · Sample SD {stats.sampleSd === null ? 'n/a' : formatNumber(stats.sampleSd)}</p>
              <p>Population variance {stats.popVar === null ? 'n/a' : formatNumber(stats.popVar)} · Population SD {stats.popSd === null ? 'n/a' : formatNumber(stats.popSd)}</p>
              <canvas ref={histRef} className="world-canvas" width={640} height={220} />
            </>
          )}
          <div className="row">
            <input value={ncr.n} onChange={(event) => setNcr({ ...ncr, n: event.target.value })} aria-label="n" />
            <input value={ncr.r} onChange={(event) => setNcr({ ...ncr, r: event.target.value })} aria-label="r" />
            <button className="ghost" onClick={() => {
              const c = combinations(Number(ncr.n), Number(ncr.r))
              const p = permutations(Number(ncr.n), Number(ncr.r))
              setProbOut(`nCr = ${typeof c === 'string' ? c : formatNumber(c)}; nPr = ${typeof p === 'string' ? p : formatNumber(p)}`)
            }}>nCr / nPr</button>
          </div>
          <div className="row">
            <input value={binom.n} onChange={(event) => setBinom({ ...binom, n: event.target.value })} aria-label="Binomial n" />
            <input value={binom.k} onChange={(event) => setBinom({ ...binom, k: event.target.value })} aria-label="Binomial k" />
            <input value={binom.p} onChange={(event) => setBinom({ ...binom, p: event.target.value })} aria-label="Binomial p" />
            <button className="ghost" onClick={() => {
              const value = binomialPmf(Number(binom.n), Number(binom.k), Number(binom.p))
              setProbOut(typeof value === 'string' ? value : `Binomial P = ${formatNumber(value)}`)
            }}>Binomial</button>
          </div>
          <div className="row">
            <input value={normal.x} onChange={(event) => setNormal({ ...normal, x: event.target.value })} aria-label="Normal x" />
            <input value={normal.mean} onChange={(event) => setNormal({ ...normal, mean: event.target.value })} aria-label="Normal mean" />
            <input value={normal.sd} onChange={(event) => setNormal({ ...normal, sd: event.target.value })} aria-label="Normal sd" />
            <button className="ghost" onClick={() => {
              const value = normalCdf(Number(normal.x), Number(normal.mean), Number(normal.sd))
              setProbOut(typeof value === 'string' ? value : `Normal CDF ≈ ${formatNumber(value)}`)
            }}>Normal CDF</button>
          </div>
          {probOut && <p>{probOut}</p>}
        </section>
      )}

      {tab === 'matrix' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Matrices, Vectors & Unit Converter</h2>
          <div className="row">
            <button className={`chip ${size === 2 ? 'active' : ''}`} onClick={() => { setSize(2); setMatA('1 2\n3 4'); setMatB('0 1\n1 0') }}>2×2</button>
            <button className={`chip ${size === 3 ? 'active' : ''}`} onClick={() => { setSize(3); setMatA('1 0 0\n0 1 0\n0 0 1'); setMatB('2 0 0\n0 2 0\n0 0 2') }}>3×3</button>
          </div>
          <textarea value={matA} onChange={(event) => setMatA(event.target.value)} aria-label="Matrix A" />
          <textarea value={matB} onChange={(event) => setMatB(event.target.value)} aria-label="Matrix B" />
          <div className="row">
            {['Add', 'Subtract', 'Multiply', 'Transpose A', 'Det A', 'Inverse A'].map((action) => (
              <button key={action} className="ghost" onClick={() => {
                const a = readMatrix(matA, size)
                const b = readMatrix(matB, size)
                if (typeof a === 'string') { setMatOut(a); return }
                if (matrixShape(a)) { setMatOut(matrixShape(a)); return }
                if (action === 'Transpose A') { setMatOut(formatMatrix(transpose(a))); return }
                if (action === 'Det A') { setMatOut(`det = ${formatNumber(determinant(a))}`); return }
                if (action === 'Inverse A') {
                  const inverse = invertMatrix(a)
                  setMatOut(typeof inverse === 'string' ? inverse : formatMatrix(inverse))
                  return
                }
                if (typeof b === 'string') { setMatOut(b); return }
                if (action === 'Add') setMatOut(formatMatrix(addMatrix(a, b)))
                if (action === 'Subtract') setMatOut(formatMatrix(addMatrix(a, b, -1)))
                if (action === 'Multiply') setMatOut(formatMatrix(multiplyMatrix(a, b)))
              }}>{action}</button>
            ))}
          </div>
          {matOut && <pre className="card" style={{ whiteSpace: 'pre-wrap' }}>{matOut}</pre>}
          <h3 style={{ margin: 0 }}>Vectors</h3>
          <input value={vecA} onChange={(event) => setVecA(event.target.value)} aria-label="Vector A" />
          <input value={vecB} onChange={(event) => setVecB(event.target.value)} aria-label="Vector B" />
          <button className="ghost" onClick={() => {
            const a = vecA.split(/[\s,]+/).map(Number)
            const b = vecB.split(/[\s,]+/).map(Number)
            if (a.length < 2 || a.length > 3 || b.length !== a.length || [...a, ...b].some((value) => !Number.isFinite(value))) {
              setVecOut('Enter matching 2D or 3D vectors of finite numbers.')
              return
            }
            const angleValue = angleBetween(a, b, angle)
            setVecOut(`Dot ${formatNumber(dot(a, b))} · |A| ${formatNumber(magnitude(a))} · |B| ${formatNumber(magnitude(b))} · Cross ${cross(a, b).map(formatNumber).join(', ')} · Angle ${typeof angleValue === 'string' ? angleValue : formatNumber(angleValue)} ${angle}`)
          }}>Compute vectors</button>
          {vecOut && <p>{vecOut}</p>}
          <h3 style={{ margin: 0 }}>Unit converter</h3>
          <div className="row">
            <select value={unitGroup} onChange={(event) => {
              const next = event.target.value as UnitGroup
              setUnitGroup(next)
              const options = next === 'temperature' ? ['C', 'F', 'K'] : Object.keys(UNIT_GROUPS[next])
              setUnit({ value: unit.value, from: options[0], to: options[1] ?? options[0] })
            }}>
              {['length', 'mass', 'temperature', 'speed', 'area', 'volume', 'energy', 'power', 'pressure', 'angle'].map((item) => <option key={item}>{item}</option>)}
            </select>
            <input value={unit.value} onChange={(event) => setUnit({ ...unit, value: event.target.value })} aria-label="Unit value" />
            <select value={unit.from} onChange={(event) => setUnit({ ...unit, from: event.target.value })}>{unitOptions.map((item) => <option key={item}>{item}</option>)}</select>
            <select value={unit.to} onChange={(event) => setUnit({ ...unit, to: event.target.value })}>{unitOptions.map((item) => <option key={item}>{item}</option>)}</select>
            <button className="ghost" onClick={() => {
              const value = convertUnit(unitGroup, Number(unit.value), unit.from, unit.to)
              setUnitOut(typeof value === 'string' ? value : `${formatNumber(value)} ${unit.to}`)
            }}>Convert</button>
          </div>
          {unitOut && <p>{unitOut}</p>}
        </section>
      )}

      {tab === 'formulas' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Formula & Reference Library</h2>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search formulas" />
          <div className="row">
            {['All', ...FORMULA_CATEGORIES].map((item) => (
              <button key={item} className={`chip ${category === item ? 'active' : ''}`} onClick={() => setCategory(item)}>{item}</button>
            ))}
          </div>
          {formulas.map((card) => (
            <article className="card stack" key={card.id}>
              <strong>{card.title}</strong>
              <span className="muted">{card.category}</span>
              <p style={{ margin: 0 }}>{card.body}</p>
              <div className="row">
                <button className="ghost" onClick={() => speakAloud(`${card.title}. ${card.body}`, loadVoicePrefs())}>Read Aloud</button>
                <button className="ghost" onClick={() => stopSpeech()}>Stop</button>
                <button className="ghost" onClick={() => setStatus(note(card.title, card.body))}>Save to AI Notes</button>
                <button className="ghost" onClick={() => setStatus(teach(card.question, card.answer))}>Add Q&A to Teach GantryVane</button>
              </div>
            </article>
          ))}
        </section>
      )}

      {tab === 'quiz' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Practice Quiz Mode</h2>
          <p>Score {quiz.score} · Streak {quiz.streak} · Best streak {quiz.best}</p>
          <div className="row">
            <select value={topic} onChange={(event) => setTopic(event.target.value)}>
              {['arithmetic', 'linear', 'quadratic', 'trig', 'derivative', 'statistics'].map((item) => <option key={item}>{item}</option>)}
            </select>
            <select value={difficulty} onChange={(event) => setDifficulty(event.target.value)}>
              {['easy', 'medium', 'hard'].map((item) => <option key={item}>{item}</option>)}
            </select>
            <button className="ghost" onClick={() => { setProblem(makeProblem(topic, difficulty)); setGuess(''); setReveal(false) }}>New problem</button>
          </div>
          <p>{problem.prompt}</p>
          <input value={guess} onChange={(event) => setGuess(event.target.value)} aria-label="Quiz answer" />
          <div className="row">
            <button className="primary" onClick={() => {
              const value = Number(guess)
              const correct = Number.isFinite(value) && Math.abs(value - problem.answer) < 0.02
              const streak = correct ? quiz.streak + 1 : 0
              const next = { score: quiz.score + (correct ? 1 : 0), streak, best: Math.max(quiz.best, streak) }
              setQuiz(next)
              saveJson(QUIZ_KEY, next)
              setStatus(correct ? 'Correct.' : 'Not quite. Reveal the steps or try again.')
              recordEvent('Learning', 'Math', correct ? 'Quiz answer correct.' : 'Quiz answer checked.')
            }}>Check answer</button>
            <button className="ghost" onClick={() => setReveal(true)}>Reveal steps</button>
            <button className="ghost" onClick={() => download('gantryvane-math-progress.json', JSON.stringify({ format: 'gantryvane-math', version: 1, history, quiz }, null, 2), 'application/json')}>Export Math JSON</button>
            <label className="ghost file-btn">Import Math JSON
              <input type="file" accept="application/json,.json" onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (!file) return
                void file.text().then((raw) => {
                  try {
                    const parsed = JSON.parse(raw) as { format?: string; version?: number; history?: HistoryItem[]; quiz?: QuizState }
                    if (parsed.format !== 'gantryvane-math' || parsed.version !== 1 || !Array.isArray(parsed.history) || !parsed.quiz) {
                      setStatus('That math file is not valid.')
                      return
                    }
                    if (parsed.history.length > 40 || parsed.history.some((item) => typeof item.expression !== 'string' || typeof item.result !== 'string')) {
                      setStatus('Math history is not valid.')
                      return
                    }
                    persistHistory(parsed.history)
                    setQuiz(parsed.quiz)
                    saveJson(QUIZ_KEY, parsed.quiz)
                    setStatus('Imported math progress.')
                  } catch {
                    setStatus('That file is not valid JSON.')
                  }
                })
              }} />
            </label>
          </div>
          {reveal && <p>{problem.steps}</p>}
        </section>
      )}
      {status && <p className="muted">{status}</p>}
    </div>
  )
}

function makeProblem(topic: string, difficulty: string): { prompt: string; answer: number; steps: string } {
  const span = difficulty === 'hard' ? 12 : difficulty === 'medium' ? 8 : 5
  const a = 1 + Math.floor(Math.random() * span)
  const b = 1 + Math.floor(Math.random() * span)
  if (topic === 'linear') return { prompt: `Solve ${a}x + ${b} = ${a * 3 + b}`, answer: 3, steps: `Subtract ${b}, then divide by ${a}. x = 3.` }
  if (topic === 'quadratic') return { prompt: `One root of x² − ${a + b}x + ${a * b} = 0 is the smaller root. Enter that root.`, answer: Math.min(a, b), steps: `The quadratic factors as (x − ${a})(x − ${b}) = 0.` }
  if (topic === 'trig') return { prompt: 'In degrees, what is sin(30)?', answer: 0.5, steps: 'sin(30°) = 1/2.' }
  if (topic === 'derivative') return { prompt: `If f(x) = ${a}x², what is f'(1)?`, answer: 2 * a, steps: `The derivative of ${a}x² is ${2 * a}x, so f'(1) = ${2 * a}.` }
  if (topic === 'statistics') return { prompt: `What is the mean of ${a}, ${b}, and ${a + b}?`, answer: (a + b + a + b) / 3, steps: `Add the three values and divide by 3.` }
  return { prompt: `What is ${a} × ${b} + ${a}?`, answer: a * b + a, steps: `Multiply first: ${a} × ${b} = ${a * b}. Then add ${a}.` }
}
