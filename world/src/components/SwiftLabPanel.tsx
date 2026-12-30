import { useState } from 'react'
import { CodeEditor } from './CodeEditor'
import {
  PACKAGE_SWIFT_STARTER,
  SWIFT_CHEATSHEET,
  SWIFT_TEMPLATES,
  applySwiftBuilder,
  checkSwiftScript,
  type SwiftBuilderOptions,
} from '../lib/swiftLab'
import { addLibraryItem } from '../lib/library'
import { findPii, redactPii } from '../lib/pii'
import { loadJson, saveJson } from '../lib/storage'

const SCRIPT_KEY = 'fl-swift-script'

export function SwiftLabPanel() {
  const [script, setScript] = useState(() => loadJson(SCRIPT_KEY, SWIFT_TEMPLATES[0].script))
  const [templateId, setTemplateId] = useState(SWIFT_TEMPLATES[0].id)
  const [options, setOptions] = useState<SwiftBuilderOptions>({
    strictConcurrency: true,
    foundation: true,
    wrapMain: false,
    wrapDoCatch: false,
  })
  const [findings, setFindings] = useState<ReturnType<typeof checkSwiftScript> | null>(null)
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
    setStatus(`Downloaded ${filename}. The browser did not compile or run Swift.`)
  }

  const copyScript = async () => {
    try {
      await navigator.clipboard.writeText(script)
      setStatus('Draft copied. This tab did not compile or run Swift.')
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
    addLibraryItem({ title: 'Swift draft', body, category: 'Coding', source: 'note' })
    setPiiWarning('')
    setStatus('Saved the Swift draft to the local library. Nothing was compiled.')
  }

  const packageBody = script.includes('swift-tools-version') || script.includes('PackageDescription') ? script : PACKAGE_SWIFT_STARTER

  return (
    <div className="stack">
      <div className="banner warn">
        <strong>Local Code Builder & Static Safety Checker — Build Locally with Swift / Xcode.</strong> This tab edits, checks, copies, and downloads Swift text. It does not compile or run Swift.
      </div>
      <div className="grid grid-2">
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Swift editor</h2>
          <div className="row">
            {SWIFT_TEMPLATES.map((item) => (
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
          <CodeEditor label="Swift editor" value={script} onChange={persist} minHeight={280} />
          <div className="row">
            <button className="primary" onClick={() => setFindings(checkSwiftScript(script))}>Run static checks</button>
            <button className="ghost" onClick={() => void copyScript()}>Copy script</button>
            <button className="ghost" onClick={() => download('gantryvane-draft.swift', script)}>Download .swift</button>
            <button className="ghost" onClick={() => download('Package.swift', packageBody)}>Download Package.swift</button>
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
          <h2 style={{ margin: 0 }}>Swift builder</h2>
          <p className="muted">These options only edit the draft. They do not run the Swift compiler or Xcode.</p>
          {(
            [
              ['strictConcurrency', 'Add Swift 6 strict concurrency comment'],
              ['foundation', 'Add import Foundation'],
              ['wrapMain', 'Wrap in @main struct'],
              ['wrapDoCatch', 'Wrap in do { ... } catch'],
            ] as const
          ).map(([key, label]) => (
            <label className="check-row" key={key}>
              <input type="checkbox" checked={options[key]} onChange={(event) => setOptions((current) => ({ ...current, [key]: event.target.checked }))} />
              <span>{label}</span>
            </label>
          ))}
          <button className="primary" onClick={() => { persist(applySwiftBuilder(script, options)); setStatus('Builder options applied to the Swift draft.') }}>
            Apply builder options
          </button>
          <h2 style={{ margin: 0 }}>Swift safety checker</h2>
          {!findings && <p className="muted">Run static checks to review this draft. Nothing is compiled or executed.</p>}
          {findings && findings.length === 0 && <div className="banner">No flagged patterns in this lightweight check. Build and test with Swift or Xcode on your own machine.</div>}
          {findings?.map((finding) => (
            <article className="card stack" key={finding.id}>
              <strong>{finding.severity.toUpperCase()} · line {finding.line} · {finding.title}</strong>
              <p style={{ margin: 0 }}>{finding.tip}</p>
            </article>
          ))}
        </section>
      </div>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Swift cheat sheet</h2>
        <div className="grid grid-2">
          {SWIFT_CHEATSHEET.map((item) => (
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
