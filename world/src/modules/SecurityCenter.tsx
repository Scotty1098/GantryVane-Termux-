import { useEffect, useMemo, useState } from 'react'
import { CodeEditor } from '../components/CodeEditor'
import { SafetyTriage } from '../components/SafetyTriage'
import { SecurityCameras } from '../components/SecurityCameras'
import { readSectionParam } from '../lib/sectionJump'
import { SAMPLE_SCAN, scanCode } from '../lib/scanner'
import { loadJson, saveJson } from '../lib/storage'

const LISTS = {
  malware: [
    'Keep the operating system and browser updated',
    'Install apps only from trusted stores or vendors',
    'Do not open unexpected attachments or macros',
    'Keep backups that are offline or versioned',
  ],
  phishing: [
    'Check the sender domain before you click',
    'Type the site address yourself instead of using a surprise link',
    'Treat urgent payment or password requests as suspicious',
    'Report the message and do not forward it widely',
  ],
  fraud: [
    'Never share one-time codes with a caller',
    'Banks do not ask for full passwords by text',
    'Watch for new payees or login alerts',
    'Call the institution using a number from your card or statement',
  ],
  incident: [
    'Disconnect the affected device from the network if it is safe to do so',
    'Change passwords from a clean device and revoke sessions',
    'Turn on MFA for email, banking, and admin accounts',
    'Preserve logs and screenshots, then contact the relevant provider',
  ],
}

export function SecurityCenter() {
  const [code, setCode] = useState(SAMPLE_SCAN)
  const [checks, setChecks] = useState<Record<string, boolean>>(() => loadJson('fl-sec', {}))
  const [password, setPassword] = useState('')
  const findings = useMemo(() => scanCode(code), [code])
  const score = useMemo(() => {
    let value = 0
    if (password.length >= 12) value += 1
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) value += 1
    if (/\d/.test(password)) value += 1
    if (/[^A-Za-z0-9]/.test(password)) value += 1
    return value
  }, [password])

  useEffect(() => {
    const section = readSectionParam()
    if (section === 'cameras') document.getElementById('security-cameras')?.scrollIntoView()
    if (section === 'triage') document.getElementById('security-triage')?.scrollIntoView()
  }, [])

  const toggle = (id: string) => {
    const next = { ...checks, [id]: !checks[id] }
    setChecks(next)
    saveJson('fl-sec', next)
  }

  return (
    <div className="stack">
      <div className="banner danger">
        Defensive security only. This center scans for common weaknesses and teaches protection steps. It does not include offensive hacking, exploitation, or intrusion tools.
      </div>
      <SecurityCameras />
      <SafetyTriage />
      <div className="grid grid-2">
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Static code-safety scanner</h2>
          <CodeEditor label="Snippet to scan" value={code} onChange={setCode} minHeight={220} />
          <p className="muted">{findings.length} finding{findings.length === 1 ? '' : 's'}</p>
          {findings.map((finding) => (
            <div className="card" key={finding.id}>
              <strong>{finding.severity.toUpperCase()} · line {finding.line} · {finding.title}</strong>
              <p>{finding.detail}</p>
            </div>
          ))}
        </section>
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Password hygiene</h2>
          <label className="field">Try a sample password locally
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="off" />
          </label>
          <div className="metric"><span>Local strength score</span><strong>{score} / 4</strong></div>
          <p className="muted">Use a unique password manager entry and MFA. This field never leaves the browser.</p>
          <div className="card">
            <strong>MFA guidance</strong>
            <p>Prefer an authenticator app or hardware key over SMS when the account allows it. Store backup codes offline.</p>
          </div>
        </section>
      </div>
      <div className="grid grid-2">
        {Object.entries(LISTS).map(([group, items]) => (
          <section className="panel stack" key={group}>
            <h2 style={{ margin: 0, textTransform: 'capitalize' }}>{group} checklist</h2>
            {items.map((item) => {
              const id = `${group}:${item}`
              return (
                <label className="check-row" key={id}>
                  <input type="checkbox" checked={Boolean(checks[id])} onChange={() => toggle(id)} />
                  {item}
                </label>
              )
            })}
          </section>
        ))}
      </div>
    </div>
  )
}
