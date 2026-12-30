import { useMemo, useState } from 'react'
import { Icon } from '../components/Icons'
import { TAB_CATEGORIES, TAB_REGISTRY, loadPins, loadRecent, savePins, searchTabs, type TabCategory } from '../lib/tabRegistry'
import type { RouteId } from '../types'

type Props = { onJump: (route: RouteId, section?: string) => void }

export function TabLibrary({ onJump }: Props) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<TabCategory | 'All'>('All')
  const [compact, setCompact] = useState(false)
  const [pins, setPins] = useState<RouteId[]>(() => loadPins())
  const recent = loadRecent()
  const results = useMemo(() => searchTabs(query, category), [query, category])
  const sectionCount = TAB_REGISTRY.reduce((sum, tab) => sum + tab.sections.length, 0)

  const togglePin = (id: RouteId) => {
    const next = pins.includes(id) ? pins.filter((item) => item !== id) : [id, ...pins].slice(0, 12)
    setPins(next)
    savePins(next)
  }

  return (
    <div className="stack">
      <div className="banner">
        <strong>Tab Library — Find tabs & tools.</strong> This index is separate from the Saved AI Outputs Library.
      </div>
      <p className="muted">Free for Everyone — Open Independent Prototype. {TAB_REGISTRY.length} top-level tabs and {sectionCount} indexed sub-sections.</p>
      <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tabs, tools, concrete, quadratic, proxima, python..." />
      <div className="row">
        {(['All', ...TAB_CATEGORIES] as const).map((item) => (
          <button key={item} className={`chip ${category === item ? 'active' : ''}`} onClick={() => setCategory(item)}>{item}</button>
        ))}
        <button className="ghost" onClick={() => setCompact((value) => !value)}>{compact ? 'Card view' : 'Compact list'}</button>
      </div>
      {pins.length > 0 && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Pinned</h2>
          <div className="row">
            {pins.map((id) => {
              const tab = TAB_REGISTRY.find((item) => item.id === id)
              return tab ? <button key={id} className="chip" onClick={() => onJump(tab.id)}>{tab.label}</button> : null
            })}
          </div>
        </section>
      )}
      {recent.length > 0 && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Recently Visited</h2>
          <div className="row">
            {recent.map((id) => {
              const tab = TAB_REGISTRY.find((item) => item.id === id)
              return tab ? <button key={id} className="chip" onClick={() => onJump(tab.id)}>{tab.label}</button> : null
            })}
          </div>
        </section>
      )}
      <div className={compact ? 'stack' : 'grid grid-2'}>
        {results.map(({ tab, sections }) => (
          <article className="card stack" key={tab.id}>
            <div className="row">
              <Icon name={tab.icon} />
              <strong>{tab.label}</strong>
              <span className="evidence-badge">{tab.category}</span>
              <button className="ghost" onClick={() => togglePin(tab.id)}>{pins.includes(tab.id) ? 'Unpin' : 'Pin'}</button>
            </div>
            <p style={{ margin: 0 }}>{tab.blurb}</p>
            <button className="primary" onClick={() => onJump(tab.id)}>Open {tab.label}</button>
            <div className="row">
              {sections.map((section) => (
                <button key={section.id} className="chip" onClick={() => onJump(tab.id, section.id)}>{section.label}</button>
              ))}
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
