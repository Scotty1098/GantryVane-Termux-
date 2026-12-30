import { useState } from 'react'
import { CodeEditor } from './CodeEditor'
import {
  GO_CHEATSHEET,
  GO_MOD_STARTER,
  GO_TEMPLATES,
  applyGoBuilder,
  checkGoScript,
  type GoBuilderOptions,
} from '../lib/goLab'
import { addLibraryItem } from '../lib/library'
import { findPii, redactPii } from '../lib/pii'
import { loadJson, saveJson } from '../lib/storage'

const SCRIPT_KEY = 'fl-go-script'

export function GoLabPanel() {
  const [script, setScript] = useState(() => loadJson(SCRIPT_KEY, GO_TEMPLATES[0].script))
  const [templateId, setTemplateId] = useState(GO_TEMPLATES[0].id)
  const [options, setOptions] = useState<GoBuilderOptions>({
    kind: 'go',
    addContext: false,
    packageMain: true,
  })
  const [findings, setFindings] = useState<ReturnType<typeof checkGoScript> | null>(null)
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
      setStatus('Draft copied. This tab did not compile or run Go.')
    } catch {
      setStatus('Copy failed. Select the draft text and copy it manually.')
    }
  }

  const saveScript = (allowRedacted = false) => {
    const hits = findPii(script)
    if (hits.length && !allowRedacted) {
      setPiiWarning(`This looks like ${hits.map((hit) => hit.kind).join(', ')}. GantryVane will not save those values. Edit the draft, or save a redacted copy.`)
      return
    }
    const body = hits.length ? redactPii(script) : script
    if (hits.length) persist(body)
    addLibraryItem({
      title: 'Go draft',
      body,
      category: 'Coding',
      source: 'note',
    })
    setPiiWarning('')
    setStatus('Saved the Go draft to the local library. Nothing was compiled.')
  }

  return (
    <div className="stack">
      <div className="banner warn">
        <strong>Local Code Builder & Static Safety Checker — Run with go run / go test on Your Machine or Future Backend.</strong> This tab edits, checks, copies, and downloads Go text. It does not compile or run Go binaries.
      </div>
      <div className="grid grid-2">
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Go editor</h2>
          <div className="row">
            {GO_TEMPLATES.map((item) => (
              <button
                key={item.id}
                className={`chip ${templateId === item.id ? 'active' : ''}`}
                onClick={() => {
                  setTemplateId(item.id)
                  persist(item.script)
                  setOptions((current) => ({ ...current, kind: item.kind }))
                  setStatus(`Loaded the ${item.name} template.`)
                }}
              >
                {item.name}
              </button>
            ))}
          </div>
          <CodeEditor label="Go editor" value={script} onChange={persist} minHeight={280} />
          <div className="row">
            <button className="primary" onClick={() => setFindings(checkGoScript(script))}>Run static checks</button>
            <button className="ghost" onClick={() => void copyScript()}>Copy script</button>
            <button className="ghost" onClick={() => download(options.kind === 'test' ? 'gantryvane_test.go' : 'gantryvane.go', script)}>Download .go</button>
            <button className="ghost" onClick={() => download('go.mod', script.trimStart().startsWith('module ') ? script : GO_MOD_STARTER)}>Download go.mod</button>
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
          <h2 style={{ margin: 0 }}>Go builder</h2>
          <p className="muted">These options only edit the draft. They do not run the Go toolchain.</p>
          <label className="field">
            Draft kind
            <select
              value={options.kind}
              onChange={(event) => setOptions((current) => ({ ...current, kind: event.target.value as GoBuilderOptions['kind'] }))}
            >
              <option value="go">.go</option>
              <option value="test">_test.go</option>
              <option value="mod">go.mod</option>
            </select>
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={options.addContext}
              onChange={(event) => setOptions((current) => ({ ...current, addContext: event.target.checked }))}
            />
            <span>Add context.Context</span>
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={options.packageMain}
              onChange={(event) => setOptions((current) => ({ ...current, packageMain: event.target.checked }))}
            />
            <span>Add package main + log setup</span>
          </label>
          <button
            className="primary"
            onClick={() => {
              persist(applyGoBuilder(script, options))
              setStatus(options.kind === 'mod' ? 'Draft switched to the go.mod starter.' : 'Builder options applied to the Go draft.')
            }}
          >
            Apply builder options
          </button>

          <h2 style={{ margin: 0 }}>Safety and idiom checker</h2>
          {!findings && <p className="muted">Run static checks to review this draft. Nothing is compiled or executed.</p>}
          {findings && findings.length === 0 && <div className="banner">No flagged patterns in this lightweight check. Run gofmt, go vet, and go test on your own machine.</div>}
          {findings?.map((finding) => (
            <article className="card stack" key={finding.id}>
              <strong>{finding.severity.toUpperCase()} · line {finding.line} · {finding.title}</strong>
              <p style={{ margin: 0 }}>{finding.tip}</p>
            </article>
          ))}
        </section>
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Go ecosystem and cheat sheet</h2>
        <div className="grid grid-2">
          {GO_CHEATSHEET.map((item) => (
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
