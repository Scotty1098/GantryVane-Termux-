import { useEffect, useState } from 'react'

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function isIos(): boolean {
  const ua = navigator.userAgent
  return /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

export function InstallApp({ compact = false }: { compact?: boolean }) {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(() => window.matchMedia('(display-mode: standalone)').matches)
  const [open, setOpen] = useState(!compact)
  const ios = typeof navigator !== 'undefined' && isIos()

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault()
      setPromptEvent(event as InstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setPromptEvent(null)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const install = async () => {
    if (!promptEvent) {
      setOpen(true)
      return
    }
    await promptEvent.prompt()
    const choice = await promptEvent.userChoice
    if (choice.outcome === 'accepted') setInstalled(true)
    setPromptEvent(null)
  }

  return (
    <div className={compact ? 'install-compact' : 'stack'}>
      <button className="ghost" type="button" onClick={() => setOpen((value) => !value)}>
        Install App
      </button>
      {open && (
        <div className={compact ? 'install-pop stack' : 'stack'}>
          {installed ? (
            <p className="muted">GantryVane is already running as an installed app on this device.</p>
          ) : (
            <>
              {promptEvent && (
                <button className="primary" type="button" onClick={() => void install()}>
                  Install with this browser
                </button>
              )}
              <p className="muted">iPhone or iPad Safari: Share → Add to Home Screen.</p>
              {!ios && (
                <p className="muted">
                  If no install button appears, use the browser menu and choose Install app or Add to Home Screen.
                </p>
              )}
              <p className="muted">
                Native App Store, Google Play, or desktop installers can be wrapped later with tools such as Capacitor or Tauri.
              </p>
            </>
          )}
        </div>
      )}
    </div>
  )
}
