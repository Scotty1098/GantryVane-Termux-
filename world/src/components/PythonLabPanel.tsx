import { useState } from 'react'
import { CodeEditor } from './CodeEditor'
import {
  PYTHON_CHEATSHEET,
  PYTHON_ECOSYSTEM,
  PYTHON_TEMPLATES,
  applyPythonBuilder,
  checkPythonScript,
  type PythonBuilderOptions,
} from '../lib/pythonLab'
import { addLibraryItem } from '../lib/library'
import { findPii, redactPii } from '../lib/pii'
import { loadJson, saveJson } from '../lib/storage'

const SCRIPT_KEY = 'fl-python-script'

export function PythonLabPanel() {
  const [script, setScript] = useState(() => loadJson(SCRIPT_KEY, PYTHON_TEMPLATES[0].script))
  const [templateId, setTemplateId] = useState(PYTHON_TEMPLATES[0].id)
  const [options, setOptions] = useState<PythonBuilderOptions>({
    typeHints: false,
    loggingSetup: false,
    tryExcept: false,
    docstring: true,
    mainGuard: true,
  })
  const [findings, setFindings] = useState<ReturnType<typeof checkPythonScript> | null>(null)
  const [status, setStatus] = useState('')
  const [piiWarning, setPiiWarning] = useState('')

  const persist = (next: string) => {
    setScript(next)
    saveJson(SCRIPT_KEY, next)
    setFindings(null)
  }

  const copyScript = async () => {
    try {
      await navigator.clipboard.writeText(script)
      setStatus('Script copied. Python was not run in this browser.')
    } catch {
      setStatus('Copy failed. Select the script text and copy it manually.')
    }
  }

  const downloadScript = () => {
    const blob = new Blob([script], { type: 'text/x-python' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'gantryvane-script.py'
    link.click()
    URL.revokeObjectURL(url)
    setStatus('Downloaded gantryvane-script.py. The browser did not run it.')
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
      title: 'Python script draft',
      body,
      category: 'Coding',
      source: 'note',
    })
    setPiiWarning('')
    setStatus('Saved the Python draft to the local library. Python was not run.')
  }

  return (
    <div className="stack">
      <div className="banner warn">
        <strong>Local Script Builder & Static Checker — Python Runs on Your Machine or Future Backend, Not in This Prototype.</strong> This tab edits, checks, copies, and downloads Python text. It does not load a remote Python runtime.
      </div>
      <div className="grid grid-2">
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Python editor</h2>
          <div className="row">
            {PYTHON_TEMPLATES.map((item) => (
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
          <CodeEditor label="Python script editor" value={script} onChange={persist} minHeight={280} />
          <div className="row">
            <button className="primary" onClick={() => setFindings(checkPythonScript(script))}>Run static checks</button>
            <button className="ghost" onClick={() => void copyScript()}>Copy script</button>
            <button className="ghost" onClick={downloadScript}>Download .py</button>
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
          <h2 style={{ margin: 0 }}>Python builder</h2>
          <p className="muted">These options only edit the script text. They do not execute Python.</p>
          {(
            [
              ['typeHints', 'Add type hints'],
              ['loggingSetup', 'Add logging setup'],
              ['tryExcept', 'Add try/except'],
              ['docstring', 'Add docstring'],
              ['mainGuard', 'Add main() guard'],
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
              persist(applyPythonBuilder(script, options))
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
        <h2 style={{ margin: 0 }}>Python ecosystem reference</h2>
        <div className="grid grid-2">
          {PYTHON_ECOSYSTEM.map((item) => (
            <article className="card" key={item.title}>
              <strong>{item.title}</strong>
              <p>{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Python cheat sheet</h2>
        <div className="grid grid-2">
          {PYTHON_CHEATSHEET.map((item) => (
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
