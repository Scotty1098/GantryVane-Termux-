import { useMemo, useState } from 'react'
import { CodeEditor } from '../components/CodeEditor'
import { recordEvent, saveNote } from '../lib/aiLog'
import { learnedProblem, loadLearned, parseKeywords, upsertLearned } from '../lib/learning'
import {
  DESIGN_CARDS,
  FORGE_NOTE,
  KEYWORD_KEYS,
  PARADIGMS,
  defaultSpec,
  exportSpecJson,
  grammarSummary,
  importSpecJson,
  keywordProblem,
  loopPreset,
  miniKeywordsFrom,
  referenceMarkdown,
  runForge,
  specProblem,
  starterSamples,
  themedSpec,
  transpileForge,
  type CommentPrefix,
  type LanguageSpec,
  type Paradigm,
  type SyntaxStyle,
} from '../lib/languageForge'
import { pickSection } from '../lib/sectionJump'
import { loadJson, saveJson, uid } from '../lib/storage'
import { loadVoicePrefs, speakAloud, stopSpeech } from '../lib/voice'

const LIB_KEY = 'fl-language-forge'
const DRAFT_KEY = 'fl-language-forge-draft'
const TABS = ['design', 'workbench', 'transpile', 'library', 'principles'] as const
type Tab = (typeof TABS)[number]

function download(filename: string, text: string, type: string) {
  const blob = new Blob([text], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function note(title: string, body: string): string {
  const saved = saveNote({ title: title.slice(0, 80), body: body.slice(0, 2000), category: 'Coding', author: 'User', pinned: false, sourceRef: 'language-lab' })
  return typeof saved === 'string' ? saved : 'Saved to AI Notes.'
}

export function LanguageForgeHub() {
  const [tab, setTab] = useState<Tab>(() => pickSection(TABS, 'design'))
  const [spec, setSpec] = useState<LanguageSpec>(() => loadJson(DRAFT_KEY, defaultSpec()))
  const [source, setSource] = useState(() => loadJson<string>('fl-language-forge-source', loadJson<LanguageSpec>(DRAFT_KEY, defaultSpec()).samples[0] ?? ''))
  const [library, setLibrary] = useState<LanguageSpec[]>(() => loadJson(LIB_KEY, []))
  const [query, setQuery] = useState('')
  const [cardQuery, setCardQuery] = useState('')
  const [target, setTarget] = useState<'python' | 'javascript' | 'typescript' | 'go'>('python')
  const [importText, setImportText] = useState('')
  const [ran, setRan] = useState(false)
  const [status, setStatus] = useState('')
  const collision = keywordProblem(spec.keywords)
  const result = useMemo(() => (ran ? runForge(source, spec) : null), [ran, source, spec])
  const preview = useMemo(() => transpileForge(source, spec, target), [source, spec, target])

  const persistSpec = (next: LanguageSpec) => {
    setSpec(next)
    saveJson(DRAFT_KEY, next)
    setRan(false)
  }

  const visible = library.filter((item) => `${item.name} ${item.extension} ${item.paradigm}`.toLowerCase().includes(query.trim().toLowerCase()))
  const cards = DESIGN_CARDS.filter((card) => `${card.title} ${card.body}`.toLowerCase().includes(cardQuery.trim().toLowerCase()))

  return (
    <div className="stack">
      <div className="banner warn"><strong>{FORGE_NOTE}</strong></div>
      <p className="muted">Free for Everyone — Open Independent Prototype. The Coding Lab mini-language tab stays available. Shared keyword aliases can sync both ways.</p>
      <div className="row">
        {TABS.map((item) => <button key={item} className={`chip ${tab === item ? 'active' : ''}`} onClick={() => setTab(item)}>{item}</button>)}
        <button className="ghost" onClick={() => { window.location.hash = '#/lab?section=mini' }}>Open Code Lab mini-language</button>
      </div>

      {tab === 'design' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Language Generator & Syntax Customizer</h2>
          <div className="row">
            <input value={spec.name} onChange={(event) => persistSpec({ ...spec, name: event.target.value })} placeholder="Language name" />
            <select value={spec.extension} onChange={(event) => persistSpec({ ...spec, extension: event.target.value })}>
              {['.orb', '.gvn', '.flux'].map((item) => <option key={item}>{item}</option>)}
            </select>
            <select value={spec.paradigm} onChange={(event) => persistSpec({ ...spec, paradigm: event.target.value as Paradigm })}>
              {PARADIGMS.map((item) => <option key={item}>{item}</option>)}
            </select>
            <select value={spec.style} onChange={(event) => {
              const style = event.target.value as SyntaxStyle
              const next = { ...spec, style, samples: starterSamples({ ...spec, style }) }
              persistSpec(next)
              setSource(next.samples[0])
            }}>
              <option value="braces">Braces {'{ }'}</option>
              <option value="keyword-end">Keyword/End</option>
            </select>
            <select value={spec.comment} onChange={(event) => persistSpec({ ...spec, comment: event.target.value as CommentPrefix })}>
              <option>#</option>
              <option>//</option>
              <option>--</option>
            </select>
          </div>
          <div className="grid grid-2">
            {KEYWORD_KEYS.map((key) => (
              <label className="field" key={key}>{key}
                <input value={spec.keywords[key]} onChange={(event) => persistSpec({ ...spec, keywords: { ...spec.keywords, [key]: event.target.value } })} />
              </label>
            ))}
          </div>
          {collision && <div className="banner danger">{collision}</div>}
          <div className="row">
            <button className="primary" onClick={() => {
              const next = themedSpec(spec.paradigm, spec.style, spec.comment)
              persistSpec(next)
              setSource(next.samples[0])
              setStatus('Generated a themed language spec, grammar summary, and 3 starter programs.')
            }}>Generate Random/Themed Language</button>
            <button className="ghost" onClick={() => {
              const next = { ...spec, samples: starterSamples(spec) }
              persistSpec(next)
              setSource(next.samples[0])
            }}>Refresh starter programs</button>
            <button className="ghost" onClick={() => {
              saveJson('fl-keywords', miniKeywordsFrom(spec))
              setStatus('Synced overlapping keywords to the Code Lab mini-language tab.')
            }}>Sync keywords to Code Lab</button>
            <button className="ghost" onClick={() => {
              const saved = loadJson('fl-keywords', miniKeywordsFrom(defaultSpec()))
              persistSpec({ ...spec, keywords: { ...spec.keywords, ...saved } })
              setStatus('Imported Code Lab mini-language keyword aliases.')
            }}>Import Code Lab keywords</button>
          </div>
          <h3 style={{ margin: 0 }}>EBNF-style grammar summary</h3>
          <pre className="console">{grammarSummary(spec)}</pre>
          {spec.samples.map((sample, index) => (
            <button key={sample} className="ghost" onClick={() => { setSource(sample); setTab('workbench') }}>Load starter program {index + 1}</button>
          ))}
        </section>
      )}

      {tab === 'workbench' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Live Sandboxed Pipeline</h2>
          <CodeEditor label="Custom language program" value={source} onChange={(value) => { setSource(value); setRan(false); saveJson('fl-language-forge-source', value) }} />
          <div className="row">
            <button className="primary" onClick={() => setRan(true)}>Run Safely</button>
            <button className="ghost" onClick={() => { setSource(loopPreset(spec)); setRan(false) }}>Load infinite-loop guard preset</button>
          </div>
          {result && (
            <>
              <p>Steps: {result.steps}{result.error ? ` · ${result.error}` : ''}</p>
              <h3 style={{ margin: 0 }}>Tokens</h3>
              <pre className="console">{result.tokens.map((token) => `${token.type} ${JSON.stringify(token.lexeme)} @ ${token.line}:${token.col}`).join('\n') || '(no tokens)'}</pre>
              <h3 style={{ margin: 0 }}>AST</h3>
              <pre className="console">{JSON.stringify(result.ast, null, 2)}</pre>
              <h3 style={{ margin: 0 }}>Console Output</h3>
              <pre className="console">{result.output.join('\n') || '(no output)'}</pre>
            </>
          )}
        </section>
      )}

      {tab === 'transpile' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Safe Read-Only Transpiler Preview</h2>
          <p className="muted">Display and download only. This browser does not execute Python, JavaScript, TypeScript, or Go.</p>
          <div className="row">
            {(['python', 'javascript', 'typescript', 'go'] as const).map((item) => (
              <button key={item} className={`chip ${target === item ? 'active' : ''}`} onClick={() => setTarget(item)}>{item}</button>
            ))}
          </div>
          <pre className="console">{preview.text}</pre>
          <button className="ghost" onClick={() => download(`preview.${target === 'python' ? 'py' : target === 'go' ? 'go' : target === 'typescript' ? 'ts' : 'js'}`, preview.text, 'text/plain')}>Download preview</button>
        </section>
      )}

      {tab === 'library' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Saved Languages Library</h2>
          <div className="row">
            <button className="primary" onClick={() => {
              const problem = specProblem(spec)
              if (problem) { setStatus(problem); return }
              const saved = { ...spec, id: spec.id === 'forge-default' ? uid('lang') : spec.id, samples: spec.samples.length ? spec.samples : starterSamples(spec) }
              const next = [saved, ...library.filter((item) => item.id !== saved.id)].slice(0, 30)
              setLibrary(next)
              saveJson(LIB_KEY, next)
              persistSpec(saved)
              recordEvent('Notes', 'Language Forge', `Saved language ${saved.name}.`)
              setStatus('Saved language locally.')
            }}>Save language</button>
            <button className="ghost" onClick={() => download(`${spec.name || 'language'}-spec.json`, exportSpecJson(spec), 'application/json')}>Export JSON</button>
            <button className="ghost" onClick={() => download(`${spec.name || 'language'}-reference.md`, referenceMarkdown(spec), 'text/markdown')}>Download reference card</button>
            <button className="ghost" onClick={() => download(`sample${spec.extension}`, source, 'text/plain')}>Download sample source</button>
            <button className="ghost" onClick={() => setStatus(note(`${spec.name} language spec`, referenceMarkdown(spec)))}>Save Language Spec to AI Notes</button>
          </div>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search saved languages" />
          {visible.map((item) => (
            <article className="card row" key={item.id}>
              <span>{item.name} · {item.extension} · {item.paradigm}</span>
              <button className="ghost" onClick={() => { persistSpec(item); setSource(item.samples[0] ?? ''); setStatus(`Opened ${item.name}.`) }}>Open</button>
              <button className="ghost" onClick={() => {
                const copy = { ...item, id: uid('lang'), name: `${item.name} copy`.slice(0, 40) }
                const next = [copy, ...library].slice(0, 30)
                setLibrary(next)
                saveJson(LIB_KEY, next)
              }}>Duplicate</button>
              <button className="ghost" onClick={() => {
                const name = `${item.name}`.slice(0, 36) + ' v2'
                const next = library.map((entry) => entry.id === item.id ? { ...entry, name } : entry)
                setLibrary(next)
                saveJson(LIB_KEY, next)
              }}>Rename</button>
              <button className="ghost" onClick={() => {
                const next = library.filter((entry) => entry.id !== item.id)
                setLibrary(next)
                saveJson(LIB_KEY, next)
              }}>Delete</button>
            </article>
          ))}
          <textarea value={importText} onChange={(event) => setImportText(event.target.value)} placeholder="Paste a language spec JSON bundle" />
          <button className="ghost" onClick={() => {
            const imported = importSpecJson(importText)
            if (typeof imported === 'string') { setStatus(imported); return }
            const next = [imported, ...library.filter((item) => item.id !== imported.id)].slice(0, 30)
            setLibrary(next)
            saveJson(LIB_KEY, next)
            persistSpec(imported)
            setSource(imported.samples[0] ?? '')
            setStatus('Imported language spec.')
          }}>Import JSON</button>
        </section>
      )}

      {tab === 'principles' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Language Design Principles</h2>
          <input value={cardQuery} onChange={(event) => setCardQuery(event.target.value)} placeholder="Search lexing, parser, AST, grammar..." />
          {cards.map((card) => (
            <article className="card stack" key={card.id}>
              <strong>{card.title}</strong>
              <p>{card.body}</p>
              <div className="row">
                <button className="ghost" onClick={() => speakAloud(`${card.title}. ${card.body}`, loadVoicePrefs())}>Read Aloud</button>
                <button className="ghost" onClick={() => stopSpeech()}>Stop</button>
                <button className="ghost" onClick={() => setStatus(note(card.title, card.body))}>Save to AI Notes</button>
                <button className="ghost" onClick={() => {
                  const draft = { title: card.title, keywords: parseKeywords(`${card.title}, language design`), answer: card.body, category: 'Coding' as const, source: 'Language Forge', enabled: true }
                  const problem = learnedProblem(draft)
                  if (problem) { setStatus(problem); return }
                  const existing = loadLearned().find((entry) => entry.title === draft.title)
                  upsertLearned(existing ? { ...draft, id: existing.id } : draft)
                  setStatus(`Saved “${card.title}” to local Chat memory.`)
                }}>Add Q&A to Teach GantryVane</button>
              </div>
            </article>
          ))}
        </section>
      )}
      {status && <p className="muted">{status}</p>}
    </div>
  )
}
