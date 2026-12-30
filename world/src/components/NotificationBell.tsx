import { useEffect, useState } from 'react'
import { api, currentUser, SESSION_EVENT } from '../lib/api'

type Notice = { id: string; title: string; body: string; link_hash: string; read_at: number | null }

export function NotificationBell() {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<Notice[]>([])
  const [unread, setUnread] = useState(0)
  const [note, setNote] = useState('In-app only. Email and web-push delivery need SMTP or push keys later.')

  const refresh = () => {
    if (!currentUser()) { setItems([]); setUnread(0); return }
    void api<{ notifications: Notice[]; unread: number; delivery: string }>('/api/notifications').then((result) => {
      if (!result.ok) return
      setItems(result.data.notifications)
      setUnread(result.data.unread)
      setNote(result.data.delivery)
    })
  }

  useEffect(() => {
    refresh()
    const onSession = () => refresh()
    window.addEventListener(SESSION_EVENT, onSession)
    const timer = window.setInterval(refresh, 20000)
    return () => {
      window.removeEventListener(SESSION_EVENT, onSession)
      window.clearInterval(timer)
    }
  }, [])

  return (
    <div className="notice-bell">
      <button className="ghost" onClick={() => { setOpen((value) => !value); refresh() }}>
        Notifications
        {unread > 0 && <span className="unread-badge">{unread}</span>}
      </button>
      {open && (
        <div className="panel stack notice-panel">
          <p className="muted">{note}</p>
          <button className="ghost" onClick={() => void api('/api/notifications/read-all', { method: 'POST', body: {} }).then(refresh)}>Mark all read</button>
          {items.length === 0 && <p className="muted">{currentUser() ? 'No notifications yet.' : 'Sign in to see organization notifications.'}</p>}
          {items.map((item) => (
            <article className="card stack" key={item.id}>
              <strong>{item.title}</strong>
              <span className="muted">{item.body}</span>
              <div className="row">
                {!item.read_at && <button className="ghost" onClick={() => void api(`/api/notifications/${item.id}/read`, { method: 'POST', body: {} }).then(refresh)}>Mark read</button>}
                <button className="ghost" onClick={() => { window.location.hash = item.link_hash; setOpen(false) }}>Open</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
