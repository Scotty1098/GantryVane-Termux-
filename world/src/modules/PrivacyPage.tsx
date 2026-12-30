import { useState } from 'react'
import { decryptNote, encryptNote, type EncryptedNote } from '../lib/noteCrypto'
import { loadJson, saveJson } from '../lib/storage'

const NOTES_KEY = 'fl-encrypted-notes'

function collectLocalData(): Record<string, unknown> {
  const data: Record<string, unknown> = {}
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i)
    if (!key || !key.startsWith('fl-')) continue
    const raw = localStorage.getItem(key)
    try {
      data[key] = raw ? JSON.parse(raw) : null
    } catch {
      data[key] = raw
    }
  }
  return data
}

export function PrivacyPage() {
  const [status, setStatus] = useState('')
  const [notes, setNotes] = useState<EncryptedNote[]>(() => loadJson<EncryptedNote[]>(NOTES_KEY, []))
  const [title, setTitle] = useState('')
  const [plaintext, setPlaintext] = useState('')
  const [passphrase, setPassphrase] = useState('')
  const [opened, setOpened] = useState<Record<string, string>>({})
  const [cryptoStatus, setCryptoStatus] = useState('')

  const persistNotes = (next: EncryptedNote[]) => {
    setNotes(next)
    saveJson(NOTES_KEY, next)
  }

  const exportData = () => {
    const blob = new Blob([JSON.stringify(collectLocalData(), null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'gantryvane-local-data.json'
    link.click()
    URL.revokeObjectURL(url)
    setStatus('Exported local GantryVane data from this browser.')
  }

  const deleteData = () => {
    const keys: string[] = []
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i)
      if (key?.startsWith('fl-')) keys.push(key)
    }
    keys.forEach((key) => localStorage.removeItem(key))
    setNotes([])
    setStatus('Deleted GantryVane local data from this browser.')
  }

  const saveEncrypted = async () => {
    if (!title.trim() || !plaintext.trim() || !passphrase) {
      setCryptoStatus('Enter a title, note text, and a local passphrase.')
      return
    }
    try {
      const note = await encryptNote(title.trim(), plaintext, passphrase)
      persistNotes([note, ...notes])
      setTitle('')
      setPlaintext('')
      setPassphrase('')
      setCryptoStatus('Note encrypted in this browser. The passphrase was not saved.')
    } catch {
      setCryptoStatus('Encryption failed in this browser.')
    }
  }

  const openNote = async (note: EncryptedNote) => {
    if (!passphrase) {
      setCryptoStatus('Enter the local passphrase to decrypt. It is not stored.')
      return
    }
    try {
      const text = await decryptNote(note, passphrase)
      setOpened({ ...opened, [note.id]: text })
      setCryptoStatus('Note decrypted in this browser.')
    } catch {
      setCryptoStatus('Could not decrypt. The passphrase may be wrong, or the encrypted text was changed.')
    }
  }

  return (
    <div className="stack">
      <div className="banner warn">
        Local-only data notice: this prototype keeps chat, library, plans, and settings in your browser. It does not ask for SSNs, account passwords, payment cards, or bank login details. Signed-in organization accounts are stored on the server. This is not an official U.S. government product, and it is not authorized for classified, CUI, ITAR, CJIS, or sensitive operational data.
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Production encryption standards</h2>
        <p className="muted">These are intended production standards. This prototype does not run a production backend.</p>
        <div className="card">
          <strong>In transit</strong>
          <p>HTTPS / TLS 1.3 for all API and web traffic.</p>
        </div>
        <div className="card">
          <strong>At rest</strong>
          <p>AES-256-GCM encryption for stored user data, per-record and per-tenant key management via a KMS with rotation, and salted Argon2id password hashing. Passwords are never stored in plaintext.</p>
        </div>
        <div className="card">
          <strong>Session protection</strong>
          <p>HttpOnly, Secure, and SameSite cookies, short-lived tokens, strict authorization and tenant isolation, and zero hardcoded secrets.</p>
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Local Note Encryptor (Web Crypto API)</h2>
        <div className="banner">
          Standard browser Web Crypto only: PBKDF2 with SHA-256, a random salt, AES-GCM 256-bit, and a random 12-byte IV. No custom cryptography and no hardcoded keys. The passphrase is never saved. If you lose it, the encrypted text cannot be recovered.
        </div>
        <p className="muted">
          Do not store real passwords, SSNs, bank logins, or proprietary company secrets in this prototype. The passphrase field below is only for local note encryption. It is not a sign-in form.
        </p>
        <label className="field">Note title<input value={title} onChange={(event) => setTitle(event.target.value)} /></label>
        <label className="field">Note text<textarea value={plaintext} onChange={(event) => setPlaintext(event.target.value)} /></label>
        <label className="field">
          Local note passphrase (not saved)
          <input
            type="password"
            autoComplete="off"
            value={passphrase}
            onChange={(event) => setPassphrase(event.target.value)}
          />
        </label>
        <button className="primary" onClick={() => void saveEncrypted()}>Encrypt and save note</button>
        {cryptoStatus && <p className="muted">{cryptoStatus}</p>}
        {notes.map((note) => (
          <article className="card stack" key={note.id}>
            <strong>{note.title}</strong>
            <p className="muted" style={{ margin: 0 }}>Stored as ciphertext only.</p>
            {opened[note.id] && <p style={{ margin: 0 }}>{opened[note.id]}</p>}
            <div className="row">
              <button className="ghost" onClick={() => void openNote(note)}>Decrypt with passphrase</button>
              <button className="ghost" onClick={() => persistNotes(notes.filter((item) => item.id !== note.id))}>Delete encrypted note</button>
            </div>
          </article>
        ))}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Export / Delete My Local Data</h2>
        <p>Export downloads a JSON file of GantryVane keys stored on this device. Delete removes those keys from this browser.</p>
        <div className="row">
          <button className="primary" onClick={exportData}>Export my local data</button>
          <button className="ghost" onClick={deleteData}>Delete my local data</button>
        </div>
        {status && <p className="muted">{status}</p>}
      </section>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Privacy best practices</h2>
        <div className="card">Do not paste SSNs, card numbers, passwords, or bank account numbers into chat. The composer warns when a message looks like those patterns.</div>
        <div className="card">Use unique passwords and MFA on important accounts. A password manager is safer than reuse.</div>
        <div className="card">Treat unexpected links and urgent payment requests as suspicious. Confirm through a channel you already trust.</div>
        <div className="card">Shared or public computers can expose localStorage. Export only what you need, then delete local data when you are done.</div>
        <div className="card">Camera, Bluetooth, and device permissions should be granted only after you start the request yourself.</div>
      </section>
    </div>
  )
}
