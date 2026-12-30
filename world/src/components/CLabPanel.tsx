import { useState } from 'react'
import { CodeEditor } from './CodeEditor'
import {
  C_CHEATSHEET,
  C_TEMPLATES,
  applyCBuilder,
  checkCScript,
  downloadName,
  type CBuilderOptions,
} from '../lib/cLab'
import { addLibraryItem } from '../lib/library'
import { findPii, redactPii } from '../lib/pii'
import { loadJson, saveJson } from '../lib/storage'

const SCRIPT_KEY = 'fl-c-script'

export function CLabPanel() {
  const [script, setScript] = useState(() => loadJson(SCRIPT_KEY, C_TEMPLATES[0].script))
  const [templateId, setTemplateId] = useState(C_TEMPLATES[0].id)
  const [options, setOptions] = useState<CBuilderOptions>({
    extension: 'c',
    safetyFlags: true,
    headerGuard: true,
  })
  const [findings, setFindings] = useState<ReturnType<typeof checkCScript> | null>(null)
  const [status, setStatus] = useState('')
  const [piiWarning, setPiiWarning] = useState('')

  const persist = (next: string) => {
    setScript(next)
    saveJson(SCRIPT_KEY, next)
    setFindings(null)
  }

  const download = (extension: CBuilderOptions['extension']) => {
    const filename = downloadName(extension)
    const blob = new Blob([script], { type: 'text/plain' })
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
      setStatus('Draft copied. This tab did not compile or run native code.')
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
      title: 'C / C++ draft',
      body,
      category: 'Coding',
      source: 'note',
    })
    setPiiWarning('')
    setStatus('Saved the C / C++ draft to the local library. Nothing was compiled.')
  }

  return (
    <div className="stack">
      <div className="banner warn">
        <strong>Local Code Builder & Static Safety Checker — Compile on Your Machine or Future Backend.</strong> This tab edits, checks, copies, and downloads C and C++ text. It does not compile or run native binaries.
      </div>
      <div className="grid grid-2">
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>C / C++ editor</h2>
          <div className="row">
            {C_TEMPLATES.map((item) => (
              <button
                key={item.id}
                className={`chip ${templateId === item.id ? 'active' : ''}`}
                onClick={() => {
                  setTemplateId(item.id)
                  persist(item.script)
                  setOptions((current) => ({ ...current, extension: item.kind }))
                  setStatus(`Loaded the ${item.name} template.`)
                }}
              >
                {item.name}
              </button>
            ))}
          </div>
          <CodeEditor label="C or C++ editor" value={script} onChange={persist} minHeight={280} />
          <div className="row">
            <button className="primary" onClick={() => setFindings(checkCScript(script))}>Run static checks</button>
            <button className="ghost" onClick={() => void copyScript()}>Copy script</button>
            <button className="ghost" onClick={() => download('c')}>Download .c</button>
            <button className="ghost" onClick={() => download('cpp')}>Download .cpp</button>
            <button className="ghost" onClick={() => download('h')}>Download .h</button>
            <button className="ghost" onClick={() => download('cmake')}>Download CMakeLists.txt</button>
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
          <h2 style={{ margin: 0 }}>C / C++ builder</h2>
          <p className="muted">These options only edit the draft. They do not compile it. Selected download name: {downloadName(options.extension)}</p>
          <label className="field">
            Draft extension
            <select
              value={options.extension}
              onChange={(event) => setOptions((current) => ({ ...current, extension: event.target.value as CBuilderOptions['extension'] }))}
            >
              <option value="c">.c</option>
              <option value="cpp">.cpp</option>
              <option value="h">.h</option>
              <option value="cmake">CMakeLists.txt</option>
            </select>
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={options.safetyFlags}
              onChange={(event) => setOptions((current) => ({ ...current, safetyFlags: event.target.checked }))}
            />
            <span>Add compiler safety flags comment</span>
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={options.headerGuard}
              onChange={(event) => setOptions((current) => ({ ...current, headerGuard: event.target.checked }))}
            />
            <span>Add header guard / #pragma once</span>
          </label>
          <button
            className="primary"
            onClick={() => {
              persist(applyCBuilder(script, options))
              setStatus('Builder options applied to the draft text.')
            }}
          >
            Apply builder options
          </button>
          <button className="ghost" onClick={() => download(options.extension)}>Download selected extension</button>

          <h2 style={{ margin: 0 }}>Memory and safety checker</h2>
          {!findings && <p className="muted">Run static checks to review this draft. Nothing is compiled or executed.</p>}
          {findings && findings.length === 0 && <div className="banner">No flagged patterns in this lightweight check. Compile and test on your own machine before using the code.</div>}
          {findings?.map((finding) => (
            <article className="card stack" key={finding.id}>
              <strong>{finding.severity.toUpperCase()} · line {finding.line} · {finding.title}</strong>
              <p style={{ margin: 0 }}>{finding.tip}</p>
            </article>
          ))}
        </section>
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>C / C++ ecosystem and cheat sheet</h2>
        <div className="grid grid-2">
          {C_CHEATSHEET.map((item) => (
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
