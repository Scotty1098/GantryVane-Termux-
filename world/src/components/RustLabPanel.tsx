import { useState } from 'react'
import { CodeEditor } from './CodeEditor'
import {
  CARGO_STARTER,
  RUST_CHEATSHEET,
  RUST_TEMPLATES,
  applyRustBuilder,
  checkRustScript,
  type RustBuilderOptions,
} from '../lib/rustLab'
import { addLibraryItem } from '../lib/library'
import { findPii, redactPii } from '../lib/pii'
import { loadJson, saveJson } from '../lib/storage'

const SCRIPT_KEY = 'fl-rust-script'

export function RustLabPanel() {
  const [script, setScript] = useState(() => loadJson(SCRIPT_KEY, RUST_TEMPLATES[0].script))
  const [templateId, setTemplateId] = useState(RUST_TEMPLATES[0].id)
  const [options, setOptions] = useState<RustBuilderOptions>({
    manifest: false,
    forbidUnsafe: true,
    deriveDebug: false,
    testModule: false,
  })
  const [findings, setFindings] = useState<ReturnType<typeof checkRustScript> | null>(null)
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
      setStatus('Draft copied. This tab did not compile or run Rust.')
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
      title: 'Rust draft',
      body,
      category: 'Coding',
      source: 'note',
    })
    setPiiWarning('')
    setStatus('Saved the Rust draft to the local library. Nothing was compiled.')
  }

  return (
    <div className="stack">
      <div className="banner warn">
        <strong>Local Code Builder & Static Safety Checker — Compile with cargo on Your Machine or Future Backend.</strong> This tab edits, checks, copies, and downloads Rust text. It does not compile or run native binaries.
      </div>
      <div className="grid grid-2">
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Rust editor</h2>
          <div className="row">
            {RUST_TEMPLATES.map((item) => (
              <button
                key={item.id}
                className={`chip ${templateId === item.id ? 'active' : ''}`}
                onClick={() => {
                  setTemplateId(item.id)
                  persist(item.script)
                  setOptions((current) => ({ ...current, manifest: item.kind === 'toml' }))
                  setStatus(`Loaded the ${item.name} template.`)
                }}
              >
                {item.name}
              </button>
            ))}
          </div>
          <CodeEditor label="Rust editor" value={script} onChange={persist} minHeight={280} />
          <div className="row">
            <button className="primary" onClick={() => setFindings(checkRustScript(script))}>Run static checks</button>
            <button className="ghost" onClick={() => void copyScript()}>Copy script</button>
            <button className="ghost" onClick={() => download('gantryvane-draft.rs', script)}>Download .rs</button>
            <button className="ghost" onClick={() => download('Cargo.toml', script.trimStart().startsWith('[package]') ? script : CARGO_STARTER)}>Download Cargo.toml</button>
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
          <h2 style={{ margin: 0 }}>Rust builder</h2>
          <p className="muted">These options only edit the draft. They do not run cargo.</p>
          <label className="check-row">
            <input
              type="checkbox"
              checked={options.manifest}
              onChange={(event) => setOptions((current) => ({ ...current, manifest: event.target.checked }))}
            />
            <span>Switch draft to Cargo.toml</span>
          </label>
          {(
            [
              ['forbidUnsafe', 'Add #![forbid(unsafe_code)]'],
              ['deriveDebug', 'Add #[derive(Debug, Clone)]'],
              ['testModule', 'Add #[cfg(test)] module'],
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
              persist(applyRustBuilder(script, options))
              setStatus(options.manifest ? 'Draft switched to the Cargo.toml starter.' : 'Builder options applied to the Rust draft.')
            }}
          >
            Apply builder options
          </button>

          <h2 style={{ margin: 0 }}>Safety and hygiene checker</h2>
          {!findings && <p className="muted">Run static checks to review this draft. Nothing is compiled or executed.</p>}
          {findings && findings.length === 0 && <div className="banner">No flagged patterns in this lightweight check. Compile and test with cargo on your own machine.</div>}
          {findings?.map((finding) => (
            <article className="card stack" key={finding.id}>
              <strong>{finding.severity.toUpperCase()} · line {finding.line} · {finding.title}</strong>
              <p style={{ margin: 0 }}>{finding.tip}</p>
            </article>
          ))}
        </section>
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Rust ecosystem and cheat sheet</h2>
        <div className="grid grid-2">
          {RUST_CHEATSHEET.map((item) => (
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
