import { useState } from 'react'
import { autoSaveNote, recordEvent, saveNote } from '../lib/aiLog'
import {
  ALLIANCE_BANNER,
  ALLIANCE_FOCUSES,
  ALLIANCE_PROJECTS,
  alliancesForMember,
  councilLabel,
  createAlliance,
  dissolveAlliance,
  poolAllianceCredits,
  runAllianceProject,
  setAllianceMember,
  updateAlliance,
  type AllianceFocus,
  type AllianceProject,
  type CivicAlliance,
} from '../lib/alliances'
import type { WorldSave } from '../lib/worldModel'
import { AlignmentEditor } from './DramaPanel'

type Props = {
  world: WorldSave
  persist: (world: WorldSave) => void
  setStatus: (status: string) => void
  focusId?: string
  compact?: boolean
}

function memberName(world: WorldSave, id: string): string {
  return world.civicCouncils?.find((item) => item.id === id)?.placeName ?? id
}

function AllianceCard({ world, persist, setStatus, alliance }: { world: WorldSave; persist: (world: WorldSave) => void; setStatus: (status: string) => void; alliance: CivicAlliance }) {
  const councils = world.civicCouncils ?? []
  const [inviteId, setInviteId] = useState(councils.find((item) => !alliance.memberIds.includes(item.id))?.id ?? '')
  const [leaveId, setLeaveId] = useState(alliance.memberIds[0] ?? '')
  const finish = (result: { world?: WorldSave; error?: string; note?: string }, title: string) => {
    if (result.error || !result.world) {
      setStatus(result.error || 'Could not update that fictional alliance.')
      return
    }
    persist(result.world)
    const note = result.note || title
    recordEvent('Civic', 'Alliance', note)
    autoSaveNote(title, note, 'Village & Jobs', 'village-gov')
    setStatus(note)
  }
  return (
    <article className="card stack" id={`alliance-${alliance.id}`}>
      <strong style={{ color: alliance.color }}>{alliance.name}</strong>
      <span className="alliance-banner">{ALLIANCE_BANNER}</span>
      <AlignmentEditor world={world} persist={persist} setStatus={setStatus} kind="alliance" id={alliance.id} name={alliance.name} />
      <label className="field">Alliance Name
        <input value={alliance.name} onChange={(event) => {
          const result = updateAlliance(world, alliance.id, { name: event.target.value })
          if (result.world) persist(result.world)
          else if (result.error) setStatus(result.error)
        }} />
      </label>
      <label className="field">Color Accent
        <input type="color" value={alliance.color} onChange={(event) => {
          const result = updateAlliance(world, alliance.id, { color: event.target.value })
          if (result.world) persist(result.world)
        }} />
      </label>
      <div className="row">
        {ALLIANCE_FOCUSES.map((focus) => (
          <label className="row" key={`${alliance.id}-${focus}`}>
            <input type="checkbox" checked={alliance.focuses.includes(focus)} onChange={(event) => {
              const focuses = event.target.checked ? [...alliance.focuses, focus] : alliance.focuses.filter((item) => item !== focus)
              const result = updateAlliance(world, alliance.id, { focuses })
              if (result.world) persist(result.world)
              else if (result.error) setStatus(result.error)
            }} />
            {focus}
          </label>
        ))}
      </div>
      <label className="field">Alliance Charter
        <textarea value={alliance.charter} onChange={(event) => {
          const result = updateAlliance(world, alliance.id, { charter: event.target.value })
          if (result.world) persist(result.world)
          else if (result.error) setStatus(result.error)
        }} />
      </label>
      <p>Members: {alliance.memberIds.length}. Shared virtual budget: {alliance.budget}. Joint goals: {alliance.focuses.join(', ') || 'None yet'}.</p>
      <p className="muted">{alliance.memberIds.map((id) => memberName(world, id)).join(' · ') || 'No member councils yet.'}</p>
      <div className="row">
        <select value={inviteId} onChange={(event) => setInviteId(event.target.value)} aria-label="Invite council">
          {councils.filter((item) => !alliance.memberIds.includes(item.id)).map((item) => <option key={item.id} value={item.id}>{councilLabel(item)}</option>)}
        </select>
        <button className="primary" onClick={() => finish(setAllianceMember(world, alliance.id, inviteId, true), 'Invite / Add Member')}>Invite / Add Member</button>
        <select value={leaveId} onChange={(event) => setLeaveId(event.target.value)} aria-label="Leave or remove council">
          {alliance.memberIds.map((id) => <option key={id} value={id}>{memberName(world, id)}</option>)}
        </select>
        <button className="ghost" onClick={() => finish(setAllianceMember(world, alliance.id, leaveId, false), 'Leave / Remove Member')}>Leave / Remove Member</button>
      </div>
      <div className="row">
        <button className="ghost" onClick={() => finish(poolAllianceCredits(world, alliance.id), 'Pool virtual credits')}>Pool 4 Virtual Credits</button>
        {ALLIANCE_PROJECTS.map((project) => (
          <button key={project} className="ghost" onClick={() => finish(runAllianceProject(world, alliance.id, project as AllianceProject), project)}>{project}</button>
        ))}
      </div>
      <h3 style={{ margin: 0 }}>Project History</h3>
      {alliance.projects.map((item) => <p className="muted" key={item.id}>{item.title}: {item.note}</p>)}
      {!alliance.projects.length && <p className="muted">No joint projects funded yet. Virtual credits only.</p>}
      <h3 style={{ margin: 0 }}>Activity Log</h3>
      {alliance.log.slice(0, 6).map((item) => <p className="muted" key={`${alliance.id}-${item.at}-${item.text}`}>{item.text}</p>)}
      <div className="row">
        <button className="ghost" onClick={() => {
          const body = `${alliance.name}\n${alliance.charter}\nMembers: ${alliance.memberIds.map((id) => memberName(world, id)).join(', ')}\nBudget: ${alliance.budget}\n${alliance.projects.map((item) => item.note).join('\n')}`
          const saved = saveNote({ title: alliance.name, body: body.slice(0, 2000), category: 'Village & Jobs', author: 'AI', pinned: false, sourceRef: 'village-gov' })
          setStatus(typeof saved === 'string' ? saved : 'Saved the alliance charter to AI Notes.')
        }}>Save Charter to AI Notes</button>
        <button className="ghost" onClick={() => {
          if (!window.confirm(`Dissolve fictional alliance ${alliance.name}?`)) return
          finish(dissolveAlliance(world, alliance.id), 'Dissolve Alliance')
        }}>Dissolve Alliance</button>
      </div>
    </article>
  )
}

export function AlliancePanel({ world, persist, setStatus, focusId, compact }: Props) {
  const councils = world.civicCouncils ?? []
  const alliances = world.civicAlliances ?? []
  const visible = focusId ? alliancesForMember(world, focusId) : alliances
  const [name, setName] = useState('')
  const [color, setColor] = useState('#7aa2ff')
  const [focuses, setFocuses] = useState<AllianceFocus[]>(['Clean Water & Aid'])
  const [members, setMembers] = useState<string[]>(['brightvane', 'tamarind-republic'])
  const allSelected = councils.length > 0 && councils.every((item) => members.includes(item.id))
  const create = () => {
    const result = createAlliance(world, { name, color, focuses, memberIds: members })
    if (result.error || !result.world) {
      setStatus(result.error || 'Could not create that fictional alliance.')
      return
    }
    persist(result.world)
    const note = result.note || `Created ${name}.`
    recordEvent('Civic', 'Alliance', note)
    autoSaveNote('Civic alliance', note, 'Village & Jobs', 'village-gov')
    setName('')
    setStatus(note)
  }
  return (
    <section className="panel stack" id="alliances">
      <h2 style={{ margin: 0 }}>Alliances</h2>
      <div className="banner warn"><strong>{ALLIANCE_BANNER}</strong></div>
      <p className="muted">Any fictional town, city, or country council can create, join, manage, or leave a peaceful civic alliance. Virtual credits only. Owen Vane remains Chief Engineer & Founder.</p>
      {!compact && (
        <article className="card stack">
          <strong>+ Create Alliance</strong>
          <label className="field">Alliance Name
            <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Fictional alliance name" />
          </label>
          <label className="field">Color Accent
            <input type="color" value={color} onChange={(event) => setColor(event.target.value)} />
          </label>
          <div className="row">
            {ALLIANCE_FOCUSES.map((focus) => (
              <label className="row" key={`new-${focus}`}>
                <input type="checkbox" checked={focuses.includes(focus)} onChange={(event) => setFocuses((current) => event.target.checked ? [...current, focus] : current.filter((item) => item !== focus))} />
                {focus}
              </label>
            ))}
          </div>
          <label className="row">
            <input type="checkbox" checked={allSelected} onChange={(event) => setMembers(event.target.checked ? councils.map((item) => item.id) : [])} />
            Select All Councils
          </label>
          <div className="row">
            {councils.map((council) => (
              <label className="row alliance-pick" key={`pick-${council.id}`}>
                <input type="checkbox" checked={members.includes(council.id)} onChange={(event) => setMembers((current) => event.target.checked ? [...current, council.id] : current.filter((id) => id !== council.id))} />
                {councilLabel(council)}
              </label>
            ))}
          </div>
          <button className="primary" onClick={create}>+ Create Alliance</button>
        </article>
      )}
      {visible.map((alliance) => <AllianceCard key={alliance.id} world={world} persist={persist} setStatus={setStatus} alliance={alliance} />)}
      {!visible.length && <p className="muted">No fictional civic alliances for this council yet.</p>}
      {compact && <button className="ghost" onClick={() => { window.location.hash = '#/village-gov?section=alliances' }}>Open Alliances</button>}
    </section>
  )
}

export function AllianceSummary({ world, placeId, placeName }: { world: WorldSave; placeId?: string; placeName?: string }) {
  const list = placeId ? alliancesForMember(world, placeId) : []
  return (
    <div className="stack">
      <p className="alliance-banner">{ALLIANCE_BANNER}</p>
      <p>{placeName ? `${placeName} alliances: ` : 'Fictional civic alliances: '}{list.map((item) => item.name).join(' · ') || 'None yet'}.</p>
      <button className="ghost" onClick={() => { window.location.hash = '#/village-gov?section=alliances' }}>Open Alliances</button>
    </div>
  )
}
