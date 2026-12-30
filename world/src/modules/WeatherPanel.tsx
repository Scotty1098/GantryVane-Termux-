import { useEffect, useRef } from 'react'
import { autoSaveNote, recordEvent } from '../lib/aiLog'
import {
  WEATHER_BANNER,
  WEATHER_KINDS,
  advanceWeather,
  fixWeatherMaintenance,
  formatTemp,
  formatWind,
  placeWeather,
  schoolWeatherNote,
  setWeatherControls,
  townWeatherNote,
  triggerWeather,
  weatherAdvisory,
  type WeatherKind,
  type WeatherWorld,
} from '../lib/worldWeather'
import { SAFETY_EMERGENCY, type WorldSave } from '../lib/worldModel'
import { airSample, type OrbitWorld } from '../lib/worldOrbit'

export function WeatherPanel({ world, persist, setStatus }: { world: WorldSave; persist: (world: WorldSave) => void; setStatus: (note: string) => void }) {
  const weather = world as WorldSave & WeatherWorld
  const place = placeWeather(weather)
  const settlement = weather.settlements.find((item) => item.id === (place?.settlementId ?? weather.activeSettlementId))
  const worldRef = useRef(world)
  const persistRef = useRef(persist)
  useEffect(() => {
    worldRef.current = world
    persistRef.current = persist
  }, [world, persist])

  useEffect(() => {
    if (!weather.weatherAuto) return
    const timer = window.setInterval(() => {
      if (document.hidden) return
      persistRef.current(advanceWeather(worldRef.current as WorldSave & WeatherWorld))
    }, 12000)
    return () => window.clearInterval(timer)
  }, [weather.weatherAuto])

  const run = (result: { world?: WorldSave; error?: string; note?: string }, title: string) => {
    if (result.error || !result.world) {
      setStatus(result.error || 'Could not update the simulated weather.')
      return
    }
    persist(result.world)
    const note = result.note || title
    recordEvent('Village', title, note)
    autoSaveNote(title, note, 'Village & Jobs', 'world')
    setStatus(note)
  }

  return (
    <section className="panel stack" id="weather-panel">
      <h2 style={{ margin: 0 }}>Weather & Bad Weather</h2>
      <span className="alliance-banner">{WEATHER_BANNER}</span>
      <p className="muted">Family-safe simulated atmosphere only. No real forecasts, warnings, or emergency alerts. {SAFETY_EMERGENCY}</p>
      <p>Air & Atmosphere · Air Quality {airSample(weather as WorldSave & OrbitWorld, place?.settlementId).quality} · Surface Pressure {airSample(weather as WorldSave & OrbitWorld, place?.settlementId).pressure} · Ozone Protection {airSample(weather as WorldSave & OrbitWorld, place?.settlementId).ozone} · Visibility {airSample(weather as WorldSave & OrbitWorld, place?.settlementId).visibility}</p>
      <div className="row">
        <label className="field">Town, city, or country
          <select aria-label="Weather place" value={place?.settlementId ?? ''} onChange={(event) => persist(setWeatherControls(weather, { focus: event.target.value }))}>
            {weather.settlements.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <label className="row"><input type="checkbox" checked={weather.weatherAuto === true} onChange={(event) => persist(setWeatherControls(weather, { auto: event.target.checked }))} /> Auto Weather</label>
        <span>Unit Toggle (°F / °C)</span>
        <button className={`chip ${weather.weatherUnit !== 'C' ? 'active' : ''}`} onClick={() => persist(setWeatherControls(weather, { unit: 'F' }))}>°F</button>
        <button className={`chip ${weather.weatherUnit === 'C' ? 'active' : ''}`} onClick={() => persist(setWeatherControls(weather, { unit: 'C' }))}>°C</button>
      </div>
      <label className="field">Weather Intensity {weather.weatherIntensity ?? 40}
        <input aria-label="Weather Intensity" type="range" min={0} max={100} value={weather.weatherIntensity ?? 40} onChange={(event) => persist(setWeatherControls(weather, { intensity: Number(event.target.value) }))} />
      </label>
      <label className="field">Trigger Weather
        <select aria-label="Trigger Weather" value={place?.kind ?? 'Sunny & Clear'} onChange={(event) => place && run(triggerWeather(weather, place.settlementId, event.target.value as WeatherKind), 'Trigger Weather')}>
          {WEATHER_KINDS.map((kind) => <option key={kind} value={kind}>{kind}</option>)}
        </select>
      </label>
      {place && settlement && (
        <>
          <p><strong>{settlement.name}</strong> · {settlement.biome} · {weather.seasonId ?? 'Summer'} · {place.kind}</p>
          <p>Temperature {formatTemp(place.tempF, weather.weatherUnit)} · Wind {formatWind(place.windMph, weather.weatherUnit)} · Humidity {place.humidity}% · Visibility {place.visibility} · Solar Potential {place.solar}% · Rain/Snow {place.precip}</p>
          <p>Storm Resilience Score {place.resilience}. {townWeatherNote(place.kind)}</p>
          <p>{schoolWeatherNote(place.kind)}</p>
          <div className="row" aria-label="7-day simulated forecast">
            {place.forecast.map((day, index) => <span className="mood-pill" key={`${day.kind}-${index}`}>Day {index + 1}: {day.kind} · {formatTemp(day.tempF, weather.weatherUnit)}</span>)}
          </div>
          <article className="card stack">
            <strong>Simulated Weather Advisory</strong>
            <span>{weatherAdvisory(place.kind)}</span>
            <span className="muted">{WEATHER_BANNER}</span>
          </article>
          {place.maintenance && <p>Weather maintenance: {place.maintenance}. Town crews, Community Safety, or citizens can clear it.</p>}
          {place.maintenance && <button className="primary" onClick={() => run(fixWeatherMaintenance(weather, place.settlementId), 'Weather maintenance')}>Town Crews Fix Maintenance</button>}
          {!place.maintenance && <p className="muted">No weather maintenance is waiting.</p>}
          <p>Flights on weather hold: {(weather.flights ?? []).filter((flight) => flight.status === 'Weather Hold' || flight.status === 'Delayed').length}. VaneOrbit: {weather.spaceportWeatherHold ? 'Scrubbed / Weather Hold' : 'Go'} · Go / No-Go Weather Check.</p>
          <p className="muted">Solar potential now {weather.weatherSolar ?? place.solar}%. Reduced motion and Animation Pause keep clouds as a still badge with a soft glow and no flashing.</p>
        </>
      )}
    </section>
  )
}
