import { useMemo, useState } from 'react'
import { CodeEditor } from './CodeEditor'
import {
  BASH_CHEATSHEET,
  BASH_TEMPLATES,
  applyBashBuilder,
  checkBashScript,
  type BashBuilderOptions,
} from '../lib/bashLab'
import { addLibraryItem } from '../lib/library'
import { findPii, redactPii } from '../lib/pii'
import { loadJson, saveJson } from '../lib/storage'

const SCRIPT_KEY = 'fl-bash-script'

export function BashLabPanel() {
  const [script, setScript] = useState(() => loadJson(SCRIPT_KEY, BASH_TEMPLATES[0].script))
  const [templateId, setTemplateId] = useState(BASH_TEMPLATES[0].id)
  const [options, setOptions] = useState<BashBuilderOptions>({
    strictMode: true,
    usageBlock: false,
    timestampLog: false,
    dryRun: false,
  })
  const [findings, setFindings] = useState<ReturnType<typeof checkBashScript> | null>(null)
  const [status, setStatus] = useState('')
  const [piiWarning, setPiiWarning] = useState('')

  const persist = (next: string) => {
    setScript(next)
    saveJson(SCRIPT_KEY, next)
    setFindings(null)
  }

  const checked = useMemo(() => findings, [findings])

  const copyScript = async () => {
    try {
      await navigator.clipboard.writeText(script)
      setStatus('Script copied. Commands were not run.')
    } catch {
      setStatus('Copy failed. Select the script text and copy it manually.')
    }
  }

  const downloadScript = () => {
    const blob = new Blob([script], { type: 'text/x-shellscript' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'gantryvane-script.sh'
    link.click()
    URL.revokeObjectURL(url)
    setStatus('Downloaded gantryvane-script.sh. The browser did not run it.')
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
      title: 'Bash script draft',
      body,
      category: 'Coding',
      source: 'note',
    })
    setPiiWarning('')
    setStatus('Saved the script draft to the local library. Commands were not run.')
  }

  return (
    <div className="stack">
      <div className="banner warn">
        <strong>Local Script Builder & Static Checker — Commands Do Not Run in the Browser.</strong> This tab edits, checks, copies, and downloads Bash text. It never opens a shell.
      </div>
      <div className="grid grid-2">
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Bash script editor</h2>
          <div className="row">
            {BASH_TEMPLATES.map((item) => (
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
          <CodeEditor label="Bash script editor" value={script} onChange={persist} minHeight={280} />
          <div className="row">
            <button className="primary" onClick={() => setFindings(checkBashScript(script))}>Run static checks</button>
            <button className="ghost" onClick={() => void copyScript()}>Copy script</button>
            <button className="ghost" onClick={downloadScript}>Download .sh</button>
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
          <h2 style={{ margin: 0 }}>Script builder</h2>
          <p className="muted">These options only edit the script text. They do not execute it.</p>
          {(
            [
              ['strictMode', 'Add set -euo pipefail'],
              ['usageBlock', 'Add usage/help block'],
              ['timestampLog', 'Add timestamped logging'],
              ['dryRun', 'Add dry-run mode flag'],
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
              persist(applyBashBuilder(script, options))
              setStatus('Builder options applied to the script text.')
            }}
          >
            Apply builder options
          </button>

          <h2 style={{ margin: 0 }}>Static safety and syntax checker</h2>
          {!checked && <p className="muted">Run static checks to review this script. Nothing is executed.</p>}
          {checked && checked.length === 0 && <div className="banner">No flagged patterns in this lightweight check. Review the script yourself before running it on your own machine.</div>}
          {checked?.map((finding) => (
            <article className="card stack" key={finding.id}>
              <strong>{finding.severity.toUpperCase()} · line {finding.line} · {finding.title}</strong>
              <p style={{ margin: 0 }}>{finding.tip}</p>
            </article>
          ))}
        </section>
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Bash cheat sheet</h2>
        <div className="grid grid-2">
          {BASH_CHEATSHEET.map((item) => (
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
