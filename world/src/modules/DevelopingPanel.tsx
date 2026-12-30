import { useState } from 'react'
import { autoSaveNote, recordEvent } from '../lib/aiLog'
import { openTrainingJobs } from '../lib/careers'
import { schoolsFor, upgradeSchoolhouse } from '../lib/schools'
import {
  FICTIONAL_COUNTRY_BADGE,
  INCOME_TIERS,
  METER_KEYS,
  METER_LABELS,
  SIM_CREDIT_NOTE,
  UPGRADE_ACTIONS,
  applyCountryUpgrade,
  createFictionalCountry,
  renameFictionalCountry,
  type IncomeTier,
  type UpgradeId,
} from '../lib/fictionalCountries'
import type { WorldSave } from '../lib/worldModel'
import { AllianceSummary } from './AlliancePanel'

type Props = {
  world: WorldSave
  persist: (world: WorldSave) => void
  setStatus: (status: string) => void
  countryId?: string
  visitSettlement?: (id: string) => void
}

export function DevelopingPanel({ world, persist, setStatus, countryId, visitSettlement }: Props) {
  const countries = world.fictionalCountries ?? []
  const [selectedId, setSelectedId] = useState(countryId ?? countries[0]?.id ?? '')
  const [rename, setRename] = useState('')
  const [name, setName] = useState('')
  const [townName, setTownName] = useState('')
  const [villageName, setVillageName] = useState('')
  const [tier, setTier] = useState<IncomeTier>('Developing')
  const country = countries.find((item) => item.id === (countryId || selectedId)) ?? countries[0]

  const finish = (result: { world?: WorldSave; error?: string; note?: string }) => {
    if (result.error || !result.world) {
      setStatus(result.error || 'Could not update that fictional country.')
      return
    }
    persist(result.world)
    const text = result.note || 'Updated a fictional developing country.'
    recordEvent('Village', 'Developing', text)
    autoSaveNote('Fictional developing country', text, 'Village & Jobs', 'world')
    setStatus(text)
  }

  return (
    <section className="panel stack">
      <h2 style={{ margin: 0 }}>Fictional Developing Countries</h2>
      <span className="mood-pill">{FICTIONAL_COUNTRY_BADGE}</span>
      <p className="muted">{SIM_CREDIT_NOTE} These places are original simulations. They are not real countries, charities, or aid programs.</p>
      {!countryId && (
        <div className="row">
          {countries.map((item) => <button key={item.id} className={`chip ${country?.id === item.id ? 'active' : ''}`} onClick={() => setSelectedId(item.id)}>{item.name}</button>)}
        </div>
      )}
      {country && (
        <article className="card stack">
          <strong>{country.name}</strong>
          <span className="mood-pill">{FICTIONAL_COUNTRY_BADGE}</span>
          <span>{country.regionNote}</span>
          <span>Income tier: {country.incomeTier}. Development Index {country.developmentIndex}.</span>
          <AllianceSummary world={world} placeId={country.id} placeName={country.name} />
          <span className="muted">Fictional schools: {country.settlementIds.flatMap((id) => schoolsFor(world, id).map((school) => `${school.name} · stage ${school.stage}`)).join(' · ') || 'Schoolhouses appear with the settlement.'}</span>
          {METER_KEYS.map((key) => (
            <label key={key} className="stack">
              <span>{METER_LABELS[key]} · {country.meters[key]}%</span>
              <span className="meter" aria-hidden="true"><span style={{ width: `${country.meters[key]}%` }} /></span>
            </label>
          ))}
          <div className="row">
            {country.settlementIds.map((id) => {
              const town = world.settlements.find((item) => item.id === id)
              return town ? <button key={id} className="chip" onClick={() => visitSettlement?.(id)}>{town.name}</button> : null
            })}
          </div>
          <div className="row">
            {UPGRADE_ACTIONS.map((action) => (
              <button key={action.id} className="ghost" onClick={() => {
                const upgraded = applyCountryUpgrade(world, country.id, action.id as UpgradeId, world.activeSettlementId)
                if (action.id === 'school' && upgraded.world) {
                  const townId = country.settlementIds.includes(world.activeSettlementId) ? world.activeSettlementId : country.settlementIds[0]
                  finish({ ...upgraded, world: upgradeSchoolhouse(upgraded.world, townId) })
                  return
                }
                if (action.id === 'training' && upgraded.world) {
                  const townId = country.settlementIds.includes(world.activeSettlementId) ? world.activeSettlementId : country.settlementIds[0]
                  finish({ ...upgraded, world: openTrainingJobs(upgraded.world, townId) })
                  return
                }
                finish(upgraded)
              }}>{action.label}</button>
            ))}
          </div>
          <div className="row">
            <input value={rename} onChange={(event) => setRename(event.target.value)} placeholder="Edit fictional country name" aria-label="Edit fictional country name" />
            <button className="ghost" onClick={() => finish(renameFictionalCountry(world, country.id, rename || country.name))}>Save country name</button>
          </div>
        </article>
      )}
      <h3 style={{ margin: 0 }}>+ Create Fictional Country</h3>
      <div className="row">
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Fictional country name" aria-label="New fictional country name" />
        <input value={townName} onChange={(event) => setTownName(event.target.value)} placeholder="Town name" aria-label="New fictional town name" />
        <input value={villageName} onChange={(event) => setVillageName(event.target.value)} placeholder="Village name" aria-label="New fictional village name" />
        <select aria-label="Starting income tier" value={tier} onChange={(event) => setTier(event.target.value as IncomeTier)}>{INCOME_TIERS.map((item) => <option key={item}>{item}</option>)}</select>
        <button className="primary" onClick={() => finish(createFictionalCountry(world, { name, incomeTier: tier, townName, villageName }))}>+ Create Fictional Country</button>
      </div>
    </section>
  )
}
