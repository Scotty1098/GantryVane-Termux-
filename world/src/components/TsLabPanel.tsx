import { useState } from 'react'
import { CodeEditor } from './CodeEditor'
import {
  STRICT_TSCONFIG,
  TS_CHEATSHEET,
  TS_TEMPLATES,
  applyTsBuilder,
  checkTsScript,
  type TsBuilderOptions,
} from '../lib/tsLab'
import { addLibraryItem } from '../lib/library'
import { findPii, redactPii } from '../lib/pii'
import { loadJson, saveJson } from '../lib/storage'

const SCRIPT_KEY = 'fl-ts-script'

export function TsLabPanel() {
  const [script, setScript] = useState(() => loadJson(SCRIPT_KEY, TS_TEMPLATES[0].script))
  const [templateId, setTemplateId] = useState(TS_TEMPLATES[0].id)
  const [options, setOptions] = useState<TsBuilderOptions>({
    strictNote: true,
    readonlyProps: false,
    returnTypes: false,
    jsdoc: true,
  })
  const [findings, setFindings] = useState<ReturnType<typeof checkTsScript> | null>(null)
  const [status, setStatus] = useState('')
  const [piiWarning, setPiiWarning] = useState('')

  const persist = (next: string) => {
    setScript(next)
    saveJson(SCRIPT_KEY, next)
    setFindings(null)
  }

  const download = (filename: string, body: string) => {
    const blob = new Blob([body], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
    setStatus(`Downloaded ${filename}. The browser did not compile or run it.`)
  }

  const copyScript = async () => {
    try {
      await navigator.clipboard.writeText(script)
      setStatus('TypeScript draft copied. This tab did not eval or compile it.')
    } catch {
      setStatus('Copy failed. Select the script text and copy it manually.')
    }
  }

  const saveScript = (allowRedacted = false) => {
    const hits = findPii(script)
    if (hits.length && !allowRedacted) {
      setPiiWarning(`This looks like ${hits.map((hit) => hit.kind).join(', ')}. GantryVane will not save those values. Edit the script, or save a redacted copy.`)
      return
    }
    const body = hits.length ? redactPii(script) : script
    if (hits.length) persist(body)
    addLibraryItem({
      title: 'TypeScript draft',
      body,
      category: 'Coding',
      source: 'note',
    })
    setPiiWarning('')
    setStatus('Saved the TypeScript draft to the local library. Nothing was compiled.')
  }

  return (
    <div className="stack">
      <div className="banner warn">
        <strong>Local Script Builder & Static Checker — TypeScript Runs on Your Machine or Future Backend, Not via Unsafe Eval.</strong> This tab edits, checks, copies, and downloads TypeScript text. It does not call eval, new Function, or the TypeScript compiler.
      </div>
      <div className="grid grid-2">
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>TypeScript editor</h2>
          <div className="row">
            {TS_TEMPLATES.map((item) => (
              <button
                key={item.id}
                className={`chip ${templateId === item.id ? 'active' : ''}`}
                onClick={() => {
                  setTemplateId(item.id)
                  persist(item.script)
                  setStatus(`Loaded the ${item.name} template.`)
                }}
              >
                {item.name}
              </button>
            ))}
          </div>
          <CodeEditor label="TypeScript editor" value={script} onChange={persist} minHeight={280} />
          <div className="row">
            <button className="primary" onClick={() => setFindings(checkTsScript(script))}>Run static checks</button>
            <button className="ghost" onClick={() => void copyScript()}>Copy script</button>
            <button className="ghost" onClick={() => download('gantryvane-script.ts', script)}>Download .ts</button>
            <button className="ghost" onClick={() => download('gantryvane-script.tsx', script)}>Download .tsx</button>
            <button className="ghost" onClick={() => download('tsconfig.json', script.trimStart().startsWith('{') ? script : STRICT_TSCONFIG)}>Download tsconfig.json</button>
            <button className="ghost" onClick={() => saveScript()}>Save to library</button>
          </div>
          {piiWarning && (
            <div className="banner danger stack">
              <span>{piiWarning}</span>
              <button className="ghost" onClick={() => saveScript(true)}>Save redacted copy</button>
            </div>
          )}
          {status && <p className="muted">{status}</p>}
        </section>

        <section className="panel stack">
          <h2 style={{ margin: 0 }}>TypeScript builder</h2>
          <p className="muted">These options only edit the draft text. They do not compile TypeScript.</p>
          {(
            [
              ['strictNote', 'Add strict mode note'],
              ['readonlyProps', 'Add readonly properties'],
              ['returnTypes', 'Add explicit return types'],
              ['jsdoc', 'Add JSDoc comments'],
            ] as const
          ).map(([key, label]) => (
            <label className="check-row" key={key}>
              <input
                type="checkbox"
                checked={options[key]}
                onChange={(event) => setOptions((current) => ({ ...current, [key]: event.target.checked }))}
              />
              <span>{label}</span>
            </label>
          ))}
          <button
            className="primary"
            onClick={() => {
              persist(applyTsBuilder(script, options))
              setStatus('Builder options applied to the TypeScript draft.')
            }}
          >
            Apply builder options
          </button>

          <h2 style={{ margin: 0 }}>Type safety and hygiene checker</h2>
          {!findings && <p className="muted">Run static checks to review this draft. Nothing is executed.</p>}
          {findings && findings.length === 0 && <div className="banner">No flagged patterns in this lightweight check. Review the draft yourself before compiling it on your own machine.</div>}
          {findings?.map((finding) => (
            <article className="card stack" key={finding.id}>
              <strong>{finding.severity.toUpperCase()} · line {finding.line} · {finding.title}</strong>
              <p style={{ margin: 0 }}>{finding.tip}</p>
            </article>
          ))}
        </section>
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>TypeScript cheat sheet</h2>
        <div className="grid grid-2">
          {TS_CHEATSHEET.map((item) => (
            <article className="card" key={item.title}>
              <strong>{item.title}</strong>
              <p>{item.body}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
