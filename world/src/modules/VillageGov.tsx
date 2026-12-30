import { useEffect, useState } from 'react'
import { saveNote } from '../lib/aiLog'
import {
  BUDGET_KEYS,
  CIVIC_BANNER,
  GOVERNANCE_SYSTEMS,
  MODELS,
  assignSeats,
  draftCharter,
  enactProposal,
  loadCivic,
  modelForStage,
  saveCivic,
  voteReason,
  type AllyStatus,
  type CivicModel,
  type CivicState,
} from '../lib/civic'
import { chooseJobs, jobTitle, loadWorldSave, saveWorldSave, stageFor } from '../lib/worldModel'
import { govLabel } from '../lib/settlements'
import { countryForSettlement } from '../lib/fictionalCountries'
import { JobsBoard } from './JobsBoard'
import { DevelopingPanel } from './DevelopingPanel'
import { educationAccess, ensureSchools, schoolsFor } from '../lib/schools'
import { canopyScore, ensureNature } from '../lib/nature'
import { desertSunHours, ensureDesert, isDesertSettlement } from '../lib/desert'
import { biomeWeather, ensureSeasons } from '../lib/seasons'
import { ensureGlobalCitizens, globePopulation } from '../lib/globalCitizens'
import { AID_KITS } from '../lib/globalSettlements'
import { COUNCIL_BANNER, COUNCIL_STYLES, PRIORITY_KEYS, approveCouncilProposal, cohostTradition, councilHeader, ensureCouncils, shareCouncilKit, signSisterTown, updateCouncil, type CouncilStyle, type PriorityKey } from '../lib/civicCouncils'
import { ALLIANCE_BANNER, alliancesForMember, ensureAlliances } from '../lib/alliances'
import { AlliancePanel } from './AlliancePanel'
import { ensureDrama } from '../lib/drama'
import { ensureStates } from '../lib/states'
import { ensureChurches } from '../lib/churches'
import { ensureStrategy } from '../lib/strategy'
import { StrategyPanel } from './StrategyPanel'
import { ensureCrisis } from '../lib/crisis'
import { CrisisPanel } from './CrisisPanel'
import { ensureWorldEconomy } from '../lib/worldEconomy'
import { ensureBanks } from '../lib/worldBank'
import { ensureTaxes } from '../lib/worldTax'
import { ensureMortgages } from '../lib/worldMortgage'
import { ensureWeather } from '../lib/worldWeather'
import { ensureOrbit } from '../lib/worldOrbit'
import { EconomyPanel } from './EconomyPanel'
import { AlignmentEditor, DramaPanel } from './DramaPanel'
import { StateBoard, stateBoardTitle } from './StatePanel'
import { readSectionParam } from '../lib/sectionJump'
import { SchoolPanel } from './SchoolPanel'
import { loadLearned } from '../lib/learning'
import { uid } from '../lib/storage'
import { PEACE_BANNER, PEACE_SCENARIOS, PEACE_TOOLS, resolveScenario } from '../lib/peace'
import { recordEvent } from '../lib/aiLog'

function CouncilBoard({ world, persistWorld, setStatus }: { world: ReturnType<typeof loadWorldSave>; persistWorld: (next: ReturnType<typeof loadWorldSave>) => void; setStatus: (note: string) => void }) {
  const councils = world.civicCouncils ?? []
  const focus = councils.find((item) => item.id === world.councilFocus) ?? councils.find((item) => item.id === world.activeSettlementId) ?? councils[0]
  const [sisterA, setSisterA] = useState('brightvane')
  const [sisterB, setSisterB] = useState('reefmarket')
  const [kitTown, setKitTown] = useState('reefmarket')
  if (!focus) return null
  const settlementIds = focus.scope === 'country'
    ? (world.fictionalCountries ?? []).find((country) => country.id === focus.id)?.settlementIds ?? []
    : focus.scope === 'region' ? world.settlements.filter((item) => item.scope !== 'global').map((item) => item.id) : [focus.id]
  return (
    <section className="panel stack" id="global-councils">
      <h2 style={{ margin: 0 }}>Global Governance Overview</h2>
      <p className="muted">Fictional Simulated Governance. Compare Brightvane Region, international local councils, and fictional developing-country civic councils. No real seals, elections, or authority.</p>
      <div className="row">
        {councils.map((item) => (
          <button key={item.id} className={`chip ${focus.id === item.id ? 'active' : ''}`} onClick={() => persistWorld({ ...world, councilFocus: item.id })}>{item.scope === 'country' ? `Civic Council — ${item.placeName}` : item.id === 'brightvane' || item.scope === 'region' ? `Town Council — ${item.placeName}` : `Local Gov — ${item.placeName}`}</button>
        ))}
      </div>
      <article className="card stack">
        <strong>{councilHeader(focus, focus.name)}</strong>
        <AlignmentEditor world={world} persist={persistWorld} setStatus={setStatus} kind="council" id={focus.id} name={focus.placeName} />
        <label className="field">Council name
          <input value={focus.name} onChange={(event) => {
            const result = updateCouncil(world, focus.id, { name: event.target.value })
            if (result.world) persistWorld(result.world)
          }} />
        </label>
        <label className="field">Governance style
          <select value={focus.style} onChange={(event) => {
            const result = updateCouncil(world, focus.id, { style: event.target.value as CouncilStyle })
            if (result.world) persistWorld(result.world)
          }}>
            {COUNCIL_STYLES.map((style) => <option key={style}>{style}</option>)}
          </select>
        </label>
        {focus.members.map((member) => (
          <label className="field" key={member.seat}>{member.seat}
            <select value={member.citizenId} onChange={(event) => {
              const person = world.settlements.filter((item) => settlementIds.includes(item.id)).flatMap((item) => item.residents).find((item) => item.id === event.target.value)
              if (!person || person.id === 'owen-vane') return
              const members = focus.members.map((entry) => entry.seat === member.seat ? { ...entry, citizenId: person.id, citizenName: person.name } : entry)
              const result = updateCouncil(world, focus.id, { members })
              if (result.world) persistWorld(result.world)
            }}>
              {world.settlements.filter((item) => settlementIds.includes(item.id)).flatMap((item) => item.residents).filter((item) => item.id !== 'owen-vane').map((person) => <option key={`${member.seat}-${person.id}`} value={person.id}>{person.name}</option>)}
            </select>
          </label>
        ))}
        {PRIORITY_KEYS.map((key) => (
          <label className="field" key={key}>{key} · {focus.budget[key]} virtual credits
            <input type="range" min={0} max={30} value={focus.budget[key] ?? 10} onChange={(event) => {
              const budget = { ...focus.budget, [key]: Number(event.target.value) } as Record<PriorityKey, number>
              const result = updateCouncil(world, focus.id, { budget })
              if (result.world) persistWorld(result.world)
            }} />
          </label>
        ))}
        {focus.proposals.map((proposal) => (
          <div className="row" key={proposal.id}>
            <span>{proposal.title} · {proposal.status}</span>
            {proposal.status === 'open' && <button className="primary" onClick={() => {
              const result = approveCouncilProposal(world, focus.id, proposal.id)
              if (result.error || !result.world) { setStatus(result.error || 'Could not approve that fictional proposal.'); return }
              persistWorld(result.world)
              recordEvent('Civic', 'Council', result.note || proposal.title)
              saveNote({ title: proposal.title, body: result.note || proposal.title, category: 'Village & Jobs', author: 'AI', pinned: false, sourceRef: 'village-gov' })
              setStatus(result.note || proposal.title)
            }}>Approve Simulated Proposal</button>}
          </div>
        ))}
      </article>
      <h3 style={{ margin: 0 }}>Friendly International Cooperation</h3>
      <div className="row">
        <select value={sisterA} onChange={(event) => setSisterA(event.target.value)}>{world.settlements.map((item) => <option key={`a-${item.id}`} value={item.id}>{item.name}</option>)}</select>
        <select value={sisterB} onChange={(event) => setSisterB(event.target.value)}>{world.settlements.map((item) => <option key={`b-${item.id}`} value={item.id}>{item.name}</option>)}</select>
        <button className="primary" onClick={() => {
          const result = signSisterTown(world, sisterA, sisterB)
          if (result.error || !result.world) { setStatus(result.error || 'Could not sign that fictional friendship.'); return }
          persistWorld(result.world)
          recordEvent('Civic', 'Sister Town', result.note || 'Sister-town friendship signed.')
          saveNote({ title: 'Sister-town friendship', body: result.note || '', category: 'Village & Jobs', author: 'AI', pinned: false, sourceRef: 'village-gov' })
          setStatus(result.note || 'Sister-town friendship signed.')
        }}>Sign Sister-Town Friendship</button>
      </div>
      {(world.sisterTowns ?? []).map((item) => <p className="muted" key={item.id}>{item.note}</p>)}
      <p className="muted">{ALLIANCE_BANNER}</p>
      <p>{focus.placeName} alliances: {alliancesForMember(world, focus.id).map((item) => item.name).join(' · ') || 'None yet'}.</p>
      <button className="ghost" onClick={() => { window.location.hash = '#/village-gov?section=alliances' }}>Open Alliances</button>
      <div className="row">
        <select value={kitTown} onChange={(event) => setKitTown(event.target.value)}>{world.settlements.filter((item) => item.developing).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
        {AID_KITS.map((kit) => (
          <button key={kit} className="ghost" onClick={() => {
            const result = shareCouncilKit(world, kitTown, kit)
            if (result.error || !result.world) { setStatus(result.error || 'Could not share that fictional kit.'); return }
            persistWorld(result.world)
            recordEvent('Civic', 'Aid', result.note || kit)
            setStatus(result.note || kit)
          }}>Share {kit}</button>
        ))}
        <button className="ghost" onClick={() => {
          const result = cohostTradition(world, kitTown, `${world.seasonId} lantern gathering`)
          if (result.error || !result.world) { setStatus(result.error || 'Could not co-host that tradition.'); return }
          persistWorld(result.world)
          recordEvent('Civic', 'Traditions', result.note || 'Co-hosted tradition.')
          setStatus(result.note || 'Co-hosted tradition.')
        }}>Co-Host Seasonal Tradition</button>
      </div>
    </section>
  )
}

export function VillageGov() {
  const [world, setWorld] = useState(() => {
    const saved = loadWorldSave()
    if (!saved.jobs || Object.keys(saved.jobs).length === 0) {
      saved.jobs = chooseJobs(saved, loadLearned().map((entry) => `${entry.title} ${entry.keywords.join(' ')}`).join(' '))
    } else if (saved.autoJobs && ((saved.tiles.some((row) => row.includes('station')) && !Object.values(saved.jobs).some((job) => job.job === 'safety')) || saved.residents.some((resident) => !saved.jobs[resident.id]))) {
      saved.jobs = chooseJobs(saved, loadLearned().map((entry) => `${entry.title} ${entry.keywords.join(' ')}`).join(' '))
    }
    return saved
  })
  const [civic, setCivic] = useState<CivicState>(() => {
    const saved = loadCivic(world)
    if (!saved.seats.length) saved.seats = assignSeats(world)
    saveCivic(saved)
    return saved
  })
  const [proposal, setProposal] = useState('')
  const [status, setStatus] = useState('')
  const [scenario, setScenario] = useState<string>(PEACE_SCENARIOS[0])
  const [tool, setTool] = useState<string>(PEACE_TOOLS[0])
  const [peaceLogs, setPeaceLogs] = useState(world.peaceLogs)
  const [govTab, setGovTab] = useState<'councils' | 'alliances' | 'states' | 'drama' | 'lands' | 'trade' | 'laws' | 'treasury' | 'currency' | 'crisis' | 'economy'>(() => {
    const section = readSectionParam()
    return section === 'alliances' || section === 'states' || section === 'drama' || section === 'lands' || section === 'trade' || section === 'laws' || section === 'treasury' || section === 'currency' || section === 'crisis' || section === 'economy' ? section : 'councils'
  })
  const stage = stageFor(world.progress.xp)

  useEffect(() => {
    const sync = () => {
      const section = readSectionParam()
      setGovTab(section === 'alliances' || section === 'states' || section === 'drama' || section === 'lands' || section === 'trade' || section === 'laws' || section === 'treasury' || section === 'currency' || section === 'crisis' || section === 'economy' ? section : 'councils')
    }
    sync()
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  const persist = (next: CivicState) => {
    setCivic(next)
    saveCivic(next)
  }

  const persistWorld = (next: typeof world) => {
    const ready = ensureOrbit(ensureWeather(ensureMortgages(ensureTaxes(ensureBanks(ensureWorldEconomy(ensureCrisis(ensureStrategy(ensureChurches(ensureDrama(ensureStates(ensureAlliances(ensureCouncils(ensureGlobalCitizens(ensureSeasons(ensureDesert(ensureNature(ensureSchools(next))))))))))))))))))
    setWorld(ready)
    saveWorldSave(ready)
  }

  useEffect(() => {
    const syncState = () => {
      const query = window.location.hash.split('?')[1] ?? ''
      const stateId = new URLSearchParams(query).get('state')
      if (!stateId) return
      setWorld((current) => {
        if (!(current.fictionalStates ?? []).some((item) => item.id === stateId) || current.stateFocus === stateId) return current
        const ready = ensureOrbit(ensureWeather(ensureMortgages(ensureTaxes(ensureBanks(ensureWorldEconomy(ensureCrisis(ensureStrategy(ensureChurches(ensureDrama(ensureStates(ensureAlliances(ensureCouncils(ensureGlobalCitizens(ensureSeasons(ensureDesert(ensureNature(ensureSchools({ ...current, stateFocus: stateId }))))))))))))))))))
        saveWorldSave(ready)
        return ready
      })
    }
    syncState()
    window.addEventListener('hashchange', syncState)
    return () => window.removeEventListener('hashchange', syncState)
  }, [])

  const castVotes = (state: CivicState, proposalId: string, userChoice?: 'Yes' | 'No' | 'Abstain') => {
    const target = state.proposals.find((item) => item.id === proposalId)
    if (!target) return state
    const votes = { ...target.votes }
    for (const resident of world.residents) {
      const choice: 'Yes' | 'No' | 'Abstain' = resident.role.includes('Research') && target.title.includes('Quiet') ? 'Yes' : 'Yes'
      votes[resident.id] = { choice, reason: voteReason(resident, target.title, choice) }
    }
    if (userChoice) votes.user = { choice: userChoice, reason: `You voted ${userChoice}.` }
    return {
      ...state,
      proposals: state.proposals.map((item) => (item.id === proposalId ? { ...item, votes } : item)),
    }
  }

  return (
    <div className="stack">
      <div className="banner warn">
        <strong>{CIVIC_BANNER}</strong>
      </div>
      <div className="banner warn"><strong>{COUNCIL_BANNER}</strong></div>
      <h2 style={{ margin: 0 }}>{govTab === 'states' ? stateBoardTitle(world) : govTab === 'drama' ? 'Good & Rival Drama' : councilHeader((world.civicCouncils ?? []).find((item) => item.id === (world.councilFocus || world.activeSettlementId)), govLabel(world.settlements.find((item) => item.id === world.activeSettlementId)?.kind ?? (stage.index >= 1 ? 'Town' : 'Village'), world.townName || world.name, world.settlements.find((item) => item.id === world.activeSettlementId)))}</h2>
      <p className="muted">Fictional civic learning only. Not a real government or agency. For real emergencies, call 911 or contact your local law enforcement.</p>
      <div className="row">
        <button className={`tab ${govTab === 'councils' ? 'active' : ''}`} onClick={() => { setGovTab('councils'); window.location.hash = '#/village-gov' }}>Councils</button>
        <button className={`tab ${govTab === 'alliances' ? 'active' : ''}`} onClick={() => { setGovTab('alliances'); window.location.hash = '#/village-gov?section=alliances' }}>Alliances</button>
        <button className={`tab ${govTab === 'states' ? 'active' : ''}`} onClick={() => { setGovTab('states'); window.location.hash = '#/village-gov?section=states' }}>States</button>
        <button className={`tab ${govTab === 'drama' ? 'active' : ''}`} onClick={() => { setGovTab('drama'); window.location.hash = '#/village-gov?section=drama' }}>Drama</button>
        <button className={`tab ${govTab === 'lands' ? 'active' : ''}`} onClick={() => { setGovTab('lands'); window.location.hash = '#/village-gov?section=lands' }}>Lands</button>
        <button className={`tab ${govTab === 'trade' ? 'active' : ''}`} onClick={() => { setGovTab('trade'); window.location.hash = '#/village-gov?section=trade' }}>Trade</button>
        <button className={`tab ${govTab === 'laws' ? 'active' : ''}`} onClick={() => { setGovTab('laws'); window.location.hash = '#/village-gov?section=laws' }}>Laws</button>
        <button className={`tab ${govTab === 'treasury' ? 'active' : ''}`} onClick={() => { setGovTab('treasury'); window.location.hash = '#/village-gov?section=treasury' }}>Treasury & Taxes</button>
        <button className={`tab ${govTab === 'currency' ? 'active' : ''}`} onClick={() => { setGovTab('currency'); window.location.hash = '#/village-gov?section=currency' }}>Currency</button>
        <button className={`tab ${govTab === 'crisis' ? 'active' : ''}`} onClick={() => { setGovTab('crisis'); window.location.hash = '#/village-gov?section=crisis' }}>Crisis & Conflict Sim</button>
        <button className={`tab ${govTab === 'economy' ? 'active' : ''}`} onClick={() => { setGovTab('economy'); window.location.hash = '#/village-gov?section=economy' }}>Economy</button>
      </div>
      {govTab === 'councils' && <CouncilBoard world={world} persistWorld={persistWorld} setStatus={setStatus} />}
      {govTab === 'alliances' && <AlliancePanel world={world} persist={persistWorld} setStatus={setStatus} />}
      {govTab === 'states' && <StateBoard world={world} persist={persistWorld} setStatus={setStatus} />}
      {govTab === 'drama' && <DramaPanel world={world} persist={persistWorld} setStatus={setStatus} />}
      {(govTab === 'lands' || govTab === 'trade' || govTab === 'laws' || govTab === 'treasury' || govTab === 'currency') && <StrategyPanel world={world} persist={persistWorld} setStatus={setStatus} section={govTab} />}
      {govTab === 'crisis' && <CrisisPanel world={world} persist={persistWorld} setStatus={setStatus} />}
      {govTab === 'economy' && <EconomyPanel world={world} persist={persistWorld} setStatus={setStatus} />}
      <div className="row">
        <button className="ghost" onClick={() => { window.location.hash = '#/world' }}>Open Village Map →</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/notes' }}>Open AI Log & Notes →</button>
      </div>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Civic snapshot</h2>
        <p>Fictional citizens: {world.residents.length}. Households: {world.households.length}. Neighborhoods: {world.neighborhoods.length}. Housing capacity: {world.houses.reduce((sum, house) => sum + (house.residentIds.length), 0)} / {world.houses.reduce((sum, house) => sum + ({ workshop: 3, cottage: 2, duplex: 4, apartment: 6, ecohome: 3, courtyard: 5 }[house.style] ?? 2), 0)}.</p>
        <p>Restaurants: {world.restaurants.length}. Parks: {world.parks.length}. Dog parks: {world.dogParks.length}. Road tiles: {world.roads.length}. Bridges: {world.bridges.length}. Range: {world.rangeName}. Dining credits: {world.economy.townCredits ?? 48}. Regional credits: {world.economy.regionalCredits ?? 80}. Settlements: {world.settlements.length}. Airports: {world.airports.length}. Simulated flights: {world.flights.length}. Citizen trips: {world.trips.filter((item) => item.status !== 'Home').length}. Virtual travel stamps: {world.travelStamps.length}.</p>
        <p className="muted">Airport maintenance and expansion proposals are fictional civic notes for this simulated region. They are not a real airport authority.</p>
        <p>{world.spaceportName || 'VaneOrbit Spaceport'}: pads {(world.spaceportPads ?? []).length}. Simulated launches {(world.launchHistory ?? []).length}. Fictional satellites {(world.deployedSats ?? []).length}. Assigned crew {Object.keys(world.spaceportCrew ?? {}).length}. Recovery deck {world.deckName || 'Steady Deck I'}.</p>
        <p className="muted">Spaceport buffer checks and expansion proposals are fictional civic notes. They are not a real launch authority.</p>
        <p>Fictional citizens: {world.residents.length}. Households: {world.households.length}. Active roles: {[...new Set(Object.values(world.jobs).map((job) => jobTitle(job.job)))].join(', ') || 'None yet'}.</p>
        <p className="muted">Proposal votes below are a non-binding fictional simulation. They are not a real election.</p>
      </section>

      <p>Education & Library Access: {educationAccess(world, world.activeSettlementId)}. Fictional schools: {schoolsFor(world, world.activeSettlementId).map((school) => school.name).join(', ') || 'None yet'}.</p>
      <p>Green canopy score: {canopyScore(world, world.activeSettlementId)}. Civic meters — safety {world.strategyMeters?.safety ?? 62}, canopy {world.strategyMeters?.canopy ?? 48}, cleanliness {world.strategyMeters?.cleanliness ?? 58}. Fictional trees shade nearby neighborhoods and give sample birds a perch. Season: {world.seasonId}. Weather: {biomeWeather(world.settlements.find((item) => item.id === world.activeSettlementId), world.seasonId)}. Globe population: {globePopulation(world).total}.</p>
      <p>Seasonal calendar: day {world.seasonDay}. Auto-cycle {world.seasonAutoCycle ? 'on' : 'off'}. Active celebrations: {(world.celebrations ?? []).map((item) => item.name).join(', ') || 'None yet'}.</p>
      <p>Simulated desert sun hours: {desertSunHours(world.settlements.find((item) => item.id === world.activeSettlementId)).toFixed(1)}. {isDesertSettlement(world.settlements.find((item) => item.id === world.activeSettlementId)) ? 'Shade canopies cover fictional parks and schools in this desert settlement.' : 'Valley towns keep the standard sample sun hours.'}</p>
      <SchoolPanel world={world} persist={persistWorld} setStatus={setStatus} />
      <JobsBoard world={world} persist={persistWorld} setStatus={setStatus} settlementId={world.activeSettlementId} />
      {countryForSettlement(world, world.activeSettlementId) && <DevelopingPanel world={world} persist={persistWorld} setStatus={setStatus} countryId={countryForSettlement(world, world.activeSettlementId)?.id} />}

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Governance model</h2>
        <p>Current stage: {stage.name}. Local Simulation Progression Tracker — Not Real AGI or Neural-Weight Self-Training.</p>
        <p><strong>{civic.model}</strong></p>
        <p className="muted">{civic.reason}</p>
        <label className="row">
          <input type="checkbox" checked={civic.autoEvolve} onChange={(event) => persist({ ...civic, autoEvolve: event.target.checked })} />
          Auto-Evolve
        </label>
        <div className="row">
          {MODELS.map((model) => (
            <button key={model} className={`chip ${civic.model === model ? 'active' : ''}`} onClick={() => persist({ ...civic, model, autoEvolve: false, reason: `You selected ${model}.`, charter: draftCharter(world.name, model) })}>{model}</button>
          ))}
          <button className="ghost" onClick={() => {
            const model = modelForStage(stage.index)
            persist({ ...civic, model, autoEvolve: true, reason: `Chose ${model} because the settlement stage is ${stage.name}.`, charter: draftCharter(world.name, model as CivicModel) })
          }}>Use stage model</button>
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Village Charter</h2>
        <textarea value={civic.charter} onChange={(event) => persist({ ...civic, charter: event.target.value.slice(0, 4000) })} />
        <div className="row">
          <button className="ghost" onClick={() => persist({ ...civic, charter: draftCharter(world.name, civic.model) })}>Re-draft with AI</button>
          <button className="primary" onClick={() => {
            const saved = saveNote({ title: `${world.name} charter`, body: civic.charter, category: 'Village & Jobs', author: 'AI', pinned: false, sourceRef: 'village-gov' })
            setStatus(typeof saved === 'string' ? saved : 'Saved the charter to AI Notes.')
          }}>Save to AI Notes</button>
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Civic seats</h2>
        <p className="muted">Seats follow the shared village residents and autonomous jobs.</p>
        {civic.seats.map((seat) => (
          <article className="card stack" key={seat.seat}>
            <strong>{seat.seat}: {seat.holder}</strong>
            <span className="muted">{seat.note}</span>
            {seat.holder !== 'GantryVane' && world.jobs[world.residents.find((item) => item.name === seat.holder)?.id ?? ''] && (
              <span>Job: {jobTitle(world.jobs[world.residents.find((item) => item.name === seat.holder)?.id ?? ''].job)}</span>
            )}
          </article>
        ))}
        <button className="ghost" onClick={() => persist({ ...civic, seats: assignSeats(world) })}>Hold New Selection</button>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Proposals and bylaws</h2>
        <div className="row">
          <input value={proposal} onChange={(event) => setProposal(event.target.value)} placeholder="Custom proposal" />
          <button className="primary" onClick={() => {
            const title = proposal.trim()
            if (!title || title.length > 120) {
              setStatus('Enter a proposal up to 120 characters.')
              return
            }
            persist({ ...civic, proposals: [{ id: uid('prop'), title, status: 'open', votes: {} }, ...civic.proposals] })
            setProposal('')
          }}>Submit proposal</button>
        </div>
        {civic.proposals.map((item) => (
          <article className="card stack" key={item.id}>
            <strong>{item.title}</strong>
            <span className="muted">{item.status}</span>
            {Object.entries(item.votes).map(([voter, vote]) => (
              <span key={voter}>{vote.choice}: {vote.reason}</span>
            ))}
            <div className="row">
              <button className="ghost" onClick={() => persist(castVotes(civic, item.id))}>Collect resident votes</button>
              <button className="ghost" onClick={() => persist(castVotes(civic, item.id, 'Yes'))}>Vote Yes</button>
              <button className="ghost" onClick={() => persist(castVotes(civic, item.id, 'No'))}>Vote No</button>
              <button className="ghost" onClick={() => persist(castVotes(civic, item.id, 'Abstain'))}>Abstain</button>
              {item.status === 'open' && <button className="primary" onClick={() => persist(enactProposal(civic, item.id))}>Enact</button>}
              {item.status !== 'archived' && <button className="ghost" onClick={() => persist({ ...civic, proposals: civic.proposals.map((entry) => entry.id === item.id ? { ...entry, status: 'archived' } : entry) })}>Archive</button>}
            </div>
          </article>
        ))}
        <h3 style={{ margin: 0 }}>Laws & Charter</h3>
        {civic.proposals.filter((item) => item.status === 'enacted').map((item) => <div className="card" key={item.id}>{item.title}</div>)}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Virtual Civic Points</h2>
        <p className="muted">Fictional Energy/Civic Credits only. These are not real money.</p>
        {BUDGET_KEYS.map((key) => (
          <label className="field" key={key}>
            {key}: {civic.budget[key] ?? 0}
            <input type="range" min={0} max={100} value={civic.budget[key] ?? 0} onChange={(event) => persist({ ...civic, budget: { ...civic.budget, [key]: Number(event.target.value) } })} />
          </label>
        ))}
        <p>Total allocated: {BUDGET_KEYS.reduce((sum, key) => sum + (civic.budget[key] ?? 0), 0)} Virtual Civic Points</p>
        <p className="muted">Community Safety is a fictional Village Safety / Local Police budget line. It is not a real police department, and it does not fund weapons, arrests, surveillance, or emergency dispatch. For real emergencies, call 911 or contact your local law enforcement.</p>
        <label className="field">Optional progressive virtual civic contribution: {civic.civicRate}%
          <input type="range" min={0} max={30} value={civic.civicRate} onChange={(event) => persist({ ...civic, civicRate: Number(event.target.value) })} />
        </label>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Governance spectrum</h2>
        <p className="muted">Educational comparison of fictional civic systems. This is not a ranking of real countries or leaders.</p>
        {GOVERNANCE_SYSTEMS.map((item) => (
          <article className="card stack" key={item.name}>
            <strong>{item.name}</strong>
            <span>Checks: {item.checks}</span>
            <span>Transparency: {item.transparency}</span>
            <span>Press: {item.press}</span>
            <span>Participation: {item.participation}</span>
            <span>Accountability: {item.accountability}</span>
          </article>
        ))}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Allies network</h2>
        <p className="muted">Fictional neighbors only. Real countries stay Neutral in globe study. No official treaties are claimed.</p>
        {civic.allies.map((ally) => (
          <article className="card stack" key={ally.id}>
            <strong>{ally.name}</strong>
            <span>{ally.status} · strength {ally.strength}</span>
            <p style={{ margin: 0 }}>{ally.note}</p>
            <div className="row">
              {(['Ally', 'Partner', 'Neutral', 'Tense (Fictional Scenario)'] as AllyStatus[]).map((item) => (
                <button key={item} className={`chip ${ally.status === item ? 'active' : ''}`} onClick={() => persist({ ...civic, allies: civic.allies.map((entry) => entry.id === ally.id ? { ...entry, status: item } : entry) })}>{item}</button>
              ))}
            </div>
            {ally.id === 'ironport' && (
              <div className="row">
                <button className="ghost" onClick={() => { recordEvent('Civic', 'Diplomacy', 'Sent a peaceful greeting to the fictional Ironport Directorate.'); setStatus('Peaceful greeting sent. Ironport remains a fictional scenario.') }}>Send peaceful greeting</button>
                <button className="ghost" onClick={() => { recordEvent('Civic', 'Diplomacy', 'Offered mediation to the fictional Ironport Directorate.'); setStatus('Mediation offered. No violence is simulated.') }}>Offer mediation</button>
                <button className="ghost" onClick={() => { recordEvent('Civic', 'Diplomacy', 'Requested transparency from the fictional Ironport Directorate.'); setStatus('Transparency requested. This is civic learning, not a real negotiation.') }}>Request transparency</button>
              </div>
            )}
          </article>
        ))}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>History of Conflicts & Peacebuilding</h2>
        <div className="banner warn"><strong>{PEACE_BANNER}</strong></div>
        <label className="field">Fictional scenario
          <select value={scenario} onChange={(event) => setScenario(event.target.value)}>
            {PEACE_SCENARIOS.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="field">Peace tool
          <select value={tool} onChange={(event) => setTool(event.target.value)}>
            {PEACE_TOOLS.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <button className="primary" onClick={() => {
          const result = resolveScenario(scenario, tool)
          const next = [{ id: uid('peace'), at: Date.now(), scenario, tool, outcome: result.outcome }, ...peaceLogs].slice(0, 40)
          setPeaceLogs(next)
          saveWorldSave({ ...loadWorldSave(), peaceLogs: next })
          recordEvent('Civic', 'Peace', result.outcome)
          setStatus(result.outcome)
        }}>Run conflict-resolution step</button>
        {peaceLogs.map((item) => <div className="card" key={item.id}>{item.scenario} · {item.tool}: {item.outcome}</div>)}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Food, water, and other-world notes</h2>
        <p>Clean Water {world.stewardship.water}% · Community Food {world.stewardship.food}% · Harmony {world.stewardship.harmony}%</p>
        <p className="muted">Gauges are gentle and never punitive.</p>
        <p>Fictional other-world alliances: {Object.keys(world.alienAlliance).length ? Object.entries(world.alienAlliance).map(([id, level]) => `${world.alienWorlds.find((item) => item.id === id)?.name ?? id}: ${level}`).join(' · ') : 'None recorded yet.'}</p>
        <button className="ghost" onClick={() => { window.location.hash = '#/world' }}>Open AI World</button>
      </section>
      {status && <p className="muted">{status}</p>}
    </div>
  )
}
