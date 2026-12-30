import { useEffect, useMemo, useState } from 'react'
import { addLibraryItem } from '../lib/library'
import { readSectionParam } from '../lib/sectionJump'
import { loadJson } from '../lib/storage'
import { KNOWLEDGE_TABS, searchKnowledge, type KnowledgeTab } from '../lib/knowledge'

export function KnowledgeHub() {
  const [tab, setTab] = useState<KnowledgeTab>(() => {
    const jumped = readSectionParam()
    if (KNOWLEDGE_TABS.some((item) => item.id === jumped)) return jumped as KnowledgeTab
    const saved = loadJson<string>('fl-knowledge-tab', 'engineering')
    return KNOWLEDGE_TABS.some((item) => item.id === saved) ? saved as KnowledgeTab : 'engineering'
  })
  const [query, setQuery] = useState('')
  const [saved, setSaved] = useState('')
  const cards = useMemo(() => searchKnowledge(query, query.trim() ? undefined : tab), [query, tab])

  useEffect(() => {
    localStorage.removeItem('fl-knowledge-tab')
  }, [])

  return (
    <div className="stack">
      <div className="banner">
        Searchable reference cards. Health and surgery notes are educational only and are not medical or veterinary advice. Time-travel and extra-dimension cards separate established physics from speculative hypotheses.
      </div>
      <label className="field">
        Search all knowledge cards
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search diamonds, satellites, credit, flu..." />
      </label>
      <div className="row">
        {KNOWLEDGE_TABS.map((item) => (
          <button
            key={item.id}
            className={`chip ${tab === item.id && !query.trim() ? 'active' : ''}`}
            onClick={() => {
              setTab(item.id)
              setQuery('')
              localStorage.setItem('fl-knowledge-tab', JSON.stringify(item.id))
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
      {saved && <div className="banner">{saved}</div>}
      {tab === 'biology' && !query.trim() && (
        <div className="banner warn">Educational only and not medical or veterinary advice.</div>
      )}
      <div className="grid grid-2">
        {cards.map((card) => (
          <article className="card stack" key={card.id}>
            <strong>{card.title}</strong>
            {card.stance && <span className="muted">{card.stance === 'established' ? 'Established physics' : 'Theoretical or speculative'}</span>}
            <p style={{ margin: 0 }}>{card.body}</p>
            <button
              className="ghost"
              onClick={() => {
                addLibraryItem({
                  title: card.title,
                  body: card.body,
                  category: 'Knowledge',
                  source: 'knowledge',
                })
                setSaved(`Saved “${card.title}” to the library.`)
              }}
            >
              Save to library
            </button>
          </article>
        ))}
      </div>
      {cards.length === 0 && <div className="card">No cards match that search.</div>}
    </div>
  )
}
