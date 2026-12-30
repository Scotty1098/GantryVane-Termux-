import { useEffect, useMemo, useState } from 'react'
import { recordEvent, saveNote } from '../lib/aiLog'
import {
  ANNOUNCEMENT_CATEGORIES,
  announcementPrompt,
  deleteAnnouncement,
  exportAnnouncementFeed,
  exportAnnouncementMarkdown,
  importAnnouncementFeed,
  loadAnnouncements,
  markAnnouncementsRead,
  parseAnnouncementFeed,
  upsertAnnouncement,
  type Announcement,
  type AnnouncementCategory,
} from '../lib/announcements'
import { localReply } from '../lib/chatEngine'
import {
  MESSAGE_BANNER,
  channelProblem,
  exportMessagesCsv,
  exportMessagesMarkdown,
  handleProblem,
  loadMessages,
  messageProblem,
  newId,
  parseMessageState,
  piiNudge,
  saveMessages,
  starterMessages,
  type LocalMessage,
  type MessageState,
} from '../lib/messages'
import { readSectionParam } from '../lib/sectionJump'
import { api, currentUser, refreshSession, SESSION_EVENT } from '../lib/api'

const EMOJIS = ['👍', '🎉', '❓']

function note(title: string, body: string): string {
  const saved = saveNote({ title: title.slice(0, 80), body: body.slice(0, 2000), category: 'Ideas', author: 'User', pinned: false, sourceRef: 'messages' })
  return typeof saved === 'string' ? saved : 'Saved to AI Notes.'
}

function download(filename: string, text: string, type: string) {
  const blob = new Blob([text], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function MessagesHub() {
  const [state, setState] = useState<MessageState>(() => loadMessages())
  const [channelId, setChannelId] = useState(state.channels[0]?.id ?? 'general')
  const [pane, setPane] = useState<'list' | 'thread'>('list')
  const [draft, setDraft] = useState('')
  const [query, setQuery] = useState('')
  const [replyTo, setReplyTo] = useState('')
  const [editing, setEditing] = useState('')
  const [channelName, setChannelName] = useState('')
  const [dmName, setDmName] = useState('')
  const [reportId, setReportId] = useState('')
  const [reportReason, setReportReason] = useState('')
  const [confirmClear, setConfirmClear] = useState(false)
  const [forcePost, setForcePost] = useState(false)
  const [status, setStatus] = useState('')
  const [importText, setImportText] = useState('')
  const [announcements, setAnnouncements] = useState<Announcement[]>(() => loadAnnouncements())
  const [annTitle, setAnnTitle] = useState('')
  const [annBody, setAnnBody] = useState('')
  const [annCategory, setAnnCategory] = useState<AnnouncementCategory>('Update')
  const [annTab, setAnnTab] = useState('')
  const [annPack, setAnnPack] = useState('')
  const [annPinned, setAnnPinned] = useState(false)
  const [editingAnn, setEditingAnn] = useState('')
  const [feedPaste, setFeedPaste] = useState('')
  const [feedPreview, setFeedPreview] = useState(0)
  const [annTopic, setAnnTopic] = useState('local lesson pack update')
  const [annPrompt, setAnnPrompt] = useState('')
  const [synced, setSynced] = useState(() => Boolean(currentUser()))
  const [serverMessages, setServerMessages] = useState<{ id: string; author_name: string; body: string; channel: string }[]>([])
  const [serverDraft, setServerDraft] = useState('')
  const [serverAnns, setServerAnns] = useState<{ id: string; title: string; body: string }[]>([])
  const showAnnouncements = readSectionParam() === 'announcements' || window.location.hash.includes('announcements')

  useEffect(() => {
    if (!showAnnouncements) return
    markAnnouncementsRead()
    setAnnouncements(loadAnnouncements())
  }, [showAnnouncements])

  useEffect(() => {
    const loadServer = () => {
      const user = currentUser()
      setSynced(Boolean(user))
      if (!user) return
      void api<{ messages: { id: string; author_name: string; body: string; channel: string }[] }>('/api/messages').then((result) => {
        if (result.ok) setServerMessages(result.data.messages)
      })
      void api<{ announcements: { id: string; title: string; body: string }[] }>('/api/announcements').then((result) => {
        if (result.ok) setServerAnns(result.data.announcements)
      })
    }
    void refreshSession().then(() => loadServer())
    window.addEventListener(SESSION_EVENT, loadServer)
    return () => window.removeEventListener(SESSION_EVENT, loadServer)
  }, [])

  const refreshAnnouncements = () => {
    const next = loadAnnouncements()
    setAnnouncements(next)
    setState((current) => ({ ...current, announcements: next, announcementsSeeded: true }))
  }

  const persist = (next: MessageState) => {
    const merged = { ...next, announcements: loadAnnouncements(), announcementsSeeded: true }
    setState(merged)
    saveMessages(merged)
  }

  const channel = state.channels.find((item) => item.id === channelId) ?? state.channels[0]
  const nudge = piiNudge(draft)
  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return state.messages.filter((message) => {
      if (message.channelId !== channel?.id) return false
      if (message.author !== state.handle && (state.blocked.includes(message.author) || state.muted.includes(message.author))) return false
      if (replyTo) return message.id === replyTo || message.parentId === replyTo
      if (message.parentId) return false
      if (!needle) return true
      return `${message.author} ${message.body}`.toLowerCase().includes(needle)
    })
  }, [state, channel?.id, query, replyTo])

  const post = (body: string, ai = false) => {
    const problem = messageProblem(body)
    if (problem) {
      setStatus(problem)
      return
    }
    if (!ai && piiNudge(body) && !forcePost) {
      setStatus(piiNudge(body))
      setForcePost(true)
      return
    }
    const message: LocalMessage = {
      id: newId('msg'),
      channelId: channel?.id ?? 'general',
      author: ai ? 'GantryVane' : state.handle,
      body: body.trim(),
      at: Date.now(),
      parentId: replyTo,
      pinned: false,
      reactions: {},
      ai,
    }
    const nextMessages = [...state.messages, message]
    if (!ai && /@gantryvane/i.test(body)) {
      const reply = localReply('general', body.replace(/@gantryvane/ig, '').trim() || body)
      nextMessages.push({ ...message, id: newId('msg'), author: 'GantryVane', body: `AI Prototype: ${reply}`.slice(0, 2000), at: Date.now() + 1, parentId: message.id, ai: true })
    }
    persist({ ...state, messages: nextMessages.slice(-500) })
    setDraft('')
    setForcePost(false)
    setStatus(ai ? 'AI Prototype reply saved locally.' : 'Message saved on this device only.')
  }

  return (
    <div className="stack">
      <div className="banner warn"><strong>{synced ? 'Company-Private Channels — messages stay inside your approved company.' : MESSAGE_BANNER}</strong></div>
      <p className="muted">{synced ? 'Synced Account Mode. Other companies cannot read these channels.' : 'Local Guest Mode. Free for Everyone — Open Independent Prototype. Local display handles only.'}</p>
      {synced && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Company channel</h2>
          {serverAnns.map((item) => <article className="card" key={item.id}><strong>{item.title}</strong><p>{item.body}</p></article>)}
          {serverMessages.map((item) => <article className="card" key={item.id}><strong>{item.author_name}</strong><p>{item.body}</p></article>)}
          <label className="field">Message<textarea value={serverDraft} onChange={(event) => setServerDraft(event.target.value.slice(0, 2000))} /></label>
          <button className="primary" onClick={() => {
            void api('/api/messages', { method: 'POST', body: { channel: 'general', body: serverDraft } }).then((result) => {
              if (!result.ok) { setStatus(result.error); return }
              setServerDraft('')
              void api<{ messages: { id: string; author_name: string; body: string; channel: string }[] }>('/api/messages').then((next) => {
                if (next.ok) setServerMessages(next.data.messages)
              })
            })
          }}>Send to company channel</button>
        </section>
      )}

      <section className="panel stack" id="announcements">
        <h2 style={{ margin: 0 }}>Broadcast / Announcements</h2>
        <div className="banner">
          <strong>{synced ? 'Company announcements.' : 'Browser-Only Notice.'}</strong> {synced ? 'Signed-in accounts can read server announcements. Only the platform owner can publish them.' : 'Announcements are stored in this browser only. They do not push to other visitors or devices until a real backend with authentication and a database is added. Roadmap: authenticated backend, shared database, moderation, and real delivery. None of that is connected here.'}
        </div>
        <label className="field">Title<input value={annTitle} onChange={(event) => setAnnTitle(event.target.value.slice(0, 80))} /></label>
        <label className="field">Body<textarea value={annBody} onChange={(event) => setAnnBody(event.target.value.slice(0, 1200))} /></label>
        <label className="field">Category
          <select value={annCategory} onChange={(event) => setAnnCategory(event.target.value as AnnouncementCategory)}>
            {ANNOUNCEMENT_CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="field">Optional tab jump<input value={annTab} onChange={(event) => setAnnTab(event.target.value.slice(0, 40))} placeholder="learn" /></label>
        <label className="field">Optional lesson pack shortcut<input value={annPack} onChange={(event) => setAnnPack(event.target.value.slice(0, 40))} placeholder="cosmic-time" /></label>
        <label className="row"><input type="checkbox" checked={annPinned} onChange={(event) => setAnnPinned(event.target.checked)} /> Pin this announcement</label>
        {piiNudge(`${annTitle}\n${annBody}`) && <p className="banner warn">{piiNudge(`${annTitle}\n${annBody}`)}</p>}
        <div className="row">
          <button className="primary" onClick={() => {
            const saved = upsertAnnouncement({ id: editingAnn || undefined, title: annTitle, body: annBody, category: annCategory, tab: annTab, packId: annPack, pinned: annPinned })
            if (typeof saved === 'string') { setStatus(saved); return }
            refreshAnnouncements()
            setAnnTitle('')
            setAnnBody('')
            setEditingAnn('')
            setStatus(editingAnn ? 'Updated the local announcement.' : 'Saved the local announcement in this browser.')
            recordEvent('Notes', 'Messages', 'Saved a local announcement.')
          }}>{editingAnn ? 'Save announcement' : 'Post announcement'}</button>
          {editingAnn && <button className="ghost" onClick={() => { setEditingAnn(''); setAnnTitle(''); setAnnBody('') }}>Cancel edit</button>}
        </div>
        {[...announcements].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.at - a.at).map((item) => (
          <article className="card stack" key={item.id}>
            <div className="row">
              <strong>{item.title}</strong>
              <span className="evidence-badge">{item.category}</span>
              {item.pinned && <span className="muted">Pinned</span>}
            </div>
            <span className="muted">{item.author}</span>
            <p style={{ margin: 0 }}>{item.body}</p>
            <div className="row">
              {item.tab && <button className="ghost" onClick={() => { window.location.hash = `#/${item.tab}` }}>Open #{item.tab}</button>}
              {item.packId && <button className="ghost" onClick={() => { window.location.hash = '#/learn?section=packs' }}>Open lesson pack</button>}
              <button className="ghost" onClick={() => {
                const saved = upsertAnnouncement({ ...item, pinned: !item.pinned })
                if (typeof saved === 'string') { setStatus(saved); return }
                refreshAnnouncements()
              }}>{item.pinned ? 'Unpin' : 'Pin'}</button>
              <button className="ghost" onClick={() => {
                setEditingAnn(item.id)
                setAnnTitle(item.title)
                setAnnBody(item.body)
                setAnnCategory(item.category)
                setAnnTab(item.tab)
                setAnnPack(item.packId)
                setAnnPinned(item.pinned)
              }}>Edit</button>
              <button className="ghost" onClick={() => { deleteAnnouncement(item.id); refreshAnnouncements(); setStatus('Deleted the local announcement.') }}>Delete</button>
            </div>
          </article>
        ))}
        <div className="row">
          <button className="ghost" onClick={() => download('gantryvane-announcements.json', exportAnnouncementFeed(), 'application/json')}>Export announcements JSON</button>
          <button className="ghost" onClick={() => download('gantryvane-announcements.md', exportAnnouncementMarkdown(), 'text/markdown')}>Export announcements Markdown</button>
        </div>
        <textarea value={feedPaste} onChange={(event) => { setFeedPaste(event.target.value); setFeedPreview(0) }} placeholder="Paste an announcement feed JSON" />
        {piiNudge(feedPaste) && <p className="banner warn">{piiNudge(feedPaste)}</p>}
        <div className="row">
          <button className="ghost" onClick={() => {
            const parsed = parseAnnouncementFeed(feedPaste)
            if (!parsed.ok) { setFeedPreview(0); setStatus(parsed.error); return }
            setFeedPreview(parsed.feed.announcements.length)
            setStatus(`Preview: ${parsed.feed.announcements.length} announcement${parsed.feed.announcements.length === 1 ? '' : 's'}.`)
          }}>Preview announcement count</button>
          <button className="primary" onClick={() => {
            const result = importAnnouncementFeed(feedPaste)
            refreshAnnouncements()
            setStatus(result.error ?? `Imported ${result.added} announcement${result.added === 1 ? '' : 's'}.`)
          }}>Import announcements</button>
        </div>
        {feedPreview > 0 && <p>Ready to import {feedPreview} announcements.</p>}
        <label className="field">Announcement prompt topic<input value={annTopic} onChange={(event) => setAnnTopic(event.target.value.slice(0, 120))} /></label>
        <button className="ghost" onClick={() => setAnnPrompt(announcementPrompt(annTopic))}>Generate announcement prompt</button>
        {annPrompt && <pre className="console">{annPrompt}</pre>}
      </section>

      <div className="msg-shell" data-pane={pane}>
        <aside className="panel stack msg-list">
          <h2 style={{ margin: 0 }}>Channels</h2>
          {state.channels.map((item) => (
            <button key={item.id} className={`nav-btn ${channelId === item.id ? 'active' : ''}`} onClick={() => { setChannelId(item.id); setPane('thread'); setReplyTo('') }}>
              {item.kind === 'dm' ? item.name : `#${item.name}`}
            </button>
          ))}
          <input value={channelName} onChange={(event) => setChannelName(event.target.value)} placeholder="new-channel" />
          <button className="ghost" onClick={() => {
            const problem = channelProblem(channelName)
            if (problem) { setStatus(problem); return }
            const name = channelName.trim().replace(/^#/, '')
            if (state.channels.some((item) => item.name === name)) { setStatus('That channel already exists.'); return }
            const created = { id: newId('ch'), name, kind: 'channel' as const, custom: true }
            persist({ ...state, channels: [...state.channels, created] })
            setChannelName('')
            setChannelId(created.id)
          }}>Create channel</button>
          <input value={dmName} onChange={(event) => setDmName(event.target.value)} placeholder="Local thread alias" />
          <button className="ghost" onClick={() => {
            const problem = handleProblem(dmName)
            if (problem) { setStatus(problem); return }
            const created = { id: newId('dm'), name: dmName.trim(), kind: 'dm' as const, custom: true }
            persist({ ...state, channels: [...state.channels, created] })
            setDmName('')
            setChannelId(created.id)
            setPane('thread')
          }}>Create local 1:1 thread</button>
          <label className="field">Your local handle
            <input value={state.handle} onChange={(event) => persist({ ...state, handle: event.target.value })} />
          </label>
          <label className="field">Preview alias
            <input value={state.alias} onChange={(event) => persist({ ...state, alias: event.target.value })} />
          </label>
          <button className="ghost" onClick={() => persist({ ...state, handle: state.alias, alias: state.handle })}>Switch local preview handle</button>
        </aside>

        <section className="panel stack msg-thread">
          <div className="row">
            <button className="ghost msg-back" onClick={() => setPane('list')}>Back</button>
            <h2 style={{ margin: 0 }}>{channel ? (channel.kind === 'dm' ? channel.name : `#${channel.name}`) : 'Messages'}</h2>
            {channel?.custom && <button className="ghost" onClick={() => {
              const name = channelName.trim().replace(/^#/, '') || channel.name
              const problem = channel.kind === 'channel' ? channelProblem(name) : handleProblem(name)
              if (problem) { setStatus(problem); return }
              persist({ ...state, channels: state.channels.map((item) => item.id === channel.id ? { ...item, name } : item) })
            }}>Rename</button>}
            {channel?.custom && <button className="ghost" onClick={() => {
              persist({ ...state, channels: state.channels.filter((item) => item.id !== channel.id), messages: state.messages.filter((item) => item.channelId !== channel.id) })
              setChannelId('general')
            }}>Delete</button>}
          </div>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search this channel" />
          {replyTo && <button className="ghost" onClick={() => setReplyTo('')}>Close thread</button>}
          <div className="stack">
            {visible.map((message) => (
              <article className="card stack" key={message.id}>
                <div className="row">
                  <strong>{message.author}</strong>
                  {message.ai && <span className="evidence-badge">AI Prototype</span>}
                  {message.pinned && <span className="muted">Pinned</span>}
                  <span className="muted">{new Date(message.at).toLocaleString()}</span>
                </div>
                {editing === message.id ? (
                  <textarea value={draft} onChange={(event) => setDraft(event.target.value)} />
                ) : <p style={{ margin: 0 }}>{message.body}</p>}
                <div className="row">
                  {EMOJIS.map((emoji) => (
                    <button key={emoji} className="ghost" onClick={() => persist({ ...state, messages: state.messages.map((item) => item.id === message.id ? { ...item, reactions: { ...item.reactions, [emoji]: (item.reactions[emoji] ?? 0) + 1 } } : item) })}>{emoji} {message.reactions[emoji] ?? 0}</button>
                  ))}
                  <button className="ghost" onClick={() => setReplyTo(message.id)}>Reply</button>
                  <button className="ghost" onClick={() => persist({ ...state, messages: state.messages.map((item) => item.id === message.id ? { ...item, pinned: !item.pinned } : item) })}>{message.pinned ? 'Unpin' : 'Pin'}</button>
                  {message.author === state.handle && !message.ai && <button className="ghost" onClick={() => { setEditing(message.id); setDraft(message.body) }}>Edit</button>}
                  {editing === message.id && <button className="ghost" onClick={() => {
                    const problem = messageProblem(draft)
                    if (problem) { setStatus(problem); return }
                    persist({ ...state, messages: state.messages.map((item) => item.id === message.id ? { ...item, body: draft.trim() } : item) })
                    setEditing('')
                    setDraft('')
                  }}>Save edit</button>}
                  <button className="ghost" onClick={() => persist({ ...state, messages: state.messages.filter((item) => item.id !== message.id && item.parentId !== message.id) })}>Delete</button>
                  <button className="ghost" onClick={() => setStatus(note('Saved message', message.body))}>Save Message to AI Notes</button>
                  <button className="ghost" onClick={() => setReportId(message.id)}>Flag / Report</button>
                  <button className="ghost" onClick={() => persist({ ...state, muted: [...new Set([...state.muted, message.author])] })}>Mute</button>
                  <button className="ghost" onClick={() => persist({ ...state, blocked: [...new Set([...state.blocked, message.author])] })}>Block</button>
                </div>
              </article>
            ))}
          </div>
          {nudge && <p className="banner warn">{nudge} {forcePost ? 'Press Send again to post anyway.' : ''}</p>}
          <textarea value={draft} onChange={(event) => { setDraft(event.target.value); setForcePost(false) }} placeholder="Write a local message. Use @GantryVane for an AI Prototype reply." />
          <div className="row">
            <button className="primary" onClick={() => post(draft)}>Send</button>
            <button className="ghost" onClick={() => {
              const prompt = draft.trim() || 'Summarize this local channel.'
              post(`AI Prototype: ${localReply('general', prompt)}`.slice(0, 2000), true)
            }}>Ask GantryVane</button>
          </div>
        </section>
      </div>

      {reportId && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Flag / Report</h2>
          <input value={reportReason} onChange={(event) => setReportReason(event.target.value)} placeholder="Why are you flagging this local message?" />
          <button className="ghost" onClick={() => {
            if (!reportReason.trim()) { setStatus('Enter a short report reason.'); return }
            persist({ ...state, reports: [...state.reports, { id: newId('rep'), messageId: reportId, reason: reportReason.trim().slice(0, 200), at: Date.now() }].slice(-100) })
            recordEvent('Notes', 'Messages', 'Logged a local message report.')
            setReportId('')
            setReportReason('')
            setStatus('Report saved in the local moderation queue.')
          }}>Submit local report</button>
        </section>
      )}

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Safety & Moderation</h2>
        <p>Community Guidelines: keep local threads respectful, do not paste private information, and do not treat AI Prototype replies as messages from a person.</p>
        <p className="muted">Muted: {state.muted.join(', ') || 'none'}. Blocked: {state.blocked.join(', ') || 'none'}. Reports: {state.reports.length}.</p>
        {!confirmClear ? <button className="ghost" onClick={() => setConfirmClear(true)}>Clear Local Messages</button> : <button className="ghost" onClick={() => { persist(starterMessages()); setConfirmClear(false); setStatus('Local messages cleared.') }}>Confirm clear local messages</button>}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Manual Export / Import</h2>
        <p className="muted">Manual file exchange only. This is not live sync.</p>
        <div className="row">
          <button className="ghost" onClick={() => download('gantryvane-messages.json', JSON.stringify(state, null, 2), 'application/json')}>Export JSON</button>
          <button className="ghost" onClick={() => download('gantryvane-messages.md', exportMessagesMarkdown(state), 'text/markdown')}>Export Markdown</button>
          <button className="ghost" onClick={() => download('gantryvane-messages.csv', exportMessagesCsv(state), 'text/csv')}>Export CSV</button>
        </div>
        <textarea value={importText} onChange={(event) => setImportText(event.target.value)} placeholder="Paste a messages JSON bundle" />
        <button className="ghost" onClick={() => {
          try {
            const parsed = parseMessageState(JSON.parse(importText))
            if ('error' in parsed) { setStatus(parsed.error); return }
            persist(parsed)
            setStatus('Imported local message bundle.')
          } catch {
            setStatus('That import is not valid JSON.')
          }
        }}>Import JSON bundle</button>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Real Multi-User Messaging Roadmap (Not Connected)</h2>
        <p>True live user-to-user messaging would need an authenticated backend, a database, and WebSockets or SSE. It would also need 2FA and session isolation, TLS 1.3 in transit, encryption at rest, optional end-to-end encryption review, server-side rate limiting, spam and abuse moderation with report review, retention and deletion controls, and push notifications. None of that is connected in this browser prototype.</p>
      </section>
      {status && <p className="muted">{status}</p>}
    </div>
  )
}
