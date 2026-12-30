import { useState } from 'react'
import { CodeEditor } from './CodeEditor'
import {
  HTML_CHEATSHEET,
  HTML_TEMPLATES,
  applyHtmlBuilder,
  checkHtmlScript,
  cssDownloadBody,
  htmlDownloadBody,
  type HtmlBuilderOptions,
} from '../lib/htmlLab'
import { addLibraryItem } from '../lib/library'
import { findPii, redactPii } from '../lib/pii'
import { loadJson, saveJson } from '../lib/storage'

const SCRIPT_KEY = 'fl-html-script'

export function HtmlLabPanel() {
  const [script, setScript] = useState(() => loadJson(SCRIPT_KEY, HTML_TEMPLATES[0].script))
  const [templateId, setTemplateId] = useState(HTML_TEMPLATES[0].id)
  const [options, setOptions] = useState<HtmlBuilderOptions>({
    csp: false,
    viewport: true,
    landmarks: false,
    reducedMotion: false,
  })
  const [findings, setFindings] = useState<ReturnType<typeof checkHtmlScript> | null>(null)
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
    setStatus(`Downloaded ${filename}. This tab did not inject the draft into the page or run scripts.`)
  }

  const copyScript = async () => {
    try {
      await navigator.clipboard.writeText(script)
      setStatus('Draft copied. This tab did not inject markup or run scripts.')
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
    addLibraryItem({ title: 'HTML/CSS draft', body, category: 'Coding', source: 'note' })
    setPiiWarning('')
    setStatus('Saved the HTML/CSS draft to the local library. Nothing was rendered from this draft.')
  }

  return (
    <div className="stack">
      <div className="banner warn">
        <strong>Local Markup & Stylesheet Builder & Static Safety/Accessibility Checker.</strong> This tab edits, checks, copies, and downloads HTML and CSS text. It does not inject the draft into the page or run scripts.
      </div>
      <div className="grid grid-2">
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>HTML/CSS editor</h2>
          <div className="row">
            {HTML_TEMPLATES.map((item) => (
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
          <CodeEditor label="HTML/CSS editor" value={script} onChange={persist} minHeight={280} />
          <div className="row">
            <button className="primary" onClick={() => setFindings(checkHtmlScript(script))}>Run static checks</button>
            <button className="ghost" onClick={() => void copyScript()}>Copy script</button>
            <button className="ghost" onClick={() => download('gantryvane-draft.html', htmlDownloadBody(script))}>Download .html</button>
            <button className="ghost" onClick={() => download('gantryvane-draft.css', cssDownloadBody(script))}>Download .css</button>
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
          <h2 style={{ margin: 0 }}>HTML/CSS builder</h2>
          <p className="muted">These options only edit the draft. They do not render the page or run scripts.</p>
          {(
            [
              ['csp', 'Include CSP meta security header starter'],
              ['viewport', 'Add meta name="viewport"'],
              ['landmarks', 'Wrap header, main, and footer landmarks'],
              ['reducedMotion', 'Add prefers-reduced-motion media query'],
            ] as const
          ).map(([key, label]) => (
            <label className="check-row" key={key}>
              <input type="checkbox" checked={options[key]} onChange={(event) => setOptions((current) => ({ ...current, [key]: event.target.checked }))} />
              <span>{label}</span>
            </label>
          ))}
          <button className="primary" onClick={() => { persist(applyHtmlBuilder(script, options)); setStatus('Builder options applied to the HTML/CSS draft.') }}>
            Apply builder options
          </button>
          <h2 style={{ margin: 0 }}>Safety and accessibility checker</h2>
          {!findings && <p className="muted">Run static checks to review this draft. Nothing is injected or executed.</p>}
          {findings && findings.length === 0 && <div className="banner">No flagged patterns in this lightweight check. Open the file in your own browser or editor when you are ready.</div>}
          {findings?.map((finding) => (
            <article className="card stack" key={finding.id}>
              <strong>{finding.severity.toUpperCase()} · line {finding.line} · {finding.title}</strong>
              <p style={{ margin: 0 }}>{finding.tip}</p>
            </article>
          ))}
        </section>
      </div>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>HTML/CSS cheat sheet</h2>
        <div className="grid grid-2">
          {HTML_CHEATSHEET.map((item) => (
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
