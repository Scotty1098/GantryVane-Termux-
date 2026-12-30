import { useState } from 'react'
import { autoSaveNote, recordEvent } from '../lib/aiLog'
import { loadCivic, saveCivic } from '../lib/civic'
import { uid } from '../lib/storage'
import {
  CAMPUS_WORKS,
  DEFAULT_FOUNDER_BIO,
  DEFAULT_FOUNDER_NAME,
  FOUNDER_ID,
  FOUNDER_NOTE,
  commuteFounder,
  flyFounder,
  founderStatusNote,
  hostLaunchBriefing,
  moveFounderHome,
  renameFounder,
  tourEnergyCampus,
} from '../lib/founder'
import { HOME_SETTLEMENT_ID } from '../lib/settlements'
import { SPACEPORT_ID } from '../lib/spaceport'
import type { WorldSave } from '../lib/worldModel'

type Props = {
  world: WorldSave
  persist: (next: WorldSave) => void
  visitSettlement: (id: string) => void
  setStatus: (text: string) => void
  openInspector?: () => void
  compact?: boolean
}

const TRANSIT_PROPOSAL = 'Quarryfen to VaneOrbit transit and bridge upgrade'

export function FounderCard({ world, persist, visitSettlement, setStatus, openInspector, compact }: Props) {
  const name = world.founderName || DEFAULT_FOUNDER_NAME
  const bio = world.founderBio || DEFAULT_FOUNDER_BIO
  const [nameDraft, setNameDraft] = useState(name)
  const [bioDraft, setBioDraft] = useState(bio)
  const [flyTo, setFlyTo] = useState('brightvane')
  const homeName = world.settlements.find((item) => item.id === world.founderHomeId)?.name ?? 'Quarryfen'
  const placeName = world.settlements.find((item) => item.id === world.founderLocationId)?.name ?? homeName
  const resident = world.settlements.flatMap((item) => item.residents).find((item) => item.id === FOUNDER_ID)
  const airports = world.airports.filter((item) => item.settlementId !== world.founderLocationId)

  const log = (title: string, note: string) => {
    recordEvent('Village', 'Citizens', note)
    autoSaveNote(title, note, 'Village & Jobs', 'world')
    setStatus(note)
  }

  const apply = (next: WorldSave | string, title: string, note?: string) => {
    if (typeof next === 'string') {
      setStatus(next)
      return
    }
    persist(next)
    if (note) log(title, note)
  }

  return (
    <article className="card stack">
      <strong>Founder Card · {name}</strong>
      <span className="mood-pill">Fictional simulated citizen & engineer</span>
      <p className="muted" style={{ margin: 0 }}>{FOUNDER_NOTE}</p>
      <span>{name} · Chief Engineer & Founder</span>
      <span>Fictional enterprises: {world.spaceportName || 'VaneOrbit Spaceport'} and {CAMPUS_WORKS}</span>
      <span>Home: {homeName} · Now: {placeName}</span>
      <span>Campus clean-energy & EV mood: {world.founderCampusMood ?? 62}</span>
      {world.founderBriefing && <span className="muted">{world.founderBriefing}</span>}
      <span className="muted">{bio}</span>
      {resident?.activity && <span>Activity: {resident.activity}</span>}
      <div className="row">
        <button className="ghost" onClick={() => visitSettlement(world.founderHomeId || 'quarryfen')}>Visit founder home</button>
        <button className="ghost" onClick={() => visitSettlement('quarryfen')}>Visit Quarryfen campus</button>
        <button className="ghost" onClick={() => visitSettlement(SPACEPORT_ID)}>Visit VaneOrbit Spaceport</button>
        {openInspector && <button className="ghost" onClick={openInspector}>Open founder inspector</button>}
      </div>
      {!compact && (
        <>
          <div className="row">
            <button className="primary" onClick={() => {
              const result = hostLaunchBriefing(world)
              persist(result.world)
              log('Launch briefing', result.note)
            }}>Host Launch Briefing</button>
            <button className="ghost" onClick={() => {
              const result = tourEnergyCampus(world)
              persist(result.world)
              log('Campus tour', result.note)
            }}>Tour EV & Solar Campus</button>
            <button className="ghost" onClick={() => {
              const civic = loadCivic(world)
              if (!civic.proposals.some((item) => item.title === TRANSIT_PROPOSAL) && civic.proposals.length < 30) {
                saveCivic({ ...civic, proposals: [{ id: uid('prop'), title: TRANSIT_PROPOSAL, status: 'open', votes: {} }, ...civic.proposals] })
              }
              const note = `${name} proposed a fictional transit and bridge upgrade for Town / City Gov. Simulated civic note only.`
              log('Transit proposal', note)
              window.location.hash = '#/village-gov'
            }}>Propose Transit/Bridge Upgrade</button>
            <button className="ghost" onClick={() => {
              const note = founderStatusNote(world)
              log('Founder status', note)
            }}>Share Status Note</button>
          </div>
          <div className="row">
            <button className="ghost" onClick={() => apply(commuteFounder(world, 'quarryfen', 'shuttle'), 'EV shuttle', `${name} took a fictional EV shuttle to Quarryfen.`)}>EV shuttle to Quarryfen</button>
            <button className="ghost" onClick={() => apply(commuteFounder(world, HOME_SETTLEMENT_ID, 'shuttle'), 'EV shuttle', `${name} took a fictional EV shuttle to Brightvane.`)}>EV shuttle to Brightvane</button>
            <button className="ghost" onClick={() => apply(commuteFounder(world, SPACEPORT_ID, 'shuttle'), 'EV shuttle', `${name} took a fictional EV shuttle to VaneOrbit Spaceport.`)}>EV shuttle to Spaceport</button>
          </div>
          <div className="row">
            <label className="field">Fly to another town
              <select value={flyTo} onChange={(event) => setFlyTo(event.target.value)}>
                {airports.map((airport) => <option key={airport.id} value={airport.settlementId}>{world.settlements.find((item) => item.id === airport.settlementId)?.name ?? airport.code}</option>)}
              </select>
            </label>
            <button className="ghost" onClick={() => {
              const result = flyFounder(world, flyTo)
              if (typeof result === 'string') {
                setStatus(result)
                return
              }
              persist(result.world)
              log('Citizen flight', result.note)
            }}>Fly to Another Town</button>
          </div>
          <div className="row">
            <label className="field">Founder name
              <input value={nameDraft} onChange={(event) => setNameDraft(event.target.value)} />
            </label>
            <label className="field">Founder bio
              <input value={bioDraft} onChange={(event) => setBioDraft(event.target.value)} />
            </label>
            <button className="ghost" onClick={() => {
              const next = renameFounder(world, nameDraft, bioDraft)
              if (typeof next === 'string') {
                setStatus(next)
                return
              }
              persist(next)
              setStatus(`Updated the fictional founder card for ${nameDraft.trim()}.`)
            }}>Save founder name & bio</button>
          </div>
          <label className="field">Move founder home
            <select value={world.founderHomeId || 'quarryfen'} onChange={(event) => {
              const next = moveFounderHome(world, event.target.value)
              if (typeof next === 'string') {
                setStatus(next)
                return
              }
              persist(next)
              const note = `Moved the fictional founder home to ${event.target.value === HOME_SETTLEMENT_ID ? 'Brightvane' : 'Quarryfen'}.`
              log('Founder home', note)
            }}>
              <option value="quarryfen">Quarryfen</option>
              <option value={HOME_SETTLEMENT_ID}>Brightvane</option>
            </select>
          </label>
        </>
      )}
    </article>
  )
}
