import { useEffect, useState } from 'react'
import { loadLearned } from '../lib/learning'
import { loadNotes } from '../lib/aiLog'
import {
  api,
  passwordStrength,
  publicEmailProblem,
  refreshSession,
  setSessionUser,
  signOut,
  apiUrl,
  type AccountUser,
} from '../lib/api'
import { LAWFUL_ACCESS_POLICY, US_GOV_ELIGIBILITY_NOTE, US_LAW_COMPLIANCE_RULE } from '../lib/policy'

type Mode = 'signin' | 'company' | 'employee'
type OrgRow = { id: string; name: string; slug: string; allowed_domains_json: string; status: string; org_type?: string }
type InviteRow = { id: string; role: string; max_uses: number; uses: number; expires_at: number; revoked_at: number | null }
type MemberRow = { id: string; email: string; display_name: string; org_role: string; status: string }

const NOTICE = 'New employees join with a company invite code. Work-email domain join stays off until email ownership can be verified. Real email ownership verification and corporate SSO (SAML, OIDC, Entra, Okta, or Google Workspace) need an SMTP or identity provider later. This app does not pretend to send verification emails or show an SSO wall.'

export function AccountHub() {
  const [user, setUser] = useState<AccountUser | null>(null)
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [displayName, setDisplayName] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [status, setStatus] = useState('')
  const [orgs, setOrgs] = useState<OrgRow[]>([])
  const [orgCount, setOrgCount] = useState(0)
  const [memberCount, setMemberCount] = useState(0)
  const [domains, setDomains] = useState('')
  const [invites, setInvites] = useState<InviteRow[]>([])
  const [members, setMembers] = useState<MemberRow[]>([])
  const [inviteRole, setInviteRole] = useState<'employee' | 'org_admin'>('employee')
  const [maxUses, setMaxUses] = useState('1')
  const [expiryDays, setExpiryDays] = useState('7')
  const [freshCode, setFreshCode] = useState('')
  const [orgType, setOrgType] = useState<'company' | 'us_government'>('company')
  const [usGovAttestation, setUsGovAttestation] = useState(false)
  const [usLawCompliance, setUsLawCompliance] = useState(false)
  const [exportOrgId, setExportOrgId] = useState('')
  const [requestRef, setRequestRef] = useState('')
  const [requestingAgency, setRequestingAgency] = useState('')
  const [exportReason, setExportReason] = useState('')
  const [challengeId, setChallengeId] = useState('')
  const [totpCode, setTotpCode] = useState('')
  const [totpSecret, setTotpSecret] = useState('')
  const [totpQr, setTotpQr] = useState('')
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([])
  const [require2fa, setRequire2fa] = useState(false)
  const [auditLogs, setAuditLogs] = useState<{ id: string; action: string; target_type: string; created_at: number }[]>([])
  const [auditFilter, setAuditFilter] = useState('')
  const [usageText, setUsageText] = useState('')
  const [dailyLimit, setDailyLimit] = useState('')

  const strength = passwordStrength(password)
  const canAdmin = Boolean(user && (user.role === 'owner' || user.orgRole === 'owner' || user.orgRole === 'org_admin'))

  const loadOrgTools = async (next: AccountUser) => {
    const listed = await api<{ orgs: OrgRow[]; orgCount: number; memberCount: number }>('/api/orgs')
    if (listed.ok) {
      setOrgs(listed.data.orgs)
      setOrgCount(listed.data.orgCount)
      setMemberCount(listed.data.memberCount)
      const own = listed.data.orgs.find((org) => org.id === next.orgId)
      if (own) {
        try {
          const parsed = JSON.parse(own.allowed_domains_json) as unknown
          setDomains(Array.isArray(parsed) ? parsed.map(String).join(', ') : '')
        } catch {
          setDomains('')
        }
      }
    }
    if (next.role === 'owner' || next.orgRole === 'owner' || next.orgRole === 'org_admin') {
      const inviteList = await api<{ invites: InviteRow[] }>(`/api/orgs/${next.orgId}/invites`)
      if (inviteList.ok) setInvites(inviteList.data.invites)
      const memberList = await api<{ members: MemberRow[] }>(`/api/orgs/${next.orgId}/members`)
      if (memberList.ok) setMembers(memberList.data.members)
      const audit = await api<{ logs: { id: string; action: string; target_type: string; created_at: number }[] }>(`/api/audit?action=${encodeURIComponent(auditFilter)}`)
      if (audit.ok) setAuditLogs(audit.data.logs)
      const usage = await api<{ rows: { request_count: number; approx_tokens: number }[]; dailyLimit: number | null }>('/api/ai/usage')
      if (usage.ok) {
        const total = usage.data.rows.reduce((sum, row) => sum + Number(row.request_count || 0), 0)
        setUsageText(`${total} AI requests today.`)
        setDailyLimit(usage.data.dailyLimit == null ? '' : String(usage.data.dailyLimit))
      }
    }
  }

  useEffect(() => {
    void refreshSession().then((next) => {
      setUser(next)
      if (next) void loadOrgTools(next)
    })
  }, [])

  const submit = async () => {
    setStatus('')
    const emailProblem = mode === 'signin' ? '' : publicEmailProblem(email)
    if (emailProblem) {
      setStatus(emailProblem)
      return
    }
    if (mode !== 'signin' && !usLawCompliance) {
      setStatus(US_LAW_COMPLIANCE_RULE)
      return
    }
    if (mode === 'employee' && !inviteCode.trim()) {
      setStatus('Enter the company invite code from your organization admin.')
      return
    }
    if (mode === 'signin') {
      const result = await api<{ user: AccountUser | null; needsTotp?: boolean; challengeId?: string }>('/api/auth/login', { method: 'POST', body: { email, password } })
      if (!result.ok) {
        setStatus(result.error)
        return
      }
      if (result.data.needsTotp && result.data.challengeId) {
        setChallengeId(result.data.challengeId)
        setStatus('Enter the 6-digit authenticator code or a one-time recovery code.')
        return
      }
      if (!result.data.user) {
        setStatus('Sign-in did not return an account.')
        return
      }
      setSessionUser(result.data.user)
      setUser(result.data.user)
      setPassword('')
      setStatus(`Signed in as ${result.data.user.displayName}.`)
      void loadOrgTools(result.data.user)
      return
    }
    const body = mode === 'company'
      ? { mode, orgType, companyName, email, displayName, password, usGovAttestation, usLawCompliance }
      : { mode, email, displayName, password, inviteCode, usLawCompliance }
    const result = await api<{ user: AccountUser | null; pending?: boolean; message?: string }>('/api/auth/signup', { method: 'POST', body })
    if (!result.ok) {
      setStatus(result.error)
      return
    }
    if (result.data.pending || !result.data.user) {
      setStatus(result.data.message || 'Organization registered. Wait for the platform owner to approve it before signing in.')
      setPassword('')
      return
    }
    setSessionUser(result.data.user)
    setUser(result.data.user)
    setPassword('')
    setStatus(`Account ready for ${result.data.user.orgName}.`)
    void loadOrgTools(result.data.user)
  }

  if (!user && challengeId) {
    return (
      <div className="stack">
        <div className="banner">Authenticator 2FA is enabled on this account. Enter a code from your authenticator app, or a one-time recovery code. This prototype does not send SMS codes.</div>
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Authenticator challenge</h2>
          <label className="field">Authenticator or recovery code<input value={totpCode} onChange={(event) => setTotpCode(event.target.value.slice(0, 20))} autoComplete="one-time-code" /></label>
          <button className="primary" onClick={() => {
            void api<{ user: AccountUser }>('/api/auth/login/2fa', { method: 'POST', body: { challengeId, code: totpCode } }).then((result) => {
              if (!result.ok) { setStatus(result.error); return }
              setSessionUser(result.data.user)
              setUser(result.data.user)
              setChallengeId('')
              setTotpCode('')
              setPassword('')
              setStatus(`Signed in as ${result.data.user.displayName}.`)
              void loadOrgTools(result.data.user)
            })
          }}>Verify code</button>
          <button className="ghost" onClick={() => { setChallengeId(''); setTotpCode(''); setStatus('') }}>Back to sign in</button>
          {status && <p>{status}</p>}
        </section>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="stack">
        <div className="banner warn">
          <strong>Company, eligible U.S. government agency, and personnel accounts only.</strong> Personal consumer accounts are not available. GantryVane stays $0 with no billing or subscription.
        </div>
        <div className="banner warn">
          <strong>{US_LAW_COMPLIANCE_RULE}</strong>
        </div>
        <div className="banner">{NOTICE}</div>
        <div className="banner warn">
          <strong>Independent prototype — NOT an official U.S. government or military product, NOT affiliated with or endorsed by any agency.</strong> Not authorized for classified, CUI, ITAR, CJIS, or sensitive operational law-enforcement or military data, and not FedRAMP, StateRAMP, FISMA, or IL-certified. No official seals, agency logos, Login.gov, CAC/PIV, clearance, badge-number, or SSN fields. A .gov or .mil address and an attestation do not verify agency identity until email ownership verification or an authorized government identity provider is connected.
        </div>
        <div className="row">
          <button className={`chip ${mode === 'signin' ? 'active' : ''}`} onClick={() => setMode('signin')}>Sign In</button>
          <button className={`chip ${mode === 'company' ? 'active' : ''}`} onClick={() => setMode('company')}>Register Company or U.S. Government Agency</button>
          <button className={`chip ${mode === 'employee' ? 'active' : ''}`} onClick={() => setMode('employee')}>Join as Employee / U.S. Gov Personnel</button>
        </div>
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>{mode === 'signin' ? 'Sign In' : mode === 'company' ? 'Register Company or U.S. Government Agency' : 'Join as Employee / U.S. Gov Personnel'}</h2>
          {mode === 'company' && (
            <div className="row">
              <button className={`chip ${orgType === 'company' ? 'active' : ''}`} onClick={() => setOrgType('company')}>Company</button>
              <button className={`chip ${orgType === 'us_government' ? 'active' : ''}`} onClick={() => setOrgType('us_government')}>U.S. Government Agency</button>
            </div>
          )}
          {mode === 'company' && <label className="field">{orgType === 'us_government' ? 'Agency name' : 'Company name'}<input value={companyName} onChange={(event) => setCompanyName(event.target.value.slice(0, 80))} /></label>}
          {mode === 'company' && orgType === 'us_government' && (
            <label className="row">
              <input type="checkbox" checked={usGovAttestation} onChange={(event) => setUsGovAttestation(event.target.checked)} />
              I attest that I represent an eligible U.S. local, county, tribal, state, or federal government or law-enforcement agency.
            </label>
          )}
          {mode !== 'signin' && <label className="field">Display name<input value={displayName} onChange={(event) => setDisplayName(event.target.value.slice(0, 40))} /></label>}
          <label className="field">Work email<input value={email} onChange={(event) => setEmail(event.target.value.slice(0, 120))} autoComplete="username" /></label>
          {mode === 'employee' && <label className="field">Company invite code<input value={inviteCode} onChange={(event) => setInviteCode(event.target.value.slice(0, 80))} /></label>}
          <label className="field">
            Password
            <input type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value.slice(0, 128))} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} />
          </label>
          <div className="row">
            <button className="ghost" type="button" onClick={() => setShowPassword((value) => !value)}>{showPassword ? 'Hide password' : 'Show password'}</button>
            {mode !== 'signin' && <span className="muted">Strength: {strength.label}. Use 8 to 128 characters. A longer passphrase is stronger.</span>}
          </div>
          {mode === 'employee' && <p className="muted">Join with a company invite code. A work email on an approved organization domain is not enough until email ownership can be verified. Public free-email addresses are rejected.</p>}
          {mode === 'company' && orgType === 'company' && <p className="muted">Use a work email. The first organization in an empty database becomes the platform owner. Later companies wait for owner approval unless the server is set to auto-approve.</p>}
          {mode === 'company' && orgType === 'us_government' && <p className="muted">{US_GOV_ELIGIBILITY_NOTE} U.S. agencies may use .gov or .mil, or an attested .us or .org email. After the first owner, agency registrations stay pending until the platform owner approves them. A typed .gov or .mil address does not skip login.</p>}
          {mode !== 'signin' && (
            <label className="row">
              <input type="checkbox" checked={usLawCompliance} onChange={(event) => setUsLawCompliance(event.target.checked)} />
              {US_LAW_COMPLIANCE_RULE}
            </label>
          )}
          {status && <p>{status}</p>}
          <button className="primary" onClick={() => void submit()}>{mode === 'signin' ? 'Sign In' : mode === 'company' ? 'Register organization' : 'Join organization'}</button>
        </section>
      </div>
    )
  }

  return (
    <div className="stack">
      <div className="banner">{NOTICE}</div>
      <div className="banner warn">
        <strong>{US_LAW_COMPLIANCE_RULE}</strong> {LAWFUL_ACCESS_POLICY}
      </div>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Synced Account Mode</h2>
        <p>{user.displayName} · {user.email}</p>
        <p className="muted">{user.orgName || 'No company'} · {user.accountType} · {user.orgRole} · company {user.orgStatus || 'n/a'}</p>
        <div className="row">
          <button className="ghost" onClick={() => void signOut().then(() => { setUser(null); setStatus('Signed out. Local guest mode is active.') })}>Sign out</button>
          <button className="ghost" onClick={() => {
            void api('/api/auth/export').then((result) => {
              if (!result.ok) { setStatus(result.error); return }
              const blob = new Blob([JSON.stringify(result.data, null, 2)], { type: 'application/json' })
              const url = URL.createObjectURL(blob)
              const link = document.createElement('a')
              link.href = url
              link.download = 'gantryvane-account-export.json'
              link.click()
              URL.revokeObjectURL(url)
              setStatus('Exported account notes and lessons.')
            })
          }}>Export account data</button>
          <button className="ghost" onClick={() => {
            void api<{ imported: number }>('/api/auth/import-local', { method: 'POST', body: { notes: loadNotes(), lessons: loadLearned() } }).then((result) => {
              setStatus(result.ok ? `Imported ${result.data.imported} local notes and lessons.` : result.error)
            })
          }}>Import local notes and lessons</button>
          <button className="ghost" onClick={() => {
            void api('/api/auth/me', { method: 'DELETE' }).then((result) => {
              if (!result.ok) { setStatus(result.error); return }
              setSessionUser(null)
              setUser(null)
              setStatus('Account deleted.')
            })
          }}>Delete account</button>
        </div>
        {status && <p>{status}</p>}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Authenticator 2FA</h2>
        <p className="muted">Optional RFC 6238 authenticator codes. Email ownership verification, email password-reset links, and corporate SAML/OIDC SSO still need SMTP or an identity provider later. This page does not ask for a phone number.</p>
        <div className="row">
          <button className="ghost" onClick={() => {
            void api<{ secret: string; qrSvg: string; notice: string }>('/api/auth/2fa/setup', { method: 'POST', body: {} }).then((result) => {
              if (!result.ok) { setStatus(result.error); return }
              setTotpSecret(result.data.secret)
              setTotpQr(result.data.qrSvg)
              setStatus(result.data.notice)
            })
          }}>Enroll authenticator</button>
          <button className="ghost" onClick={() => {
            window.dispatchEvent(new Event('gv-reset-tour'))
            setStatus('Onboarding tour reset.')
          }}>Reset Tour</button>
        </div>
        {totpQr && <img alt="Authenticator QR code generated on this server" src={`data:image/svg+xml;utf8,${encodeURIComponent(totpQr)}`} width={180} height={180} />}
        {totpSecret && <p>Manual secret: <strong>{totpSecret}</strong></p>}
        <label className="field">Current authenticator code<input value={totpCode} onChange={(event) => setTotpCode(event.target.value.slice(0, 20))} /></label>
        <div className="row">
          <button className="primary" onClick={() => {
            void api<{ recoveryCodes: string[]; notice: string }>('/api/auth/2fa/enable', { method: 'POST', body: { code: totpCode } }).then((result) => {
              if (!result.ok) { setStatus(result.error); return }
              setRecoveryCodes(result.data.recoveryCodes)
              setStatus(result.data.notice)
            })
          }}>Enable 2FA</button>
          <button className="ghost" onClick={() => {
            void api('/api/auth/2fa/disable', { method: 'POST', body: { code: totpCode } }).then((result) => {
              setStatus(result.ok ? 'Authenticator 2FA disabled.' : result.error)
              if (result.ok) { setTotpSecret(''); setTotpQr(''); setRecoveryCodes([]) }
            })
          }}>Disable 2FA</button>
        </div>
        {recoveryCodes.length > 0 && <pre className="console">{recoveryCodes.join('\n')}</pre>}
        {canAdmin && (
          <label className="row">
            <input type="checkbox" checked={require2fa} onChange={(event) => {
              const required = event.target.checked
              setRequire2fa(required)
              void api('/api/auth/2fa/require', { method: 'POST', body: { required } }).then((result) => {
                setStatus(result.ok ? (required ? 'This organization now requires authenticator 2FA.' : 'Organization 2FA requirement turned off.') : result.error)
              })
            }} />
            Require authenticator 2FA for my company
          </label>
        )}
      </section>

      {canAdmin && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Audit log</h2>
          <p className="muted">{user.role === 'owner' ? 'Platform owner view of recorded actions.' : 'Company admin view of this organization only.'} Secrets, passwords, and tokens are not stored in this log.</p>
          <div className="row">
            <input value={auditFilter} onChange={(event) => setAuditFilter(event.target.value.slice(0, 80))} placeholder="Filter by action" />
            <button className="ghost" onClick={() => void loadOrgTools(user)}>Apply filter</button>
            <button className="ghost" onClick={() => {
              void api<{ logs: unknown[] }>(`/api/audit?action=${encodeURIComponent(auditFilter)}`).then((result) => {
                if (!result.ok) { setStatus(result.error); return }
                const blob = new Blob([JSON.stringify(result.data.logs, null, 2)], { type: 'application/json' })
                const url = URL.createObjectURL(blob)
                const link = document.createElement('a')
                link.href = url
                link.download = 'gantryvane-audit.json'
                link.click()
                URL.revokeObjectURL(url)
              })
            }}>Export JSON</button>
            <button className="ghost" onClick={() => {
              void fetch(apiUrl(`/api/audit?format=csv&action=${encodeURIComponent(auditFilter)}`), { credentials: 'include' }).then(async (response) => {
                if (!response.ok) { setStatus('Audit CSV export failed.'); return }
                const blob = await response.blob()
                const url = URL.createObjectURL(blob)
                const link = document.createElement('a')
                link.href = url
                link.download = 'gantryvane-audit.csv'
                link.click()
                URL.revokeObjectURL(url)
              })
            }}>Export CSV</button>
          </div>
          {auditLogs.slice(0, 40).map((row) => (
            <article className="card" key={row.id}>{row.action} · {row.target_type} · {new Date(row.created_at).toLocaleString()}</article>
          ))}
          <p className="muted">{usageText || 'AI usage appears after signed-in chat requests.'}</p>
          <label className="field">Optional daily AI request limit<input value={dailyLimit} onChange={(event) => setDailyLimit(event.target.value.slice(0, 6))} /></label>
          <button className="ghost" onClick={() => {
            void api('/api/ai/usage', { method: 'PATCH', body: { dailyLimit: dailyLimit.trim() ? Number(dailyLimit) : null } }).then((result) => {
              setStatus(result.ok ? 'Daily AI limit saved.' : result.error)
            })
          }}>Save AI limit</button>
        </section>
      )}

      {user.role === 'owner' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Platform owner</h2>
          <p>{orgCount} {orgCount === 1 ? 'company' : 'companies'} · {memberCount} {memberCount === 1 ? 'member' : 'members'}</p>
          {orgs.map((org) => (
            <article className="card row" key={org.id}>
              <span>{org.name} · {org.org_type === 'us_government' ? 'U.S. government' : 'company'} · {org.status}</span>
              {org.status !== 'approved' && <button className="primary" onClick={() => void api(`/api/orgs/${org.id}/approve`, { method: 'POST', body: {} }).then(() => loadOrgTools(user))}>Approve</button>}
              {org.status !== 'suspended' && <button className="ghost" onClick={() => void api(`/api/orgs/${org.id}/suspend`, { method: 'POST', body: {} }).then(() => loadOrgTools(user))}>Suspend</button>}
            </article>
          ))}
          <h3 style={{ margin: 0 }}>Lawful request export</h3>
          <p className="muted">Platform owner only. Use this after a documented authorized request. It does not create a login bypass. The export excludes password hashes, session tokens, and invite secret hashes, and it writes an audit log.</p>
          <label className="field">Organization
            <select value={exportOrgId} onChange={(event) => setExportOrgId(event.target.value)}>
              <option value="">Select an organization</option>
              {orgs.map((org) => <option key={org.id} value={org.id}>{org.name}</option>)}
            </select>
          </label>
          <label className="field">Request reference<input value={requestRef} onChange={(event) => setRequestRef(event.target.value.slice(0, 120))} placeholder="Warrant, subpoena, or official request ID" /></label>
          <label className="field">Requesting U.S. agency<input value={requestingAgency} onChange={(event) => setRequestingAgency(event.target.value.slice(0, 160))} placeholder="Agency name as written on the request" /></label>
          <label className="field">Reason<textarea value={exportReason} onChange={(event) => setExportReason(event.target.value.slice(0, 500))} /></label>
          <button className="primary" onClick={() => {
            void api<Record<string, unknown>>('/api/admin/lawful-export', { method: 'POST', body: { orgId: exportOrgId, request_ref: requestRef, requesting_us_agency: requestingAgency, reason: exportReason } }).then((result) => {
              if (!result.ok) { setStatus(result.error); return }
              const blob = new Blob([JSON.stringify(result.data, null, 2)], { type: 'application/json' })
              const url = URL.createObjectURL(blob)
              const link = document.createElement('a')
              link.href = url
              link.download = 'gantryvane-lawful-export.json'
              link.click()
              URL.revokeObjectURL(url)
              setStatus('Lawful-request export downloaded. An audit log entry was recorded.')
            })
          }}>Generate lawful-request export</button>
          {status && <p>{status}</p>}
        </section>
      )}

      {canAdmin && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Company admin</h2>
          <p className="muted">These tools apply only to your own company.</p>
          <p className="muted">Saved work email domains are kept for later email verification. New employees still need an invite code.</p>
          <label className="field">Allowed work email domains<input value={domains} onChange={(event) => setDomains(event.target.value)} placeholder="acme.example" /></label>
          <button className="ghost" onClick={() => {
            const list = domains.split(',').map((item) => item.trim()).filter(Boolean)
            void api<{ domains: string[] }>(`/api/orgs/${user.orgId}/domains`, { method: 'PATCH', body: { domains: list } }).then((result) => {
              setStatus(result.ok ? `Saved domains: ${result.data.domains.join(', ') || 'none'}` : result.error)
            })
          }}>Save domains</button>
          <div className="row">
            <label className="field">Invite role
              <select value={inviteRole} onChange={(event) => setInviteRole(event.target.value as 'employee' | 'org_admin')}>
                <option value="employee">Employee</option>
                <option value="org_admin">Company admin</option>
              </select>
            </label>
            <label className="field">Max uses<input value={maxUses} onChange={(event) => setMaxUses(event.target.value)} /></label>
            <label className="field">Expiry days<input value={expiryDays} onChange={(event) => setExpiryDays(event.target.value)} /></label>
          </div>
          <button className="primary" onClick={() => {
            void api<{ code: string }>(`/api/orgs/${user.orgId}/invites`, { method: 'POST', body: { role: inviteRole, maxUses: Number(maxUses), expiryDays: Number(expiryDays) } }).then((result) => {
              if (!result.ok) { setStatus(result.error); return }
              setFreshCode(result.data.code)
              setStatus('Invite code created. Copy it now. The server cannot show it again.')
              void loadOrgTools(user)
            })
          }}>Generate Employee Invite Code</button>
          {freshCode && (
            <div className="banner row">
              <strong>{freshCode}</strong>
              <button className="ghost" onClick={() => void navigator.clipboard.writeText(freshCode).then(() => setStatus('Invite code copied.')).catch(() => setStatus('Copy failed. Select the code and copy it manually.'))}>Copy</button>
            </div>
          )}
          {invites.map((invite) => (
            <article className="card row" key={invite.id}>
              <span>{invite.role} · {invite.uses}/{invite.max_uses} · {invite.revoked_at ? 'revoked' : 'active'}</span>
              {!invite.revoked_at && <button className="ghost" onClick={() => void api(`/api/orgs/${user.orgId}/invites/${invite.id}/revoke`, { method: 'POST', body: {} }).then(() => loadOrgTools(user))}>Revoke Invite</button>}
            </article>
          ))}
          {members.map((member) => (
            <article className="card row" key={member.id}>
              <span>{member.display_name} · {member.email} · {member.status}</span>
              {member.id !== user.id && member.status !== 'suspended' && <button className="ghost" onClick={() => void api(`/api/orgs/${user.orgId}/members/${member.id}`, { method: 'PATCH', body: { status: 'suspended' } }).then(() => loadOrgTools(user))}>Suspend</button>}
              {member.id !== user.id && member.status === 'suspended' && <button className="ghost" onClick={() => void api(`/api/orgs/${user.orgId}/members/${member.id}`, { method: 'PATCH', body: { status: 'active' } }).then(() => loadOrgTools(user))}>Restore</button>}
              {member.id !== user.id && <button className="ghost" onClick={() => void api(`/api/orgs/${user.orgId}/members/${member.id}`, { method: 'DELETE' }).then(() => loadOrgTools(user))}>Remove</button>}
            </article>
          ))}
        </section>
      )}
    </div>
  )
}
