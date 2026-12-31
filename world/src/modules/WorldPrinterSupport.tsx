import { useState } from 'react'

type PrinterKind = 'octoprint' | 'moonraker'
type PrinterResult = { ok: boolean; message: string; detail?: string }

export function WorldPrinterSupport() {
  const [kind, setKind] = useState<PrinterKind>('octoprint')
  const [endpoint, setEndpoint] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [result, setResult] = useState<PrinterResult | null>(null)
  const [busy, setBusy] = useState(false)

  const connect = async () => {
    const base = endpoint.trim().replace(/\/$/, '')
    if (!/^https?:\/\//i.test(base)) {
      setResult({ ok: false, message: 'Enter the printer or print-server address, including http:// or https://.' })
      return
    }
    setBusy(true)
    setResult(null)
    try {
      const url = kind === 'octoprint' ? `${base}/api/printer` : `${base}/printer/info`
      const headers: Record<string, string> = { Accept: 'application/json' }
      if (kind === 'octoprint' && apiKey.trim()) headers['X-Api-Key'] = apiKey.trim()
      const response = await fetch(url, { method: 'GET', headers, signal: AbortSignal.timeout(8000) })
      if (!response.ok) throw new Error(`Server returned HTTP ${response.status}. Check the address, permissions, and API settings.`)
      const data = await response.json() as Record<string, unknown>
      const state = kind === 'octoprint'
        ? String((data.state as Record<string, unknown> | undefined)?.text ?? 'Printer API responded')
        : String((data.result as Record<string, unknown> | undefined)?.state ?? 'Moonraker API responded')
      setResult({ ok: true, message: 'Printer server responded successfully.', detail: state })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Connection failed.'
      setResult({ ok: false, message: message.includes('Failed to fetch') ? 'Browser could not reach the printer. Check the same Wi-Fi network, address, HTTPS/CORS settings, and API access.' : message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="panel world-device-panel" aria-label="3D printer connection">
      <div className="row world-device-heading">
        <div><h3>🖨️ 3D Printer Connection</h3><p className="muted">Connect through a supported local print server.</p></div>
        <span className="world-device-live">PRINTER LINK</span>
      </div>
      <div className="world-printer-form">
        <label className="field">Connection type
          <select value={kind} onChange={(event) => { setKind(event.target.value as PrinterKind); setResult(null) }}>
            <option value="octoprint">OctoPrint API</option>
            <option value="moonraker">Klipper / Moonraker API</option>
          </select>
        </label>
        <label className="field">Printer server address
          <input value={endpoint} onChange={(event) => setEndpoint(event.target.value)} placeholder="http://192.168.1.50:7125" inputMode="url" autoComplete="url" />
        </label>
        {kind === 'octoprint' && <label className="field">OctoPrint API key
          <input type="password" value={apiKey} onChange={(event) => setApiKey(event.target.value)} placeholder="Enter locally; not saved" autoComplete="off" />
        </label>}
        <button className="primary" onClick={() => void connect()} disabled={busy}>{busy ? 'Checking connection…' : 'Test printer connection'}</button>
      </div>
      {result && <div className={`banner ${result.ok ? '' : 'warn'}`} role="status"><strong>{result.message}</strong>{result.detail && <p className="muted">Reported status: {result.detail}</p>}</div>}
      <p className="muted world-device-footnote">Initial adapters: OctoPrint and Klipper/Moonraker. Other printers may be supported through these print servers or future vendor adapters. Direct USB, vendor-cloud, and Wi-Fi printer support is not universal. Browser network permissions and CORS may prevent a connection. This panel only tests status; it does not upload, start, pause, or cancel prints. API keys are kept in this page's memory and are not stored.</p>
    </section>
  )
}
