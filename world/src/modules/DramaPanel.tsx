import { useState } from 'react'
import { autoSaveNote, recordEvent } from '../lib/aiLog'
import {
  ALIGNMENT_TRAITS,
  DRAMA_BANNER,
  DRAMA_MODES,
  MEDIATION_ACTIONS,
  STORY_RIVALS,
  alignmentFor,
  alignmentLabel,
  mediateDrama,
  offerDilemma,
  redeemAlignment,
  resolveDilemma,
  setDramaMode,
  updateAlignment,
  type AlignmentKind,
  type AlignmentTrait,
  type DramaMode,
  type MediationAction,
} from '../lib/drama'
import { SAFETY_EMERGENCY, type WorldSave } from '../lib/worldModel'

type Props = {
  world: WorldSave
  persist: (world: WorldSave) => void
  setStatus: (status: string) => void
  compact?: boolean
}

export function AlignmentMeter({ score }: { score: number }) {
  const width = `${((score + 100) / 200) * 100}%`
  return (
    <div className="alignment-meter" aria-label={`Alignment ${score} ${alignmentLabel(score)}`}>
      <span className="alignment-meter-fill" style={{ width }} />
      <span className="alignment-meter-label">{score} · {alignmentLabel(score)}</span>
    </div>
  )
}

export function AlignmentEditor({ world, persist, setStatus, kind, id, name }: { world: WorldSave; persist: (world: WorldSave) => void; setStatus: (status: string) => void; kind: AlignmentKind; id: string; name: string }) {
  const record = alignmentFor(world, kind, id)
  if (!record) return null
  return (
    <div className="stack">
      <strong>Alignment · {name}</strong>
      <AlignmentMeter score={record.score} />
      <div className="row">
        {ALIGNMENT_TRAITS.map((trait) => (
          <label className="row" key={`${kind}-${id}-${trait}`}>
            <input type="checkbox" checked={record.traits.includes(trait)} onChange={(event) => {
              const traits = event.target.checked ? [...record.traits, trait] : record.traits.filter((item) => item !== trait)
              const result = updateAlignment(world, kind, id, { traits: traits as AlignmentTrait[] })
              if (result.world) persist(result.world)
              else if (result.error) setStatus(result.error)
            }} />
            {trait}
          </label>
        ))}
      </div>
      <label className="field">Story rival
        <select value={record.rivalId || 'None'} onChange={(event) => {
          const result = updateAlignment(world, kind, id, { rivalId: event.target.value })
          if (result.world) persist(result.world)
          else if (result.error) setStatus(result.error)
        }}>
          {STORY_RIVALS.map((rival) => <option key={rival}>{rival}</option>)}
        </select>
      </label>
      {record.score < 100 && (
        <button className="ghost" onClick={() => {
          const result = redeemAlignment(world, kind, id, name)
          if (result.error || !result.world) {
            setStatus(result.error || 'Could not start that fictional redemption arc.')
            return
          }
          persist(result.world)
          const note = result.note || 'Redemption arc logged.'
          recordEvent('Village', 'Drama', note)
          autoSaveNote('Redemption arc', `${note} ${SAFETY_EMERGENCY}`, 'Village & Jobs', 'world')
          setStatus(note)
        }}>Begin Redemption Arc</button>
      )}
    </div>
  )
}

export function DramaPanel({ world, persist, setStatus, compact }: Props) {
  const [mode, setMode] = useState<DramaMode>(world.dramaMode === 'Good & Rival Drama' ? 'Good & Rival Drama' : 'Peaceful Only')
  const open = (world.dilemmas ?? []).filter((item) => item.status === 'open')
  const council = (world.civicCouncils ?? []).find((item) => item.id === world.activeSettlementId)
  const finish = (result: { world?: WorldSave; error?: string; note?: string }, title: string) => {
    if (result.error || !result.world) {
      setStatus(result.error || 'Could not update that fictional drama choice.')
      return
    }
    persist(result.world)
    const note = result.note || title
    recordEvent('Village', 'Drama', note)
    autoSaveNote(title, `${DRAMA_BANNER} ${note} ${SAFETY_EMERGENCY}`, 'Village & Jobs', 'world')
    setStatus(note)
  }
  return (
    <section className="panel stack" id="drama-panel">
      <h2 style={{ margin: 0 }}>Good & Rival Drama</h2>
      <span className="alliance-banner">{DRAMA_BANNER}</span>
      <p className="muted">Storytelling and simulation morality only. Rival choices are selfish, mischievous, or greedy town-sim drama. {SAFETY_EMERGENCY}</p>
      <label className="field">World Drama
        <select value={world.dramaMode ?? mode} onChange={(event) => {
          const next = event.target.value as DramaMode
          setMode(next)
          const ready = setDramaMode(world, next)
          persist(ready)
          const note = `World Drama set to ${next}.`
          recordEvent('Village', 'Drama', note)
          autoSaveNote('World Drama', note, 'Village & Jobs', 'world')
          setStatus(note)
        }}>
          {DRAMA_MODES.map((item) => <option key={item}>{item}</option>)}
        </select>
      </label>
      {council && <AlignmentEditor world={world} persist={persist} setStatus={setStatus} kind="council" id={council.id} name={council.placeName} />}
      {(world.dramaMode === 'Good & Rival Drama' ? open : open.slice(0, 1)).map((dilemma) => (
        <article className="card stack" key={dilemma.id}>
          <strong>Moral Dilemma · {dilemma.title}</strong>
          <p style={{ margin: 0 }}>{dilemma.prompt}</p>
          <p className="muted">{dilemma.placeName} · {dilemma.scope}</p>
          <div className="row">
            <button className="primary" onClick={() => finish(resolveDilemma(world, dilemma.id, 'good'), dilemma.goodLabel)}>{dilemma.goodLabel}</button>
            {world.dramaMode === 'Good & Rival Drama' && (
              <button className="ghost" onClick={() => finish(resolveDilemma(world, dilemma.id, 'selfish'), dilemma.selfishLabel)}>{dilemma.selfishLabel}</button>
            )}
          </div>
        </article>
      ))}
      {world.dramaMode !== 'Good & Rival Drama' && <p className="muted">Peaceful Only keeps rival choices paused. Helpful dilemma choices stay available.</p>}
      <div className="row">
        <button className="ghost" onClick={() => finish(offerDilemma(world), 'Offer moral dilemma')}>Offer another dilemma</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/village-gov?section=crisis' }}>Open Crisis & Conflict Sim</button>
      </div>
      {(world.dramaFlags ?? []).slice(0, 4).map((flag) => <div className="card" key={flag.id}>{flag.kind === 'litter' ? 'Litter flag' : 'Maintenance flag'}: {flag.text}</div>)}
      {(world.allianceTensions ?? []).slice(0, 3).map((item) => <div className="card" key={item.id}>{item.level}: {item.text}</div>)}
      <h3 style={{ margin: 0 }}>Community Safety mediation</h3>
      <p className="muted">Peaceful fictional mediation only. No weapons, arrests, or 911 dispatch. {SAFETY_EMERGENCY}</p>
      <div className="row">
        {MEDIATION_ACTIONS.map((action) => (
          <button key={action} className="ghost" onClick={() => finish(mediateDrama(world, action as MediationAction), action)}>{action}</button>
        ))}
      </div>
      {!compact && (world.redemptions ?? []).slice(0, 4).map((item) => <div className="card" key={item.id}>Redemption step {item.step}: {item.note}</div>)}
      {!compact && (world.dramaLog ?? []).slice(0, 4).map((item) => <div className="card" key={`${item.at}-${item.text}`}>{item.text}</div>)}
    </section>
  )
}
