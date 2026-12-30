import { chargeWithTax } from './worldTax'
import type { MortgageWorld } from './worldMortgage'
import type { Flight } from './air'
import type { Settlement } from './settlements'
import type { SeasonId } from './seasons'

export const WEATHER_BANNER = 'Simulated AI World Weather — Not Real Forecasts, NWS Warnings, or Emergency Alerts'

export const WEATHER_KINDS = [
  'Sunny & Clear',
  'Partly Cloudy',
  'Gentle Breeze',
  'Light Rain / Drizzle',
  'Clearing Rainbow',
  'Clear Starlight Night',
  'Heavy Rainstorm & Thunder',
  'Dense Fog',
  'High Wind Gusts',
  'Winter Blizzard / Snowstorm',
  'Desert Dust Storm / Haboob',
  'Heat Wave',
  'Coastal Squall',
  'Spring Frost / Light Hail',
] as const
export type WeatherKind = (typeof WEATHER_KINDS)[number]

export const SEVERE_WEATHER: WeatherKind[] = [
  'Heavy Rainstorm & Thunder',
  'Dense Fog',
  'High Wind Gusts',
  'Winter Blizzard / Snowstorm',
  'Desert Dust Storm / Haboob',
  'Heat Wave',
  'Coastal Squall',
  'Spring Frost / Light Hail',
]

export type WeatherDay = { kind: WeatherKind; tempF: number }
export type PlaceWeather = {
  settlementId: string
  kind: WeatherKind
  tempF: number
  windMph: number
  humidity: number
  visibility: number
  solar: number
  precip: number
  forecast: WeatherDay[]
  resilience: number
  maintenance: string
  hold: boolean
}

export type WeatherWorld = MortgageWorld & {
  seasonId?: SeasonId
  flights?: Flight[]
  airports?: { settlementId: string; code: string }[]
  economyOverview?: { cleanEnergy?: number }
  weatherReady?: boolean
  weatherUnit?: 'F' | 'C'
  weatherAuto?: boolean
  weatherIntensity?: number
  weatherFocus?: string
  weatherPlaces?: PlaceWeather[]
  spaceportWeatherHold?: boolean
  weatherSolar?: number
  weatherNote?: string
}

const MAINTENANCE: Partial<Record<WeatherKind, string>> = {
  'Heavy Rainstorm & Thunder': 'Puddle drain',
  'High Wind Gusts': 'Cleared branch',
  'Winter Blizzard / Snowstorm': 'Road salt and clear',
  'Desert Dust Storm / Haboob': 'Fence latch',
  'Coastal Squall': 'Dock line check',
  'Spring Frost / Light Hail': 'Garden cover',
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

export function isSevere(kind: WeatherKind): boolean {
  return SEVERE_WEATHER.includes(kind)
}

function desertPlace(settlement: Settlement): boolean {
  return settlement.biome === 'High-Desert Solar' || settlement.biome === 'Desert Oasis' || settlement.id === 'quarryfen' || settlement.country === 'Sunder Steppe'
}

function coastalPlace(settlement: Settlement): boolean {
  return settlement.biome === 'Coastal' || settlement.id === 'spindlebay' || settlement.country === 'Tamarind Republic'
}

function seasonBase(season: SeasonId | undefined): number {
  if (season === 'Winter') return 34
  if (season === 'Spring') return 58
  if (season === 'Autumn') return 54
  return 76
}

export function weatherMetrics(settlement: Settlement, kind: WeatherKind, season: SeasonId | undefined, intensity: number): Omit<PlaceWeather, 'settlementId' | 'forecast' | 'resilience' | 'maintenance' | 'hold'> {
  const heat = desertPlace(settlement) ? 10 : settlement.biome === 'Mountain' ? -8 : coastalPlace(settlement) ? -2 : 0
  const swing = Math.round((intensity - 50) / 12)
  let tempF = seasonBase(season) + heat
  let windMph = 6
  let humidity = 48
  let visibility = 10
  let solar = 78
  let precip = 0
  if (kind === 'Sunny & Clear') { tempF += 4; solar = 96; humidity = 36 }
  if (kind === 'Partly Cloudy') { solar = 72; humidity = 50 }
  if (kind === 'Gentle Breeze') { windMph = 12; solar = 80 }
  if (kind === 'Light Rain / Drizzle') { tempF -= 4; humidity = 78; visibility = 7; solar = 42; precip = 0.2; windMph = 9 }
  if (kind === 'Clearing Rainbow') { tempF -= 1; humidity = 64; solar = 70; visibility = 9 }
  if (kind === 'Clear Starlight Night') { tempF -= 8; humidity = 32; solar = 8; visibility = 10 }
  if (kind === 'Heavy Rainstorm & Thunder') { tempF -= 6; humidity = 90; visibility = 3; solar = 18; precip = 1.4; windMph = 22 }
  if (kind === 'Dense Fog') { humidity = 94; visibility = 1; solar = 28; windMph = 4 }
  if (kind === 'High Wind Gusts') { windMph = 34; visibility = 8; solar = 60 }
  if (kind === 'Winter Blizzard / Snowstorm') { tempF = Math.min(tempF, 24); humidity = 82; visibility = 2; solar = 16; precip = 3.2; windMph = 28 }
  if (kind === 'Desert Dust Storm / Haboob') { tempF += 6; humidity = 18; visibility = 2; solar = 22; windMph = 30 }
  if (kind === 'Heat Wave') { tempF += 14; humidity = 28; solar = 88; windMph = 5 }
  if (kind === 'Coastal Squall') { tempF -= 3; humidity = 86; visibility = 4; solar = 24; precip = 1.1; windMph = 32 }
  if (kind === 'Spring Frost / Light Hail') { tempF = Math.min(tempF, 36); humidity = 70; visibility = 6; solar = 40; precip = 0.4; windMph = 14 }
  return { kind, tempF: Math.round(tempF + swing), windMph: Math.round(windMph + intensity / 20), humidity, visibility, solar, precip }
}

function pickKind(settlement: Settlement, season: SeasonId | undefined, day: number, intensity: number): WeatherKind {
  const roll = (settlement.id.length * 17 + day * 13 + (season ?? 'Summer').length * 7) % 10
  if (intensity >= 70) {
    if (season === 'Winter' && (settlement.biome === 'Mountain' || settlement.id === 'brambleford') && roll < 3) return 'Winter Blizzard / Snowstorm'
    if (desertPlace(settlement) && roll === 1) return 'Desert Dust Storm / Haboob'
    if (coastalPlace(settlement) && roll === 2) return 'Coastal Squall'
    if (settlement.id === 'brambleford' && season === 'Spring' && roll === 3) return 'Spring Frost / Light Hail'
    if (roll === 8) return 'Dense Fog'
    if (roll === 9) return 'High Wind Gusts'
    if (roll === 7 && season === 'Summer') return 'Heat Wave'
  }
  if (roll <= 3) return 'Sunny & Clear'
  if (roll === 4) return 'Partly Cloudy'
  if (roll === 5) return 'Gentle Breeze'
  if (roll === 6) return 'Light Rain / Drizzle'
  if (roll === 7) return 'Clearing Rainbow'
  if (roll === 8) return 'Clear Starlight Night'
  return 'Partly Cloudy'
}

function forecastFor(settlement: Settlement, season: SeasonId | undefined, intensity: number, startKind?: WeatherKind): WeatherDay[] {
  return Array.from({ length: 7 }, (_, day) => {
    const kind = day === 0 && startKind ? startKind : pickKind(settlement, season, day + 1, intensity)
    return { kind, tempF: weatherMetrics(settlement, kind, season, intensity).tempF }
  })
}

function resilienceFor(settlement: Settlement): number {
  const roads = settlement.roads?.length ?? 0
  const bridges = settlement.bridges?.length ?? 0
  const solar = settlement.tiles.flat().filter((tile) => tile === 'solar').length
  return Math.max(20, Math.min(100, 42 + roads * 2 + bridges * 4 + solar * 3))
}

export function placeWeather(world: WeatherWorld, settlementId = world.weatherFocus || world.activeSettlementId): PlaceWeather | undefined {
  return (world.weatherPlaces ?? []).find((item) => item.settlementId === settlementId) ?? world.weatherPlaces?.[0]
}

export function formatTemp(tempF: number, unit: 'F' | 'C' | undefined): string {
  if (unit === 'C') return `${Math.round((tempF - 32) * 5 / 9)}°C`
  return `${Math.round(tempF)}°F`
}

export function formatWind(mph: number, unit: 'F' | 'C' | undefined): string {
  if (unit === 'C') return `${Math.round(mph * 1.609)} km/h`
  return `${Math.round(mph)} mph`
}

export function weatherAdvisory(kind: WeatherKind): string {
  if (kind === 'Heavy Rainstorm & Thunder') return 'Stay indoors during thunder, keep backup lights ready, and avoid flooded crossings. Check on neighbors and pets.'
  if (kind === 'Winter Blizzard / Snowstorm') return 'Keep backup lights and power ready, clear a safe path, and check on neighbors and pets.'
  if (kind === 'Desert Dust Storm / Haboob') return 'Stay indoors while dust passes, keep windows closed, and check on neighbors and pets.'
  if (kind === 'Heat Wave') return 'Use shade and water, check on neighbors and pets, and keep a cool indoor spot ready.'
  if (kind === 'Dense Fog' || kind === 'Coastal Squall' || kind === 'High Wind Gusts') return 'Use caution on bridges and crossings, keep backup lights ready, and check on neighbors and pets.'
  if (kind === 'Sunny & Clear') return 'Parks and solar arrays are in a bright sample window. Keep water nearby for outdoor visits.'
  return 'A calm simulated weather note: check on neighbors and pets, and keep backup lights ready.'
}

function applyEffects<T extends WeatherWorld>(world: T): T {
  const places = world.weatherPlaces ?? []
  const airports = world.airports ?? []
  const flights = (world.flights ?? []).map((flight) => {
    const from = airports.find((item) => item.code === flight.from)
    const to = airports.find((item) => item.code === flight.to)
    const held = [from?.settlementId, to?.settlementId].some((id) => places.find((item) => item.settlementId === id)?.hold)
    if (held && (flight.status === 'On Time' || flight.status === 'Boarding' || flight.status === 'Delayed' || flight.status === 'Weather Hold')) {
      return { ...flight, status: flight.status === 'Boarding' ? 'Delayed' as const : 'Weather Hold' as const }
    }
    if (!held && (flight.status === 'Weather Hold' || flight.status === 'Delayed')) return { ...flight, status: 'On Time' as const }
    return flight
  })
  const scrubKinds: WeatherKind[] = ['Dense Fog', 'Winter Blizzard / Snowstorm', 'Desert Dust Storm / Haboob', 'Coastal Squall', 'Heavy Rainstorm & Thunder']
  const active = placeWeather({ ...world, weatherPlaces: places })
  const portKinds = places.filter((item) => item.settlementId === 'vaneorbit' || item.settlementId === 'spindlebay').map((item) => item.kind)
  const spaceportWeatherHold = Boolean(portKinds.some((kind) => scrubKinds.includes(kind)) || (active && scrubKinds.includes(active.kind)))
  const weatherSolar = active?.solar ?? 78
  const overview = world.economyOverview
  return {
    ...world,
    flights,
    spaceportWeatherHold,
    weatherSolar,
    economyOverview: overview ? { ...overview, cleanEnergy: Math.max(0, Math.min(100, Math.round((overview.cleanEnergy ?? 40) * 0.7 + weatherSolar * 0.3))) } : overview,
  }
}

export function ensureWeather<T extends WeatherWorld>(world: T): T {
  const intensity = typeof world.weatherIntensity === 'number' ? Math.max(0, Math.min(100, world.weatherIntensity)) : 40
  const season = world.seasonId
  const existing = new Map((world.weatherPlaces ?? []).filter((item) => item && typeof item.settlementId === 'string').map((item) => [item.settlementId, item]))
  const weatherPlaces = world.settlements.map((settlement) => {
    const saved = existing.get(settlement.id)
    const kind = saved && WEATHER_KINDS.includes(saved.kind) ? saved.kind : pickKind(settlement, season, 0, intensity)
    const metrics = weatherMetrics(settlement, kind, season, intensity)
    const forecast = Array.isArray(saved?.forecast) && saved.forecast.length === 7 && saved.forecast.every((day) => WEATHER_KINDS.includes(day.kind))
      ? saved.forecast.slice(0, 7)
      : forecastFor(settlement, season, intensity, kind)
    return {
      settlementId: settlement.id,
      ...metrics,
      forecast,
      resilience: typeof saved?.resilience === 'number' ? saved.resilience : resilienceFor(settlement),
      maintenance: typeof saved?.maintenance === 'string' ? saved.maintenance.slice(0, 40) : (MAINTENANCE[kind] ?? ''),
      hold: isSevere(kind) && kind !== 'Heat Wave',
    }
  })
  const focus = weatherPlaces.some((item) => item.settlementId === world.weatherFocus) ? world.weatherFocus! : (world.activeSettlementId || weatherPlaces[0]?.settlementId || 'brightvane')
  return applyEffects({
    ...world,
    weatherReady: true,
    weatherUnit: world.weatherUnit === 'C' ? 'C' : 'F',
    weatherAuto: world.weatherAuto === true,
    weatherIntensity: intensity,
    weatherFocus: focus,
    weatherPlaces,
    weatherNote: typeof world.weatherNote === 'string' ? world.weatherNote.slice(0, 240) : '',
  })
}

export function worldWeatherProblem(world: {
  weatherReady?: unknown
  weatherUnit?: unknown
  weatherAuto?: unknown
  weatherIntensity?: unknown
  weatherFocus?: unknown
  weatherPlaces?: unknown
  spaceportWeatherHold?: unknown
  weatherSolar?: unknown
  weatherNote?: unknown
}): string {
  if (world.weatherReady !== undefined && typeof world.weatherReady !== 'boolean') return 'Weather migration flag is not valid.'
  if (world.weatherUnit !== undefined && world.weatherUnit !== 'F' && world.weatherUnit !== 'C') return 'Weather unit is not valid.'
  if (world.weatherAuto !== undefined && typeof world.weatherAuto !== 'boolean') return 'Auto weather toggle is not valid.'
  if (world.weatherIntensity !== undefined && (typeof world.weatherIntensity !== 'number' || world.weatherIntensity < 0 || world.weatherIntensity > 100)) return 'Weather intensity is not valid.'
  if (world.weatherFocus !== undefined && (typeof world.weatherFocus !== 'string' || world.weatherFocus.length > 80)) return 'Weather focus is not valid.'
  if (world.spaceportWeatherHold !== undefined && typeof world.spaceportWeatherHold !== 'boolean') return 'Spaceport weather hold is not valid.'
  if (world.weatherSolar !== undefined && (typeof world.weatherSolar !== 'number' || world.weatherSolar < 0 || world.weatherSolar > 100)) return 'Weather solar potential is not valid.'
  if (world.weatherNote !== undefined && (typeof world.weatherNote !== 'string' || world.weatherNote.length > 240)) return 'Weather note is not valid.'
  if (world.weatherPlaces === undefined) return ''
  if (!Array.isArray(world.weatherPlaces) || world.weatherPlaces.length > 48) return 'Weather place list is not valid.'
  for (const item of world.weatherPlaces) {
    if (!item || typeof item !== 'object') return 'A weather place is not valid.'
    const place = item as PlaceWeather
    if (typeof place.settlementId !== 'string' || !place.settlementId) return 'A weather settlement is not valid.'
    if (!WEATHER_KINDS.includes(place.kind)) return 'A weather kind is not valid.'
    if (!Array.isArray(place.forecast) || place.forecast.length > 7) return 'A weather forecast is not valid.'
    for (const day of place.forecast) {
      if (!day || !WEATHER_KINDS.includes(day.kind) || typeof day.tempF !== 'number') return 'A weather forecast day is not valid.'
    }
  }
  return ''
}

export function setWeatherControls<T extends WeatherWorld>(world: T, patch: { unit?: 'F' | 'C'; auto?: boolean; intensity?: number; focus?: string }): T {
  return ensureWeather({
    ...world,
    weatherUnit: patch.unit ?? world.weatherUnit,
    weatherAuto: patch.auto ?? world.weatherAuto,
    weatherIntensity: patch.intensity ?? world.weatherIntensity,
    weatherFocus: patch.focus ?? world.weatherFocus,
  })
}

export function triggerWeather<T extends WeatherWorld>(world: T, settlementId: string, kind: WeatherKind): { world?: T; error?: string; note?: string } {
  if (!WEATHER_KINDS.includes(kind)) return { error: 'Choose a simulated weather kind.' }
  const settlement = world.settlements.find((item) => item.id === settlementId)
  if (!settlement) return { error: 'Choose a fictional town for the weather.' }
  const ready = ensureWeather(world)
  const intensity = ready.weatherIntensity ?? 40
  const metrics = weatherMetrics(settlement, kind, ready.seasonId, intensity)
  const places = (ready.weatherPlaces ?? []).map((item) => item.settlementId !== settlementId ? item : {
    ...item,
    ...metrics,
    forecast: forecastFor(settlement, ready.seasonId, intensity, kind),
    maintenance: MAINTENANCE[kind] ?? '',
    hold: isSevere(kind) && kind !== 'Heat Wave',
  })
  const note = `${settlement.name}: ${kind}. ${weatherAdvisory(kind)} ${WEATHER_BANNER}`
  return { world: applyEffects({ ...ready, weatherPlaces: places, weatherFocus: settlementId, weatherNote: note.slice(0, 240) }), note }
}

export function advanceWeather<T extends WeatherWorld>(world: T): T {
  const ready = ensureWeather(world)
  const intensity = ready.weatherIntensity ?? 40
  const places = (ready.weatherPlaces ?? []).map((place) => {
    const settlement = ready.settlements.find((item) => item.id === place.settlementId)
    if (!settlement) return place
    const nextForecast = [...place.forecast.slice(1), { kind: pickKind(settlement, ready.seasonId, (ready.weatherPlaces?.length ?? 1) + place.forecast.length, intensity), tempF: place.tempF }]
    const kind = nextForecast[0]?.kind ?? place.kind
    const metrics = weatherMetrics(settlement, kind, ready.seasonId, intensity)
    nextForecast[0] = { kind, tempF: metrics.tempF }
    return { ...place, ...metrics, forecast: nextForecast, maintenance: MAINTENANCE[kind] ?? '', hold: isSevere(kind) && kind !== 'Heat Wave' }
  })
  return applyEffects({ ...ready, weatherPlaces: places })
}

export function fixWeatherMaintenance<T extends WeatherWorld>(world: T, settlementId: string): { world?: T; error?: string; note?: string } {
  const place = (world.weatherPlaces ?? []).find((item) => item.settlementId === settlementId)
  if (!place?.maintenance) return { error: 'No fictional weather maintenance is waiting.' }
  const taxed = chargeWithTax(world, {
    kind: 'Land, Construction & Asset Purchase Fee',
    subtotal: 2,
    settlementId,
    label: `Town crew weather repair: ${place.maintenance}`,
    payer: 'regional',
  })
  if (taxed.error || !taxed.world) return { error: taxed.error || 'Could not record the fictional weather repair.' }
  const mortgage = (taxed.world.mortgages ?? []).find((item) => item.status === 'active' && item.careHeld >= taxed.total)
  const paid = mortgage
    ? {
      ...taxed.world,
      mortgages: (taxed.world.mortgages ?? []).map((item) => item.id === mortgage.id ? { ...item, careHeld: round1(item.careHeld - taxed.total) } : item),
      economy: { ...taxed.world.economy, regionalCredits: round1((taxed.world.economy.regionalCredits ?? 0) + taxed.total) },
    }
    : taxed.world
  const places = (paid.weatherPlaces ?? []).map((item) => item.settlementId === settlementId ? { ...item, maintenance: '', resilience: Math.min(100, item.resilience + 2) } : item)
  const paidFrom = mortgage ? 'Mortgage Home Care Reserve' : 'local treasury'
  const note = `Town crews cleared ${place.maintenance}. Paid from ${paidFrom}. ${taxed.note ?? ''} ${WEATHER_BANNER}`
  return { world: { ...paid, weatherPlaces: places, weatherNote: note.slice(0, 240) }, note }
}

export function schoolWeatherNote(kind: WeatherKind | undefined): string {
  if (kind === 'Winter Blizzard / Snowstorm') return 'Snow Day: fictional classes stay indoors.'
  if (kind && isSevere(kind)) return 'Indoor Recess: outdoor play pauses until the simulated weather eases.'
  return 'Outdoor recess is open in this calm simulated weather.'
}

export function townWeatherNote(kind: WeatherKind | undefined): string {
  if (!kind) return ''
  if (kind === 'Sunny & Clear') return 'Parks and dog parks are fully open. Solar output is high.'
  if (kind === 'Gentle Breeze') return 'Trail weather is pleasant, and sample wind power gets a small bump.'
  if (kind === 'Light Rain / Drizzle') return 'Gardens, orchards, and ponds get a refreshing sample shower.'
  if (kind === 'Clearing Rainbow') return 'A subtle rainbow arc sits over Brightvane and Highvane Peaks after rain.'
  if (kind === 'Clear Starlight Night') return 'Lookouts keep an extra-crisp stargazing deck.'
  if (kind === 'Heat Wave') return 'Shade and water advisory. Cooling demand is higher. Restaurants offer a cool drink special.'
  if (isSevere(kind)) return 'Outdoor dog playdates pause. Restaurants offer cozy soup or cocoa. Streets show caution beacons and a slower sample pace.'
  return 'Cloud shadows drift softly over grass, towns, and peaks.'
}
