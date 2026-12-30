import { useState } from 'react'
import { CodeEditor } from './CodeEditor'
import {
  GRADLE_KTS_STARTER,
  KOTLIN_CHEATSHEET,
  KOTLIN_TEMPLATES,
  applyKotlinBuilder,
  checkKotlinScript,
  type KotlinBuilderOptions,
} from '../lib/kotlinLab'
import { addLibraryItem } from '../lib/library'
import { findPii, redactPii } from '../lib/pii'
import { loadJson, saveJson } from '../lib/storage'

const SCRIPT_KEY = 'fl-kotlin-script'

export function KotlinLabPanel() {
  const [script, setScript] = useState(() => loadJson(SCRIPT_KEY, KOTLIN_TEMPLATES[0].script))
  const [templateId, setTemplateId] = useState(KOTLIN_TEMPLATES[0].id)
  const [options, setOptions] = useState<KotlinBuilderOptions>({
    packageHeader: true,
    suspendMain: false,
    coroutines: false,
  })
  const [findings, setFindings] = useState<ReturnType<typeof checkKotlinScript> | null>(null)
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
    setStatus(`Downloaded ${filename}. The browser did not compile or run Kotlin.`)
  }

  const copyScript = async () => {
    try {
      await navigator.clipboard.writeText(script)
      setStatus('Draft copied. This tab did not compile or run Kotlin.')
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
    addLibraryItem({ title: 'Kotlin draft', body, category: 'Coding', source: 'note' })
    setPiiWarning('')
    setStatus('Saved the Kotlin draft to the local library. Nothing was compiled.')
  }

  const gradleBody = script.includes('plugins {') && script.includes('kotlin(') ? script : GRADLE_KTS_STARTER

  return (
    <div className="stack">
      <div className="banner warn">
        <strong>Local Code Builder & Static Safety Checker — Build Locally with Kotlin / Gradle / Android Studio.</strong> This tab edits, checks, copies, and downloads Kotlin text. It does not compile or run Kotlin or JVM code.
      </div>
      <div className="grid grid-2">
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Kotlin editor</h2>
          <div className="row">
            {KOTLIN_TEMPLATES.map((item) => (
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
          <CodeEditor label="Kotlin editor" value={script} onChange={persist} minHeight={280} />
          <div className="row">
            <button className="primary" onClick={() => setFindings(checkKotlinScript(script))}>Run static checks</button>
            <button className="ghost" onClick={() => void copyScript()}>Copy script</button>
            <button className="ghost" onClick={() => download('gantryvane-draft.kt', script)}>Download .kt</button>
            <button className="ghost" onClick={() => download('build.gradle.kts', gradleBody)}>Download build.gradle.kts</button>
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
          <h2 style={{ margin: 0 }}>Kotlin builder</h2>
          <p className="muted">These options only edit the draft. They do not run Gradle or Android Studio.</p>
          {(
            [
              ['packageHeader', 'Add explicit package header'],
              ['suspendMain', 'Wrap in suspend fun main()'],
              ['coroutines', 'Add kotlinx.coroutines imports'],
            ] as const
          ).map(([key, label]) => (
            <label className="check-row" key={key}>
              <input type="checkbox" checked={options[key]} onChange={(event) => setOptions((current) => ({ ...current, [key]: event.target.checked }))} />
              <span>{label}</span>
            </label>
          ))}
          <button className="primary" onClick={() => { persist(applyKotlinBuilder(script, options)); setStatus('Builder options applied to the Kotlin draft.') }}>
            Apply builder options
          </button>
          <h2 style={{ margin: 0 }}>Kotlin safety checker</h2>
          {!findings && <p className="muted">Run static checks to review this draft. Nothing is compiled or executed.</p>}
          {findings && findings.length === 0 && <div className="banner">No flagged patterns in this lightweight check. Build and test with Gradle or Android Studio on your own machine.</div>}
          {findings?.map((finding) => (
            <article className="card stack" key={finding.id}>
              <strong>{finding.severity.toUpperCase()} · line {finding.line} · {finding.title}</strong>
              <p style={{ margin: 0 }}>{finding.tip}</p>
            </article>
          ))}
        </section>
      </div>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Kotlin cheat sheet</h2>
        <div className="grid grid-2">
          {KOTLIN_CHEATSHEET.map((item) => (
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
