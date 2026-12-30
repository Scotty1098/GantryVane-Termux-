import { useEffect, useMemo, useState } from 'react'
import {
  BIBLE_BOOKS,
  COMPANION_TEXTS,
  GREATEST_COMMANDMENTS,
  JESUS_NOTE,
  JESUS_OVERVIEW,
  KJV_PASSAGES,
  KJV_POINTER,
  KJV_SOURCE,
  PARABLE_SUMMARIES,
  STUDY_CONTEXT,
  passageText,
} from '../lib/kjv'
import { STUDY_NOTE } from '../lib/traditions'
import { recordEvent, saveNote } from '../lib/aiLog'
import { learnedProblem, loadLearned, parseKeywords, upsertLearned } from '../lib/learning'
import { loadJson, saveJson } from '../lib/storage'
import { loadVoicePrefs, speakAloud, stopSpeech } from '../lib/voice'

const STUDY_KEY = 'fl-kjv-study'

type StudySave = { passagesStudied: string[]; booksExplored: string[] }

type Props = {
  bookmarks: string[]
  passagesStudied: string[]
  booksExplored: string[]
  onBookmarks: (next: string[]) => void
  onStudy: (next: StudySave) => void
  onRead?: () => void
}

function loadStudy(): StudySave {
  const saved = loadJson<StudySave>(STUDY_KEY, { passagesStudied: [], booksExplored: [] })
  return {
    passagesStudied: Array.isArray(saved.passagesStudied) ? saved.passagesStudied.filter((id) => KJV_PASSAGES.some((item) => item.id === id)) : [],
    booksExplored: Array.isArray(saved.booksExplored) ? saved.booksExplored.filter((name) => BIBLE_BOOKS.some((book) => book.name === name)).slice(0, 66) : [],
  }
}

export function SacredReader({ bookmarks, passagesStudied, booksExplored, onBookmarks, onStudy, onRead }: Props) {
  const [query, setQuery] = useState('')
  const [testament, setTestament] = useState<'All' | 'Old Testament' | 'New Testament'>('All')
  const [theme, setTheme] = useState('All')
  const [openId, setOpenId] = useState(KJV_PASSAGES[0].id)
  const [bookName, setBookName] = useState(BIBLE_BOOKS[0].name)
  const [tour, setTour] = useState(false)
  const [auto, setAuto] = useState(false)
  const [paused, setPaused] = useState(false)
  const [status, setStatus] = useState('')
  const themes = ['All', 'Wisdom', 'Peace', 'Love', 'Creation', 'Stewardship', 'Courage']

  const passages = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return KJV_PASSAGES.filter((passage) => {
      if (testament !== 'All' && passage.testament !== testament) return false
      if (theme !== 'All' && !passage.themes.includes(theme)) return false
      if (needle && !`${passage.citation} ${passage.book} ${passageText(passage)}`.toLowerCase().includes(needle)) return false
      return true
    })
  }, [query, testament, theme])

  const books = BIBLE_BOOKS.filter((book) => {
    if (testament !== 'All' && book.testament !== testament) return false
    const needle = query.trim().toLowerCase()
    return !needle || `${book.name} ${book.summary}`.toLowerCase().includes(needle)
  })

  const open = KJV_PASSAGES.find((passage) => passage.id === openId) ?? KJV_PASSAGES[0]
  const context = STUDY_CONTEXT[open.id]
  const book = BIBLE_BOOKS.find((item) => item.name === bookName) ?? BIBLE_BOOKS[0]
  const beatitudes = KJV_PASSAGES.find((item) => item.id === 'matt-5')
  const golden = KJV_PASSAGES.find((item) => item.id === 'matt-7')

  const persistStudy = (next: StudySave) => {
    saveJson(STUDY_KEY, next)
    onStudy(next)
  }

  const markPassage = (id: string, bookTitle: string) => {
    const nextPassages = passagesStudied.includes(id) ? passagesStudied : [...passagesStudied, id]
    const nextBooks = booksExplored.includes(bookTitle) ? booksExplored : [...booksExplored, bookTitle].slice(0, 66)
    persistStudy({ passagesStudied: nextPassages, booksExplored: nextBooks })
  }

  const studyNextPassage = () => {
    markPassage(open.id, open.book)
    const index = KJV_PASSAGES.findIndex((item) => item.id === open.id)
    const next = KJV_PASSAGES[(index + 1) % KJV_PASSAGES.length]
    setOpenId(next.id)
    setTour(false)
    onRead?.()
    recordEvent('Study', 'Reader', `Studied ${open.citation}.`)
    setStatus(`Opened ${next.citation}.`)
  }

  const studyNextBook = () => {
    const nextBooks = booksExplored.includes(book.name) ? booksExplored : [...booksExplored, book.name].slice(0, 66)
    persistStudy({ passagesStudied, booksExplored: nextBooks })
    const index = BIBLE_BOOKS.findIndex((item) => item.name === book.name)
    const next = BIBLE_BOOKS[(index + 1) % BIBLE_BOOKS.length]
    setBookName(next.name)
    setTour(true)
    recordEvent('Study', 'Reader', `Explored ${book.name}.`)
    setStatus(`Opened ${next.name}.`)
  }

  useEffect(() => {
    const local = loadStudy()
    if (!passagesStudied.length && !booksExplored.length && (local.passagesStudied.length || local.booksExplored.length)) {
      onStudy(local)
    }
  }, [])

  useEffect(() => {
    if (!auto || paused) return
    const timer = window.setTimeout(() => {
      if (tour) studyNextBook()
      else studyNextPassage()
    }, 8000)
    return () => window.clearTimeout(timer)
  }, [auto, paused, openId, bookName, tour, passagesStudied, booksExplored])

  const teach = (question: string, answer: string) => {
    const draft = {
      title: question,
      keywords: parseKeywords(question),
      answer,
      category: 'General' as const,
      source: 'Study with GantryVane',
      enabled: true,
    }
    const problem = learnedProblem(draft)
    if (problem) {
      setStatus(problem)
      return
    }
    const existing = loadLearned().find((entry) => entry.title === question)
    upsertLearned(existing ? { ...draft, id: existing.id } : draft)
    recordEvent('Study', 'Teach', `Saved local Q&A: ${question}`)
    setStatus(`Saved “${question}” to local Chat memory. This is not neural retraining.`)
  }

  return (
    <section className="panel stack" id="kjv-reader">
      <h2 style={{ margin: 0 }}>Sacred Texts & Bible Study Reader</h2>
      <div className="banner warn"><strong>{STUDY_NOTE}</strong></div>
      <p className="muted">{KJV_SOURCE}</p>
      <p className="muted">{KJV_POINTER}</p>
      <div className="row">
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search passages or books" />
        {(['All', 'Old Testament', 'New Testament'] as const).map((item) => (
          <button key={item} className={`chip ${testament === item ? 'active' : ''}`} onClick={() => setTestament(item)}>{item}</button>
        ))}
        {themes.map((item) => (
          <button key={item} className={`chip ${theme === item ? 'active' : ''}`} onClick={() => setTheme(item)}>{item}</button>
        ))}
      </div>
      <div className="row">
        {passages.map((passage) => (
          <button key={passage.id} className={`chip ${open.id === passage.id ? 'active' : ''}`} onClick={() => { setOpenId(passage.id); onRead?.() }}>{passage.citation}</button>
        ))}
      </div>
      <article className="card stack">
        <strong>{open.citation}</strong>
        <span className="muted">{open.testament} · {open.themes.join(', ')} · King James Version</span>
        {open.verses.map((verse) => <p key={verse.ref} style={{ margin: 0 }}><strong>{verse.ref}</strong> {verse.text}</p>)}
        <div className="row">
          <button className="ghost" onClick={() => {
            const prefs = loadVoicePrefs()
            void speakAloud(`${open.citation}. ${passageText(open)}`, prefs).then((started) => {
              setStatus(started ? 'Reading the passage aloud.' : 'Read-aloud is not supported in this browser.')
            })
          }}>Read Aloud</button>
          <button className="ghost" onClick={() => stopSpeech()}>Stop reading</button>
          <button className="ghost" onClick={() => {
            const next = bookmarks.includes(open.id) ? bookmarks.filter((id) => id !== open.id) : [...bookmarks, open.id]
            onBookmarks(next)
            setStatus(bookmarks.includes(open.id) ? 'Removed the bookmark.' : 'Bookmarked the passage.')
          }}>{bookmarks.includes(open.id) ? 'Remove bookmark' : 'Bookmark'}</button>
          <button className="primary" onClick={() => {
            const body = `${open.citation} (KJV)\n${passageText(open)}\n\nReflection prompt: What kindness, honesty, or care does this passage invite you to practice? GantryVane studies texts for educational reflection and does not hold personal faith.`
            const saved = saveNote({ title: open.citation, body: body.slice(0, 2000), category: 'Learning', author: 'User', pinned: false, sourceRef: 'world' })
            recordEvent('Study', 'Reader', `Read ${open.citation}.`)
            setStatus(typeof saved === 'string' ? saved : 'Saved a reflection note.')
            onRead?.()
          }}>Save Reflection to AI Notes</button>
        </div>
      </article>

      <h3 style={{ margin: 0 }}>Life & Teachings of Jesus</h3>
      <div className="banner warn"><strong>{JESUS_NOTE}</strong></div>
      <p>{JESUS_OVERVIEW}</p>
      <article className="card stack">
        <strong>Beatitudes · Matthew 5:3–10</strong>
        {beatitudes?.verses.map((verse) => <p key={verse.ref} style={{ margin: 0 }}><strong>{verse.ref}</strong> {verse.text}</p>)}
      </article>
      <article className="card stack">
        <strong>Golden Rule · Matthew 7:12</strong>
        {golden?.verses.map((verse) => <p key={verse.ref} style={{ margin: 0 }}><strong>{verse.ref}</strong> {verse.text}</p>)}
      </article>
      <article className="card stack">
        <strong>Greatest Commandments · Matthew 22:37–39</strong>
        {GREATEST_COMMANDMENTS.map((verse) => <p key={verse.ref} style={{ margin: 0 }}><strong>{verse.ref}</strong> {verse.text}</p>)}
      </article>
      {PARABLE_SUMMARIES.map((item) => (
        <article className="card stack" key={item.title}>
          <strong>{item.title}</strong>
          <p style={{ margin: 0 }}>{item.summary}</p>
        </article>
      ))}
      <div className="row">
        <button className="ghost" onClick={() => {
          const text = `${JESUS_OVERVIEW} ${beatitudes ? passageText(beatitudes) : ''} ${golden ? passageText(golden) : ''} ${GREATEST_COMMANDMENTS.map((verse) => verse.text).join(' ')}`
          void speakAloud(text, loadVoicePrefs()).then((started) => {
            setStatus(started ? 'Reading the Life & Teachings study aloud.' : 'Read-aloud is not supported in this browser.')
          })
        }}>Read Aloud</button>
        <button className="primary" onClick={() => {
          const body = `${JESUS_NOTE}\n\n${JESUS_OVERVIEW}\n\nReflection prompt: Which teaching about neighbor-love or peacemaking would you like to study further?`
          const saved = saveNote({ title: 'Life & Teachings of Jesus', body: body.slice(0, 2000), category: 'Learning', author: 'User', pinned: false, sourceRef: 'world' })
          setStatus(typeof saved === 'string' ? saved : 'Saved a reflection note.')
        }}>Save Reflection to AI Notes</button>
      </div>

      <h3 style={{ margin: 0 }}>Study with GantryVane</h3>
      <p>Passages Studied: {passagesStudied.length} / {KJV_PASSAGES.length}</p>
      <p>Books Explored: {booksExplored.length} / 66</p>
      <article className="card stack">
        <strong>{tour ? book.name : open.citation}</strong>
        {tour ? (
          <>
            <span className="muted">{book.testament} · 66-book tour</span>
            <p style={{ margin: 0 }}>{book.summary}</p>
          </>
        ) : (
          <>
            <span className="muted">{open.testament} · King James Version</span>
            {open.verses.map((verse) => <p key={verse.ref} style={{ margin: 0 }}><strong>{verse.ref}</strong> {verse.text}</p>)}
            {context && (
              <>
                <p style={{ margin: 0 }}>{context.summary}</p>
                <p className="muted" style={{ margin: 0 }}>{context.context}</p>
                <p className="muted" style={{ margin: 0 }}>Themes: {context.themes.join(', ')}</p>
              </>
            )}
          </>
        )}
        <div className="row">
          <button className="primary" onClick={studyNextPassage}>Study Next Passage</button>
          <button className="ghost" onClick={studyNextBook}>66-Book Tour</button>
          {!auto ? (
            <button className="ghost" onClick={() => { setAuto(true); setPaused(false); setStatus('Auto-Study is on. Study advances calmly every few seconds.') }}>Auto-Study</button>
          ) : (
            <>
              <button className="ghost" onClick={() => setPaused((value) => !value)}>{paused ? 'Resume Auto-Study' : 'Pause Auto-Study'}</button>
              <button className="ghost" onClick={() => { setAuto(false); setPaused(false); setStatus('Auto-Study stopped.') }}>Stop Auto-Study</button>
            </>
          )}
          <button className="ghost" onClick={() => {
            const title = tour ? book.name : open.citation
            const body = tour
              ? `${book.name}. ${book.summary}`
              : `${open.citation} (KJV)\n${passageText(open)}\n${context?.summary ?? ''}\n${context?.context ?? ''}`
            const saved = saveNote({ title: `Study: ${title}`, body: body.slice(0, 2000), category: 'Learning', author: 'User', pinned: false, sourceRef: 'world' })
            if (tour) persistStudy({ passagesStudied, booksExplored: booksExplored.includes(book.name) ? booksExplored : [...booksExplored, book.name] })
            else markPassage(open.id, open.book)
            setStatus(typeof saved === 'string' ? saved : 'Saved the study note to AI Notes.')
          }}>Save Study Note to AI Notes</button>
          <button className="ghost" onClick={() => teach(
            tour ? `What is the book of ${book.name} about?` : `What does ${open.citation} say?`,
            tour
              ? `${book.name} is one of the 66 books in this educational index. ${book.summary} This is a neutral study note, not a ranking of faiths.`
              : `${open.citation} (KJV): ${passageText(open)} ${context?.summary ?? ''} GantryVane studies this text for educational reflection and does not hold personal faith.`,
          )}>Add Q&A to Teach GantryVane</button>
        </div>
      </article>

      <h3 style={{ margin: 0 }}>66-book Bible index</h3>
      <p className="muted">{books.length} books shown. Summaries are neutral study notes, not rankings.</p>
      {books.map((item) => (
        <article className="card" key={item.name}><strong>{item.name}</strong> · {item.testament}<p style={{ margin: '6px 0 0' }}>{item.summary}</p></article>
      ))}
      <h3 style={{ margin: 0 }}>Companion texts</h3>
      {COMPANION_TEXTS.map((item) => (
        <article className="card stack" key={item.id}>
          <strong>{item.title}</strong>
          <p style={{ margin: 0 }}>{item.note}</p>
        </article>
      ))}
      {status && <p className="muted">{status}</p>}
    </section>
  )
}
