import { findPii } from './pii'
import { loadJson, saveJson, uid } from './storage'
import { waypointProblem, type GpsWaypoint } from './gps'
import { BIOMES, TILES, biomeTiles, isBiome, isTile, type Biome, type TileId, WORLD_COLS, WORLD_ROWS } from './world'
import { COUNTRY_GUIDE, CONTINENTS, type Continent } from './countries'
import { SPACE_BODIES } from './space'
import { defaultStewardship, extraResidents, starterBonds, starterCitizenHouseholds, starterEverydayCitizens, starterHouseholds, type Bond, type Household, type Stewardship } from './community'
import { defaultEconomy, type EconomyState } from './economy'
import { defaultMood, type MoodState } from './mood'
import type { PeaceLog } from './peace'
import { alienWorldProblem, starterAlienWorlds, type AlienWorld, type AllianceLevel } from './otherWorlds'
import { assignStarterHomes, houseProblem, neighborhoodProblem, placeStarterHouses, starterNeighborhoods, syncHouses, type House, type Neighborhood } from './houses'
import { dogParkProblem, parkProblem, placeCivicLife, restaurantProblem, roadProblem, syncDogParks, syncParks, syncRestaurants, syncRoads, upgradeStarterRoads, type DogPark, type Park, type Restaurant, type RoadMeta } from './townLife'
import { RANGE_NAME, bridgeProblem, placeLandscape, rangeNameProblem, syncBridges, type Bridge } from './landscape'
import { HOME_SETTLEMENT_ID, MAX_SETTLEMENTS, ensureSettlements, routeProblem, settlementProblem, syncActiveSettlement, type RegionRoute, type Settlement } from './settlements'
import { MAX_AIRPORTS, MAX_FLIGHTS, airportProblem, ensureAir, flightProblem, tripProblem, type Airport, type CitizenTrip, type Flight, type Plane } from './air'
import { ensureGlobalSettlements, ensureInternationalAir, relocationProblem, stampProblem, type Relocation, type TravelStamp } from './globalSettlements'
import { deployedSatProblem, ensureSpaceport, idleLaunch, launchProblem, launchRecordProblem, spaceportNameProblem, spaceportPadProblem, SPACEPORT_ROLES, type DeployedSat, type LaunchRecord, type SpaceportLaunch, type SpaceportPad, type SpaceportRole } from './spaceport'
import { DEFAULT_FOUNDER_BIO, DEFAULT_FOUNDER_NAME, ensureFounder, founderTextProblem } from './founder'
import { ensureDevelopingCountries, fictionalCountryProblem, type FictionalCountry } from './fictionalCountries'
import { careerProblem, ensureCareers, type CareerOpening } from './careers'
import { ensureSchools, schoolProblem, type School } from './schools'
import { ensureNature, natureProblem, NATURE_SEASONS, type NaturePlot, type NatureSeason } from './nature'
import { ensureDesert, desertProblem, type DesertPlot } from './desert'
import { celebrationProblem, ensureSeasons, traditionProblem, SEASON_IDS, type Celebration, type CustomTradition, type SeasonId, type SeasonMemory } from './seasons'
import { citizenProfileProblem, ensureGlobalCitizens, penPalProblem, type PenPal } from './globalCitizens'
import { councilProblem, ensureCouncils, sisterTownProblem, type CivicCouncil, type SisterTown } from './civicCouncils'
import { allianceProblem, ensureAlliances, type CivicAlliance } from './alliances'
import { alignmentProblem, dilemmaProblem, ensureDrama, flagProblem, redemptionProblem, tensionProblem, DRAMA_MODES, type AlignmentRecord, type AllianceTension, type DramaFlag, type DramaLog, type DramaMode, type MoralDilemma, type RedemptionArc } from './drama'
import { ensureStates, stateProblem, type FictionalState } from './states'
import { churchProblem, ensureChurches, type ChurchDrive, type CommunityChurch } from './churches'
import { bylawProblem, currencyProblem, disputeProblem, ensureStrategy, parcelProblem, routeProblem as strategyRouteProblem, taxProblem, type Bylaw, type CivicDispute, type FictionalCurrency, type FrontierParcel, type LandTreaty, type StrategyMeters, type TaxBook, type TradeRoute } from './strategy'
import { crisisProblem, ensureCrisis, type CrisisCounters, type CrisisDebrief, type CrisisRole, type CrisisScenarioId, type CrisisSector, type CrisisStage, type CrisisTurn } from './crisis'
import { ensureWorldEconomy, worldEconomyProblem, type EconomyBusinessCard, type EconomyCondition, type EconomyGood, type EconomyGoodStat, type EconomyHouseholdLedger, type EconomyLedgerEntry, type EconomyOverview } from './worldEconomy'
import { ensureBanks, worldBankProblem, type BankAccount, type BankBranch, type BankLedgerEntry, type BankLoan } from './worldBank'
import { ensureTaxes, worldTaxProblem, type CitizenTaxRecord, type TaxReceipt, type TaxSplit, type UniversalTaxKey } from './worldTax'
import { ensureMortgages, worldMortgageProblem, type VirtualMortgage } from './worldMortgage'
import { ensureWeather, worldWeatherProblem, type PlaceWeather } from './worldWeather'
import { ensureOrbit, worldOrbitProblem, type StationCrew, type StationExperiment } from './worldOrbit'

export const DEFAULT_TOWN_NAME = 'Brightvane'
export const STARTER_PIN = { name: DEFAULT_TOWN_NAME, lat: 18.4, lon: -33.2 }

export type Resident = {
  id: string
  name: string
  role: string
  favorite: TileId
  greeting: string
  color: string
  activity?: string
  why?: string
  bio?: string
  food?: string
  hobby?: string
  language?: string
  tradition?: string
}

export type PetSpecies = 'Dog' | 'Cat' | 'Mini Robot Pup' | 'Rabbit' | 'Parrot' | 'Turtle'
export const PET_SPECIES: PetSpecies[] = ['Dog', 'Cat', 'Mini Robot Pup', 'Rabbit', 'Parrot', 'Turtle']

export type Pet = { id: string; name: string; species: PetSpecies }

export type TownPost = { id: string; author: string; text: string; reply: string; at: number }

export type CustomPin = { id: string; name: string; lat: number; lon: number; kind: string; note: string }

export type Probe = { id: string; name: string; zone: string; note: string }

export type JobId =
  | 'solar' | 'ev' | 'code' | 'library' | 'habitat' | 'water' | 'farm' | 'robotics' | 'research' | 'safety' | 'dining' | 'parks' | 'pets' | 'roads' | 'bridges' | 'trails' | 'pilot' | 'attendant' | 'ground' | 'mechanic' | 'explorer' | 'astronaut' | 'director' | 'launcheng' | 'padcrew' | 'recovery' | 'payload'

export type SafetyLog = { id: string; at: number; kind: string; text: string }

export const SAFETY_BANNER = 'FICTIONAL SIMULATION — Village Safety / Local Police. Not real police, and not affiliated with any real police department, government, or law-enforcement agency.'
export const SAFETY_EMERGENCY = 'For real emergencies, call 911 or contact your local law enforcement.'
export const SAFETY_ACTIONS = [
  { id: 'crosswalk', label: 'Crosswalk & EV-lane check', text: 'Peaceful check-in: the sample crosswalk and EV lane are clear for the fictional village walk.' },
  { id: 'park', label: 'Park & wildlife check-in', text: 'Peaceful check-in: the greenway and sample wildlife stay undisturbed. No real animals were monitored.' },
  { id: 'pet', label: 'Help find a fictional lost pet', text: 'A fictional lost pet was walked back to the sample park. This is a story check-in, not a real search.' },
  { id: 'weather', label: 'Weather & power preparedness check', text: 'Preparedness check: sample lamps and the microgrid note are ready for a gentle weather drill. No real outage was detected.' },
  { id: 'mediate', label: 'Mediate a minor fictional disagreement', text: 'Neighbor mediation: a minor fictional disagreement was calmed with a listening circle. No arrest or force was simulated.' },
] as const

export type JobAssignment = { job: JobId; locked: boolean; reason: string; landmark: string }

export type ProgressState = {
  xp: number
  care: number
  visitedCountries: string[]
  visitedContinents: Continent[]
  visitedBodies: string[]
  lastLandmarkAt: number
  lastExploreAt: number
  lastSpaceAt: number
  lastCareAt: number
}

export type WorldSave = {
  format: 'gantryvane-world'
  version: 1
  id: string
  name: string
  greeting: string
  biome: Biome
  cols: number
  rows: number
  tiles: TileId[][]
  residents: Resident[]
  pets: Pet[]
  posts: TownPost[]
  pins: CustomPin[]
  probes: Probe[]
  jobs: Record<string, JobAssignment>
  autoJobs: boolean
  progress: ProgressState
  gps: GpsWaypoint[]
  households: Household[]
  bonds: Bond[]
  stewardship: Stewardship
  lens: string
  reflections: { at: number; text: string }[]
  scifi: boolean
  scenarios: { id: string; at: number; title: string }[]
  economy: EconomyState
  wondersVisited: string[]
  fossils: string[]
  bookmarks: string[]
  peaceLogs: PeaceLog[]
  mood: MoodState
  alienWorlds: AlienWorld[]
  alienVisited: string[]
  alienAlliance: Record<string, AllianceLevel>
  alienExchanges: { at: number; worldId: string; text: string }[]
  architect: { hour: number; season: string; clouds: number; stars: number; weather: string }
  lore: { id: string; title: string; body: string }[]
  passagesStudied: string[]
  booksExplored: string[]
  astroStudied: string[]
  safetyStationReady: boolean
  showSafety: boolean
  safetyLog: SafetyLog[]
  citizensReady: boolean
  showCitizens: boolean
  neighborhoods: Neighborhood[]
  houses: House[]
  neighborhoodsReady: boolean
  showNeighborhoods: boolean
  townName: string
  townReady: boolean
  restaurants: Restaurant[]
  parks: Park[]
  dogParks: DogPark[]
  roads: RoadMeta[]
  civicLifeReady: boolean
  showTraffic: boolean
  showRoadNames: boolean
  pauseTraffic: boolean
  showPetWalk: boolean
  bridges: Bridge[]
  landscapeReady: boolean
  rangeName: string
  showContours: boolean
  showTrailMarkers: boolean
  showWildlifeSightings: boolean
  settlements: Settlement[]
  activeSettlementId: string
  regionRoutes: RegionRoute[]
  settlementsReady: boolean
  pauseRegionTravel: boolean
  airports: Airport[]
  fleet: Plane[]
  flights: Flight[]
  trips: CitizenTrip[]
  airReady: boolean
  pauseFlights: boolean
  showFlightPaths: boolean
  showRegionRoads: boolean
  showRegionRail: boolean
  globalReady: boolean
  travelStamps: TravelStamp[]
  relocations: Relocation[]
  worldMapFilter: string
  showInternationalFlights: boolean
  spaceportReady: boolean
  spaceportName: string
  hopperName: string
  heavyName: string
  deckName: string
  spaceportPads: SpaceportPad[]
  spaceportLaunch: SpaceportLaunch
  launchHistory: LaunchRecord[]
  deployedSats: DeployedSat[]
  spaceportCrew: Record<string, SpaceportRole>
  showOrbitalPad: boolean
  orbitalPadHost: string
  founderReady: boolean
  founderName: string
  founderBio: string
  founderHomeId: string
  founderLocationId: string
  founderCampusMood: number
  founderBriefing: string
  developingReady: boolean
  fictionalCountries: FictionalCountry[]
  jobsReady: boolean
  careerOpenings: CareerOpening[]
  showJobsHeatmap: boolean
  schoolsReady: boolean
  schools: School[]
  natureReady: boolean
  natureSeason: NatureSeason
  naturePlots: NaturePlot[]
  desertReady: boolean
  desertPlots: DesertPlot[]
  showDesertWildlife: boolean
  seasonsReady: boolean
  seasonId: SeasonId
  seasonAutoCycle: boolean
  seasonCyclePaused: boolean
  seasonSpeed: number
  seasonDay: number
  customTraditions: CustomTradition[]
  celebrations: Celebration[]
  communitySpirit: number
  seasonMemories: SeasonMemory[]
  globalCitizensReady: boolean
  penPals: PenPal[]
  councilsReady: boolean
  civicCouncils: CivicCouncil[]
  sisterTowns: SisterTown[]
  councilFocus: string
  alliancesReady: boolean
  civicAlliances: CivicAlliance[]
  showAllianceArcs: boolean
  allianceFlightPass: boolean
  dramaReady: boolean
  dramaMode: DramaMode
  alignments: AlignmentRecord[]
  dilemmas: MoralDilemma[]
  dramaFlags: DramaFlag[]
  allianceTensions: AllianceTension[]
  redemptions: RedemptionArc[]
  dramaLog: DramaLog[]
  statesReady: boolean
  fictionalStates: FictionalState[]
  showStateBorders: boolean
  stateFocus: string
  stateTransitPass: boolean
  churchesReady: boolean
  churches: CommunityChurch[]
  churchDrives: ChurchDrive[]
  churchFocus: string
  strategyReady: boolean
  frontierParcels: FrontierParcel[]
  landTreaties: LandTreaty[]
  civicDisputes: CivicDispute[]
  tradeRoutes: TradeRoute[]
  bylaws: Bylaw[]
  taxBooks: TaxBook[]
  currencies: FictionalCurrency[]
  strategyFocus: string
  strategyMeters: StrategyMeters
  crisisReady: boolean
  crisisMode: boolean
  crisisStage: CrisisStage
  crisisScenario: '' | CrisisScenarioId
  crisisRole: CrisisRole
  crisisCounters: CrisisCounters
  crisisTurns: CrisisTurn[]
  crisisSectors: CrisisSector[]
  crisisDebrief: CrisisDebrief | null
  worldEconomyReady: boolean
  economyScope: string
  economyTick: number
  economyCondition: EconomyCondition
  economyAutoSim: boolean
  economyPaused: boolean
  economyPriceHistory: Partial<Record<EconomyGood, number[]>>
  economyGoods: EconomyGoodStat[]
  economyLedger: EconomyLedgerEntry[]
  economyHouseholds: EconomyHouseholdLedger[]
  economyBusinesses: EconomyBusinessCard[]
  economyCoopRate: number
  economyCoopReserve: number
  economyCoopFunded: string
  economyHouseholdFocus: string
  economyBoosts: Partial<Record<EconomyGood, number>>
  economyEventNote: string
  economyOverview: EconomyOverview
  banksReady: boolean
  bankBranches: BankBranch[]
  bankAccounts: BankAccount[]
  bankLoans: BankLoan[]
  bankLedger: BankLedgerEntry[]
  bankPolicyRate: number
  bankReserveRequirement: number
  bankFocus: string
  bankAccountFocus: string
  taxesReady: boolean
  universalTaxRates: Record<string, Partial<Record<UniversalTaxKey, number>>>
  taxSplit: TaxSplit
  taxExemptPantry: boolean
  taxExemptAid: boolean
  taxReceipts: TaxReceipt[]
  citizenTaxes: CitizenTaxRecord[]
  mortgagesReady: boolean
  mortgages: VirtualMortgage[]
  mortgageFocus: string
  weatherReady: boolean
  weatherUnit: 'F' | 'C'
  weatherAuto: boolean
  weatherIntensity: number
  weatherFocus: string
  weatherPlaces: PlaceWeather[]
  spaceportWeatherHold: boolean
  weatherSolar: number
  weatherNote: string
  atmosphereReady: boolean
  atmosphereAltitudeKm: number
  stationName: string
  stationCallsign: string
  stationPhase: number
  stationSpotter: boolean
  stationCrew: StationCrew[]
  stationDocked: boolean
  stationCraft: string
  stationO2: number
  stationCO2: number
  stationWater: number
  stationPower: number
  stationGreens: number
  stationScience: number
  stationExperiments: StationExperiment[]
  stationNote: string
  stationModule: string
  updatedAt: number
}

export const JOBS: { id: JobId; title: string; tiles: TileId[]; landmark: string }[] = [
  { id: 'solar', title: 'Rooftop Solar & Battery Steward', tiles: ['solar'], landmark: 'Solar Array / Microgrid' },
  { id: 'ev', title: 'EV Charging & Bike Safety', tiles: ['ev'], landmark: 'EV & Bike Plaza' },
  { id: 'code', title: 'Code Lab Builder', tiles: ['workshop'], landmark: 'Modular Home / Code Lab' },
  { id: 'library', title: 'Library & Open-Knowledge Guide', tiles: ['library'], landmark: 'Library & Innovation Hub' },
  { id: 'habitat', title: 'Greenway Wildlife Caretaker', tiles: ['trees', 'foothill'], landmark: 'Greenway / Pet Park' },
  { id: 'water', title: 'Water Steward', tiles: ['water', 'pump', 'creek', 'falls'], landmark: 'Clean-Water Pond' },
  { id: 'farm', title: 'Urban Farm & Greenhouse Steward', tiles: ['greenhouse', 'garden', 'orchard'], landmark: 'Community Greenhouse' },
  { id: 'robotics', title: 'Robotics & Transit Engineer', tiles: ['hover', 'robot'], landmark: 'Hover / Transit Pad' },
  { id: 'research', title: 'Smart Systems Coordinator', tiles: ['beacon', 'pavilion', 'fossil'], landmark: 'Reflection Garden' },
  { id: 'safety', title: 'Community Safety Officer', tiles: ['station'], landmark: 'Village Safety Station' },
  { id: 'dining', title: 'Chef & Dining Steward', tiles: ['restaurant'], landmark: 'Restaurant' },
  { id: 'parks', title: 'Park Grounds Crew', tiles: ['park'], landmark: 'Civic Park' },
  { id: 'pets', title: 'Dog Park Attendant', tiles: ['dogpark'], landmark: 'Dog Park' },
  { id: 'roads', title: 'Road & Transit Crew', tiles: ['lane', 'street', 'avenue', 'highway', 'ramp', 'restplaza'], landmark: 'Town Street' },
  { id: 'bridges', title: 'Bridge Steward', tiles: ['footbridge', 'bridge', 'span', 'gorge'], landmark: 'Town Bridge' },
  { id: 'trails', title: 'Trail Guide', tiles: ['trail', 'overlook', 'kiosk', 'mountain'], landmark: 'Highvane Lookout' },
  { id: 'pilot', title: 'Pilot', tiles: ['runway', 'terminal'], landmark: 'Airport Terminal' },
  { id: 'attendant', title: 'Flight Attendant', tiles: ['terminal'], landmark: 'Airport Terminal' },
  { id: 'ground', title: 'Ground Crew', tiles: ['runway', 'hangar', 'seaplane'], landmark: 'Paved Runway' },
  { id: 'mechanic', title: 'Mechanic', tiles: ['hangar'], landmark: 'Solar Hangar' },
  { id: 'explorer', title: 'Village Explorer', tiles: [], landmark: 'Pedestrian Walkway' },
  { id: 'astronaut', title: 'Astronaut', tiles: ['mission', 'satdeck'], landmark: 'Mission Control Hall' },
  { id: 'director', title: 'Flight Director', tiles: ['mission'], landmark: 'Mission Control Hall' },
  { id: 'launcheng', title: 'Launch Engineer', tiles: ['highbay', 'tower'], landmark: 'High-Bay Assembly Hangar' },
  { id: 'padcrew', title: 'Pad Crew', tiles: ['launchpad', 'spacepad'], landmark: 'Launch Pad' },
  { id: 'recovery', title: 'Recovery Specialist', tiles: ['recovery', 'refurb'], landmark: 'Ocean Recovery Landing Pad' },
  { id: 'payload', title: 'Payload Technician', tiles: ['satdeck'], landmark: 'Satellite Integration Deck' },
]

export const STAGES = [
  { name: 'Village', xp: 0 },
  { name: 'Town', xp: 40 },
  { name: 'Campus', xp: 100 },
  { name: 'Eco-City', xp: 180 },
  { name: 'Orbital Hub', xp: 280 },
] as const

const SAVE_KEY = 'fl-ai-world'
const MAX_IMPORT = 1_500_000

export function starterResidents(): Resident[] {
  return [
    { id: 'spark', name: 'Spark', role: 'Solar Engineer', favorite: 'solar', greeting: 'The sample arrays are ready for a daylight check.', color: '#f0b429' },
    { id: 'nova', name: 'Nova', role: 'Systems Researcher', favorite: 'beacon', greeting: 'I can log a study note when you visit the beacon.', color: '#7aa2ff' },
    { id: 'atlas', name: 'Atlas', role: 'Robotics Builder', favorite: 'hover', greeting: 'The hover pad is a local drawing, not a live robot.', color: '#3dd6c6' },
    { id: 'sol', name: 'Sol', role: 'Park & Habitat Keeper', favorite: 'trees', greeting: 'The park tiles are habitat for the sample pets.', color: '#7ee0a3' },
    { id: 'echo', name: 'Echo', role: 'Language & Translation Guide', favorite: 'library', greeting: 'The library keeps local lessons and phrase notes.', color: '#d7a6ff' },
    ...extraResidents(),
    ...starterEverydayCitizens(),
  ]
}

export function starterPets(): Pet[] {
  return [
    { id: 'pet-dog', name: 'Maple', species: 'Dog' },
    { id: 'pet-cat', name: 'Nimbus', species: 'Cat' },
    { id: 'pet-pup', name: 'Bit', species: 'Mini Robot Pup' },
  ]
}

export function starterTiles(): TileId[][] {
  const tiles = biomeTiles('Blank Grid')
  const road: [number, number][] = [[6, 1], [6, 2], [6, 3], [6, 4], [5, 4], [4, 4], [4, 5], [4, 6], [4, 7], [5, 7], [6, 7], [7, 7], [8, 7], [8, 8], [8, 9], [8, 10], [7, 10], [6, 10], [6, 11], [6, 12], [6, 13]]
  for (const [row, col] of road) tiles[row][col] = 'road'
  const placed: [number, number, TileId][] = [
    [2, 2, 'trees'], [2, 3, 'trees'], [3, 2, 'trees'], [9, 2, 'trees'], [9, 3, 'trees'], [1, 8, 'trees'], [10, 4, 'trees'],
    [9, 12, 'water'], [9, 13, 'water'], [10, 12, 'water'], [10, 13, 'water'],
    [3, 6, 'workshop'], [3, 10, 'library'], [2, 8, 'solar'], [2, 9, 'solar'], [1, 10, 'solar'],
    [8, 5, 'ev'], [2, 13, 'beacon'], [5, 2, 'beacon'], [9, 8, 'hover'], [8, 12, 'robot'],
    [1, 5, 'trees'], [10, 6, 'trees'], [7, 13, 'workshop'],
    [4, 12, 'greenhouse'], [5, 12, 'garden'], [7, 12, 'orchard'], [8, 3, 'pump'],
    [3, 13, 'pavilion'], [10, 8, 'fossil'], [4, 2, 'workshop'], [7, 1, 'station'],
  ]
  for (const [row, col, tile] of placed) tiles[row][col] = tile
  return tiles
}

export function ecoCampusTiles(): TileId[][] {
  const tiles = placeStarterHouses(starterTiles())
  tiles[9][8] = 'library'
  tiles[8][8] = 'greenhouse'
  tiles[2][13] = 'pavilion'
  return tiles
}

export function placeTownLandmarks(tiles: TileId[][]): TileId[][] {
  const next = tiles.map((row) => [...row])
  const roads: [number, number][] = [[5, 5], [5, 6], [5, 8], [5, 9], [6, 5], [6, 6], [6, 8], [6, 9], [4, 7], [7, 6], [7, 8]]
  for (const [row, col] of roads) if (next[row]?.[col] === 'empty') next[row][col] = 'road'
  const landmarksToPlace: [number, number, TileId][] = [
    [5, 6, 'hall'], [4, 6, 'market'], [4, 8, 'clinic'], [5, 9, 'school'],
    [4, 5, 'beacon'], [7, 6, 'beacon'], [6, 9, 'ev'], [7, 8, 'hover'],
  ]
  for (const [row, col, tile] of landmarksToPlace) {
    if (next[row]?.[col] === 'empty' || next[row]?.[col] === 'road') next[row][col] = tile
  }
  if (!next.some((row) => row.includes('hall'))) {
    for (let row = 0; row < next.length; row += 1) {
      for (let col = 0; col < (next[row]?.length ?? 0); col += 1) {
        if (next[row][col] === 'empty') {
          next[row][col] = 'hall'
          return next
        }
      }
    }
  }
  return next
}

export function brightvaneTiles(): TileId[][] {
  return placeLandscape(placeCivicLife(upgradeStarterRoads(placeTownLandmarks(placeStarterHouses(starterTiles())))))
}

export function classicVillageTiles(): TileId[][] {
  const tiles = biomeTiles('Blank Grid')
  const placed: [number, number, TileId][] = [
    [3, 3, 'workshop'], [3, 8, 'library'], [5, 5, 'road'], [5, 6, 'road'], [5, 7, 'road'],
    [2, 2, 'trees'], [2, 3, 'trees'], [8, 10, 'water'], [8, 11, 'water'], [7, 4, 'solar'], [10, 2, 'station'],
  ]
  for (const [row, col, tile] of placed) tiles[row][col] = tile
  return tiles
}

export function defaultProgress(): ProgressState {
  return {
    xp: 0,
    care: 0,
    visitedCountries: [],
    visitedContinents: [],
    visitedBodies: [],
    lastLandmarkAt: 0,
    lastExploreAt: 0,
    lastSpaceAt: 0,
    lastCareAt: 0,
  }
}

export function createStarterVillage(): WorldSave {
  return ensureOrbit(ensureWeather(ensureMortgages(ensureTaxes(ensureBanks(ensureWorldEconomy(ensureCrisis(ensureStrategy(ensureChurches(ensureDrama(ensureStates(ensureAlliances(ensureCouncils(ensureGlobalCitizens(ensureSeasons(ensureDesert(ensureNature(ensureSchools(ensureCareers(ensureFounder(ensureSpaceport(ensureInternationalAir(ensureAirTravel(ensureDevelopingCountries(ensureGlobalSettlements(ensureSettlements({
    format: 'gantryvane-world',
    version: 1,
    id: uid('world'),
    name: DEFAULT_TOWN_NAME,
    greeting: 'Welcome to fictional Brightvane. Neighbors, pets, homes, and jobs are simulated.',
    biome: 'Blank Grid',
    cols: WORLD_COLS,
    rows: WORLD_ROWS,
    tiles: brightvaneTiles(),
    residents: starterResidents(),
    pets: starterPets(),
    posts: [],
    pins: [],
    probes: [],
    jobs: {},
    autoJobs: true,
    progress: { ...defaultProgress(), xp: 40 },
    gps: [{
      id: uid('gps'),
      at: Date.now(),
      name: DEFAULT_TOWN_NAME,
      domain: 'Village',
      country: '',
      continent: '',
      lat: STARTER_PIN.lat,
      lon: STARTER_PIN.lon,
      body: '',
      legKm: 0,
      note: 'Virtual home pin. Not a real address.',
    }],
    households: [...starterHouseholds(), ...starterCitizenHouseholds()],
    bonds: starterBonds(starterResidents()),
    stewardship: defaultStewardship(),
    lens: 'stewardship',
    reflections: [],
    scifi: false,
    scenarios: [],
    economy: defaultEconomy(),
    wondersVisited: [],
    fossils: [],
    bookmarks: [],
    peaceLogs: [],
    mood: defaultMood(),
    alienWorlds: starterAlienWorlds(),
    alienVisited: [],
    alienAlliance: {},
    alienExchanges: [],
    architect: { hour: 12, season: 'Mild spring', clouds: 40, stars: 50, weather: 'Gentle breeze' },
    lore: [],
    passagesStudied: [],
    booksExplored: [],
    astroStudied: [],
    safetyStationReady: true,
    showSafety: true,
    safetyLog: [],
    citizensReady: true,
    showCitizens: true,
    neighborhoods: starterNeighborhoods(),
    houses: assignStarterHomes(syncHouses(brightvaneTiles(), []), [...starterHouseholds(), ...starterCitizenHouseholds()]),
    neighborhoodsReady: true,
    showNeighborhoods: true,
    townName: DEFAULT_TOWN_NAME,
    townReady: true,
    restaurants: syncRestaurants(brightvaneTiles(), []),
    parks: syncParks(brightvaneTiles(), []),
    dogParks: syncDogParks(brightvaneTiles(), []),
    roads: syncRoads(brightvaneTiles(), []),
    civicLifeReady: true,
    showTraffic: true,
    showRoadNames: true,
    pauseTraffic: false,
    showPetWalk: true,
    bridges: syncBridges(brightvaneTiles(), []),
    landscapeReady: true,
    rangeName: RANGE_NAME,
    showContours: true,
    showTrailMarkers: true,
    showWildlifeSightings: true,
    settlements: [],
    activeSettlementId: HOME_SETTLEMENT_ID,
    regionRoutes: [],
    settlementsReady: false,
    pauseRegionTravel: false,
    airports: [],
    fleet: [],
    flights: [],
    trips: [],
    airReady: false,
    pauseFlights: false,
    showFlightPaths: true,
    showRegionRoads: true,
    showRegionRail: true,
    globalReady: false,
    travelStamps: [],
    relocations: [],
    worldMapFilter: 'Home Region (Brightvane)',
    showInternationalFlights: true,
    spaceportReady: false,
    spaceportName: 'VaneOrbit Spaceport',
    hopperName: 'Gantry Hopper',
    heavyName: 'Highvane Heavy',
    deckName: 'Steady Deck I',
    spaceportPads: [],
    spaceportLaunch: idleLaunch(),
    launchHistory: [],
    deployedSats: [],
    spaceportCrew: {},
    showOrbitalPad: false,
    orbitalPadHost: 'quarryfen',
    founderReady: false,
    founderName: DEFAULT_FOUNDER_NAME,
    founderBio: DEFAULT_FOUNDER_BIO,
    founderHomeId: 'quarryfen',
    founderLocationId: 'quarryfen',
    founderCampusMood: 62,
    founderBriefing: '',
    developingReady: false,
    fictionalCountries: [],
    jobsReady: false,
    careerOpenings: [],
    showJobsHeatmap: false,
    schoolsReady: false,
    schools: [],
    natureReady: false,
    natureSeason: 'Summer Lush',
    naturePlots: [],
    desertReady: false,
    desertPlots: [],
    showDesertWildlife: true,
    seasonsReady: false,
    seasonId: 'Summer',
    seasonAutoCycle: false,
    seasonCyclePaused: false,
    seasonSpeed: 1,
    seasonDay: 30,
    customTraditions: [],
    celebrations: [],
    communitySpirit: 64,
    seasonMemories: [],
    globalCitizensReady: false,
    penPals: [],
    councilsReady: false,
    civicCouncils: [],
    sisterTowns: [],
    councilFocus: 'brightvane',
    alliancesReady: false,
    civicAlliances: [],
    showAllianceArcs: true,
    allianceFlightPass: false,
    dramaReady: false,
    dramaMode: 'Peaceful Only',
    alignments: [],
    dilemmas: [],
    dramaFlags: [],
    allianceTensions: [],
    redemptions: [],
    dramaLog: [],
    statesReady: false,
    fictionalStates: [],
    showStateBorders: true,
    stateFocus: 'sunbasin',
    stateTransitPass: false,
    churchesReady: false,
    churches: [],
    churchDrives: [],
    churchFocus: '',
    strategyReady: false,
    frontierParcels: [],
    landTreaties: [],
    civicDisputes: [],
    tradeRoutes: [],
    bylaws: [],
    taxBooks: [],
    currencies: [],
    strategyFocus: 'meadowvale-tract',
    strategyMeters: { safety: 62, canopy: 48, cleanliness: 58 },
    crisisReady: false,
    crisisMode: false,
    crisisStage: 'Stable & Cooperative',
    crisisScenario: '',
    crisisRole: 'Mediator',
    crisisCounters: { tension: 18, influence: 52, supply: 64, civilianSafety: 72, infrastructure: 68, trust: 60, peace: 58 },
    crisisTurns: [],
    crisisSectors: [],
    crisisDebrief: null,
    worldEconomyReady: false,
    economyScope: 'brightvane-region',
    economyTick: 0,
    economyCondition: 'Steady Growth',
    economyAutoSim: false,
    economyPaused: false,
    economyPriceHistory: {},
    economyGoods: [],
    economyLedger: [],
    economyHouseholds: [],
    economyBusinesses: [],
    economyCoopRate: 3,
    economyCoopReserve: 24,
    economyCoopFunded: '',
    economyHouseholdFocus: '',
    economyBoosts: {},
    economyEventNote: '',
    economyOverview: { gdp: 0, avgIncome: 0, jobsFilled: 0, priceIndex: 0, tradeBalance: 0, treasury: 0, cleanEnergy: 0, prosperity: 0 },
    banksReady: false,
    bankBranches: [],
    bankAccounts: [],
    bankLoans: [],
    bankLedger: [],
    bankPolicyRate: 3,
    bankReserveRequirement: 10,
    bankFocus: '',
    bankAccountFocus: '',
    taxesReady: false,
    universalTaxRates: {},
    taxSplit: { town: 60, state: 25, country: 15 },
    taxExemptPantry: false,
    taxExemptAid: false,
    taxReceipts: [],
    citizenTaxes: [],
    mortgagesReady: false,
    mortgages: [],
    mortgageFocus: '',
    weatherReady: false,
    weatherUnit: 'F',
    weatherAuto: false,
    weatherIntensity: 40,
    weatherFocus: 'brightvane',
    weatherPlaces: [],
    spaceportWeatherHold: false,
    weatherSolar: 78,
    weatherNote: '',
    atmosphereReady: false,
    atmosphereAltitudeKm: 2,
    stationName: 'Highvane Orbital Station',
    stationCallsign: 'HV-1',
    stationPhase: 0.18,
    stationSpotter: true,
    stationCrew: [],
    stationDocked: false,
    stationCraft: '',
    stationO2: 96,
    stationCO2: 92,
    stationWater: 88,
    stationPower: 84,
    stationGreens: 3,
    stationScience: 40,
    stationExperiments: [],
    stationNote: '',
    stationModule: 'cupola',
    updatedAt: Date.now(),
  }))))))))))))))))))))))))))
}

function textOk(value: unknown, max: number, min = 1): value is string {
  return typeof value === 'string' && value.trim().length >= min && value.length <= max
}

export function worldSaveProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'The world file is not valid.'
  const world = value as Record<string, unknown>
  if (world.format !== 'gantryvane-world' || world.version !== 1) return 'The world schema is not valid.'
  if (!textOk(world.name, 80) || typeof world.greeting !== 'string' || world.greeting.length > 400) return 'World name or greeting is not valid.'
  if (!isBiome(world.biome) && world.biome !== 'Blank Grid') return 'That biome is not allowed.'
  if (world.cols !== WORLD_COLS || world.rows !== WORLD_ROWS) return 'Grid size is outside the allowed starter size.'
  if (!Array.isArray(world.tiles) || world.tiles.length !== WORLD_ROWS) return 'Tile rows do not match the grid.'
  for (const row of world.tiles) {
    if (!Array.isArray(row) || row.length !== WORLD_COLS || !row.every(isTile)) return 'The world contains an unknown tile.'
  }
  if (world.wondersVisited !== undefined && (!Array.isArray(world.wondersVisited) || world.wondersVisited.length > 8 || !world.wondersVisited.every((item) => typeof item === 'string'))) return 'Wonder visits are not valid.'
  if (world.fossils !== undefined && (!Array.isArray(world.fossils) || world.fossils.length > 10 || !world.fossils.every((item) => typeof item === 'string'))) return 'Fossil catalog is not valid.'
  if (world.bookmarks !== undefined && (!Array.isArray(world.bookmarks) || world.bookmarks.length > 40)) return 'Reader bookmarks are not valid.'
  if (world.lens !== undefined && (typeof world.lens !== 'string' || world.lens.length > 40)) return 'Study lens is not valid.'
  if (world.scifi !== undefined && typeof world.scifi !== 'boolean') return 'Sci-fi toggle is not valid.'
  if (world.households !== undefined && (!Array.isArray(world.households) || world.households.length > 16)) return 'Household list is not valid.'
  if (world.bonds !== undefined && (!Array.isArray(world.bonds) || world.bonds.length > 80)) return 'Friendship bonds are not valid.'
  if (world.citizensReady !== undefined && typeof world.citizensReady !== 'boolean') return 'Citizens migration flag is not valid.'
  if (world.showCitizens !== undefined && typeof world.showCitizens !== 'boolean') return 'Citizens layer toggle is not valid.'
  if (world.neighborhoodsReady !== undefined && typeof world.neighborhoodsReady !== 'boolean') return 'Neighborhood migration flag is not valid.'
  if (world.showNeighborhoods !== undefined && typeof world.showNeighborhoods !== 'boolean') return 'Neighborhood layer toggle is not valid.'
  if (world.townReady !== undefined && typeof world.townReady !== 'boolean') return 'Town migration flag is not valid.'
  if (world.townName !== undefined && (!textOk(world.townName, 40) || findPii(world.townName).length || /\b\d{1,5}\s+\w+\s+(street|st|avenue|ave|road|rd)\b/i.test(world.townName))) return 'Town name is not valid.'
  if (world.civicLifeReady !== undefined && typeof world.civicLifeReady !== 'boolean') return 'Town life migration flag is not valid.'
  if (world.showTraffic !== undefined && typeof world.showTraffic !== 'boolean') return 'Traffic layer toggle is not valid.'
  if (world.showRoadNames !== undefined && typeof world.showRoadNames !== 'boolean') return 'Road name layer toggle is not valid.'
  if (world.pauseTraffic !== undefined && typeof world.pauseTraffic !== 'boolean') return 'Traffic pause toggle is not valid.'
  if (world.showPetWalk !== undefined && typeof world.showPetWalk !== 'boolean') return 'Pet walk toggle is not valid.'
  if (world.restaurants !== undefined) {
    if (!Array.isArray(world.restaurants) || world.restaurants.length > 16) return 'Restaurant list is not valid.'
    for (const item of world.restaurants) {
      const problem = restaurantProblem(item)
      if (problem) return problem
    }
  }
  if (world.parks !== undefined) {
    if (!Array.isArray(world.parks) || world.parks.length > 12) return 'Park list is not valid.'
    for (const item of world.parks) {
      const problem = parkProblem(item)
      if (problem) return problem
    }
  }
  if (world.dogParks !== undefined) {
    if (!Array.isArray(world.dogParks) || world.dogParks.length > 8) return 'Dog park list is not valid.'
    for (const item of world.dogParks) {
      const problem = dogParkProblem(item)
      if (problem) return problem
    }
  }
  if (world.roads !== undefined) {
    if (!Array.isArray(world.roads) || world.roads.length > 192) return 'Road list is not valid.'
    for (const item of world.roads) {
      const problem = roadProblem(item)
      if (problem) return problem
    }
  }
  if (world.landscapeReady !== undefined && typeof world.landscapeReady !== 'boolean') return 'Landscape migration flag is not valid.'
  if (world.showContours !== undefined && typeof world.showContours !== 'boolean') return 'Contour layer toggle is not valid.'
  if (world.showTrailMarkers !== undefined && typeof world.showTrailMarkers !== 'boolean') return 'Trail marker toggle is not valid.'
  if (world.showWildlifeSightings !== undefined && typeof world.showWildlifeSightings !== 'boolean') return 'Wildlife sighting toggle is not valid.'
  const rangeProblem = rangeNameProblem(world.rangeName)
  if (rangeProblem) return rangeProblem
  if (world.bridges !== undefined) {
    if (!Array.isArray(world.bridges) || world.bridges.length > 16) return 'Bridge list is not valid.'
    for (const item of world.bridges) {
      const problem = bridgeProblem(item)
      if (problem) return problem
    }
  }
  if (world.neighborhoods !== undefined) {
    if (!Array.isArray(world.neighborhoods) || world.neighborhoods.length > 12) return 'Neighborhood list is not valid.'
    for (const item of world.neighborhoods) {
      const problem = neighborhoodProblem(item)
      if (problem) return problem
    }
  }
  if (world.houses !== undefined) {
    if (!Array.isArray(world.houses) || world.houses.length > 40) return 'House list is not valid.'
    for (const item of world.houses) {
      const problem = houseProblem(item)
      if (problem) return problem
    }
  }
  if (world.peaceLogs !== undefined && (!Array.isArray(world.peaceLogs) || world.peaceLogs.length > 40)) return 'Peace logs are not valid.'
  if (world.economy !== undefined) {
    if (!world.economy || typeof world.economy !== 'object') return 'Virtual economy data is not valid.'
    const economy = world.economy as Record<string, unknown>
    if (!Array.isArray(economy.patrons) || economy.patrons.length > 24) return 'Patron list is not valid.'
    if (!Array.isArray(economy.grants) || economy.grants.length > 40) return 'Grant ledger is not valid.'
    if (economy.townCredits !== undefined && (typeof economy.townCredits !== 'number' || !Number.isFinite(economy.townCredits) || economy.townCredits < 0 || economy.townCredits > 100000)) return 'Town dining credits are not valid.'
    if (economy.regionalCredits !== undefined && (typeof economy.regionalCredits !== 'number' || !Number.isFinite(economy.regionalCredits) || economy.regionalCredits < 0 || economy.regionalCredits > 100000)) return 'Regional credits are not valid.'
  }
  if (world.settlementsReady !== undefined && typeof world.settlementsReady !== 'boolean') return 'Settlement migration flag is not valid.'
  if (world.pauseRegionTravel !== undefined && typeof world.pauseRegionTravel !== 'boolean') return 'Regional travel pause toggle is not valid.'
  if (world.activeSettlementId !== undefined && (typeof world.activeSettlementId !== 'string' || world.activeSettlementId.length > 48)) return 'Active settlement is not valid.'
  if (world.settlements !== undefined) {
    if (!Array.isArray(world.settlements) || world.settlements.length > MAX_SETTLEMENTS) return 'Settlement list is not valid.'
    for (const item of world.settlements) {
      const problem = settlementProblem(item)
      if (problem) return problem
    }
  }
  if (world.regionRoutes !== undefined) {
    if (!Array.isArray(world.regionRoutes) || world.regionRoutes.length > 40) return 'Regional route list is not valid.'
    for (const item of world.regionRoutes) {
      const problem = routeProblem(item)
      if (problem) return problem
    }
  }
  if (world.airReady !== undefined && typeof world.airReady !== 'boolean') return 'Air travel migration flag is not valid.'
  if (world.pauseFlights !== undefined && typeof world.pauseFlights !== 'boolean') return 'Flight pause toggle is not valid.'
  if (world.showFlightPaths !== undefined && typeof world.showFlightPaths !== 'boolean') return 'Flight path toggle is not valid.'
  if (world.showRegionRoads !== undefined && typeof world.showRegionRoads !== 'boolean') return 'Regional road toggle is not valid.'
  if (world.showRegionRail !== undefined && typeof world.showRegionRail !== 'boolean') return 'Regional rail toggle is not valid.'
  if (world.airports !== undefined) {
    if (!Array.isArray(world.airports) || world.airports.length > MAX_AIRPORTS) return 'Airport list is not valid.'
    for (const item of world.airports) {
      const problem = airportProblem(item)
      if (problem) return problem
    }
  }
  if (world.fleet !== undefined) {
    if (!Array.isArray(world.fleet) || world.fleet.length > 12) return 'Fleet list is not valid.'
    for (const item of world.fleet) {
      if (!item || typeof item !== 'object') return 'A plane is not valid.'
      const plane = item as Record<string, unknown>
      if (typeof plane.name !== 'string' || !plane.name.trim() || plane.name.length > 48) return 'A plane name is not valid.'
      if (typeof plane.seats !== 'number' || plane.seats < 1 || plane.seats > 80) return 'A plane seat count is not valid.'
    }
  }
  if (world.flights !== undefined) {
    if (!Array.isArray(world.flights) || world.flights.length > MAX_FLIGHTS) return 'Flight list is not valid.'
    for (const item of world.flights) {
      const problem = flightProblem(item)
      if (problem) return problem
    }
  }
  if (world.trips !== undefined) {
    if (!Array.isArray(world.trips) || world.trips.length > 40) return 'Citizen trip list is not valid.'
    for (const item of world.trips) {
      const problem = tripProblem(item)
      if (problem) return problem
    }
  }
  if (world.globalReady !== undefined && typeof world.globalReady !== 'boolean') return 'Global settlement migration flag is not valid.'
  if (world.showInternationalFlights !== undefined && typeof world.showInternationalFlights !== 'boolean') return 'International flight toggle is not valid.'
  if (world.worldMapFilter !== undefined && (typeof world.worldMapFilter !== 'string' || world.worldMapFilter.length > 40)) return 'World map filter is not valid.'
  if (world.travelStamps !== undefined) {
    if (!Array.isArray(world.travelStamps) || world.travelStamps.length > 80) return 'Travel stamp list is not valid.'
    for (const item of world.travelStamps) {
      const problem = stampProblem(item)
      if (problem) return problem
    }
  }
  if (world.relocations !== undefined) {
    if (!Array.isArray(world.relocations) || world.relocations.length > 40) return 'Relocation list is not valid.'
    for (const item of world.relocations) {
      const problem = relocationProblem(item)
      if (problem) return problem
    }
  }
  if (world.spaceportReady !== undefined && typeof world.spaceportReady !== 'boolean') return 'Spaceport migration flag is not valid.'
  if (world.showOrbitalPad !== undefined && typeof world.showOrbitalPad !== 'boolean') return 'Orbital pad toggle is not valid.'
  if (world.orbitalPadHost !== undefined && (typeof world.orbitalPadHost !== 'string' || world.orbitalPadHost.length > 40)) return 'Orbital pad host is not valid.'
  for (const [field, label] of [['spaceportName', 'Spaceport name'], ['hopperName', 'Vehicle name'], ['heavyName', 'Vehicle name'], ['deckName', 'Recovery deck name']] as const) {
    if (world[field] !== undefined) {
      const problem = spaceportNameProblem(world[field], label)
      if (problem) return problem
    }
  }
  if (world.spaceportPads !== undefined) {
    if (!Array.isArray(world.spaceportPads) || world.spaceportPads.length > 48) return 'Spaceport pad list is not valid.'
    for (const item of world.spaceportPads) {
      const problem = spaceportPadProblem(item)
      if (problem) return problem
    }
  }
  if (world.spaceportLaunch !== undefined) {
    const problem = launchProblem(world.spaceportLaunch)
    if (problem) return problem
  }
  if (world.launchHistory !== undefined) {
    if (!Array.isArray(world.launchHistory) || world.launchHistory.length > 40) return 'Launch history is not valid.'
    for (const item of world.launchHistory) {
      const problem = launchRecordProblem(item)
      if (problem) return problem
    }
  }
  if (world.deployedSats !== undefined) {
    if (!Array.isArray(world.deployedSats) || world.deployedSats.length > 24) return 'Fictional satellite list is not valid.'
    for (const item of world.deployedSats) {
      const problem = deployedSatProblem(item)
      if (problem) return problem
    }
  }
  if (world.spaceportCrew !== undefined) {
    if (!world.spaceportCrew || typeof world.spaceportCrew !== 'object' || Array.isArray(world.spaceportCrew)) return 'Spaceport crew list is not valid.'
    const crew = Object.entries(world.spaceportCrew as Record<string, unknown>)
    if (crew.length > 24) return 'Spaceport crew list is not valid.'
    for (const [id, role] of crew) {
      if (!id || id.length > 48 || !SPACEPORT_ROLES.includes(role as SpaceportRole)) return 'A spaceport crew assignment is not valid.'
    }
  }
  if (world.founderReady !== undefined && typeof world.founderReady !== 'boolean') return 'Founder migration flag is not valid.'
  if (world.founderName !== undefined) {
    const problem = founderTextProblem(world.founderName, 'Founder name', 32)
    if (problem) return problem
  }
  if (world.founderBio !== undefined) {
    const problem = founderTextProblem(world.founderBio, 'Founder bio', 180)
    if (problem) return problem
  }
  if (world.founderHomeId !== undefined && world.founderHomeId !== 'quarryfen' && world.founderHomeId !== 'brightvane') return 'Founder home is not valid.'
  if (world.founderLocationId !== undefined && (typeof world.founderLocationId !== 'string' || !world.founderLocationId || world.founderLocationId.length > 48)) return 'Founder location is not valid.'
  if (world.founderCampusMood !== undefined && (typeof world.founderCampusMood !== 'number' || !Number.isFinite(world.founderCampusMood) || world.founderCampusMood < 0 || world.founderCampusMood > 100)) return 'Founder campus mood is not valid.'
  if (world.founderBriefing !== undefined && (typeof world.founderBriefing !== 'string' || world.founderBriefing.length > 120)) return 'Founder briefing is not valid.'
  if (world.developingReady !== undefined && typeof world.developingReady !== 'boolean') return 'Developing-country migration flag is not valid.'
  if (world.jobsReady !== undefined && typeof world.jobsReady !== 'boolean') return 'Jobs migration flag is not valid.'
  if (world.showJobsHeatmap !== undefined && typeof world.showJobsHeatmap !== 'boolean') return 'Jobs heatmap toggle is not valid.'
  if (world.fictionalCountries !== undefined) {
    if (!Array.isArray(world.fictionalCountries) || world.fictionalCountries.length > 12) return 'Fictional country list is not valid.'
    for (const item of world.fictionalCountries) {
      const problem = fictionalCountryProblem(item)
      if (problem) return problem
    }
  }
  if (world.careerOpenings !== undefined) {
    if (!Array.isArray(world.careerOpenings) || world.careerOpenings.length > 960) return 'Career opening list is not valid.'
    for (const item of world.careerOpenings) {
      const problem = careerProblem(item)
      if (problem) return problem
    }
  }
  if (world.strategyReady !== undefined && typeof world.strategyReady !== 'boolean') return 'Strategy migration flag is not valid.'
  if (world.strategyFocus !== undefined && (typeof world.strategyFocus !== 'string' || world.strategyFocus.length > 48)) return 'Strategy focus is not valid.'
  if (world.frontierParcels !== undefined) {
    if (!Array.isArray(world.frontierParcels) || world.frontierParcels.length > 16) return 'Frontier parcel list is not valid.'
    for (const item of world.frontierParcels) {
      const problem = parcelProblem(item)
      if (problem) return problem
    }
  }
  if (world.tradeRoutes !== undefined) {
    if (!Array.isArray(world.tradeRoutes) || world.tradeRoutes.length > 24) return 'Trade route list is not valid.'
    for (const item of world.tradeRoutes) {
      const problem = strategyRouteProblem(item)
      if (problem) return problem
    }
  }
  if (world.bylaws !== undefined) {
    if (!Array.isArray(world.bylaws) || world.bylaws.length > 40) return 'Bylaw list is not valid.'
    for (const item of world.bylaws) {
      const problem = bylawProblem(item)
      if (problem) return problem
    }
  }
  if (world.taxBooks !== undefined) {
    if (!Array.isArray(world.taxBooks) || world.taxBooks.length > 24) return 'Tax book list is not valid.'
    for (const item of world.taxBooks) {
      const problem = taxProblem(item)
      if (problem) return problem
    }
  }
  if (world.currencies !== undefined) {
    if (!Array.isArray(world.currencies) || world.currencies.length > 16) return 'Currency list is not valid.'
    for (const item of world.currencies) {
      const problem = currencyProblem(item)
      if (problem) return problem
    }
  }
  if (world.civicDisputes !== undefined) {
    if (!Array.isArray(world.civicDisputes) || world.civicDisputes.length > 16) return 'Civic dispute list is not valid.'
    for (const item of world.civicDisputes) {
      const problem = disputeProblem(item)
      if (problem) return problem
    }
  }
  if (world.landTreaties !== undefined && (!Array.isArray(world.landTreaties) || world.landTreaties.length > 16)) return 'Land treaty list is not valid.'
  if (world.strategyMeters !== undefined) {
    const meters = world.strategyMeters as Record<string, unknown>
    if (!meters || typeof meters !== 'object' || ['safety', 'canopy', 'cleanliness'].some((key) => typeof meters[key] !== 'number' || (meters[key] as number) < 0 || (meters[key] as number) > 100)) return 'Strategy meters are not valid.'
  }
  const crisisIssue = crisisProblem(world)
  if (crisisIssue) return crisisIssue
  const economyIssue = worldEconomyProblem(world)
  if (economyIssue) return economyIssue
  const bankIssue = worldBankProblem(world)
  if (bankIssue) return bankIssue
  const taxIssue = worldTaxProblem(world)
  if (taxIssue) return taxIssue
  const mortgageIssue = worldMortgageProblem(world)
  if (mortgageIssue) return mortgageIssue
  const weatherIssue = worldWeatherProblem(world)
  if (weatherIssue) return weatherIssue
  const orbitIssue = worldOrbitProblem(world)
  if (orbitIssue) return orbitIssue
  if (world.churchesReady !== undefined && typeof world.churchesReady !== 'boolean') return 'Church migration flag is not valid.'
  if (world.churchFocus !== undefined && (typeof world.churchFocus !== 'string' || world.churchFocus.length > 80)) return 'Church focus is not valid.'
  if (world.churches !== undefined) {
    if (!Array.isArray(world.churches) || world.churches.length > 80) return 'Church list is not valid.'
    for (const item of world.churches) {
      const problem = churchProblem(item)
      if (problem) return problem
    }
  }
  if (world.churchDrives !== undefined) {
    if (!Array.isArray(world.churchDrives) || world.churchDrives.length > 40) return 'Church drive list is not valid.'
    for (const item of world.churchDrives) {
      if (!item || typeof item !== 'object') return 'A church drive is not valid.'
      const drive = item as Record<string, unknown>
      if (typeof drive.id !== 'string' || typeof drive.churchId !== 'string' || typeof drive.settlementId !== 'string' || typeof drive.note !== 'string' || drive.note.length > 240 || typeof drive.at !== 'number') return 'A church drive is not valid.'
    }
  }
  if (world.schoolsReady !== undefined && typeof world.schoolsReady !== 'boolean') return 'School migration flag is not valid.'
  if (world.schools !== undefined) {
    if (!Array.isArray(world.schools) || world.schools.length > 120) return 'School list is not valid.'
    for (const item of world.schools) {
      const problem = schoolProblem(item)
      if (problem) return problem
    }
  }
  if (world.natureReady !== undefined && typeof world.natureReady !== 'boolean') return 'Landscape migration flag is not valid.'
  if (world.natureSeason !== undefined && !NATURE_SEASONS.includes(world.natureSeason as NatureSeason)) return 'Landscape season is not valid.'
  if (world.naturePlots !== undefined) {
    if (!Array.isArray(world.naturePlots) || world.naturePlots.length > 8000) return 'Landscape plot list is not valid.'
    for (const item of world.naturePlots) {
      const problem = natureProblem(item)
      if (problem) return problem
    }
  }
  if (world.desertReady !== undefined && typeof world.desertReady !== 'boolean') return 'Desert migration flag is not valid.'
  if (world.showDesertWildlife !== undefined && typeof world.showDesertWildlife !== 'boolean') return 'Desert wildlife toggle is not valid.'
  if (world.desertPlots !== undefined) {
    if (!Array.isArray(world.desertPlots) || world.desertPlots.length > 4000) return 'Desert plot list is not valid.'
    for (const item of world.desertPlots) {
      const problem = desertProblem(item)
      if (problem) return problem
    }
  }
  if (world.seasonsReady !== undefined && typeof world.seasonsReady !== 'boolean') return 'Season migration flag is not valid.'
  if (world.seasonId !== undefined && !SEASON_IDS.includes(world.seasonId as SeasonId)) return 'Season is not valid.'
  if (world.seasonAutoCycle !== undefined && typeof world.seasonAutoCycle !== 'boolean') return 'Season auto-cycle toggle is not valid.'
  if (world.seasonCyclePaused !== undefined && typeof world.seasonCyclePaused !== 'boolean') return 'Season pause toggle is not valid.'
  if (world.seasonSpeed !== undefined && (typeof world.seasonSpeed !== 'number' || world.seasonSpeed < 0.5 || world.seasonSpeed > 4)) return 'Season speed is not valid.'
  if (world.seasonDay !== undefined && (typeof world.seasonDay !== 'number' || world.seasonDay < 0 || world.seasonDay > 119)) return 'Season calendar day is not valid.'
  if (world.communitySpirit !== undefined && (typeof world.communitySpirit !== 'number' || world.communitySpirit < 0 || world.communitySpirit > 100)) return 'Community spirit is not valid.'
  if (world.customTraditions !== undefined) {
    if (!Array.isArray(world.customTraditions) || world.customTraditions.length > 40) return 'Custom tradition list is not valid.'
    for (const item of world.customTraditions) {
      const problem = traditionProblem(item)
      if (problem) return problem
    }
  }
  if (world.celebrations !== undefined) {
    if (!Array.isArray(world.celebrations) || world.celebrations.length > 20) return 'Celebration list is not valid.'
    for (const item of world.celebrations) {
      const problem = celebrationProblem(item)
      if (problem) return problem
    }
  }
  if (world.seasonMemories !== undefined) {
    if (!Array.isArray(world.seasonMemories) || world.seasonMemories.length > 30) return 'Season memory list is not valid.'
    for (const item of world.seasonMemories) {
      if (!item || typeof item !== 'object' || typeof (item as { text?: unknown }).text !== 'string' || (item as { text: string }).text.length > 180) return 'A season memory is not valid.'
    }
  }
  if (world.globalCitizensReady !== undefined && typeof world.globalCitizensReady !== 'boolean') return 'Global citizen migration flag is not valid.'
  if (world.penPals !== undefined) {
    if (!Array.isArray(world.penPals) || world.penPals.length > 40) return 'Pen-pal list is not valid.'
    for (const item of world.penPals) {
      const problem = penPalProblem(item)
      if (problem) return problem
    }
  }
  if (world.councilsReady !== undefined && typeof world.councilsReady !== 'boolean') return 'Civic council migration flag is not valid.'
  if (world.councilFocus !== undefined && (typeof world.councilFocus !== 'string' || world.councilFocus.length > 48)) return 'Civic council focus is not valid.'
  if (world.civicCouncils !== undefined) {
    if (!Array.isArray(world.civicCouncils) || world.civicCouncils.length > 80) return 'Civic council list is not valid.'
    for (const item of world.civicCouncils) {
      const problem = councilProblem(item)
      if (problem) return problem
    }
  }
  if (world.sisterTowns !== undefined) {
    if (!Array.isArray(world.sisterTowns) || world.sisterTowns.length > 40) return 'Sister-town list is not valid.'
    for (const item of world.sisterTowns) {
      const problem = sisterTownProblem(item)
      if (problem) return problem
    }
  }
  if (world.alliancesReady !== undefined && typeof world.alliancesReady !== 'boolean') return 'Civic alliance migration flag is not valid.'
  if (world.showAllianceArcs !== undefined && typeof world.showAllianceArcs !== 'boolean') return 'Alliance globe overlay toggle is not valid.'
  if (world.allianceFlightPass !== undefined && typeof world.allianceFlightPass !== 'boolean') return 'Alliance flight pass flag is not valid.'
  if (world.civicAlliances !== undefined) {
    if (!Array.isArray(world.civicAlliances) || world.civicAlliances.length > 24) return 'Civic alliance list is not valid.'
    for (const item of world.civicAlliances) {
      const problem = allianceProblem(item)
      if (problem) return problem
    }
  }
  if (world.dramaReady !== undefined && typeof world.dramaReady !== 'boolean') return 'World drama migration flag is not valid.'
  if (world.dramaMode !== undefined && !DRAMA_MODES.includes(world.dramaMode as DramaMode)) return 'World drama mode is not valid.'
  if (world.alignments !== undefined) {
    if (!Array.isArray(world.alignments) || world.alignments.length > 800) return 'Alignment list is not valid.'
    for (const item of world.alignments) {
      const problem = alignmentProblem(item)
      if (problem) return problem
    }
  }
  if (world.dilemmas !== undefined) {
    if (!Array.isArray(world.dilemmas) || world.dilemmas.length > 24) return 'Moral dilemma list is not valid.'
    for (const item of world.dilemmas) {
      const problem = dilemmaProblem(item)
      if (problem) return problem
    }
  }
  if (world.dramaFlags !== undefined) {
    if (!Array.isArray(world.dramaFlags) || world.dramaFlags.length > 40) return 'Drama flag list is not valid.'
    for (const item of world.dramaFlags) {
      const problem = flagProblem(item)
      if (problem) return problem
    }
  }
  if (world.allianceTensions !== undefined) {
    if (!Array.isArray(world.allianceTensions) || world.allianceTensions.length > 24) return 'Alliance tension list is not valid.'
    for (const item of world.allianceTensions) {
      const problem = tensionProblem(item)
      if (problem) return problem
    }
  }
  if (world.redemptions !== undefined) {
    if (!Array.isArray(world.redemptions) || world.redemptions.length > 40) return 'Redemption list is not valid.'
    for (const item of world.redemptions) {
      const problem = redemptionProblem(item)
      if (problem) return problem
    }
  }
  if (world.statesReady !== undefined && typeof world.statesReady !== 'boolean') return 'State migration flag is not valid.'
  if (world.showStateBorders !== undefined && typeof world.showStateBorders !== 'boolean') return 'State border toggle is not valid.'
  if (world.stateTransitPass !== undefined && typeof world.stateTransitPass !== 'boolean') return 'State transit pass flag is not valid.'
  if (world.stateFocus !== undefined && (typeof world.stateFocus !== 'string' || world.stateFocus.length > 48)) return 'State focus is not valid.'
  if (world.fictionalStates !== undefined) {
    if (!Array.isArray(world.fictionalStates) || world.fictionalStates.length > 80) return 'Fictional state list is not valid.'
    for (const item of world.fictionalStates) {
      const problem = stateProblem(item)
      if (problem) return problem
    }
  }
  if (world.mood !== undefined) {
    if (!world.mood || typeof world.mood !== 'object') return 'Mood data is not valid.'
    const mood = world.mood as Record<string, unknown>
    if (typeof mood.gantry !== 'string' || typeof mood.why !== 'string' || mood.why.length > 180) return 'Mood data is not valid.'
  }
  if (world.alienWorlds !== undefined) {
    if (!Array.isArray(world.alienWorlds) || world.alienWorlds.length > 12) return 'Alien world list is not valid.'
    for (const item of world.alienWorlds) {
      const problem = alienWorldProblem(item)
      if (problem) return problem
    }
  }
  if (world.alienVisited !== undefined && (!Array.isArray(world.alienVisited) || world.alienVisited.length > 12)) return 'Alien visit list is not valid.'
  if (world.alienExchanges !== undefined && (!Array.isArray(world.alienExchanges) || world.alienExchanges.length > 40)) return 'Alien exchange log is not valid.'
  if (world.lore !== undefined) {
    if (!Array.isArray(world.lore) || world.lore.length > 20) return 'Lore list is not valid.'
    for (const item of world.lore) {
      if (!item || typeof item !== 'object') return 'A lore entry is not valid.'
      const lore = item as Record<string, unknown>
      if (typeof lore.title !== 'string' || lore.title.length > 60 || typeof lore.body !== 'string' || lore.body.length > 600) return 'A lore entry is too long.'
      if (/\b(worship me|i am god|obey me|pray to me)\b/i.test(`${lore.title} ${lore.body}`)) return 'Lore cannot claim divine authority or ask for worship.'
    }
  }
  if (world.passagesStudied !== undefined && (!Array.isArray(world.passagesStudied) || world.passagesStudied.length > 40 || !world.passagesStudied.every((item) => typeof item === 'string' && item.length <= 40))) return 'Study progress is not valid.'
  if (world.booksExplored !== undefined && (!Array.isArray(world.booksExplored) || world.booksExplored.length > 66 || !world.booksExplored.every((item) => typeof item === 'string' && item.length <= 40))) return 'Book study progress is not valid.'
  if (world.astroStudied !== undefined && (!Array.isArray(world.astroStudied) || world.astroStudied.length > 7 || !world.astroStudied.every((item) => typeof item === 'string' && item.length <= 40))) return 'Astrobiology study progress is not valid.'
  if (world.safetyStationReady !== undefined && typeof world.safetyStationReady !== 'boolean') return 'Safety station migration flag is not valid.'
  if (world.showSafety !== undefined && typeof world.showSafety !== 'boolean') return 'Safety layer toggle is not valid.'
  if (world.safetyLog !== undefined) {
    if (!Array.isArray(world.safetyLog) || world.safetyLog.length > 40) return 'Safety check-in log is not valid.'
    for (const item of world.safetyLog) {
      if (!item || typeof item !== 'object') return 'A safety check-in is not valid.'
      const entry = item as Record<string, unknown>
      if (typeof entry.kind !== 'string' || entry.kind.length > 40 || typeof entry.text !== 'string' || entry.text.length > 240) return 'A safety check-in is not valid.'
      if (findPii(`${entry.kind} ${entry.text}`).length) return 'Safety check-ins cannot include personal contact data.'
    }
  }
  if (world.jobs !== undefined) {
    if (!world.jobs || typeof world.jobs !== 'object' || Array.isArray(world.jobs)) return 'Job assignments are not valid.'
    const jobs = Object.entries(world.jobs as Record<string, unknown>)
    if (jobs.length > 32) return 'Job assignments are not valid.'
    for (const [, value] of jobs) {
      if (!value || typeof value !== 'object') return 'A job assignment is not valid.'
      const job = value as Record<string, unknown>
      if (!JOBS.some((item) => item.id === job.job) || (job.locked !== undefined && typeof job.locked !== 'boolean')) return 'A job assignment is not valid.'
    }
  }
  if (world.architect !== undefined) {
    if (!world.architect || typeof world.architect !== 'object') return 'World architect settings are not valid.'
    const architect = world.architect as Record<string, unknown>
    if (typeof architect.hour !== 'number' || architect.hour < 0 || architect.hour > 23) return 'World architect hour is not valid.'
  }
  if (world.stewardship !== undefined) {
    if (!world.stewardship || typeof world.stewardship !== 'object') return 'Food and water data is not valid.'
    const care = world.stewardship as Record<string, unknown>
    for (const key of ['water', 'food', 'harmony']) {
      if (typeof care[key] !== 'number' || !Number.isFinite(care[key]) || (care[key] as number) < 0 || (care[key] as number) > 100) return 'Food and water gauges are not valid.'
    }
  }
  if (world.residents !== undefined) {
    if (!Array.isArray(world.residents) || world.residents.length > 24) return 'Resident list is not valid.'
    for (const resident of world.residents) {
      if (!resident || typeof resident !== 'object') return 'A resident is not valid.'
      const item = resident as Record<string, unknown>
      if (!textOk(item.name, 32) || !textOk(item.role, 48) || !textOk(item.greeting, 180) || !isTile(item.favorite)) return 'A resident field is not valid.'
      if (typeof item.color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(item.color)) return 'A resident color is not valid.'
      if (item.activity !== undefined && (typeof item.activity !== 'string' || item.activity.length > 80)) return 'A citizen activity is not valid.'
      if (item.why !== undefined && (typeof item.why !== 'string' || item.why.length > 180)) return 'A citizen mood note is not valid.'
      const profileProblem = citizenProfileProblem(item)
      if (profileProblem) return profileProblem
      if (findPii(`${item.name} ${item.role} ${item.greeting} ${item.activity ?? ''} ${item.why ?? ''}`).length) return 'Residents cannot include personal contact data.'
      if (/\b\d{1,5}\s+\w+\s+(street|st|avenue|ave|road|rd)\b/i.test(`${item.name} ${item.role} ${item.greeting}`)) return 'Residents cannot include a street address.'
    }
  }
  if (world.pets !== undefined) {
    if (!Array.isArray(world.pets) || world.pets.length > 8) return 'Pet list is not valid.'
    for (const pet of world.pets) {
      if (!pet || typeof pet !== 'object') return 'A pet is not valid.'
      const item = pet as Record<string, unknown>
      if (!textOk(item.name, 24) || !PET_SPECIES.includes(item.species as PetSpecies)) return 'A pet field is not valid.'
    }
  }
  if (world.posts !== undefined) {
    if (!Array.isArray(world.posts) || world.posts.length > 40) return 'Town Square posts are not valid.'
    for (const post of world.posts) {
      if (!post || typeof post !== 'object') return 'A Town Square post is not valid.'
      const item = post as Record<string, unknown>
      if (!textOk(item.text, 240) || typeof item.reply !== 'string' || item.reply.length > 280) return 'A Town Square post is too long.'
      if (findPii(String(item.text)).length) return 'Town Square posts cannot include personal contact data.'
    }
  }
  if (world.pins !== undefined) {
    if (!Array.isArray(world.pins) || world.pins.length > 20) return 'Custom pins are not valid.'
    for (const pin of world.pins) {
      if (!pin || typeof pin !== 'object') return 'A custom pin is not valid.'
      const item = pin as Record<string, unknown>
      if (!textOk(item.name, 40) || typeof item.note !== 'string' || item.note.length > 160) return 'A custom pin is not valid.'
      if (typeof item.lat !== 'number' || typeof item.lon !== 'number' || item.lat < -90 || item.lat > 90 || item.lon < -180 || item.lon > 180) return 'A custom pin coordinate is not valid.'
      if (findPii(`${item.name} ${item.note}`).length || /\b\d{1,5}\s+\w+\s+(street|st|avenue|ave|road|rd)\b/i.test(`${item.name} ${item.note}`)) {
        return 'Custom pins cannot include a street address or personal data.'
      }
    }
  }
  if (world.probes !== undefined) {
    if (!Array.isArray(world.probes) || world.probes.length > 12) return 'Probe list is not valid.'
    for (const probe of world.probes) {
      if (!probe || typeof probe !== 'object') return 'A probe is not valid.'
      const item = probe as Record<string, unknown>
      if (!textOk(item.name, 40) || !textOk(item.zone, 40) || typeof item.note !== 'string' || item.note.length > 160) return 'A probe field is not valid.'
    }
  }
  if (world.gps !== undefined) {
    if (!Array.isArray(world.gps) || world.gps.length > 200) return 'GPS history is not valid.'
    for (const point of world.gps) {
      const problem = waypointProblem(point)
      if (problem) return problem
    }
  }
  if (world.progress !== undefined) {
    if (!world.progress || typeof world.progress !== 'object') return 'Progress data is not valid.'
    const progress = world.progress as Record<string, unknown>
    if (typeof progress.xp !== 'number' || !Number.isFinite(progress.xp) || progress.xp < 0 || progress.xp > 100000) return 'Progress points are not valid.'
  }
  void BIOMES
  void TILES
  void COUNTRY_GUIDE
  void CONTINENTS
  void SPACE_BODIES
  return ''
}

export function normalizeWorld(value: WorldSave): WorldSave {
  const starter = createStarterVillage()
  const normalized: WorldSave = {
    ...starter,
    ...value,
    residents: value.residents?.length ? value.residents : starter.residents,
    pets: value.pets?.length ? value.pets : starter.pets,
    posts: value.posts ?? [],
    pins: value.pins ?? [],
    probes: value.probes ?? [],
    jobs: value.jobs ?? {},
    autoJobs: value.autoJobs !== false,
    progress: { ...defaultProgress(), ...(value.progress ?? {}) },
    gps: value.gps?.length ? value.gps.slice(-200) : starter.gps,
    households: value.households?.length ? value.households : starter.households,
    bonds: value.bonds?.length ? value.bonds : starter.bonds,
    stewardship: { ...defaultStewardship(), ...(value.stewardship ?? {}) },
    lens: value.lens || 'stewardship',
    reflections: value.reflections ?? [],
    scifi: value.scifi === true,
    scenarios: value.scenarios ?? [],
    economy: { ...starter.economy, ...(value.economy?.patrons?.length ? value.economy : starter.economy), townCredits: typeof value.economy?.townCredits === 'number' ? value.economy.townCredits : 48, regionalCredits: typeof value.economy?.regionalCredits === 'number' ? value.economy.regionalCredits : 80 },
    wondersVisited: value.wondersVisited ?? [],
    fossils: value.fossils ?? [],
    bookmarks: value.bookmarks ?? [],
    peaceLogs: value.peaceLogs ?? [],
    mood: value.mood?.gantry ? { ...defaultMood(), ...value.mood } : starter.mood,
    alienWorlds: value.alienWorlds?.length ? value.alienWorlds : starter.alienWorlds,
    alienVisited: value.alienVisited ?? [],
    alienAlliance: value.alienAlliance ?? {},
    alienExchanges: value.alienExchanges ?? [],
    architect: { ...starter.architect, ...(value.architect ?? {}) },
    lore: value.lore ?? [],
    passagesStudied: value.passagesStudied ?? [],
    booksExplored: value.booksExplored ?? [],
    astroStudied: value.astroStudied ?? [],
    safetyStationReady: value.safetyStationReady === true,
    showSafety: value.showSafety !== false,
    safetyLog: Array.isArray(value.safetyLog) ? value.safetyLog.slice(0, 40) : [],
    citizensReady: value.citizensReady === true,
    showCitizens: value.showCitizens !== false,
    neighborhoods: Array.isArray(value.neighborhoods) ? value.neighborhoods : [],
    houses: Array.isArray(value.houses) ? value.houses : [],
    neighborhoodsReady: value.neighborhoodsReady === true,
    showNeighborhoods: value.showNeighborhoods !== false,
    townName: typeof value.townName === 'string' && value.townName.trim() ? value.townName.trim() : (value.name || DEFAULT_TOWN_NAME),
    townReady: value.townReady === true,
    restaurants: Array.isArray(value.restaurants) ? value.restaurants : [],
    parks: Array.isArray(value.parks) ? value.parks : [],
    dogParks: Array.isArray(value.dogParks) ? value.dogParks : [],
    roads: Array.isArray(value.roads) ? value.roads : [],
    civicLifeReady: value.civicLifeReady === true,
    showTraffic: value.showTraffic !== false,
    showRoadNames: value.showRoadNames !== false,
    pauseTraffic: value.pauseTraffic === true,
    showPetWalk: value.showPetWalk !== false,
    bridges: Array.isArray(value.bridges) ? value.bridges : [],
    landscapeReady: value.landscapeReady === true,
    rangeName: typeof value.rangeName === 'string' && value.rangeName.trim() ? value.rangeName.trim() : RANGE_NAME,
    showContours: value.showContours !== false,
    showTrailMarkers: value.showTrailMarkers !== false,
    showWildlifeSightings: value.showWildlifeSightings !== false,
    settlements: Array.isArray(value.settlements) ? value.settlements : [],
    activeSettlementId: typeof value.activeSettlementId === 'string' && value.activeSettlementId ? value.activeSettlementId : HOME_SETTLEMENT_ID,
    regionRoutes: Array.isArray(value.regionRoutes) ? value.regionRoutes : [],
    settlementsReady: value.settlementsReady === true,
    pauseRegionTravel: value.pauseRegionTravel === true,
    airports: Array.isArray(value.airports) ? value.airports : [],
    fleet: Array.isArray(value.fleet) ? value.fleet : [],
    flights: Array.isArray(value.flights) ? value.flights : [],
    trips: Array.isArray(value.trips) ? value.trips : [],
    airReady: value.airReady === true,
    pauseFlights: value.pauseFlights === true,
    showFlightPaths: value.showFlightPaths !== false,
    showRegionRoads: value.showRegionRoads !== false,
    showRegionRail: value.showRegionRail !== false,
    globalReady: value.globalReady === true,
    travelStamps: Array.isArray(value.travelStamps) ? value.travelStamps : [],
    relocations: Array.isArray(value.relocations) ? value.relocations : [],
    worldMapFilter: typeof value.worldMapFilter === 'string' && value.worldMapFilter ? value.worldMapFilter : 'Home Region (Brightvane)',
    showInternationalFlights: value.showInternationalFlights !== false,
    spaceportReady: value.spaceportReady === true,
    spaceportName: typeof value.spaceportName === 'string' && value.spaceportName.trim() ? value.spaceportName.trim() : 'VaneOrbit Spaceport',
    hopperName: typeof value.hopperName === 'string' && value.hopperName.trim() ? value.hopperName.trim() : 'Gantry Hopper',
    heavyName: typeof value.heavyName === 'string' && value.heavyName.trim() ? value.heavyName.trim() : 'Highvane Heavy',
    deckName: typeof value.deckName === 'string' && value.deckName.trim() ? value.deckName.trim() : 'Steady Deck I',
    spaceportPads: Array.isArray(value.spaceportPads) ? value.spaceportPads : [],
    spaceportLaunch: value.spaceportLaunch ?? idleLaunch(),
    launchHistory: Array.isArray(value.launchHistory) ? value.launchHistory.slice(0, 40) : [],
    deployedSats: Array.isArray(value.deployedSats) ? value.deployedSats.slice(0, 24) : [],
    spaceportCrew: value.spaceportCrew && typeof value.spaceportCrew === 'object' ? value.spaceportCrew : {},
    showOrbitalPad: value.showOrbitalPad === true,
    orbitalPadHost: typeof value.orbitalPadHost === 'string' && value.orbitalPadHost ? value.orbitalPadHost : 'quarryfen',
    founderReady: value.founderReady === true,
    founderName: typeof value.founderName === 'string' && value.founderName.trim() ? value.founderName.trim() : DEFAULT_FOUNDER_NAME,
    founderBio: typeof value.founderBio === 'string' && value.founderBio.trim() ? value.founderBio.trim() : DEFAULT_FOUNDER_BIO,
    founderHomeId: value.founderHomeId === 'brightvane' ? 'brightvane' : 'quarryfen',
    founderLocationId: typeof value.founderLocationId === 'string' && value.founderLocationId ? value.founderLocationId.slice(0, 48) : 'quarryfen',
    founderCampusMood: typeof value.founderCampusMood === 'number' ? value.founderCampusMood : 62,
    founderBriefing: typeof value.founderBriefing === 'string' ? value.founderBriefing.slice(0, 120) : '',
    developingReady: value.developingReady === true,
    fictionalCountries: Array.isArray(value.fictionalCountries) ? value.fictionalCountries : [],
    jobsReady: value.jobsReady === true,
    careerOpenings: Array.isArray(value.careerOpenings) ? value.careerOpenings : [],
    showJobsHeatmap: value.showJobsHeatmap === true,
    schoolsReady: value.schoolsReady === true,
    schools: Array.isArray(value.schools) ? value.schools : [],
    natureReady: value.natureReady === true,
    natureSeason: NATURE_SEASONS.includes(value.natureSeason) ? value.natureSeason : 'Summer Lush',
    naturePlots: Array.isArray(value.naturePlots) ? value.naturePlots : [],
    desertReady: value.desertReady === true,
    desertPlots: Array.isArray(value.desertPlots) ? value.desertPlots : [],
    showDesertWildlife: value.showDesertWildlife !== false,
    seasonsReady: value.seasonsReady === true,
    seasonId: SEASON_IDS.includes(value.seasonId) ? value.seasonId : 'Summer',
    seasonAutoCycle: value.seasonAutoCycle === true,
    seasonCyclePaused: value.seasonCyclePaused === true,
    seasonSpeed: typeof value.seasonSpeed === 'number' ? value.seasonSpeed : 1,
    seasonDay: typeof value.seasonDay === 'number' ? value.seasonDay : 30,
    customTraditions: Array.isArray(value.customTraditions) ? value.customTraditions : [],
    celebrations: Array.isArray(value.celebrations) ? value.celebrations : [],
    communitySpirit: typeof value.communitySpirit === 'number' ? value.communitySpirit : 64,
    seasonMemories: Array.isArray(value.seasonMemories) ? value.seasonMemories : [],
    globalCitizensReady: value.globalCitizensReady === true,
    penPals: Array.isArray(value.penPals) ? value.penPals : [],
    councilsReady: value.councilsReady === true,
    civicCouncils: Array.isArray(value.civicCouncils) ? value.civicCouncils : [],
    sisterTowns: Array.isArray(value.sisterTowns) ? value.sisterTowns : [],
    councilFocus: typeof value.councilFocus === 'string' && value.councilFocus ? value.councilFocus : 'brightvane',
    alliancesReady: value.alliancesReady === true,
    civicAlliances: Array.isArray(value.civicAlliances) ? value.civicAlliances : [],
    showAllianceArcs: value.showAllianceArcs !== false,
    allianceFlightPass: value.allianceFlightPass === true,
    dramaReady: value.dramaReady === true,
    dramaMode: value.dramaMode === 'Good & Rival Drama' ? 'Good & Rival Drama' : 'Peaceful Only',
    alignments: Array.isArray(value.alignments) ? value.alignments : [],
    dilemmas: Array.isArray(value.dilemmas) ? value.dilemmas : [],
    dramaFlags: Array.isArray(value.dramaFlags) ? value.dramaFlags : [],
    allianceTensions: Array.isArray(value.allianceTensions) ? value.allianceTensions : [],
    redemptions: Array.isArray(value.redemptions) ? value.redemptions : [],
    dramaLog: Array.isArray(value.dramaLog) ? value.dramaLog : [],
    statesReady: value.statesReady === true,
    fictionalStates: Array.isArray(value.fictionalStates) ? value.fictionalStates : [],
    showStateBorders: value.showStateBorders !== false,
    stateFocus: typeof value.stateFocus === 'string' && value.stateFocus ? value.stateFocus : 'sunbasin',
    stateTransitPass: value.stateTransitPass === true,
    churchesReady: value.churchesReady === true,
    churches: Array.isArray(value.churches) ? value.churches : [],
    churchDrives: Array.isArray(value.churchDrives) ? value.churchDrives : [],
    churchFocus: typeof value.churchFocus === 'string' ? value.churchFocus : '',
    strategyReady: value.strategyReady === true,
    frontierParcels: Array.isArray(value.frontierParcels) ? value.frontierParcels : [],
    landTreaties: Array.isArray(value.landTreaties) ? value.landTreaties : [],
    civicDisputes: Array.isArray(value.civicDisputes) ? value.civicDisputes : [],
    tradeRoutes: Array.isArray(value.tradeRoutes) ? value.tradeRoutes : [],
    bylaws: Array.isArray(value.bylaws) ? value.bylaws : [],
    taxBooks: Array.isArray(value.taxBooks) ? value.taxBooks : [],
    currencies: Array.isArray(value.currencies) ? value.currencies : [],
    strategyFocus: typeof value.strategyFocus === 'string' && value.strategyFocus ? value.strategyFocus : 'meadowvale-tract',
    strategyMeters: value.strategyMeters && typeof value.strategyMeters.safety === 'number' ? value.strategyMeters : { safety: 62, canopy: 48, cleanliness: 58 },
    crisisReady: value.crisisReady === true,
    crisisMode: value.crisisMode === true,
    crisisStage: value.crisisStage ?? 'Stable & Cooperative',
    crisisScenario: value.crisisScenario ?? '',
    crisisRole: value.crisisRole ?? 'Mediator',
    crisisCounters: value.crisisCounters ?? { tension: 18, influence: 52, supply: 64, civilianSafety: 72, infrastructure: 68, trust: 60, peace: 58 },
    crisisTurns: Array.isArray(value.crisisTurns) ? value.crisisTurns : [],
    crisisSectors: Array.isArray(value.crisisSectors) ? value.crisisSectors : [],
    crisisDebrief: value.crisisDebrief ?? null,
    worldEconomyReady: value.worldEconomyReady === true,
    economyScope: typeof value.economyScope === 'string' && value.economyScope ? value.economyScope : 'brightvane-region',
    economyTick: typeof value.economyTick === 'number' ? value.economyTick : 0,
    economyCondition: value.economyCondition ?? 'Steady Growth',
    economyAutoSim: value.economyAutoSim === true,
    economyPaused: value.economyPaused === true,
    economyPriceHistory: value.economyPriceHistory && typeof value.economyPriceHistory === 'object' ? value.economyPriceHistory : {},
    economyGoods: Array.isArray(value.economyGoods) ? value.economyGoods : [],
    economyLedger: Array.isArray(value.economyLedger) ? value.economyLedger : [],
    economyHouseholds: Array.isArray(value.economyHouseholds) ? value.economyHouseholds : [],
    economyBusinesses: Array.isArray(value.economyBusinesses) ? value.economyBusinesses : [],
    economyCoopRate: typeof value.economyCoopRate === 'number' ? value.economyCoopRate : 3,
    economyCoopReserve: typeof value.economyCoopReserve === 'number' ? value.economyCoopReserve : 24,
    economyCoopFunded: typeof value.economyCoopFunded === 'string' ? value.economyCoopFunded : '',
    economyHouseholdFocus: typeof value.economyHouseholdFocus === 'string' ? value.economyHouseholdFocus : '',
    economyBoosts: value.economyBoosts && typeof value.economyBoosts === 'object' ? value.economyBoosts : {},
    economyEventNote: typeof value.economyEventNote === 'string' ? value.economyEventNote : '',
    economyOverview: value.economyOverview && typeof value.economyOverview.gdp === 'number' ? value.economyOverview : { gdp: 0, avgIncome: 0, jobsFilled: 0, priceIndex: 0, tradeBalance: 0, treasury: 0, cleanEnergy: 0, prosperity: 0 },
    banksReady: value.banksReady === true,
    bankBranches: Array.isArray(value.bankBranches) ? value.bankBranches : [],
    bankAccounts: Array.isArray(value.bankAccounts) ? value.bankAccounts : [],
    bankLoans: Array.isArray(value.bankLoans) ? value.bankLoans : [],
    bankLedger: Array.isArray(value.bankLedger) ? value.bankLedger : [],
    bankPolicyRate: typeof value.bankPolicyRate === 'number' ? value.bankPolicyRate : 3,
    bankReserveRequirement: typeof value.bankReserveRequirement === 'number' ? value.bankReserveRequirement : 10,
    bankFocus: typeof value.bankFocus === 'string' ? value.bankFocus : '',
    bankAccountFocus: typeof value.bankAccountFocus === 'string' ? value.bankAccountFocus : '',
    taxesReady: value.taxesReady === true,
    universalTaxRates: value.universalTaxRates && typeof value.universalTaxRates === 'object' ? value.universalTaxRates : {},
    taxSplit: value.taxSplit && typeof value.taxSplit.town === 'number' ? value.taxSplit : { town: 60, state: 25, country: 15 },
    taxExemptPantry: value.taxExemptPantry === true,
    taxExemptAid: value.taxExemptAid === true,
    taxReceipts: Array.isArray(value.taxReceipts) ? value.taxReceipts : [],
    citizenTaxes: Array.isArray(value.citizenTaxes) ? value.citizenTaxes : [],
    mortgagesReady: value.mortgagesReady === true,
    mortgages: Array.isArray(value.mortgages) ? value.mortgages : [],
    mortgageFocus: typeof value.mortgageFocus === 'string' ? value.mortgageFocus : '',
    weatherReady: value.weatherReady === true,
    weatherUnit: value.weatherUnit === 'C' ? 'C' : 'F',
    weatherAuto: value.weatherAuto === true,
    weatherIntensity: typeof value.weatherIntensity === 'number' ? value.weatherIntensity : 40,
    weatherFocus: typeof value.weatherFocus === 'string' ? value.weatherFocus : 'brightvane',
    weatherPlaces: Array.isArray(value.weatherPlaces) ? value.weatherPlaces : [],
    spaceportWeatherHold: value.spaceportWeatherHold === true,
    weatherSolar: typeof value.weatherSolar === 'number' ? value.weatherSolar : 78,
    weatherNote: typeof value.weatherNote === 'string' ? value.weatherNote : '',
    atmosphereReady: value.atmosphereReady === true,
    atmosphereAltitudeKm: typeof value.atmosphereAltitudeKm === 'number' ? value.atmosphereAltitudeKm : 2,
    stationName: typeof value.stationName === 'string' ? value.stationName : 'Highvane Orbital Station',
    stationCallsign: 'HV-1',
    stationPhase: typeof value.stationPhase === 'number' ? value.stationPhase : 0.18,
    stationSpotter: value.stationSpotter !== false,
    stationCrew: Array.isArray(value.stationCrew) ? value.stationCrew : [],
    stationDocked: value.stationDocked === true,
    stationCraft: typeof value.stationCraft === 'string' ? value.stationCraft : '',
    stationO2: typeof value.stationO2 === 'number' ? value.stationO2 : 96,
    stationCO2: typeof value.stationCO2 === 'number' ? value.stationCO2 : 92,
    stationWater: typeof value.stationWater === 'number' ? value.stationWater : 88,
    stationPower: typeof value.stationPower === 'number' ? value.stationPower : 84,
    stationGreens: typeof value.stationGreens === 'number' ? value.stationGreens : 3,
    stationScience: typeof value.stationScience === 'number' ? value.stationScience : 40,
    stationExperiments: Array.isArray(value.stationExperiments) ? value.stationExperiments : [],
    stationNote: typeof value.stationNote === 'string' ? value.stationNote : '',
    stationModule: typeof value.stationModule === 'string' ? value.stationModule : 'cupola',
  }
  return ensureOrbit(ensureWeather(ensureMortgages(ensureTaxes(ensureBanks(ensureWorldEconomy(ensureCrisis(ensureStrategy(ensureChurches(ensureDrama(ensureStates(ensureAlliances(ensureCouncils(ensureGlobalCitizens(ensureSeasons(ensureDesert(ensureNature(ensureSchools(ensureCareers(ensureFounder(ensureSpaceport(ensureInternationalAir(ensureAirTravel(ensureDevelopingCountries(ensureGlobalSettlements(ensureSettlements(ensureLandscape(ensureCivicLife(ensureTown(ensureNeighborhoods(ensureCitizens(ensureSafetyStation(normalized))))))))))))))))))))))))))))))))
}

export function ensureAirTravel(world: WorldSave): WorldSave {
  const migrating = world.airReady !== true
  const next = ensureAir(world)
  if (!migrating) return next
  return {
    ...next,
    roads: syncRoads(next.tiles, next.roads ?? []),
    settlements: next.settlements.map((settlement) => ({ ...settlement, roads: syncRoads(settlement.tiles, settlement.roads ?? []) })),
  }
}

export function ensureLandscape(world: WorldSave): WorldSave {
  const tiles = world.landscapeReady ? world.tiles : placeLandscape(world.tiles)
  return {
    ...world,
    tiles,
    bridges: syncBridges(tiles, world.bridges ?? []),
    roads: syncRoads(tiles, world.roads ?? []),
    houses: syncHouses(tiles, world.houses ?? []),
    landscapeReady: true,
    rangeName: world.rangeName || RANGE_NAME,
    showContours: world.showContours !== false,
    showTrailMarkers: world.showTrailMarkers !== false,
    showWildlifeSightings: world.showWildlifeSightings !== false,
  }
}

export function ensureCivicLife(world: WorldSave): WorldSave {
  const tiles = world.civicLifeReady ? world.tiles : placeCivicLife(world.tiles)
  return {
    ...world,
    tiles,
    restaurants: syncRestaurants(tiles, world.restaurants ?? []),
    parks: syncParks(tiles, world.parks ?? []),
    dogParks: syncDogParks(tiles, world.dogParks ?? []),
    roads: syncRoads(tiles, world.roads ?? []),
    houses: syncHouses(tiles, world.houses ?? []),
    civicLifeReady: true,
    showTraffic: world.showTraffic !== false,
    showRoadNames: world.showRoadNames !== false,
    pauseTraffic: world.pauseTraffic === true,
    showPetWalk: world.showPetWalk !== false,
    economy: { ...world.economy, townCredits: typeof world.economy.townCredits === 'number' ? world.economy.townCredits : 48 },
  }
}

export function ensureTown(world: WorldSave): WorldSave {
  const legacy = world.name === 'Modern Village' || world.name === 'Starter Village' || world.townName === 'Modern Village'
  const townName = world.townReady && world.townName ? world.townName : (legacy || !world.townName ? DEFAULT_TOWN_NAME : world.townName)
  const tiles = world.townReady ? world.tiles : placeTownLandmarks(world.tiles)
  const xp = Math.max(world.progress.xp, world.townReady ? world.progress.xp : 40)
  const gps = world.gps.map((point, index) => index === 0 && (point.name === 'Modern Village' || point.name === 'Starter Village') ? { ...point, name: townName } : point)
  return {
    ...world,
    name: townName,
    townName,
    tiles,
    houses: syncHouses(tiles, world.houses ?? []),
    gps: gps.length ? gps : world.gps,
    progress: { ...world.progress, xp },
    greeting: legacy ? 'Welcome to fictional Brightvane. Neighbors, pets, homes, and jobs are simulated.' : world.greeting,
    townReady: true,
  }
}

export function ensureNeighborhoods(world: WorldSave): WorldSave {
  const tiles = world.neighborhoodsReady ? world.tiles : placeStarterHouses(world.tiles)
  const neighborhoods = world.neighborhoodsReady && world.neighborhoods.length ? world.neighborhoods : starterNeighborhoods()
  let houses = syncHouses(tiles, world.houses ?? [])
  if (!world.neighborhoodsReady) houses = assignStarterHomes(houses, world.households)
  return { ...world, tiles, neighborhoods, houses, neighborhoodsReady: true, showNeighborhoods: world.showNeighborhoods !== false }
}

export function ensureCitizens(world: WorldSave): WorldSave {
  if (world.citizensReady) return { ...world, showCitizens: world.showCitizens !== false }
  const residents = [...world.residents]
  for (const citizen of starterEverydayCitizens()) {
    if (residents.length >= 24) break
    if (!residents.some((item) => item.id === citizen.id)) residents.push(citizen)
  }
  const households = [...world.households]
  for (const house of starterCitizenHouseholds()) {
    if (households.length >= 16) break
    if (!households.some((item) => item.id === house.id)) households.push(house)
  }
  const bonds = [...world.bonds]
  for (const resident of residents) {
    if (bonds.length >= 80) break
    if (!bonds.some((bond) => (bond.a === 'gantry' && bond.b === resident.id) || (bond.b === 'gantry' && bond.a === resident.id))) {
      bonds.push({ id: `gantry-${resident.id}`, a: 'gantry', b: resident.id, score: 20 })
    }
  }
  const moods = { ...world.mood.residents }
  for (const resident of residents) {
    if (!moods[resident.id]) moods[resident.id] = 'Calm'
  }
  return {
    ...world,
    residents,
    households,
    bonds,
    mood: { ...world.mood, residents: moods },
    citizensReady: true,
    showCitizens: world.showCitizens !== false,
  }
}

export function hasSafetyStation(tiles: TileId[][]): boolean {
  return tiles.some((row) => row.includes('station'))
}

export function placeSafetyStation(tiles: TileId[][]): TileId[][] {
  if (hasSafetyStation(tiles)) return tiles
  const next = tiles.map((row) => [...row])
  const preferred: [number, number][] = [[7, 1], [1, 0], [0, 4], [7, 14]]
  for (const [row, col] of preferred) {
    if (next[row]?.[col] === 'empty') {
      next[row][col] = 'station'
      return next
    }
  }
  for (let row = 0; row < next.length; row += 1) {
    for (let col = 0; col < (next[row]?.length ?? 0); col += 1) {
      if (next[row][col] === 'empty') {
        next[row][col] = 'station'
        return next
      }
    }
  }
  return next
}

export function ensureSafetyStation(world: WorldSave): WorldSave {
  const tiles = world.tiles.map((row) => [...row])
  const stations = tiles.flat().filter((tile) => tile === 'station').length
  if (stations === 1 && tiles[11]?.[1] === 'station' && tiles[7]?.[1] === 'empty') {
    tiles[11][1] = 'empty'
    tiles[7][1] = 'station'
  }
  if (world.safetyStationReady) return { ...world, tiles }
  return { ...world, tiles: placeSafetyStation(tiles), safetyStationReady: true, showSafety: world.showSafety !== false, safetyLog: world.safetyLog ?? [] }
}

export function loadWorldSave(): WorldSave {
  const saved = loadJson<WorldSave | null>(SAVE_KEY, null)
  if (!saved || worldSaveProblem(saved)) return createStarterVillage()
  const world = normalizeWorld(saved)
  return world
}

export function saveWorldSave(world: WorldSave): void {
  saveJson(SAVE_KEY, { ...syncActiveSettlement(ensureOrbit(ensureWeather(ensureMortgages(ensureTaxes(ensureBanks(ensureWorldEconomy(ensureCrisis(ensureStrategy(ensureChurches(ensureDrama(ensureStates(ensureAlliances(ensureCouncils(ensureGlobalCitizens(ensureSeasons(ensureDesert(ensureNature(ensureSchools(world))))))))))))))))))), updatedAt: Date.now() })
}

export function parseWorldSave(raw: string): { world?: WorldSave; error?: string } {
  if (raw.length > MAX_IMPORT) return { error: 'That world file is larger than the local size limit.' }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { error: 'That file is not valid JSON.' }
  }
  const problem = worldSaveProblem(parsed)
  if (problem) return { error: problem }
  return { world: normalizeWorld(parsed as WorldSave) }
}

export function stageFor(xp: number): { name: string; next: number; index: number } {
  let index = 0
  for (let i = 0; i < STAGES.length; i += 1) if (xp >= STAGES[i].xp) index = i
  const next = STAGES[Math.min(index + 1, STAGES.length - 1)].xp
  return { name: STAGES[index].name, next: index === STAGES.length - 1 ? STAGES[index].xp : next, index }
}

export function countTiles(tiles: TileId[][], tile: TileId): number {
  return tiles.reduce((sum, row) => sum + row.filter((item) => item === tile).length, 0)
}

export function chooseJobs(world: WorldSave, learnedText: string): Record<string, JobAssignment> {
  const agents = [{ id: 'gantry', name: 'GantryVane', favorite: 'beacon' as TileId }, ...world.residents.map((item) => ({ id: item.id, name: item.name, favorite: item.favorite }))]
  const assigned: Record<string, JobAssignment> = {}
  const used: Partial<Record<JobId, number>> = {}
  const learned = learnedText.toLowerCase()
  for (const agent of agents) {
    const locked = world.jobs[agent.id]
    if (locked?.locked) {
      assigned[agent.id] = locked
      used[locked.job] = (used[locked.job] ?? 0) + 1
      continue
    }
    let best = JOBS[JOBS.length - 1]
    let bestScore = -Infinity
    for (const job of JOBS) {
      const tiles = job.tiles.reduce((sum, tile) => sum + countTiles(world.tiles, tile), 0)
      const affinity = job.tiles.includes(agent.favorite) ? 4 : 0
      const topic = learned.includes(job.id) || learned.includes(job.title.toLowerCase().split(' ')[0]) ? 2 : 0
      const diversity = (used[job.id] ?? 0) * 5
      const civicNeed = job.id === 'safety' && tiles > 0 ? 14 : (job.id === 'pilot' || job.id === 'attendant' || job.id === 'ground' || job.id === 'mechanic' || job.id === 'astronaut' || job.id === 'director' || job.id === 'launcheng' || job.id === 'padcrew' || job.id === 'recovery' || job.id === 'payload') && tiles > 0 ? 6 : 0
      const score = tiles * 3 + affinity + topic + civicNeed - diversity + (job.id === 'explorer' ? 1 : 0)
      if (score > bestScore) {
        bestScore = score
        best = job
      }
    }
    used[best.id] = (used[best.id] ?? 0) + 1
    const tileCount = best.tiles.reduce((sum, tile) => sum + countTiles(world.tiles, tile), 0)
    const petNote = best.id === 'habitat' ? ` and ${world.pets.length} pets` : ''
    assigned[agent.id] = {
      job: best.id,
      locked: false,
      landmark: best.landmark,
      reason: best.id === 'explorer'
        ? `${agent.name} chose Village Explorer because no stronger landmark need was open.`
        : `${agent.name} chose ${best.title} to look after ${tileCount} ${best.landmark} tile${tileCount === 1 ? '' : 's'}${petNote}.`,
    }
  }
  return assigned
}

export function jobTitle(id: JobId): string {
  return JOBS.find((item) => item.id === id)?.title ?? 'Village Explorer'
}
