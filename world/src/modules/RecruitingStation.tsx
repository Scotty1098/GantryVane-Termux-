import { useState } from 'react'

type Assignment = { id: string; user: string; focus: string; language: string; mode: string; createdAt: string }

const FOCUSES = ['Everyday personal assistant', 'Research and science', 'Engineering and technology', 'Coding and software', 'Business and productivity', 'Accessibility and communication']
const LANGUAGES = ['English', 'Spanish', 'French', 'German', 'Chinese', 'Japanese', 'Other']

export function RecruitingStation() {
  const [user, setUser] = useState('')
  const [focus, setFocus] = useState(FOCUSES[0])
  const [language, setLanguage] = useState('English')
  const [mode, setMode] = useState('Voice + text')
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [notice, setNotice] = useState('GANTRY is ready to welcome a new Personal AI user.')

  function prepareAssignment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = user.trim()
    if (!name) {
      setNotice('Enter the user name or account handle before continuing.')
      return
    }
    const assignment = {
      id: `GV-PAI-${Date.now().toString(36).toUpperCase()}`,
      user: name,
      focus,
      language,
      mode,
      createdAt: new Date().toLocaleString(),
    }
    setAssignments((current) => [assignment, ...current].slice(0, 8))
    setNotice(`Onboarding profile prepared for ${name}. An authorized account administrator must complete secure account provisioning before a Personal AI is activated.`)
    setUser('')
  }

  return (
    <section className="panel stack recruiting-station" aria-labelledby="recruiting-title">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
        <div>
          <div className="eyebrow">GANTRY · USER ONBOARDING</div>
          <h2 id="recruiting-title" style={{ margin: '.25rem 0' }}>Recruiting & Personal AI Assignment</h2>
          <p className="muted">GANTRY welcomes each user, learns what support they need, and prepares a Personal AI onboarding profile.</p>
        </div>
        <div className="recruiting-status"><span /> STATION ONLINE</div>
      </div>
      <div className="recruiting-grid">
        <form className="recruiting-form stack" onSubmit={prepareAssignment}>
          <h3>New user intake</h3>
          <label>User name or account handle
            <input value={user} onChange={(event) => setUser(event.target.value)} maxLength={80} placeholder="Enter user name" required />
          </label>
          <label>Primary support focus
            <select value={focus} onChange={(event) => setFocus(event.target.value)}>
              {FOCUSES.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>Preferred language
            <select value={language} onChange={(event) => setLanguage(event.target.value)}>
              {LANGUAGES.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>Interaction preference
            <select value={mode} onChange={(event) => setMode(event.target.value)}>
              <option>Voice + text</option><option>Text first</option><option>Voice first</option>
            </select>
          </label>
          <button className="primary" type="submit">Prepare Personal AI Assignment</button>
        </form>
        <aside className="recruiting-brief">
          <div className="recruiting-avatar">G</div>
          <h3>GANTRY · Recruiting Guide</h3>
          <p>“Welcome. I’ll help identify the right Personal AI setup for your needs. Your assistant is designed to remain private to your account and available independently of AI World.”</p>
          <ul>
            <li>Individual user onboarding</li>
            <li>Language and interaction preferences</li>
            <li>Personal AI setup profile</li>
            <li>Account-bound activation by authorized administration</li>
          </ul>
        </aside>
      </div>
      <div className="recruiting-notice" role="status">{notice}</div>
      <div className="stack">
        <h3 style={{ marginBottom: 0 }}>Recent onboarding profiles</h3>
        {assignments.length === 0 ? <p className="muted">No onboarding profiles prepared in this session.</p> : assignments.map((item) => (
          <article className="recruiting-assignment" key={item.id}>
            <div><strong>{item.user}</strong><div className="muted">{item.focus} · {item.language} · {item.mode}</div></div>
            <div className="recruiting-id">{item.id}<small>Prepared · {item.createdAt}</small></div>
          </article>
        ))}
      </div>
      <p className="muted recruiting-footnote">Preview workflow: this station prepares onboarding profiles in the current browser session. It does not create accounts, grant access, or activate a Personal AI. Secure account-linked assignment must be completed by the authorized provisioning service.</p>
      <style>{`
        .recruiting-station { border:1px solid rgba(72,169,255,.45); background:linear-gradient(145deg,rgba(8,28,48,.98),rgba(5,12,24,.98)); }
        .recruiting-station .eyebrow { color:#7dd3fc; font-size:.68rem; letter-spacing:.2em; font-weight:800; }
        .recruiting-status { border:1px solid #287b68; color:#a4f1d7; border-radius:999px; padding:.35rem .7rem; font-size:.68rem; letter-spacing:.1em; }
        .recruiting-status span { display:inline-block; width:7px; height:7px; margin-right:.4rem; border-radius:50%; background:#5de0ad; box-shadow:0 0 10px #5de0ad; }
        .recruiting-grid { display:grid; grid-template-columns:minmax(0,1.2fr) minmax(240px,.8fr); gap:1rem; }
        .recruiting-form,.recruiting-brief { padding:1rem; border:1px solid rgba(91,161,220,.22); border-radius:14px; background:rgba(4,14,27,.72); }
        .recruiting-form label { display:grid; gap:.35rem; color:#d8eaff; font-size:.85rem; }
        .recruiting-form input,.recruiting-form select { width:100%; min-width:0; padding:.7rem; border:1px solid #315675; border-radius:8px; background:#07192b; color:#f2f8ff; }
        .recruiting-form .primary { padding:.75rem 1rem; border:1px solid #53b8ff; border-radius:9px; background:linear-gradient(120deg,#075985,#1265a2); color:white; font-weight:750; }
        .recruiting-brief { color:#d8eaff; }
        .recruiting-brief ul { padding-left:1.2rem; color:#a9c2dc; line-height:1.8; font-size:.84rem; }
        .recruiting-avatar { display:grid; place-items:center; width:54px; height:54px; border:1px solid #7dd3fc; border-radius:50%; color:#b9edff; font-size:1.6rem; font-weight:850; box-shadow:0 0 22px #168de955,inset 0 0 15px #168de944; }
        .recruiting-notice { padding:.8rem 1rem; border-left:3px solid #38a9f5; border-radius:6px; background:rgba(13,54,83,.55); color:#d9efff; font-size:.86rem; }
        .recruiting-assignment { display:flex; justify-content:space-between; gap:1rem; flex-wrap:wrap; padding:.8rem; border:1px solid rgba(91,161,220,.22); border-radius:10px; background:#07192b; }
        .recruiting-id { text-align:right; color:#8bd5ff; font-size:.75rem; }
        .recruiting-id small { display:block; color:#91a9c0; margin-top:.25rem; }
        .recruiting-footnote { font-size:.72rem; }
        @media(max-width:650px) { .recruiting-grid { grid-template-columns:1fr; } }
      `}</style>
    </section>
  )
}
