import { useMemo, useState } from 'react'
import { InstallApp } from '../components/InstallApp'
import { QrCode } from '../components/QrCode'
import {
  SAMPLE_BANKS,
  SAMPLE_BROKERS,
  SAMPLE_ONLY_LABEL,
  createBankLink,
  createBrokerageLink,
  loadBankLinks,
  loadBrokerageLinks,
  loadPhonePairs,
  looksLikePhoneNumber,
  saveBankLinks,
  saveBrokerageLinks,
  savePhonePairs,
  type BankLink,
  type BrokerageLink,
  type PhonePair,
  type PhonePermission,
} from '../lib/connections'
import { pickSection } from '../lib/sectionJump'
import { uid } from '../lib/storage'

type HubTab = 'bank' | 'brokerage' | 'phone'
type CheckResult = { label: string; detail: string }

const PHONE_PERMISSIONS: { id: PhonePermission; label: string }[] = [
  { id: 'links', label: 'Open links & summaries' },
  { id: 'alerts', label: 'Push alerts (roadmap)' },
  { id: 'voice', label: 'Voice handoff (demo)' },
]

function shareUrl(): string {
  const origin = window.location.origin
  return origin && origin !== 'null' ? origin : 'https://gantryvane.apps.grok.bot'
}

function platformLabel(): string {
  const ua = navigator.userAgent
  const iPad = /ipad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  if (iPad) return 'iPadOS'
  if (/iphone|ipod/i.test(ua)) return 'iOS'
  if (/android/i.test(ua)) return 'Android'
  return 'Desktop'
}

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value)
    return true
  } catch {
    const area = document.createElement('textarea')
    area.value = value
    area.setAttribute('readonly', 'true')
    area.style.position = 'fixed'
    area.style.left = '-9999px'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  }
}

export function ConnectionsHub() {
  const [tab, setTab] = useState<HubTab>(() => pickSection(['bank', 'brokerage', 'phone'] as const, 'bank'))
  const [banks, setBanks] = useState<BankLink[]>(() => loadBankLinks())
  const [brokers, setBrokers] = useState<BrokerageLink[]>(() => loadBrokerageLinks())
  const [phones, setPhones] = useState<PhonePair[]>(() => loadPhonePairs())
  const [bankStep, setBankStep] = useState(1)
  const [bankId, setBankId] = useState<(typeof SAMPLE_BANKS)[number]['id']>('checking')
  const [bankScopes, setBankScopes] = useState({ balances: true, transactions: true })
  const [brokerStep, setBrokerStep] = useState(1)
  const [brokerId, setBrokerId] = useState<(typeof SAMPLE_BROKERS)[number]['id']>('brokerage')
  const [draftApproval, setDraftApproval] = useState(false)
  const [nickname, setNickname] = useState('')
  const [phonePerms, setPhonePerms] = useState<PhonePermission[]>(['links'])
  const [phoneNote, setPhoneNote] = useState('')
  const [shareNote, setShareNote] = useState('')
  const [checks, setChecks] = useState<CheckResult[]>([])
  const url = useMemo(() => shareUrl(), [])
  const platform = useMemo(() => platformLabel(), [])

  const persistBanks = (next: BankLink[]) => {
    setBanks(next)
    saveBankLinks(next)
  }
  const persistBrokers = (next: BrokerageLink[]) => {
    setBrokers(next)
    saveBrokerageLinks(next)
  }
  const persistPhones = (next: PhonePair[]) => {
    setPhones(next)
    savePhonePairs(next)
  }

  const addCheck = (label: string, detail: string) => {
    setChecks((current) => [{ label, detail }, ...current].slice(0, 8))
  }

  const runCheck = async (kind: string) => {
    if (kind === 'bluetooth') {
      addCheck('Web Bluetooth', 'bluetooth' in navigator ? 'This browser exposes Web Bluetooth. Pairing still needs your click and permission. GantryVane does not scan nearby devices on its own.' : 'Web Bluetooth is not available in this browser.')
      return
    }
    if (kind === 'camera' || kind === 'microphone') {
      const name = kind === 'camera' ? 'camera' : 'microphone'
      if (!navigator.permissions?.query) {
        addCheck(name, 'This browser does not expose permission status. Access is requested only if you start a preview in Devices.')
        return
      }
      try {
        const status = await navigator.permissions.query({ name: name as PermissionName })
        addCheck(name, `Permission status: ${status.state}. GantryVane does not open the ${name} unless you start that action.`)
      } catch {
        addCheck(name, 'Permission status is not available for this browser.')
      }
      return
    }
    if (kind === 'notifications') {
      addCheck('Notifications', 'Notification' in window ? `Notification permission: ${Notification.permission}. Push alerts need a future backend and are not sent from this prototype.` : 'Notifications are not available in this browser.')
      return
    }
    if (kind === 'share') {
      addCheck('Web Share', typeof navigator.share === 'function' ? 'Web Share is available. Use Share link to open the system share sheet.' : 'Web Share is not available. Copy link is the fallback.')
      return
    }
    if (kind === 'clipboard') {
      addCheck('Clipboard', navigator.clipboard ? 'The Clipboard API is present. Copy can still be blocked until you click Copy link.' : 'Clipboard API is unavailable. Copy link uses a local fallback.')
      return
    }
    if (kind === 'network') {
      const connection = (navigator as Navigator & { connection?: { effectiveType?: string } }).connection
      addCheck('Network', navigator.onLine ? `Online${connection?.effectiveType ? ` · ${connection.effectiveType}` : ''}.` : 'This browser reports offline.')
      return
    }
    const battery = (navigator as Navigator & { getBattery?: () => Promise<{ level: number; charging: boolean }> }).getBattery
    if (!battery) {
      addCheck('Battery', 'Battery status is not available in this browser.')
      return
    }
    try {
      const info = await battery.call(navigator)
      addCheck('Battery', `${Math.round(info.level * 100)}% · ${info.charging ? 'charging' : 'not charging'}.`)
    } catch {
      addCheck('Battery', 'Battery status could not be read.')
    }
  }

  return (
    <div className="stack">
      <div className="banner warn">
        <strong>{SAMPLE_ONLY_LABEL}.</strong> These hubs never ask for a password, routing number, account number, SSN, one-time code, card number, phone number, or API key.
      </div>
      <div className="row">
        <button className={`tab ${tab === 'bank' ? 'active' : ''}`} onClick={() => setTab('bank')}>Bank Accounts</button>
        <button className={`tab ${tab === 'brokerage' ? 'active' : ''}`} onClick={() => setTab('brokerage')}>Brokerage Accounts</button>
        <button className={`tab ${tab === 'phone' ? 'active' : ''}`} onClick={() => setTab('phone')}>Cell Phones</button>
      </div>

      {tab === 'bank' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Bank Accounts</h2>
          <p className="muted">Sample connect wizard. Masked labels are generated by the demo. You do not type an account number.</p>
          <div className="wizard-steps">Step {bankStep} of 4</div>
          {bankStep === 1 && (
            <div className="stack">
              <strong>Choose a sample bank label</strong>
              {SAMPLE_BANKS.map((bank) => (
                <button key={bank.id} className={`chip ${bankId === bank.id ? 'active' : ''}`} onClick={() => setBankId(bank.id)}>{bank.label}</button>
              ))}
              <button className="primary" onClick={() => setBankStep(2)}>Continue</button>
            </div>
          )}
          {bankStep === 2 && (
            <div className="stack">
              <strong>Read-only scopes</strong>
              <label className="row"><input type="checkbox" checked={bankScopes.balances} onChange={(event) => setBankScopes((current) => ({ ...current, balances: event.target.checked }))} /> Balances</label>
              <label className="row"><input type="checkbox" checked={bankScopes.transactions} onChange={(event) => setBankScopes((current) => ({ ...current, transactions: event.target.checked }))} /> Transactions</label>
              <label className="row muted"><input type="checkbox" disabled /> Transfers and payments stay disabled</label>
              <div className="row">
                <button className="ghost" onClick={() => setBankStep(1)}>Back</button>
                <button className="primary" onClick={() => setBankStep(3)} disabled={!bankScopes.balances && !bankScopes.transactions}>Continue</button>
              </div>
            </div>
          )}
          {bankStep === 3 && (
            <div className="stack">
              <strong>Consent review</strong>
              <p>This demo will save a local sample connection for {SAMPLE_BANKS.find((bank) => bank.id === bankId)?.label}. It will not contact a bank.</p>
              <div className="row">
                <button className="ghost" onClick={() => setBankStep(2)}>Back</button>
                <button className="primary" onClick={() => setBankStep(4)}>I understand this is sample only</button>
              </div>
            </div>
          )}
          {bankStep === 4 && (
            <div className="stack">
              <p>Save a demo connected entry in this browser.</p>
              <div className="row">
                <button className="ghost" onClick={() => setBankStep(3)}>Back</button>
                <button
                  className="primary"
                  onClick={() => {
                    const scopes = [bankScopes.balances ? 'Balances' : '', bankScopes.transactions ? 'Transactions' : ''].filter(Boolean)
                    persistBanks([createBankLink(bankId, scopes), ...banks])
                    setBankStep(1)
                  }}
                >
                  Save sample connection
                </button>
              </div>
            </div>
          )}
          {banks.map((link) => (
            <article className="card stack" key={link.id}>
              <strong>{link.label} {link.masked}</strong>
              <span>Sample balance ${link.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              <span className="muted">{link.scopes.join(', ') || 'No scopes'} · {SAMPLE_ONLY_LABEL}</span>
              <button className="ghost" onClick={() => persistBanks(banks.filter((item) => item.id !== link.id))}>Disconnect / Revoke</button>
            </article>
          ))}
          <div className="banner">
            Live bank linking needs a secure backend and a regulated Open Banking aggregator, with server-side secrets only, TLS 1.3, a read-only default, and masked account numbers. This prototype is not connected to any bank.
          </div>
        </section>
      )}

      {tab === 'brokerage' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Brokerage Accounts</h2>
          <p className="muted">Sample read-only holdings only. Do not enter real brokerage account numbers, balances, positions, credentials, or tokens.</p>
          <button className="ghost" onClick={() => { window.location.hash = '#/brokerage' }}>Open Brokerage Hub</button>
          <div className="wizard-steps">Step {brokerStep} of 4</div>
          {brokerStep === 1 && (
            <div className="stack">
              <strong>Choose a sample brokerage label</strong>
              {SAMPLE_BROKERS.map((broker) => (
                <button key={broker.id} className={`chip ${brokerId === broker.id ? 'active' : ''}`} onClick={() => setBrokerId(broker.id)}>{broker.label}</button>
              ))}
              <button className="primary" onClick={() => setBrokerStep(2)}>Continue</button>
            </div>
          )}
          {brokerStep === 2 && (
            <div className="stack">
              <strong>Permissions</strong>
              <label className="row"><input type="checkbox" checked onChange={() => undefined} /> Read-Only Holdings & Quotes</label>
              <label className="row"><input type="checkbox" checked={draftApproval} onChange={(event) => setDraftApproval(event.target.checked)} /> Manual-Approval Drafts Only</label>
              <p className="muted">Auto-trading and margin stay off. Any future trade would need explicit human approval.</p>
              <div className="row">
                <button className="ghost" onClick={() => setBrokerStep(1)}>Back</button>
                <button className="primary" onClick={() => setBrokerStep(3)}>Continue</button>
              </div>
            </div>
          )}
          {brokerStep === 3 && (
            <div className="stack">
              <strong>Consent review</strong>
              <p>This demo will save sample holdings for {SAMPLE_BROKERS.find((broker) => broker.id === brokerId)?.label}. No brokerage is contacted.</p>
              <div className="row">
                <button className="ghost" onClick={() => setBrokerStep(2)}>Back</button>
                <button className="primary" onClick={() => setBrokerStep(4)}>I understand this is sample only</button>
              </div>
            </div>
          )}
          {brokerStep === 4 && (
            <div className="stack">
              <div className="row">
                <button className="ghost" onClick={() => setBrokerStep(3)}>Back</button>
                <button
                  className="primary"
                  onClick={() => {
                    persistBrokers([createBrokerageLink(brokerId, draftApproval), ...brokers])
                    setBrokerStep(1)
                    setDraftApproval(false)
                  }}
                >
                  Save sample connection
                </button>
              </div>
            </div>
          )}
          {brokers.map((link) => (
            <article className="card stack" key={link.id}>
              <strong>{link.label} {link.masked}</strong>
              <span className="muted">{SAMPLE_ONLY_LABEL} · Read-only sample holdings{link.draftApproval ? ' · Manual-approval drafts only' : ''}</span>
              {link.holdings.map((item) => (
                <span key={item.symbol}>{item.symbol} · {item.name} · {item.shares} shares · ${item.price.toFixed(2)}</span>
              ))}
              <button className="ghost" onClick={() => persistBrokers(brokers.filter((item) => item.id !== link.id))}>Disconnect / Revoke</button>
            </article>
          ))}
          <div className="banner">
            Live brokerage linking needs a backend and OAuth2/PKCE, with server-side token storage only. Explicit human approval is required before any trade. This prototype stores no real brokerage credentials or tokens.
          </div>
        </section>
      )}

      {tab === 'phone' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Cell Phones</h2>
          <p className="muted">Open this studio on a phone with a local QR code, copy, or share. GantryVane does not read SMS, place calls, or control the phone OS.</p>
          <div className="qr-wrap">
            <QrCode value={url} label="QR code for this GantryVane link" />
          </div>
          <p className="muted">{url}</p>
          <p>Detected platform: {platform}</p>
          <div className="row">
            <button
              className="primary"
              onClick={() => {
                void copyText(url).then((ok) => setShareNote(ok ? 'Link copied.' : 'Copy was blocked. Select the link text and copy it yourself.'))
              }}
            >
              Copy Link
            </button>
            <button
              className="ghost"
              onClick={() => {
                if (typeof navigator.share !== 'function') {
                  void copyText(url).then((ok) => setShareNote(ok ? 'Share is unavailable, so the link was copied instead.' : 'Share and copy are unavailable. Use the link text above.'))
                  return
                }
                void navigator.share({ title: 'GantryVane', text: 'Open GantryVane', url }).then(
                  () => setShareNote('Share sheet opened.'),
                  () => setShareNote('Share was cancelled. You can still copy the link.'),
                )
              }}
            >
              Share
            </button>
          </div>
          {shareNote && <p className="muted">{shareNote}</p>}
          <InstallApp />
          <h3 style={{ margin: 0 }}>On-demand capability checks</h3>
          <div className="row">
            <button className="ghost" onClick={() => void runCheck('bluetooth')}>Web Bluetooth</button>
            <button className="ghost" onClick={() => void runCheck('camera')}>Camera permission</button>
            <button className="ghost" onClick={() => void runCheck('microphone')}>Microphone permission</button>
            <button className="ghost" onClick={() => void runCheck('notifications')}>Notifications</button>
            <button className="ghost" onClick={() => void runCheck('share')}>Web Share</button>
            <button className="ghost" onClick={() => void runCheck('clipboard')}>Clipboard</button>
            <button className="ghost" onClick={() => void runCheck('network')}>Network</button>
            <button className="ghost" onClick={() => void runCheck('battery')}>Battery</button>
          </div>
          {checks.map((item) => (
            <div className="card" key={`${item.label}-${item.detail}`}>
              <strong>{item.label}</strong>
              <p>{item.detail}</p>
            </div>
          ))}
          <h3 style={{ margin: 0 }}>Simulated pairing</h3>
          <p className="muted">Use a nickname only. Do not enter a phone number, IMEI, or pairing code.</p>
          <label className="field">
            Phone nickname
            <input value={nickname} onChange={(event) => setNickname(event.target.value)} placeholder="Kitchen tablet" />
          </label>
          <div className="row">
            {PHONE_PERMISSIONS.map((item) => (
              <label className="row" key={item.id}>
                <input
                  type="checkbox"
                  checked={phonePerms.includes(item.id)}
                  onChange={(event) => setPhonePerms((current) => (event.target.checked ? [...current, item.id] : current.filter((id) => id !== item.id)))}
                />
                {item.label}
              </label>
            ))}
          </div>
          <button
            className="primary"
            onClick={() => {
              const name = nickname.trim()
              if (!name) {
                setPhoneNote('Enter a nickname.')
                return
              }
              if (looksLikePhoneNumber(name)) {
                setPhoneNote('Use a nickname only. Phone numbers, IMEI values, and codes are not accepted.')
                return
              }
              persistPhones([{ id: uid('phone'), nickname: name, permissions: phonePerms, active: true, pairedAt: Date.now() }, ...phones])
              setNickname('')
              setPhoneNote('Saved a simulated pairing in this browser.')
            }}
          >
            Save simulated pairing
          </button>
          {phoneNote && <p className="muted">{phoneNote}</p>}
          {phones.map((phone) => (
            <article className="card stack" key={phone.id}>
              <strong>{phone.nickname}</strong>
              <span className="muted">{phone.active ? 'Active' : 'Paused'} · {phone.permissions.map((id) => PHONE_PERMISSIONS.find((item) => item.id === id)?.label).join(', ') || 'No demo permissions'}</span>
              <div className="row">
                <button className="ghost" onClick={() => persistPhones(phones.map((item) => (item.id === phone.id ? { ...item, active: !item.active } : item)))}>{phone.active ? 'Pause' : 'Resume'}</button>
                <button className="ghost" onClick={() => persistPhones(phones.filter((item) => item.id !== phone.id))}>Unpair / Remove</button>
              </div>
            </article>
          ))}
          <div className="banner">
            Production companion roadmap: Web Push with a VAPID backend, paired short-lived QR tokens over a backend WebSocket or REST API, and native Android or iOS wrappers. This prototype does not send push messages or pair a real phone.
          </div>
        </section>
      )}
    </div>
  )
}
