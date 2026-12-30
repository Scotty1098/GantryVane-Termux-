import { useEffect, useRef, useState } from 'react'
import { BashLabPanel } from '../components/BashLabPanel'
import { CLabPanel } from '../components/CLabPanel'
import { ClaudeHandoffPanel } from '../components/ClaudeHandoffPanel'
import { CsharpLabPanel } from '../components/CsharpLabPanel'
import { GoLabPanel } from '../components/GoLabPanel'
import { HtmlLabPanel } from '../components/HtmlLabPanel'
import { JavaLabPanel } from '../components/JavaLabPanel'
import { JsTsLabPanel } from '../components/JsTsLabPanel'
import { KotlinLabPanel } from '../components/KotlinLabPanel'
import { PythonLabPanel } from '../components/PythonLabPanel'
import { RustLabPanel } from '../components/RustLabPanel'
import { SqlLabPanel } from '../components/SqlLabPanel'
import { SwiftLabPanel } from '../components/SwiftLabPanel'
import { TsLabPanel } from '../components/TsLabPanel'
import { CodeEditor } from '../components/CodeEditor'
import { DEFAULT_KEYWORDS, SAMPLE_MINI, runMini, validateKeywords } from '../lib/miniLang'
import { runPyLike } from '../lib/pyLike'
import { createSandbox, type SandboxHandle } from '../lib/sandbox'
import { pickSection } from '../lib/sectionJump'
import { loadJson, saveJson } from '../lib/storage'
import { LAB_TEMPLATES } from '../lib/templates'
import type { KeywordMap } from '../types'

export function CodingLab() {
  const [tab, setTab] = useState<'editor' | 'mini' | 'bash' | 'python' | 'js' | 'ts' | 'c' | 'rust' | 'go' | 'java' | 'csharp' | 'sql' | 'swift' | 'kotlin' | 'html' | 'claude'>(() => pickSection(['editor', 'mini', 'bash', 'python', 'js', 'ts', 'c', 'rust', 'go', 'java', 'csharp', 'sql', 'swift', 'kotlin', 'html', 'claude'] as const, 'editor'))
  const [templateId, setTemplateId] = useState(LAB_TEMPLATES[0].id)
  const template = LAB_TEMPLATES.find((item) => item.id === templateId) ?? LAB_TEMPLATES[0]
  const [code, setCode] = useState(template.code)
  const [output, setOutput] = useState('Run a template to see captured console output.')
  const [keywords, setKeywords] = useState<KeywordMap>(() => loadJson('fl-keywords', DEFAULT_KEYWORDS))
  const [mini, setMini] = useState(() => loadJson('fl-mini', SAMPLE_MINI))
  const hostRef = useRef<HTMLDivElement>(null)
  const sandboxRef = useRef<SandboxHandle | null>(null)

  useEffect(() => {
    if (!hostRef.current) return
    const sandbox = createSandbox(hostRef.current)
    sandboxRef.current = sandbox
    return () => sandbox.destroy()
  }, [])

  const applyTemplate = (id: string) => {
    const next = LAB_TEMPLATES.find((item) => item.id === id) ?? LAB_TEMPLATES[0]
    setTemplateId(id)
    setCode(next.code)
    setOutput('Template loaded. Press Run.')
  }

  const runEditor = async () => {
    if (template.language === 'python') {
      const result = runPyLike(code)
      setOutput([...(result.output.length ? result.output : ['(no output)']), result.error ? `Error: ${result.error}` : ''].filter(Boolean).join('\n'))
      return
    }
    try {
      const result = await sandboxRef.current?.run(code)
      setOutput([...(result?.logs.length ? result.logs : ['(no output)']), result?.error ? `Error: ${result.error}` : ''].filter(Boolean).join('\n'))
    } catch (error) {
      setOutput(error instanceof Error ? error.message : 'Sandbox error')
    }
  }

  const miniResult = runMini(mini, keywords)
  const keywordError = validateKeywords(keywords)

  return (
    <div className="stack">
      <div className="banner">
        Programming — 14 Language Workbenches. Code Lab runs locally. The older editor can run sample JavaScript in a sandboxed iframe with a timeout. Python-style and mini-language programs use step-limited interpreters, not eval. The language, SQL, and HTML/CSS tabs only build and check source text in this browser. Compile, run, query, or open those drafts on your machine or a future backend. HTML/CSS drafts are not injected into this page and scripts in them do not run.
      </div>
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/language-lab' }}>Language Forge</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/machine-code' }}>Machine Code Lab</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/math' }}>Mathematics</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/grok-chat' }}>Grok Bridge</button>
        <button className="ghost" onClick={() => setTab('claude')}>Claude Code handoff</button>
      </div>
      <div className="row">
        <button className={`tab ${tab === 'editor' ? 'active' : ''}`} onClick={() => setTab('editor')}>Editor & templates</button>
        <button className={`tab ${tab === 'mini' ? 'active' : ''}`} onClick={() => setTab('mini')}>Mini-language designer</button>
        <button className={`tab ${tab === 'bash' ? 'active' : ''}`} onClick={() => setTab('bash')}>Bash Code</button>
        <button className={`tab ${tab === 'python' ? 'active' : ''}`} onClick={() => setTab('python')}>Python</button>
        <button className={`tab ${tab === 'js' ? 'active' : ''}`} onClick={() => setTab('js')}>JavaScript</button>
        <button className={`tab ${tab === 'ts' ? 'active' : ''}`} onClick={() => setTab('ts')}>TypeScript</button>
        <button className={`tab ${tab === 'c' ? 'active' : ''}`} onClick={() => setTab('c')}>C / C++</button>
        <button className={`tab ${tab === 'rust' ? 'active' : ''}`} onClick={() => setTab('rust')}>Rust</button>
        <button className={`tab ${tab === 'go' ? 'active' : ''}`} onClick={() => setTab('go')}>Go</button>
        <button className={`tab ${tab === 'java' ? 'active' : ''}`} onClick={() => setTab('java')}>Java</button>
        <button className={`tab ${tab === 'csharp' ? 'active' : ''}`} onClick={() => setTab('csharp')}>C#</button>
        <button className={`tab ${tab === 'sql' ? 'active' : ''}`} onClick={() => setTab('sql')}>SQL</button>
        <button className={`tab ${tab === 'swift' ? 'active' : ''}`} onClick={() => setTab('swift')}>Swift</button>
        <button className={`tab ${tab === 'kotlin' ? 'active' : ''}`} onClick={() => setTab('kotlin')}>Kotlin</button>
        <button className={`tab ${tab === 'html' ? 'active' : ''}`} onClick={() => setTab('html')}>HTML/CSS</button>
        <button className={`tab ${tab === 'claude' ? 'active' : ''}`} onClick={() => setTab('claude')}>Claude Code handoff</button>
      </div>
      <div ref={hostRef} />

      {tab === 'bash' ? (
        <BashLabPanel />
      ) : tab === 'python' ? (
        <PythonLabPanel />
      ) : tab === 'js' ? (
        <JsTsLabPanel />
      ) : tab === 'ts' ? (
        <TsLabPanel />
      ) : tab === 'c' ? (
        <CLabPanel />
      ) : tab === 'rust' ? (
        <RustLabPanel />
      ) : tab === 'go' ? (
        <GoLabPanel />
      ) : tab === 'java' ? (
        <JavaLabPanel />
      ) : tab === 'csharp' ? (
        <CsharpLabPanel />
      ) : tab === 'sql' ? (
        <SqlLabPanel />
      ) : tab === 'swift' ? (
        <SwiftLabPanel />
      ) : tab === 'kotlin' ? (
        <KotlinLabPanel />
      ) : tab === 'html' ? (
        <HtmlLabPanel />
      ) : tab === 'claude' ? (
        <ClaudeHandoffPanel />
      ) : tab === 'editor' ? (
        <div className="grid grid-2">
          <section className="panel stack">
            <div className="row">
              {LAB_TEMPLATES.map((item) => (
                <button key={item.id} className={`chip ${templateId === item.id ? 'active' : ''}`} onClick={() => applyTemplate(item.id)}>
                  {item.name}
                </button>
              ))}
            </div>
            <CodeEditor label="Code editor" value={code} onChange={setCode} minHeight={280} />
            <button className="primary" onClick={() => void runEditor()}>Run</button>
          </section>
          <section className="panel stack">
            <h2 style={{ margin: 0 }}>Console</h2>
            <div className="console">{output}</div>
            <p className="muted">
              Python-style mode supports assignment, print, if/else, while, and for-range with 4-space indents.
            </p>
          </section>
        </div>
      ) : (
        <div className="grid grid-2">
          <section className="panel stack">
            <h2 style={{ margin: 0 }}>Keyword aliases</h2>
            <div className="grid grid-2">
              {(Object.keys(DEFAULT_KEYWORDS) as (keyof KeywordMap)[]).map((key) => (
                <label key={key} className="field">
                  {key}
                  <input
                    value={keywords[key]}
                    onChange={(event) => {
                      const next = { ...keywords, [key]: event.target.value }
                      setKeywords(next)
                      saveJson('fl-keywords', next)
                    }}
                  />
                </label>
              ))}
            </div>
            {keywordError && <div className="banner danger">{keywordError}</div>}
            <CodeEditor
              label="Mini-language program"
              value={mini}
              onChange={(value) => {
                setMini(value)
                saveJson('fl-mini', value)
              }}
            />
            <button
              className="ghost"
              onClick={() => {
                setKeywords(DEFAULT_KEYWORDS)
                setMini(SAMPLE_MINI)
                saveJson('fl-keywords', DEFAULT_KEYWORDS)
                saveJson('fl-mini', SAMPLE_MINI)
              }}
            >
              Reset sample language
            </button>
          </section>
          <section className="panel stack">
            <h2 style={{ margin: 0 }}>Live transpile</h2>
            <div className="console">{miniResult.transpiled}</div>
            <h2 style={{ margin: 0 }}>Interpreter output</h2>
            <div className="console">
              {miniResult.output.join('\n') || '(no output)'}
              {miniResult.error ? `\nError: ${miniResult.error}` : ''}
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
