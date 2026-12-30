import { useState } from 'react'
import { CodeEditor } from './CodeEditor'
import {
  SQL_CHEATSHEET,
  SQL_TEMPLATES,
  applySqlBuilder,
  checkSqlScript,
  type SqlBuilderOptions,
  type SqlDialect,
} from '../lib/sqlLab'
import { addLibraryItem } from '../lib/library'
import { findPii, redactPii } from '../lib/pii'
import { loadJson, saveJson } from '../lib/storage'

const SCRIPT_KEY = 'fl-sql-script'
const DIALECTS: SqlDialect[] = ['PostgreSQL', 'SQLite', 'MySQL', 'SQL Server']

export function SqlLabPanel() {
  const [script, setScript] = useState(() => loadJson(SCRIPT_KEY, SQL_TEMPLATES[0].script))
  const [templateId, setTemplateId] = useState(SQL_TEMPLATES[0].id)
  const [options, setOptions] = useState<SqlBuilderOptions>({
    dialect: 'PostgreSQL',
    transaction: false,
    ifNotExists: true,
  })
  const [findings, setFindings] = useState<ReturnType<typeof checkSqlScript> | null>(null)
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
      setStatus('SQL draft copied. This tab did not connect to a database or run the query.')
    } catch {
      setStatus('Copy failed. Select the draft text and copy it manually.')
    }
  }

  const downloadScript = () => {
    const blob = new Blob([script], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'gantryvane-draft.sql'
    link.click()
    URL.revokeObjectURL(url)
    setStatus('Downloaded gantryvane-draft.sql. The browser did not run it.')
  }

  const saveScript = (allowRedacted = false) => {
    const hits = findPii(script)
    if (hits.length && !allowRedacted) {
      setPiiWarning(`This looks like ${hits.map((hit) => hit.kind).join(', ')}. GantryVane will not save those values. Edit the draft, or save a redacted copy.`)
      return
    }
    const body = hits.length ? redactPii(script) : script
    if (hits.length) persist(body)
    addLibraryItem({ title: 'SQL draft', body, category: 'Coding', source: 'note' })
    setPiiWarning('')
    setStatus('Saved the SQL draft to the local library. No database was contacted.')
  }

  return (
    <div className="stack">
      <div className="banner warn">
        <strong>Local Query/Schema Builder & Static Safety Checker — Run Against Your Own Database or Future Backend.</strong> This tab edits, checks, copies, and downloads SQL text. It does not open a live database connection or execute SQL.
      </div>
      <div className="grid grid-2">
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>SQL editor</h2>
          <div className="row">
            {SQL_TEMPLATES.map((item) => (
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
          <CodeEditor label="SQL editor" value={script} onChange={persist} minHeight={280} />
          <div className="row">
            <button className="primary" onClick={() => setFindings(checkSqlScript(script))}>Run static checks</button>
            <button className="ghost" onClick={() => void copyScript()}>Copy script</button>
            <button className="ghost" onClick={downloadScript}>Download .sql</button>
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
          <h2 style={{ margin: 0 }}>SQL builder</h2>
          <p className="muted">These options only edit the draft. They do not run SQL.</p>
          <label className="field">
            Dialect hint
            <select value={options.dialect} onChange={(event) => setOptions((current) => ({ ...current, dialect: event.target.value as SqlDialect }))}>
              {DIALECTS.map((dialect) => <option key={dialect} value={dialect}>{dialect}</option>)}
            </select>
          </label>
          <label className="check-row">
            <input type="checkbox" checked={options.transaction} onChange={(event) => setOptions((current) => ({ ...current, transaction: event.target.checked }))} />
            <span>Wrap in BEGIN / COMMIT</span>
          </label>
          <label className="check-row">
            <input type="checkbox" checked={options.ifNotExists} onChange={(event) => setOptions((current) => ({ ...current, ifNotExists: event.target.checked }))} />
            <span>Add IF NOT EXISTS</span>
          </label>
          <button className="primary" onClick={() => { persist(applySqlBuilder(script, options)); setStatus('Builder options applied to the SQL draft.') }}>
            Apply builder options
          </button>
          <h2 style={{ margin: 0 }}>SQL safety checker</h2>
          {!findings && <p className="muted">Run static checks to review this draft. Nothing is executed.</p>}
          {findings && findings.length === 0 && <div className="banner">No flagged patterns in this lightweight check. Review the SQL and run it only against your own database.</div>}
          {findings?.map((finding) => (
            <article className="card stack" key={finding.id}>
              <strong>{finding.severity.toUpperCase()} · line {finding.line} · {finding.title}</strong>
              <p style={{ margin: 0 }}>{finding.tip}</p>
            </article>
          ))}
        </section>
      </div>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>SQL cheat sheet and dialect notes</h2>
        <div className="grid grid-2">
          {SQL_CHEATSHEET.map((item) => (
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
