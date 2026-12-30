import { useState } from 'react'
import { CodeEditor } from './CodeEditor'
import {
  JS_CHEATSHEET,
  JS_ECOSYSTEM,
  JS_TEMPLATES,
  applyJsBuilder,
  checkJsScript,
  type JsBuilderOptions,
} from '../lib/jsTsLab'
import { addLibraryItem } from '../lib/library'
import { findPii, redactPii } from '../lib/pii'
import { loadJson, saveJson } from '../lib/storage'

const SCRIPT_KEY = 'fl-js-script'
const OPTIONS_KEY = 'fl-js-builder'

export function JsTsLabPanel() {
  const [script, setScript] = useState(() => loadJson(SCRIPT_KEY, JS_TEMPLATES[0].script))
  const [templateId, setTemplateId] = useState(JS_TEMPLATES[0].id)
  const [options, setOptions] = useState<JsBuilderOptions>(() => loadJson(OPTIONS_KEY, {
    strictEsm: true,
    tryCatch: false,
    jsdoc: true,
  }))
  const [findings, setFindings] = useState<ReturnType<typeof checkJsScript> | null>(null)
  const [status, setStatus] = useState('')
  const [piiWarning, setPiiWarning] = useState('')

  const persist = (next: string) => {
    setScript(next)
    saveJson(SCRIPT_KEY, next)
    setFindings(null)
  }

  const updateOptions = (patch: Partial<JsBuilderOptions>) => {
    const next = { ...options, ...patch }
    setOptions(next)
    saveJson(OPTIONS_KEY, next)
  }

  const copyScript = async () => {
    try {
      await navigator.clipboard.writeText(script)
      setStatus('Script copied. This tab did not eval or run it.')
    } catch {
      setStatus('Copy failed. Select the script text and copy it manually.')
    }
  }

  const downloadScript = () => {
    const blob = new Blob([script], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'gantryvane-script.js'
    link.click()
    URL.revokeObjectURL(url)
    setStatus('Downloaded gantryvane-script.js. The browser did not run it.')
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
      title: 'JavaScript draft',
      body,
      category: 'Coding',
      source: 'note',
    })
    setPiiWarning('')
    setStatus('Saved the draft to the local library. The script was not executed.')
  }

  return (
    <div className="stack">
      <div className="banner warn">
        <strong>Local Script Builder & Static Checker — Runs on Your Machine or Future Backend, Not via Unsafe Eval.</strong> This tab edits, checks, copies, and downloads JavaScript text. It does not call eval or new Function. TypeScript has its own tab.
      </div>
      <div className="grid grid-2">
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>JavaScript editor</h2>
          <div className="row">
            {JS_TEMPLATES.map((item) => (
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
          <CodeEditor label="JavaScript editor" value={script} onChange={persist} minHeight={280} />
          <div className="row">
            <button className="primary" onClick={() => setFindings(checkJsScript(script))}>Run static checks</button>
            <button className="ghost" onClick={() => void copyScript()}>Copy script</button>
            <button className="ghost" onClick={downloadScript}>Download .js</button>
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
          <h2 style={{ margin: 0 }}>JavaScript builder</h2>
          <p className="muted">These options only edit the script text. They do not run JavaScript.</p>
          {(
            [
              ['strictEsm', "Add 'use strict' / ESM export"],
              ['tryCatch', 'Add try/catch error wrapper'],
              ['jsdoc', 'Add JSDoc comments'],
            ] as const
          ).map(([key, label]) => (
            <label className="check-row" key={key}>
              <input
                type="checkbox"
                checked={options[key]}
                onChange={(event) => updateOptions({ [key]: event.target.checked })}
              />
              <span>{label}</span>
            </label>
          ))}
          <button
            className="primary"
            onClick={() => {
              persist(applyJsBuilder(script, options))
              setStatus('Builder options applied to the script text.')
            }}
          >
            Apply builder options
          </button>

          <h2 style={{ margin: 0 }}>Static safety and style checker</h2>
          {!findings && <p className="muted">Run static checks to review this script. Nothing is executed.</p>}
          {findings && findings.length === 0 && <div className="banner">No flagged patterns in this lightweight check. Review the script yourself before running it on your own machine.</div>}
          {findings?.map((finding) => (
            <article className="card stack" key={finding.id}>
              <strong>{finding.severity.toUpperCase()} · line {finding.line} · {finding.title}</strong>
              <p style={{ margin: 0 }}>{finding.tip}</p>
            </article>
          ))}
        </section>
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>JavaScript ecosystem reference</h2>
        <div className="grid grid-2">
          {JS_ECOSYSTEM.map((item) => (
            <article className="card" key={item.title}>
              <strong>{item.title}</strong>
              <p>{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>JavaScript cheat sheet</h2>
        <div className="grid grid-2">
          {JS_CHEATSHEET.map((item) => (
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
