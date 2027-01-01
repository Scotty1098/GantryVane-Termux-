import { useEffect, useRef, useState } from 'react'
import { COUNTRY_CARDS, BLUEPRINTS, INCOME_GROUPS, INCOME_NOTE, type IncomeGroup } from '../lib/countryStudy'
import { CONTINENTS, type Continent } from '../lib/countries'
import { autoSaveNote, backupBundle, recordEvent, saveNote } from '../lib/aiLog'
import { localReply } from '../lib/chatEngine'
import { findPii } from '../lib/pii'
import { GPS_LABEL, bearingDeg, compass, exportGpx, formatLatLon, haversineKm, interpolateGreatCircle, type GpsWaypoint } from '../lib/gps'
import { buildEarthTexture, drawGlobe, hitCountry, screenToLatLon, sunPosition } from '../lib/globe'
import { SPACE_BODIES } from '../lib/space'
import { PLANET_DESTINATIONS } from '../lib/planetDestinations'
import { TILES, TILE_LABEL, TILE_REACTIONS, blocked, findPath, landmarks, type TileId } from '../lib/world'
import {
  JOBS,   PET_SPECIES, SAFETY_ACTIONS, SAFETY_BANNER, SAFETY_EMERGENCY, STARTER_PIN, chooseJobs, classicVillageTiles, createStarterVillage, ecoCampusTiles,
  ensureAirTravel, ensureCivicLife, ensureLandscape, ensureNeighborhoods, hasSafetyStation, jobTitle, loadWorldSave, parseWorldSave, placeSafetyStation, saveWorldSave, stageFor, type JobId, type PetSpecies, type WorldSave,
} from '../lib/worldModel'
import { AIR_BANNER, INTERNATIONAL_AIR_NOTE, addAirportToSettlement, landTrips, tripProgress, type CitizenTrip } from '../lib/air'
import { AID_KITS, GLOBAL_BANNER, HOME_REGION, HOME_STYLES, WORLD_FILTERS, addHomeInSettlement, createGlobalSettlement, ensureGlobalSettlements, ensureInternationalAir, isGlobalSettlement, moveCitizenToSettlement, settlementsInCountry, settlementMatchesFilter, shareAidKit, stampsForLanding, type AidKit, type HomeStyle } from '../lib/globalSettlements'
import { LANDSCAPE_BANNER, RANGE_NAME, isBridgeTile, overlookSpot, snapBridgeTile } from '../lib/landscape'
import { GLOBAL_PIN_LABEL, HOME_SETTLEMENT_ID, REGION_BANNER, SETTLEMENT_BIOMES, SETTLEMENT_KINDS, SETTLEMENT_THEMES, createCustomSettlement, ensureSettlements, govLabel, settlementNameProblem, switchSettlement, travelPreview, type SettlementBiome, type SettlementKind, type SettlementTheme } from '../lib/settlements'
import { TOWN_LIFE_BANNER, connectRoad, intersectionCells, isRoadTile, lifeLandmarks, routePreview, type RoadTile } from '../lib/townLife'
import { HOUSE_CAPACITY, NEIGHBORHOOD_BANNER, isHouseTile, nearbyAmenities, neighborhoodFor, neighborhoodScores, syncHouses } from '../lib/houses'
import { BOND_LABEL, CITIZEN_NAMES, CITIZEN_ROLES, CORE_RESIDENT_IDS, bondLevel, bumpBond, makeCitizen, petHome, stewardshipFromTiles } from '../lib/community'
import { loadLearned } from '../lib/learning'
import { readSectionParam } from '../lib/sectionJump'
import { loadJson, uid } from '../lib/storage'
import { AIR_PROPOSALS, LIFE_PROPOSALS, SAFETY_PROPOSAL, loadCivic, saveCivic } from '../lib/civic'
import { DAILY_PRACTICES, STUDY_LENSES, TENETS, VALUES_NOTE, lensById } from '../lib/traditions'
import { ASTRO_NOTE, DRAKE_BOUNDS, DRAKE_DEFAULTS, DRAKE_NOTE, PEACE_PROTOCOL, SCIENCE_CARDS, SCIFI_SCENARIOS, clampDrake, drakeN, type DrakeInputs } from '../lib/astrobiology'
import { ECONOMY_BANNER, LOCAL_PITCHES, MEGA_PITCHES, applyGrant, fairnessOverview, type Patron } from '../lib/economy'
import { WONDERS, type Wonder } from '../lib/wonders'
import { FOSSIL_SITES, type FossilSite } from '../lib/fossils'
import { HISTORY_CARDS, PEACE_BANNER } from '../lib/peace'
import { MOOD_COLOR, MOOD_NOTE, setMood, type MoodName } from '../lib/mood'
import { ALLIANCE_LEVELS, OTHER_WORLDS_BANNER, alienReply, alienWorldProblem, nextAlliance, type AlienWorld } from '../lib/otherWorlds'
import { loadAstroStudied, saveAstroStudied } from '../lib/astroStudy'
import { SacredReader } from './SacredReader'
import { AstroStudyPanel } from './AstroStudyPanel'
import { loadVoicePrefs, speakAloud } from '../lib/voice'
import { SpaceportPanel } from './SpaceportPanel'
import { FounderCard } from './FounderCard'
import { SPACEPORT_ID, activeLaunchArc, launchSnapshot, orbitalPadPin, syncSpaceportPads } from '../lib/spaceport'
import { CAMPUS_WORKS, FOUNDER_ID, ensureFounder } from '../lib/founder'
import { ensureCareers, openJobCount } from '../lib/careers'
import { FICTIONAL_COUNTRY_BADGE, ensureDevelopingCountries } from '../lib/fictionalCountries'
import { projectGlobePoint } from '../lib/globe'
import { JobsBoard } from './JobsBoard'
import { DevelopingPanel } from './DevelopingPanel'
import { SchoolPanel } from './SchoolPanel'
import { ensureSchools } from '../lib/schools'
import { LANDSCAPE_BRUSHES, NATURE_BANNER, canopyScore, communityBloomDay, drawNature, ensureNature, harvestOrchardTrees, mowLawns, natureLivabilityBonus, paintNature, plantFlowerBed, type LandscapeBrush } from '../lib/nature'
import { DESERT_BANNER, DESERT_BRUSHES, desertSightingNote, desertSunHours, drawDesert, ensureDesert, isDesertSettlement, paintDesert, prioritizeOasisWater, type DesertBrush } from '../lib/desert'
import { DECORATIONS, SEASON_IDS, SEASONS_BANNER, activeCelebration, addCustomTradition, advanceSeasonDay, allTraditions, biomeWeather, celebrateTradition, drawSeasons, ensureSeasons, globalThemeCards, restaurantSpecial, seasonNight, setSeason, type Decoration, type SeasonId } from '../lib/seasons'
import { CITIZEN_FILTERS, GLOBAL_CITIZEN_BANNER, addCitizenAnywhere, connectPenPals, ensureGlobalCitizens, filterRoster, globePopulation, inviteToTradition, rosterRows, visitFriend } from '../lib/globalCitizens'
import { councilForCountry, ensureCouncils } from '../lib/civicCouncils'
import { ALLIANCE_BANNER, allianceArcPairs, alliancesForPlace, ensureAlliances } from '../lib/alliances'
import { AllianceSummary } from './AlliancePanel'
import { ensureDrama } from '../lib/drama'
import { MAP_LAYERS, convexHull, ensureStates, expandHull, pointInHull, stateLabelPoint, type MapLayer } from '../lib/states'
import { AlignmentEditor, DramaPanel } from './DramaPanel'
import { ensureChurches } from '../lib/churches'
import { ensureStrategy, convertCredits, localPrice } from '../lib/strategy'
import { ensureCrisis } from '../lib/crisis'
import { ensureWorldEconomy } from '../lib/worldEconomy'
import { ensureBanks } from '../lib/worldBank'
import { ensureTaxes, chargeWithTax } from '../lib/worldTax'
import { ensureMortgages, type MortgageWorld } from '../lib/worldMortgage'
import { ensureWeather, isSevere, placeWeather, schoolWeatherNote, townWeatherNote, type WeatherWorld } from '../lib/worldWeather'
import { ensureOrbit, airSample, stationOverhead, type OrbitWorld } from '../lib/worldOrbit'
import { AtmospherePanel } from './AtmospherePanel'
import { StationPanel } from './StationPanel'
import { MortgageDesk } from './MortgagePanel'
import { WeatherPanel } from './WeatherPanel'
import { drawWeather } from './weatherDraw'
import { ChurchPanel } from './ChurchPanel'
import { EconomyPanel } from './EconomyPanel'
import { VillageScene3D, type SelectedWorldObject } from './VillageScene3D'
import { WorldDeviceSupport, type WorldXRSession } from './WorldDeviceSupport'
import { WorldPrinterSupport } from './WorldPrinterSupport'
import { SolarSystem3D } from './SolarSystem3D'
import { PathfinderShip3D } from './PathfinderShip3D'
import { PathfinderInterior3D } from './PathfinderInterior3D'
import { PlanetSurface3D } from './PlanetSurface3D'
import { RecruitingStation } from './RecruitingStation'
import { CountryResearchAtlas } from './CountryResearchAtlas'
import { GlobalMobilityHub } from './GlobalMobilityHub'
import { SpaceIndustryStations } from './SpaceIndustryStations'
import { DeviceOperationsCenter } from './DeviceOperationsCenter'

type ViewId = 'village' | 'region' | 'globe' | 'space'
type SpaceTab = 'solar' | 'other' | 'galaxies' | 'ship' | 'systems'

function download(filename: string, text: string, type: string) {
  const blob = new Blob([text], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function openKnowledge(tab: string) {
  localStorage.setItem('fl-knowledge-tab', JSON.stringify(tab))
  window.location.hash = '#/knowledge'
}

function researchStorageKey(suffix: string) {
  const token = localStorage.getItem('gv_session_token') || 'anonymous'
  let hash = 2166136261
  for (let index = 0; index < token.length; index += 1) {
    hash ^= token.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return `gv-research-${(hash >>> 0).toString(36)}-${suffix}`
}

export function WorldHub({ spaceFocus = false }: { spaceFocus?: boolean }) {
  const [world, setWorld] = useState<WorldSave>(() => {
    const saved = loadWorldSave()
    if (!saved.jobs || Object.keys(saved.jobs).length === 0) {
      saved.jobs = chooseJobs(saved, loadLearned().map((entry) => entry.title).join(' '))
    } else if (saved.autoJobs && ((hasSafetyStation(saved.tiles) && !Object.values(saved.jobs).some((job) => job.job === 'safety')) || saved.residents.some((resident) => !saved.jobs[resident.id]))) {
      saved.jobs = chooseJobs(saved, loadLearned().map((entry) => entry.title).join(' '))
    }
    if (!saved.astroStudied.length) saved.astroStudied = loadAstroStudied()
    const kjv = loadJson<{ passagesStudied?: string[]; booksExplored?: string[] }>('fl-kjv-study', {})
    if (!saved.passagesStudied.length && kjv.passagesStudied?.length) saved.passagesStudied = kjv.passagesStudied
    if (!saved.booksExplored.length && kjv.booksExplored?.length) saved.booksExplored = kjv.booksExplored
    saveWorldSave(saved)
    return saved
  })
  const [vrOpen, setVrOpen] = useState(() => {
    const section = readSectionParam()
    return section === 'home3d' || section === 'world3d' || section === 'innovation'
  })
  const [vrImmersive, setVrImmersive] = useState(false)
  const [xrSession, setXrSession] = useState<WorldXRSession | null>(null)
  const [selectedWorldObject, setSelectedWorldObject] = useState<SelectedWorldObject | null>(null)
  const [enteredBuilding, setEnteredBuilding] = useState<SelectedWorldObject | null>(null)
  useEffect(() => {
    setSelectedWorldObject(null)
    setEnteredBuilding(null)
  }, [world.activeSettlementId, world.tiles])
  useEffect(() => {
    setEnteredBuilding(null)
  }, [selectedWorldObject?.row, selectedWorldObject?.col, selectedWorldObject?.kind])
  const [vrSnap, setVrSnap] = useState(true)
  const [vrVignette, setVrVignette] = useState(true)
  const vrHost = useRef<HTMLDivElement | null>(null)
  const [view, setView] = useState<ViewId>(() => {
    const section = readSectionParam()
    if (section === 'region') return 'region'
    if (section === 'globe' || section === 'wonders' || section === 'fossils' || section === 'alliances') return 'globe'
    if (section === 'jobs' || section === 'schools' || section === 'churches' || section === 'landscape' || section === 'desert' || section === 'seasons' || section === 'citizens' || section === 'drama' || section === 'economy' || section === 'bank') return 'village'
    if (section === 'states') return 'region'
    if (section === 'space' || section === 'other' || spaceFocus) return 'space'
    return 'village'
  })
  const [spaceTab, setSpaceTab] = useState<SpaceTab>(() => (readSectionParam() === 'other' ? 'other' : 'solar'))
  const [selectedGalaxyId, setSelectedGalaxyId] = useState('milky-way')
  const [pathfinderDeck, setPathfinderDeck] = useState('Bridge')
  const [selectedPlanetDestination, setSelectedPlanetDestination] = useState('europa')
  const [planetSurveySite, setPlanetSurveySite] = useState('Landing Zone Alpha')
  const [planetScanCount, setPlanetScanCount] = useState(0)
  const [researchInstrument, setResearchInstrument] = useState('Imaging spectrometer')
  const [researchHypothesis, setResearchHypothesis] = useState('')
  const [experimentNotes, setExperimentNotes] = useState('')
  const [experimentRuns, setExperimentRuns] = useState<Array<{id:string;title:string;hypothesis:string;notes:string;destination:string;instrument:string;readingIds:string[];metadata?:{method:string;controlledVariables:Record<string,string>;environment:string;softwareVersion:string;dataProvenance:string;instrumentSnapshots:Array<{id:string;instrument:string;site:string;metadata:unknown}>};at:string}>>(() => loadJson(researchStorageKey('experiment-runs'), []))
  useEffect(() => { if (researchAccountRef.current === researchStorageKey('account')) saveJson(researchStorageKey('experiment-runs'), experimentRuns) }, [experimentRuns])
  const saveResearchExperiment = (destination: (typeof PLANET_DESTINATIONS)[number]) => {
    const related=instrumentReadings.filter((item)=>item.destination===destination.name)
    if(!related.length){setStatus('Run an instrument interface test before saving an experiment record.');return}
    const linkedRuns=related.slice(0,5).map((item)=>({id:item.id,instrument:item.instrument,site:item.site,metadata:item.metadata??null}))
    const record={id:uid('experiment'),title:`${researchInstrument} · ${destination.name}`,hypothesis:researchHypothesis.trim(),notes:experimentNotes.trim(),destination:destination.name,instrument:researchInstrument,readingIds:linkedRuns.map((item)=>item.id),metadata:{method:'GANTRY research interface experiment record; linked instrument runs are software-generated interface tests',controlledVariables:{destination:destination.name,surveySite:planetSurveySite,instrumentProfile:researchInstrument},environment:'Synthetic software test environment; no physical instrument acquisition',softwareVersion:'GANTRY AI World research workbench · interface-test profile 1',dataProvenance:'Experiment record contains user-authored hypothesis and notes plus linked synthetic interface-test data; not a scientific observation',instrumentSnapshots:linkedRuns},at:new Date().toISOString()}
    setExperimentRuns((current)=>[record,...current].slice(0,100))
    void persistSharedResearchRecord('experiment',record.title,record as unknown as Record<string,unknown>)
    setFieldCard(`Experiment record saved: ${record.title}. ${record.hypothesis||'No hypothesis supplied.'} Linked synthetic runs: ${record.readingIds.length}.`)
    setStatus('Research experiment record saved in this browser.')
    recordEvent('Research','Experiment Record',`Saved ${record.title} with ${record.readingIds.length} linked synthetic instrument runs.`)
  }
  const [instrumentReadings, setInstrumentReadings] = useState<Array<{id:string;instrument:string;destination:string;site:string;channels:Array<{label:string;value:number;unit:string}>;metadata?:{instrumentProfile:string;instrumentConfiguration:{profileRevision:string;channelDefinitions:Array<{label:string;unit:string}>;deterministicSeed:number};softwareVersion:string;testConditions:{destination:string;surveySite:string;environment:string;generationMethod:string};calibrationStatus:string;dataProvenance:string};at:string}>>(() => loadJson(researchStorageKey('instrument-readings'), []))
  useEffect(() => { if (researchAccountRef.current === researchStorageKey('account')) saveJson(researchStorageKey('instrument-readings'), instrumentReadings) }, [instrumentReadings])
  const runInstrumentTraining = (destination: (typeof PLANET_DESTINATIONS)[number]) => {
    const definitions:Record<string,Array<{label:string;unit:string;base:number;spread:number}>> = {
      'Imaging spectrometer':[{label:'Visible band response',unit:'relative units',base:0.62,spread:0.18},{label:'Near-infrared response',unit:'relative units',base:0.38,spread:0.2},{label:'Thermal channel',unit:'relative units',base:0.27,spread:0.16}],
      'Ground-penetrating radar':[{label:'Shallow reflection',unit:'relative amplitude',base:0.48,spread:0.2},{label:'Subsurface interface',unit:'relative amplitude',base:0.31,spread:0.18},{label:'Signal attenuation',unit:'relative factor',base:0.54,spread:0.15}],
      'Environmental package':[{label:'Temperature channel',unit:'illustrative °C',base:-85,spread:24},{label:'Pressure channel',unit:'illustrative kPa',base:0.7,spread:0.6},{label:'Radiation channel',unit:'relative index',base:0.45,spread:0.3}],
    }
    const seed=[...destination.id,...planetSurveySite,...researchInstrument].reduce((sum,char)=>sum+char.charCodeAt(0),0)
    const channels=(definitions[researchInstrument]??definitions['Imaging spectrometer']).map((item,index)=>({label:item.label,unit:item.unit,value:Number((item.base+Math.sin(seed*(index+1)*.17)*item.spread).toFixed(2))}))
    const metadata = {
      instrumentProfile: researchInstrument,
      instrumentConfiguration: { profileRevision: 'training-profile-1', channelDefinitions: (definitions[researchInstrument]??definitions['Imaging spectrometer']).map(({label,unit})=>({label,unit})), deterministicSeed: seed },
      softwareVersion: 'GANTRY AI World research workbench · interface-test profile 1',
      testConditions: { destination: destination.name, surveySite: planetSurveySite, environment: 'Synthetic software test environment', generationMethod: 'Deterministic illustrative values; not sensor acquisition' },
      calibrationStatus: 'Not calibrated — software interface test only',
      dataProvenance: 'Synthetic training data generated by the GANTRY research interface; not physical measurements or scientific observations',
    }
    const record={id:uid('instrument'),instrument:researchInstrument,destination:destination.name,site:planetSurveySite,channels,metadata,at:new Date().toISOString()}
    setInstrumentReadings((current)=>[record,...current].slice(0,100))
    void persistSharedResearchRecord('instrument_run',`${researchInstrument} · ${destination.name}`,record as unknown as Record<string,unknown>)
    setFieldCard(`Instrument training run: ${researchInstrument} · ${destination.name} · ${planetSurveySite}. Values are synthetic interface-test data, not observations.`)
    setStatus(`Synthetic ${researchInstrument} training run saved.`)
    recordEvent('Research','Instrument Training',`Saved synthetic ${researchInstrument} channel values for ${destination.name} at ${planetSurveySite}.`)
  }
  const [scienceRecords, setScienceRecords] = useState<Array<{id:string;destination:string;site:string;kind:'scan'|'sample';detail:string;at:string}>>(() => loadJson(researchStorageKey('field-records'), []))
  const [sharedResearchRecords, setSharedResearchRecords] = useState<Array<{id:string;type:string;title:string;payload:Record<string,unknown>;version?:number;createdAt:number;updatedAt:number}>>([])
  const [researchSyncStatus, setResearchSyncStatus] = useState('Sign in to sync research records securely to your GANTRY account.')
  const [reviewRecordId, setReviewRecordId] = useState('')
  const [reviewVersions, setReviewVersions] = useState<Array<{id:string;version:number;title:string;payload:Record<string,unknown>;changeNote:string;createdAt:number}>>([])
  const [reviewStatus, setReviewStatus] = useState('')
  const loadResearchVersions = async (recordId:string) => {
    const token=localStorage.getItem('gv_session_token')
    if(!token){setReviewStatus('Sign in to review account-synced versions.');return}
    try {
      const response=await fetch(`/api/research/records/${encodeURIComponent(recordId)}/versions`,{headers:{Authorization:`Bearer ${token}`}})
      const data=await response.json()
      if(!response.ok)throw new Error(data.error||'Could not load version history.')
      setReviewRecordId(recordId)
      setReviewVersions(data.versions||[])
      setReviewStatus(`Loaded ${(data.versions||[]).length} saved versions.`)
    } catch(error) {setReviewStatus(error instanceof Error?error.message:'Version history unavailable.')}
  }
  const restoreResearchVersion = async (versionId:string) => {
    const token=localStorage.getItem('gv_session_token')
    if(!token||!reviewRecordId)return
    try {
      const response=await fetch(`/api/research/records/${encodeURIComponent(reviewRecordId)}/versions/${encodeURIComponent(versionId)}/restore`,{method:'POST',headers:{Authorization:`Bearer ${token}`}})
      const data=await response.json()
      if(!response.ok)throw new Error(data.error||'Could not restore version.')
      setReviewStatus(`Restored as new version ${data.newVersion}; earlier versions remain available.`)
      await loadResearchVersions(reviewRecordId)
      const recordsResponse=await fetch('/api/research/records',{headers:{Authorization:`Bearer ${token}`}})
      const recordsData=await recordsResponse.json()
      if(recordsResponse.ok)setSharedResearchRecords(recordsData.records||[])
    } catch(error) {setReviewStatus(error instanceof Error?error.message:'Version restore failed.')}
  }
  const persistSharedResearchRecord = async (type:'experiment'|'instrument_run'|'field_record', title:string, payload:Record<string,unknown>) => {
    const token=localStorage.getItem('gv_session_token')
    if(!token){setResearchSyncStatus('Not signed in: this record remains saved only in this browser.');return}
    try {
      const response=await fetch('/api/research/records',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},body:JSON.stringify({type,title,payload})})
      const data=await response.json()
      if(!response.ok) throw new Error(data.error||'Research sync failed.')
      setSharedResearchRecords((current)=>[data.record,...current].slice(0,200))
      if(type==='instrument_run')setInstrumentReadings((current)=>[payload as unknown as typeof current[number],...current.filter((item)=>item.id!==payload.id)].slice(0,100))
      if(type==='field_record')setScienceRecords((current)=>[payload as unknown as typeof current[number],...current.filter((item)=>item.id!==payload.id)].slice(0,100))
      if(type==='experiment')setExperimentRuns((current)=>[payload as unknown as typeof current[number],...current.filter((item)=>item.id!==payload.id)].slice(0,100))
      setResearchSyncStatus('Synced to your authenticated GANTRY account.')
    } catch(error) { setResearchSyncStatus(error instanceof Error?error.message:'Research sync unavailable; local record retained.') }
  }
  const researchAccountRef = useRef(researchStorageKey('account'))
  useEffect(() => {
    let active = true
    let lastToken = localStorage.getItem('gv_session_token') || ''
    const loadAccountRecords = async (token: string) => {
      if (!token) {
        setSharedResearchRecords([])
        setReviewRecordId('')
        setReviewVersions([])
        setReviewStatus('')
        setInstrumentReadings(loadJson(researchStorageKey('instrument-readings'), []))
        setScienceRecords(loadJson(researchStorageKey('field-records'), []))
        setExperimentRuns(loadJson(researchStorageKey('experiment-runs'), []))
        setResearchSyncStatus('Not signed in: research records are stored separately in this browser.')
        return
      }
      try {
        const response = await fetch('/api/research/records', { headers: { Authorization: `Bearer ${token}` } })
        const data = await response.json()
        if (!response.ok) throw new Error(data.error || 'Could not load shared records.')
        if (!active || token !== (localStorage.getItem('gv_session_token') || '')) return
        const records = data.records || []
        setSharedResearchRecords(records)
        setInstrumentReadings(records.filter((item: {type:string}) => item.type === 'instrument_run').map((item: {payload:Record<string,unknown>}) => item.payload as unknown as typeof instrumentReadings[number]))
        setScienceRecords(records.filter((item: {type:string}) => item.type === 'field_record').map((item: {payload:Record<string,unknown>}) => item.payload as unknown as typeof scienceRecords[number]))
        setExperimentRuns(records.filter((item: {type:string}) => item.type === 'experiment').map((item: {payload:Record<string,unknown>}) => item.payload as unknown as typeof experimentRuns[number]))
        setResearchSyncStatus('Connected: private research records loaded from your authenticated GANTRY account.')
      } catch (error) {
        if (active && token === (localStorage.getItem('gv_session_token') || '')) setResearchSyncStatus(error instanceof Error ? error.message : 'Research sync unavailable.')
      }
    }
    void loadAccountRecords(lastToken)
    const checkSession = () => {
      const nextToken = localStorage.getItem('gv_session_token') || ''
      if (nextToken === lastToken) return
      lastToken = nextToken
      researchAccountRef.current = researchStorageKey('account')
      setSharedResearchRecords([])
      setReviewRecordId('')
      setReviewVersions([])
      setReviewStatus('')
      setInstrumentReadings([])
      setScienceRecords([])
      setExperimentRuns([])
      void loadAccountRecords(nextToken)
    }
    window.addEventListener('storage', checkSession)
    const interval = window.setInterval(checkSession, 750)
    return () => {
      active = false
      window.removeEventListener('storage', checkSession)
      window.clearInterval(interval)
    }
  }, [])
  useEffect(() => { if (researchAccountRef.current === researchStorageKey('account')) saveJson(researchStorageKey('field-records'), scienceRecords) }, [scienceRecords])
  const collectResearchSample = (destination: (typeof PLANET_DESTINATIONS)[number]) => {
    const sampleTypes: Record<string,string> = { europa:'Surface ice analogue', titan:'Organic-rich surface analogue', enceladus:'Ice and plume-particle analogue', io:'Volcanic material analogue', ganymede:'Icy regolith analogue', callisto:'Impact-regolith analogue', triton:'Nitrogen-ice analogue', phobos:'Rocky regolith analogue', deimos:'Rocky regolith analogue' }
    const detail = sampleTypes[destination.id] ?? 'Surface material analogue'
    const record = { id:uid('science'), destination:destination.name, site:planetSurveySite, kind:'sample' as const, detail, at:new Date().toISOString() }
    setScienceRecords((current)=>[record,...current].slice(0,100))
    void persistSharedResearchRecord('field_record',`Sample · ${destination.name}`,record as unknown as Record<string,unknown>)
    setFieldCard(`Research sample catalogued: ${detail} at ${destination.name} · ${planetSurveySite}. This is a simulated training record, not a physical sample or instrument measurement.`)
    setStatus(`Research sample record saved: ${destination.name}.`)
    recordEvent('Research','Sample Catalogue',`Catalogued ${detail} at ${destination.name}, ${planetSurveySite} (simulated training record).`)
  }
  const [pathfinderMission, setPathfinderMission] = useState<string | null>(null)
  const [pathfinderMissionPhase, setPathfinderMissionPhase] = useState<'idle' | 'briefed' | 'underway' | 'completed'>('idle')
  const [pathfinderElapsed, setPathfinderElapsed] = useState(0)
  useEffect(() => {
    if (pathfinderMissionPhase !== 'underway') return
    const started = Date.now() - pathfinderElapsed * 1000
    const timer = window.setInterval(() => setPathfinderElapsed(Math.floor((Date.now() - started) / 1000)), 1000)
    return () => window.clearInterval(timer)
  }, [pathfinderMissionPhase])
  const formatMissionClock = (seconds:number) => `${String(Math.floor(seconds/3600)).padStart(2,'0')}:${String(Math.floor((seconds%3600)/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`
  const [pathfinderMissionHistory, setPathfinderMissionHistory] = useState<Array<{id:string; mission:string; phase:string; at:string}>>(() => loadJson('gv-pathfinder-mission-history', []))
  const logPathfinderMission = (mission: string, phase: string) => setPathfinderMissionHistory((current) => [{id:uid('mission'),mission,phase,at:new Date().toISOString()},...current].slice(0,12))
  useEffect(() => { saveJson('gv-pathfinder-mission-history', pathfinderMissionHistory) }, [pathfinderMissionHistory])
  const [tool, setTool] = useState<TileId | 'erase'>('solar')
  const [landscapeBrush, setLandscapeBrush] = useState<LandscapeBrush | DesertBrush | ''>('')
  const [mode, setMode] = useState<'build' | 'explore' | 'follow'>('explore')
  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState(1)
  useEffect(() => {
    const onPersonalAiOrder = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.data?.source !== 'gantry-personal-ai' || event.data?.type !== 'world-order') return
      const action = event.data.action
      if (action === 'pause') {
        setPlaying(false)
        window.parent.postMessage({ source: 'gantry-ai-world', type: 'world-order-result', message: 'Confirmed: AI World simulation movement paused.' }, window.location.origin)
      } else if (action === 'resume') {
        setPlaying(true)
        window.parent.postMessage({ source: 'gantry-ai-world', type: 'world-order-result', message: 'Confirmed: AI World simulation movement resumed.' }, window.location.origin)
      } else if (action === 'faster') {
        setSpeed((current) => Math.min(4, Number((current + 0.5).toFixed(1))))
        window.parent.postMessage({ source: 'gantry-ai-world', type: 'world-order-result', message: 'Confirmed: AI World simulation speed increased.' }, window.location.origin)
      } else if (action === 'slower') {
        setSpeed((current) => Math.max(0.5, Number((current - 0.5).toFixed(1))))
        window.parent.postMessage({ source: 'gantry-ai-world', type: 'world-order-result', message: 'Confirmed: AI World simulation speed decreased.' }, window.location.origin)
      }
    }
    window.addEventListener('message', onPersonalAiOrder)
    return () => window.removeEventListener('message', onPersonalAiOrder)
  }, [])

  const [showResidents, setShowResidents] = useState(true)
  const [showLife, setShowLife] = useState(true)
  const [showSafety, setShowSafety] = useState(world.showSafety !== false)
  const [showCitizens, setShowCitizens] = useState(world.showCitizens !== false)
  const [showNeighborhoods, setShowNeighborhoods] = useState(world.showNeighborhoods !== false)
  const [showTraffic, setShowTraffic] = useState(world.showTraffic !== false)
  const [showRoadNames, setShowRoadNames] = useState(world.showRoadNames !== false)
  const [pauseTraffic, setPauseTraffic] = useState(world.pauseTraffic === true)
  const [showPetWalk, setShowPetWalk] = useState(world.showPetWalk !== false)
  const [selectedHouse, setSelectedHouse] = useState('')
  const [selectedRestaurant, setSelectedRestaurant] = useState('')
  const [selectedPark, setSelectedPark] = useState('')
  const [selectedDogPark, setSelectedDogPark] = useState('')
  const [selectedRoad, setSelectedRoad] = useState('')
  const [selectedBridge, setSelectedBridge] = useState('')
  const [showContours, setShowContours] = useState(world.showContours !== false)
  const [showTrailMarkers, setShowTrailMarkers] = useState(world.showTrailMarkers !== false)
  const [showWildlifeSightings, setShowWildlifeSightings] = useState(world.showWildlifeSightings !== false)
  const [routeFrom, setRouteFrom] = useState('Town Hall')
  const [routeTo, setRouteTo] = useState('Brightvane Paws Park')
  const [regionFrom, setRegionFrom] = useState(HOME_SETTLEMENT_ID)
  const [regionTo, setRegionTo] = useState('spindlebay')
  const [newTownName, setNewTownName] = useState('')
  const [newTownKind, setNewTownKind] = useState<SettlementKind>('Town')
  const [newTownBiome, setNewTownBiome] = useState<SettlementBiome>('Valley')
  const [newTownTheme, setNewTownTheme] = useState<SettlementTheme>('Balanced')
  const [newTownConnect, setNewTownConnect] = useState(HOME_SETTLEMENT_ID)
  const [editSettlementId, setEditSettlementId] = useState('')
  const [editSettlementName, setEditSettlementName] = useState('')
  const [editSettlementKind, setEditSettlementKind] = useState<SettlementKind>('Town')
  const [editSettlementNote, setEditSettlementNote] = useState('')
  const [newTownAirstrip, setNewTownAirstrip] = useState(false)
  const [newTownCountry, setNewTownCountry] = useState(HOME_REGION)
  const [newTownStyle, setNewTownStyle] = useState<HomeStyle>('Courtyard home')
  const [newTownPack, setNewTownPack] = useState(true)
  const [selectedAtlas, setSelectedAtlas] = useState('')
  const [moveCitizenId, setMoveCitizenId] = useState('')
  const [moveTarget, setMoveTarget] = useState('')
  const [aidKit, setAidKit] = useState<AidKit>('Solar Microgrid Kit')
  const [editAirstrip, setEditAirstrip] = useState(false)
  const [selectedAirport, setSelectedAirport] = useState('')
  const [flightFrom, setFlightFrom] = useState(HOME_SETTLEMENT_ID)
  const [flightTo, setFlightTo] = useState('spindlebay')
  const [flightPlane, setFlightPlane] = useState('plane-commuter')
  const [flightCitizens, setFlightCitizens] = useState<string[]>([])
  const [freePass, setFreePass] = useState(true)
  const [routeLine, setRouteLine] = useState<[number, number][]>([])
  const [neighborhoodName, setNeighborhoodName] = useState('')
  const [citizenQuery, setCitizenQuery] = useState('')
  const [citizenRole, setCitizenRole] = useState('All')
  const [citizenHouse, setCitizenHouse] = useState('All')
  const [citizenMood, setCitizenMood] = useState('All')
  const [citizenActivity, setCitizenActivity] = useState('All')
  const [citizenScope, setCitizenScope] = useState('All Globe')
  const [citizenPlace, setCitizenPlace] = useState('All')
  const [addCitizenTown, setAddCitizenTown] = useState(world.activeSettlementId)
  const [addCitizenHouse, setAddCitizenHouse] = useState('')
  const [addCitizenPet, setAddCitizenPet] = useState(false)
  const [addCitizenStudent, setAddCitizenStudent] = useState(false)
  const [addCitizenTradition, setAddCitizenTradition] = useState('Summer lantern night')
  const [addCitizenLanguage, setAddCitizenLanguage] = useState('English')
  const [visitTown, setVisitTown] = useState('marrowcreek')
  const [penFrom, setPenFrom] = useState('')
  const [penTo, setPenTo] = useState('')
  const [traditionName, setTraditionName] = useState('')
  const [traditionSeason, setTraditionSeason] = useState<SeasonId>('Spring')
  const [traditionPlaces, setTraditionPlaces] = useState('Brightvane')
  const [traditionNote, setTraditionNote] = useState('')
  const [traditionMeal, setTraditionMeal] = useState('')
  const [traditionDecor, setTraditionDecor] = useState<Decoration>('Lanterns')
  const [traditionActivity, setTraditionActivity] = useState('')
  const [selectedCitizen, setSelectedCitizen] = useState('')
  const [citizenName, setCitizenName] = useState('')
  const [citizenNewRole, setCitizenNewRole] = useState<string>(CITIZEN_ROLES[0])
  const [showWonders, setShowWonders] = useState(true)
  const [showFossils, setShowFossils] = useState(true)
  const [showHistory, setShowHistory] = useState(false)
  const [log, setLog] = useState<string[]>(['Brightvane loaded. Local simulation only.'])
  const [townDraft, setTownDraft] = useState(world.townName || world.name)
  const [bubble, setBubble] = useState(world.greeting)
  const [chat, setChat] = useState('')
  const [gantryGuideOpen, setGantryGuideOpen] = useState(true)
  const [showRecruiting, setShowRecruiting] = useState(false)
  const [showCountryAtlas, setShowCountryAtlas] = useState(false)
  const [showMobilityHub, setShowMobilityHub] = useState(false)
  const [showIndustryStations, setShowIndustryStations] = useState(false)
  const [showDeviceOperations, setShowDeviceOperations] = useState(false)
  const [gantryGuideMessage, setGantryGuideMessage] = useState('')
  const [gantryGuideReply, setGantryGuideReply] = useState('Welcome. I am GANTRY, your guide. I can help you explore, work, build, and travel between Earth and space.')
  const [status, setStatus] = useState('')
  const [continent, setContinent] = useState<'All' | Continent>('All')
  const [income, setIncome] = useState<'All' | IncomeGroup>('All')
  const [countryQuery, setCountryQuery] = useState('')
  const [selectedCountry, setSelectedCountry] = useState('')
  const [showJobs, setShowJobs] = useState(() => readSectionParam() === 'jobs')
  const [selectedFictional, setSelectedFictional] = useState('')
  const [selectedAlliance, setSelectedAlliance] = useState('')
  const [mapLayer, setMapLayer] = useState<MapLayer>('Town / City')
  const [selectedSchool, setSelectedSchool] = useState('')
  const [selectedChurch, setSelectedChurch] = useState('')
  const bellRingRef = useRef<{ id: string; at: number }>({ id: '', at: 0 })
  const [fieldCard, setFieldCard] = useState('')
  const [wonderCard, setWonderCard] = useState<Wonder | null>(null)
  const [fossilCard, setFossilCard] = useState<FossilSite | null>(null)
  const [digReady, setDigReady] = useState('')
  const [gpsFilter, setGpsFilter] = useState<'All' | 'Earth' | 'Space'>(spaceFocus ? 'Space' : 'All')
  const [probeName, setProbeName] = useState('Beacon probe')
  const [gpsQuery, setGpsQuery] = useState('')
  const [showTrack, setShowTrack] = useState(true)
  const [confirmClear, setConfirmClear] = useState(false)
  const [drake, setDrake] = useState<DrakeInputs>(DRAKE_DEFAULTS)
  const [alienId, setAlienId] = useState(world.alienWorlds[0]?.id ?? 'veridia')
  const [alienChat, setAlienChat] = useState('')
  const [alienReplyText, setAlienReplyText] = useState('')
  const [customWorld, setCustomWorld] = useState({ name: '', biome: 'Custom biome', alien: '', culture: '', greeting: '', focus: '', lore: '', ring: false })
  const [loreTitle, setLoreTitle] = useState('')
  const [loreBody, setLoreBody] = useState('')
  const [houseName, setHouseName] = useState('')
  const [patronName, setPatronName] = useState('')
  const [patronFocus, setPatronFocus] = useState('')
  const [patronTier, setPatronTier] = useState<Patron['tier']>('Local Builder')
  const [pitch, setPitch] = useState<string>(MEGA_PITCHES[0])
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const alienCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const worldRef = useRef(world)
  const viewRef = useRef(view)
  const spaceTabRef = useRef(spaceTab)
  const playRef = useRef(playing)
  const reduceMotionRef = useRef(false)
  const speedRef = useRef(speed)
  const modeRef = useRef(mode)
  const showResidentsRef = useRef(showResidents)
  const showLifeRef = useRef(showLife)
  const showSafetyRef = useRef(showSafety)
  const showCitizensRef = useRef(showCitizens)
  const showNeighborhoodsRef = useRef(showNeighborhoods)
  const showTrafficRef = useRef(showTraffic)
  const showRoadNamesRef = useRef(showRoadNames)
  const pauseTrafficRef = useRef(pauseTraffic)
  const showPetWalkRef = useRef(showPetWalk)
  const routeLineRef = useRef(routeLine)
  const showContoursRef = useRef(showContours)
  const showTrailMarkersRef = useRef(showTrailMarkers)
  const showWildlifeSightingsRef = useRef(showWildlifeSightings)
  const selectedHouseRef = useRef(selectedHouse)
  const citizenWalkRef = useRef<Record<string, { row: number; col: number; path: [number, number][]; wait: number }>>({})
  const showWondersRef = useRef(showWonders)
  const showFossilsRef = useRef(showFossils)
  const globeRef = useRef({ yaw: 0.4, pitch: 0.2, zoom: 1, drag: false, lastX: 0, lastY: 0, vx: 0 })
  const villageCamRef = useRef({ zoom: 1, panX: 0, panY: 0, drag: false, moved: 0, lastX: 0, lastY: 0 })
  const spaceRef = useRef({ t: 0, zoom: 1, panX: 0, panY: 0 })
  const travelRef = useRef<{ from: { lat: number; lon: number }; to: { lat: number; lon: number }; t: number; kind: 'country' | 'wonder' | 'fossil'; id: string } | null>(null)
  const tourRef = useRef<string[]>([])
  const explorerRef = useRef({ lat: STARTER_PIN.lat, lon: STARTER_PIN.lon })
  const avatarRef = useRef({ row: 6, col: 2, path: [] as [number, number][], wait: 0 })
  const textureRef = useRef<HTMLCanvasElement | null>(null)
  const togglesRef = useRef({ clouds: true, dayNight: true, lights: true, borders: true, labels: true, auto: true })
  const [toggles, setToggles] = useState(togglesRef.current)

  worldRef.current = world
  viewRef.current = view
  spaceTabRef.current = spaceTab
  playRef.current = playing
  speedRef.current = speed
  modeRef.current = mode
  showResidentsRef.current = showResidents
  showLifeRef.current = showLife
  showSafetyRef.current = showSafety
  showCitizensRef.current = showCitizens
  showNeighborhoodsRef.current = showNeighborhoods
  showTrafficRef.current = showTraffic
  showRoadNamesRef.current = showRoadNames
  pauseTrafficRef.current = pauseTraffic
  showPetWalkRef.current = showPetWalk
  routeLineRef.current = routeLine
  showContoursRef.current = showContours
  showTrailMarkersRef.current = showTrailMarkers
  showWildlifeSightingsRef.current = showWildlifeSightings
  selectedHouseRef.current = selectedHouse
  showWondersRef.current = showWonders
  showFossilsRef.current = showFossils
  togglesRef.current = toggles

  const openStateBoard = (stateId: string) => {
    persist({ ...worldRef.current, stateFocus: stateId })
    window.location.hash = `#/village-gov?section=states&state=${encodeURIComponent(stateId)}`
    setStatus(`Opened fictional State Board.`)
  }

  const persist = (next: WorldSave) => {
    const ready = ensureOrbit(ensureWeather(ensureMortgages(ensureTaxes(ensureBanks(ensureWorldEconomy(ensureCrisis(ensureStrategy(ensureChurches(ensureDrama(ensureStates(ensureAlliances(ensureCouncils(ensureGlobalCitizens(ensureSeasons(ensureDesert(ensureNature(ensureSchools(next))))))))))))))))))
    setWorld(ready)
    worldRef.current = ready
    saveWorldSave(ready)
  }

  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = worldRef.current
      const landed = landTrips(current)
      if (landed === current) return
      const visiting = new Map<string, string>()
      for (const trip of landed.trips) {
        if (trip.status !== 'Visiting') continue
        const dest = landed.settlements.find((item) => item.id === trip.to)
        for (const id of trip.citizenIds) visiting.set(id, dest?.name ?? trip.to)
      }
      const settlements = landed.settlements.map((settlement) => ({
        ...settlement,
        residents: settlement.residents.map((resident) => visiting.has(resident.id) ? { ...resident, activity: `Visiting ${visiting.get(resident.id)}`, why: 'Why: A fictional flight arrived and the sample mood lifted.' } : resident),
      }))
      const founderTrip = landed.trips.find((trip) => trip.citizenIds.includes(FOUNDER_ID) && trip.status === 'Visiting')
      const stamped = stampsForLanding({ ...landed, settlements, founderLocationId: founderTrip?.to ?? landed.founderLocationId, mood: setMood(landed.mood, 'Joyful', 'A fictional citizen flight landed and the sample mood lifted.') })
      persist(stamped)
      const note = 'A fictional citizen flight landed. Simulated schedule only. International visits add a Virtual Travel Stamp, a game badge and not a passport.'
      recordEvent('Village', 'Air', note)
      autoSaveNote('Citizen flight landed', note, 'Travel', 'world')
    }, 500)
    return () => window.clearInterval(timer)
  }, [])

  const visitSettlement = (id: string) => {
    const current = worldRef.current
    const next = switchSettlement(current, id)
    const target = next.settlements.find((item) => item.id === id)
    if (!target) return
    const point = {
      id: uid('gps'),
      at: Date.now(),
      name: isGlobalSettlement(target) ? `${GLOBAL_PIN_LABEL} · ${target.name}` : `Fictional Brightvane Region · ${target.name}`,
      domain: 'Village' as const,
      country: target.country ?? '',
      continent: target.continent ?? '',
      lat: target.lat,
      lon: target.lon,
      body: '',
      legKm: 0,
      note: isGlobalSettlement(target) ? `${GLOBAL_PIN_LABEL}. Not a real town or address.` : 'Fictional Brightvane Region demo pin. Not a real address.',
    }
    persist({ ...next, gps: [...next.gps, point].slice(-200), jobs: next.autoJobs ? chooseJobs(next, '') : next.jobs })
    setTownDraft(target.name)
    setView('village')
    const note = isGlobalSettlement(target) ? `Visited ${GLOBAL_PIN_LABEL} ${target.name}. Local simulation only.` : `Visited fictional settlement ${target.name}. Local simulation only.`
    recordEvent('Village', 'Region', note)
    autoSaveNote('Settlement visit', note, 'Travel', 'world')
    setStatus(note)
  }

  const pushLog = (line: string) => setLog((current) => [line, ...current].slice(0, 40))

  const mood = (name: MoodName, why: string) => {
    persist({ ...worldRef.current, mood: setMood(worldRef.current.mood, name, why) })
  }

  const addGps = (point: Omit<GpsWaypoint, 'id' | 'at' | 'legKm'> & { legKm?: number }) => {
    const current = worldRef.current
    const prev = [...current.gps].reverse().find((item) => item.lat !== null && item.lon !== null)
    const leg = point.legKm ?? (point.lat !== null && point.lon !== null && prev?.lat != null && prev.lon != null ? haversineKm(prev.lat, prev.lon, point.lat, point.lon) : 0)
    const nextPoint: GpsWaypoint = { ...point, id: uid('gps'), at: Date.now(), legKm: Number.isFinite(leg) ? leg : 0, note: point.note.slice(0, 240) }
    persist({ ...current, gps: [...current.gps, nextPoint].slice(-200) })
  }

  const award = (amount: number) => {
    const current = worldRef.current
    persist({ ...current, progress: { ...current.progress, xp: current.progress.xp + amount } })
  }

  useEffect(() => {
    if (window.innerWidth < 700) villageCamRef.current.zoom = 1.6
    reduceMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }, [])

  useEffect(() => {
    if (!world.seasonAutoCycle || world.seasonCyclePaused) return
    const wait = Math.max(700, Math.round(3600 / (world.seasonSpeed || 1)))
    const timer = window.setInterval(() => {
      persist(advanceSeasonDay(worldRef.current))
    }, wait)
    return () => window.clearInterval(timer)
  }, [world.seasonAutoCycle, world.seasonCyclePaused, world.seasonSpeed])

  useEffect(() => {
    textureRef.current = buildEarthTexture(512, 256)
    recordEvent(spaceFocus ? 'Space' : 'Village', 'AI World', spaceFocus ? 'Opened shared Space View.' : `Opened fictional town ${world.townName || world.name}.`)
    const open = loadJson<string>('fl-world-open', '')
    if (open === 'globe' || open === 'space' || open === 'other') {
      localStorage.removeItem('fl-world-open')
      if (open === 'globe') setView('globe')
      if (open === 'space' || open === 'other') setView('space')
      if (open === 'other') setSpaceTab('other')
    }
  }, [spaceFocus])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let frame = 0
    let last = performance.now()
    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      if (viewRef.current === 'village') drawVillage(ctx, canvas, dt)
      if (viewRef.current === 'region') drawRegion(ctx, canvas, worldRef.current, playRef.current)
      if (viewRef.current === 'globe') drawGlobeView(canvas, dt)
      if (viewRef.current === 'space') drawSpace(ctx, canvas, dt)
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [])

  useEffect(() => {
    const canvas = alienCanvasRef.current
    if (!canvas || view !== 'space' || spaceTab !== 'other') return
    const worldItem = world.alienWorlds.find((item) => item.id === alienId) ?? world.alienWorlds[0]
    if (!worldItem) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    drawAlienGlobe(ctx, canvas, worldItem, performance.now() / 1000)
  }, [view, spaceTab, alienId, world.alienWorlds])

  const drawVillage = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, dt: number) => {
    const current = worldRef.current
    const cam = villageCamRef.current
    const maxX = canvas.width * (cam.zoom - 1)
    const maxY = canvas.height * (cam.zoom - 1)
    cam.panX = Math.max(-maxX, Math.min(0, cam.panX))
    cam.panY = Math.max(-maxY, Math.min(0, cam.panY))
    const cell = canvas.width / current.cols
    const hour = current.architect.hour
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    const night = seasonNight(current.seasonId, hour)
    ctx.fillStyle = night ? '#0c1824' : '#163526'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.save()
    ctx.translate(cam.panX, cam.panY)
    ctx.scale(cam.zoom, cam.zoom)
    current.tiles.forEach((row, r) => row.forEach((tile, c) => {
      ctx.fillStyle = tileColor(tile)
      ctx.fillRect(c * cell + 1, r * cell + 1, cell - 2, cell - 2)
      if (tile === 'solar') {
        ctx.fillStyle = '#1d4e89'
        ctx.fillRect(c * cell + 4, r * cell + 4, cell - 8, 4)
      }
      if (isHouseTile(tile)) {
        ctx.fillStyle = '#3f7a45'
        ctx.fillRect(c * cell + 2, r * cell + cell * 0.72, cell - 4, Math.max(3, cell * 0.2))
        ctx.fillStyle = tile === 'cottage' || tile === 'ecohome' || tile === 'workshop' ? '#1d4e89' : '#5c4636'
        ctx.fillRect(c * cell + 4, r * cell + 3, cell - 8, Math.max(4, cell * 0.22))
        ctx.fillStyle = '#d7e6ff'
        ctx.fillRect(c * cell + cell * 0.28, r * cell + cell * 0.38, Math.max(3, cell * 0.16), Math.max(3, cell * 0.16))
        ctx.fillRect(c * cell + cell * 0.56, r * cell + cell * 0.38, Math.max(3, cell * 0.16), Math.max(3, cell * 0.16))
      }
      if (tile === 'station' && showSafetyRef.current) {
        ctx.fillStyle = '#24384c'
        ctx.fillRect(c * cell + 3, r * cell + 3, cell - 6, Math.max(4, cell * 0.22))
        ctx.fillStyle = '#d7e6ff'
        ctx.beginPath()
        ctx.arc(c * cell + cell * 0.78, r * cell + cell * 0.28, Math.max(2, cell * 0.08), 0, Math.PI * 2)
        ctx.fill()
      }
      if (tile !== 'empty' && !isRoadTile(tile)) {
        ctx.fillStyle = '#081018'
        ctx.font = `${Math.max(7, cell * 0.18)}px sans-serif`
        ctx.fillText(tileCaption(tile, current, r, c), c * cell + 2, r * cell + cell * 0.62)
      }
      if (tile === 'chapel') {
        const church = (current.churches ?? []).find((item) => item.settlementId === current.activeSettlementId && item.row === r && item.col === c)
        ctx.fillStyle = '#6b4a32'
        ctx.fillRect(c * cell + cell * 0.18, r * cell + cell * 0.34, cell * 0.64, cell * 0.42)
        ctx.fillStyle = '#d7e6ff'
        ctx.fillRect(c * cell + cell * 0.42, r * cell + cell * 0.08, cell * 0.16, cell * 0.3)
        ctx.fillStyle = '#f0e0a0'
        ctx.fillRect(c * cell + cell * 0.38, r * cell + cell * 0.46, cell * 0.1, cell * 0.12)
        ctx.fillStyle = '#7ec8e3'
        ctx.fillRect(c * cell + cell * 0.54, r * cell + cell * 0.46, cell * 0.1, cell * 0.12)
        ctx.fillStyle = '#3f9d62'
        for (let bed = 0; bed < Math.min(4, church?.gardenBeds ?? 2); bed += 1) ctx.fillRect(c * cell + 3 + bed * Math.max(3, cell * 0.16), r * cell + cell * 0.8, Math.max(2, cell * 0.1), Math.max(2, cell * 0.1))
        const season = current.seasonId
        if (season === 'Spring') {
          ctx.fillStyle = '#f4b6d2'
          ctx.fillRect(c * cell + 3, r * cell + 3, Math.max(3, cell * 0.16), Math.max(3, cell * 0.12))
        } else if (season === 'Autumn') {
          ctx.strokeStyle = '#e0a15a'
          ctx.beginPath()
          ctx.moveTo(c * cell + 3, r * cell + cell * 0.22)
          ctx.lineTo(c * cell + cell - 3, r * cell + cell * 0.22)
          ctx.stroke()
        } else if (season === 'Winter') {
          ctx.fillStyle = '#f0e0a0'
          for (let light = 0; light < 4; light += 1) ctx.fillRect(c * cell + 4 + light * Math.max(4, cell * 0.2), r * cell + 4, 2, 2)
        }
        const ring = bellRingRef.current
        if (church && ring.id === church.id) {
          const age = performance.now() - ring.at
          if (age < 1400) {
            ctx.strokeStyle = `rgba(240,224,160,${Math.max(0, 1 - age / 1400)})`
            ctx.beginPath()
            ctx.arc(c * cell + cell * 0.5, r * cell + cell * 0.22, cell * (0.18 + age / 1800), 0, Math.PI * 2)
            ctx.stroke()
          }
        }
      }
      if (tile === 'highway' && ((r === 11 && (c === 12 || c === 13)) || (c === 15 && r === 9))) {
        ctx.strokeStyle = '#d7e6ff'
        ctx.beginPath()
        ctx.arc(c * cell + cell / 2, r * cell + cell * 0.7, cell * 0.28, Math.PI, 0)
        ctx.stroke()
      }
      if (tile === 'mountain' || tile === 'foothill') {
        const night = seasonNight(current.seasonId, hour)
        ctx.fillStyle = night ? '#8aa0b8' : '#d9e2ea'
        ctx.beginPath()
        ctx.moveTo(c * cell + 4, r * cell + cell - 4)
        ctx.lineTo(c * cell + cell / 2, r * cell + (tile === 'mountain' ? 4 : cell * 0.28))
        ctx.lineTo(c * cell + cell - 4, r * cell + cell - 4)
        ctx.fill()
        if (tile === 'mountain') {
          ctx.fillStyle = '#f4f7fb'
          ctx.beginPath()
          ctx.moveTo(c * cell + cell * 0.38, r * cell + cell * 0.28)
          ctx.lineTo(c * cell + cell / 2, r * cell + 5)
          ctx.lineTo(c * cell + cell * 0.62, r * cell + cell * 0.28)
          ctx.fill()
        }
      }
      if (isBridgeTile(tile)) {
        const lit = current.bridges.find((item) => item.row === r && item.col === c)?.lights !== false
        ctx.strokeStyle = lit ? '#f0e0a0' : '#d7e6ff'
        ctx.beginPath()
        ctx.arc(c * cell + cell / 2, r * cell + cell * 0.72, cell * 0.3, Math.PI, 0)
        ctx.stroke()
      }
      if (showContoursRef.current && (tile === 'mountain' || tile === 'foothill' || tile === 'trail' || tile === 'overlook')) {
        ctx.strokeStyle = 'rgba(215,230,255,0.45)'
        ctx.strokeRect(c * cell + 3, r * cell + 3, cell - 6, cell - 6)
      }
    }))
    drawDesert(ctx, current, cell, performance.now(), playRef.current && !reduceMotionRef.current, night, 'ground')
    drawNature(ctx, current, cell, performance.now(), playRef.current && !reduceMotionRef.current, night)
    drawDesert(ctx, { ...current, showDesertWildlife: showWildlifeSightingsRef.current && current.showDesertWildlife !== false }, cell, performance.now(), playRef.current && !reduceMotionRef.current, night, 'detail')
    drawSeasons(ctx, current, cell, performance.now(), playRef.current && !reduceMotionRef.current, hour)
    current.tiles.forEach((row, r) => row.forEach((tile, c) => {
      if (tile === 'empty' || isRoadTile(tile)) return
      ctx.fillStyle = '#081018'
      ctx.font = `${Math.max(7, cell * 0.18)}px sans-serif`
      ctx.fillText(tileCaption(tile, current, r, c), c * cell + 2, r * cell + cell * 0.62)
    }))
    if (showTrailMarkersRef.current) {
      ctx.fillStyle = '#f0b429'
      current.tiles.forEach((row, r) => row.forEach((tile, c) => {
        if (tile === 'trail' || tile === 'overlook') ctx.fillRect(c * cell + cell * 0.42, r * cell + 3, 3, 6)
      }))
    }
    if (showWildlifeSightingsRef.current && !isDesertSettlement(current.settlements.find((item) => item.id === current.activeSettlementId))) {
      ctx.fillStyle = '#e0a15a'
      ctx.font = `${Math.max(7, cell * 0.16)}px sans-serif`
      ctx.fillText('hawk', cell * 13.2, cell * 0.8)
      ctx.fillText('goat', cell * 14.1, cell * 1.7)
      ctx.fillText('pine fox', cell * 12.2, cell * 2.6)
      ctx.fillText('deer', cell * 11.4, cell * 3.4)
    }
    const crossings = intersectionCells(current.tiles)
    ctx.fillStyle = '#f4f7fb'
    for (const [row, col] of crossings) {
      ctx.fillRect(col * cell + cell * 0.2, row * cell + cell * 0.46, cell * 0.6, 2)
      ctx.fillStyle = Math.floor(performance.now() / 1800) % 2 === 0 ? '#7ee0a3' : '#e0a15a'
      ctx.fillRect(col * cell + cell * 0.78, row * cell + 3, 3, 6)
      ctx.fillStyle = '#f4f7fb'
    }
    if (showRoadNamesRef.current) {
      ctx.fillStyle = '#d7e6ff'
      ctx.font = `${Math.max(7, cell * 0.16)}px sans-serif`
      const named = new Set<string>()
      for (const road of current.roads) {
        if (named.has(road.name)) continue
        named.add(road.name)
        const label = road.tier === 'highway' ? 'BV-1 Bypass' : road.tier === 'restplaza' ? 'EV Rest Plaza' : road.name
        ctx.fillText(label, road.col * cell + 2, road.row * cell + 9)
        if (road.mile && road.col % 4 === 0) ctx.fillText(road.mile, road.col * cell + 2, road.row * cell + cell - 3)
      }
    }
    if (routeLineRef.current.length > 1) {
      ctx.strokeStyle = '#f0b429'
      ctx.lineWidth = 2
      ctx.beginPath()
      routeLineRef.current.forEach(([row, col], index) => {
        const x = (col + 0.5) * cell
        const y = (row + 0.5) * cell
        if (index === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.stroke()
    }
    if (showNeighborhoodsRef.current) {
      ctx.strokeStyle = 'rgba(215,230,255,0.7)'
      ctx.fillStyle = '#d7e6ff'
      ctx.font = `${Math.max(8, cell * 0.22)}px sans-serif`
      for (const hood of current.neighborhoods) {
        ctx.strokeRect(hood.col0 * cell + 1, hood.row0 * cell + 1, (hood.col1 - hood.col0 + 1) * cell - 2, (hood.row1 - hood.row0 + 1) * cell - 2)
        ctx.fillText(hood.name, hood.col0 * cell + 3, hood.row0 * cell + 10)
      }
    }
    const selected = current.houses.find((house) => house.id === selectedHouseRef.current)
    if (selected) {
      ctx.strokeStyle = '#f0b429'
      ctx.lineWidth = 2
      ctx.strokeRect(selected.col * cell + 1, selected.row * cell + 1, cell - 2, cell - 2)
    }
    const avatar = avatarRef.current
    if (playRef.current && modeRef.current !== 'build') {
      if (avatar.path.length === 0 && avatar.wait <= 0) {
        const spots = landmarks(current.tiles)
        const preferred = spots[Math.floor((Date.now() / 4000) % Math.max(1, spots.length))]
        if (preferred) avatar.path = findPath(current.tiles, [Math.round(avatar.row), Math.round(avatar.col)], [preferred.row, preferred.col]).slice(1)
      }
      if (avatar.wait > 0) avatar.wait -= dt
      const next = avatar.path[0]
      if (next) {
        const speedCells = 1.6 * speedRef.current
        const dr = next[0] - avatar.row
        const dc = next[1] - avatar.col
        const dist = Math.hypot(dr, dc)
        if (dist < 0.05) {
          avatar.row = next[0]
          avatar.col = next[1]
          avatar.path.shift()
          if (avatar.path.length === 0) {
            const tile = current.tiles[next[0]]?.[next[1]]
            const reaction = tile ? TILE_REACTIONS[tile] : ''
            if (reaction) {
              setBubble(reaction)
              pushLog(reaction)
            }
            avatar.wait = 1.2
          }
        } else {
          avatar.row += (dr / dist) * speedCells * dt
          avatar.col += (dc / dist) * speedCells * dt
        }
      }
    }
    if (showCitizensRef.current) {
      const walkers = current.residents.filter((resident) => !(CORE_RESIDENT_IDS as readonly string[]).includes(resident.id)).slice(0, 8)
      const roads = current.tiles.flatMap((row, r) => row.flatMap((tile, c) => (isRoadTile(tile) ? [[r, c] as [number, number]] : [])))
      walkers.forEach((resident, index) => {
        const walk = citizenWalkRef.current[resident.id] ?? { row: roads[index % Math.max(1, roads.length)]?.[0] ?? 6, col: roads[index % Math.max(1, roads.length)]?.[1] ?? 2, path: [] as [number, number][], wait: 0 }
        citizenWalkRef.current[resident.id] = walk
        if (playRef.current && modeRef.current !== 'build') {
          if (walk.path.length === 0 && walk.wait <= 0) {
            const launchWatch = launchSnapshot(current.spaceportLaunch).phase !== 'Idle' && launchSnapshot(current.spaceportLaunch).phase !== 'Complete'
            const stops = landmarks(current.tiles).filter((item) => (launchWatch ? ['viewpark', 'park', 'dogpark', 'kiosk'] : ['library', 'greenhouse', 'station', 'trees', 'ev', 'garden', 'restaurant', 'park', 'dogpark', 'viewpark']).includes(item.tile))
            const goal = stops[(index + Math.floor(performance.now() / 5000)) % Math.max(1, stops.length)] ?? roads[0]
            if (goal) walk.path = findPath(current.tiles, [Math.round(walk.row), Math.round(walk.col)], [goal.row, goal.col]).slice(1)
          }
          if (walk.wait > 0) walk.wait -= dt
          const next = walk.path[0]
          if (next) {
            const speedCells = 1.1 * speedRef.current
            const dr = next[0] - walk.row
            const dc = next[1] - walk.col
            const dist = Math.hypot(dr, dc)
            if (dist < 0.05) {
              walk.row = next[0]
              walk.col = next[1]
              walk.path.shift()
              if (walk.path.length === 0) walk.wait = 1.4
            } else {
              walk.row += (dr / dist) * speedCells * dt
              walk.col += (dc / dist) * speedCells * dt
            }
          }
        }
        ctx.fillStyle = resident.color
        ctx.beginPath()
        ctx.arc((walk.col + 0.5) * cell, (walk.row + 0.55) * cell, cell * 0.12, 0, Math.PI * 2)
        ctx.fill()
      })
    }
    if (showResidentsRef.current) {
      current.residents.filter((resident) => (CORE_RESIDENT_IDS as readonly string[]).includes(resident.id)).forEach((resident, index) => {
        const spot = landmarks(current.tiles).find((item) => item.tile === resident.favorite) ?? { row: 4 + (index % 4), col: 3 + index }
        ctx.fillStyle = resident.color
        ctx.beginPath()
        ctx.arc((spot.col + 0.5) * cell, (spot.row + 0.35) * cell, cell * 0.16, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#fff'
        ctx.font = '10px sans-serif'
        ctx.fillText(resident.name, (spot.col + 0.05) * cell, (spot.row + 0.18) * cell)
      })
    }
    if (showSafetyRef.current) {
      const station = landmarks(current.tiles).find((item) => item.tile === 'station')
      if (station) {
        const walk = playRef.current ? (Math.sin(performance.now() / 700) + 1) * 0.18 : 0.1
        ctx.fillStyle = '#9ec1e6'
        ctx.beginPath()
        ctx.arc((station.col + 0.2 + walk) * cell, (station.row + 0.82) * cell, cell * 0.08, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    if (showTrafficRef.current) {
      const roads = current.tiles.flatMap((row, r) => row.flatMap((tile, c) => (isRoadTile(tile) || isBridgeTile(tile) ? [[r, c] as [number, number]] : [])))
      const kinds = ['#3dd6c6', '#7aa2ff', '#e0a15a', '#9ec1e6']
      const moving = playRef.current && !pauseTrafficRef.current
      kinds.forEach((color, index) => {
        if (!roads.length) return
        const travel = moving ? (performance.now() / (900 + index * 120)) : index
        const spot = roads[Math.floor(travel) % roads.length]
        const next = roads[(Math.floor(travel) + 1) % roads.length]
        const t = travel % 1
        const row = spot[0] + (next[0] - spot[0]) * t
        const col = spot[1] + (next[1] - spot[1]) * t
        ctx.fillStyle = color
        ctx.fillRect((col + 0.28) * cell, (row + 0.62) * cell, cell * 0.28, cell * 0.16)
      })
    }
    if (showPetWalkRef.current) {
      const park = current.dogParks[0]
      if (park) {
        const swing = playRef.current ? Math.sin(performance.now() / 500) * 0.12 : 0
        ctx.fillStyle = '#e0a15a'
        ctx.beginPath()
        ctx.arc((park.col + 0.35 + swing) * cell, (park.row + 0.72) * cell, cell * 0.08, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#d7e6ff'
        ctx.fillText('dog', (park.col + 0.05) * cell, (park.row + 0.95) * cell)
      }
    }
    if (showLifeRef.current) {
      current.pets.forEach((pet, index) => {
        ctx.fillStyle = '#d7e6ff'
        ctx.fillText(pet.name, cell * (2 + index), cell * 10.4)
      })
      ctx.fillStyle = '#fff'
      ctx.fillText('bird', cell * 2, cell * 1.3)
      ctx.fillStyle = '#f0b429'
      ctx.fillText('butterfly', cell * 3.2, cell * 2.2)
      ctx.fillStyle = '#9ad7ff'
      ctx.fillText('duck', cell * 12.2, cell * 9.4)
      ctx.fillStyle = '#e0a15a'
      ctx.fillText('fox', cell * 1.4, cell * 9.2)
      ctx.fillText('deer', cell * 2.4, cell * 9.6)
      if (hour >= 18 || hour < 6 || current.architect.weather === 'Fireflies') {
        ctx.fillStyle = '#f6d365'
        ctx.fillText('firefly', cell * 4, cell * 8.5 + Math.sin(performance.now() / 300) * 3)
      }
    }
    if (current.architect.weather === 'Gentle rain') {
      ctx.strokeStyle = 'rgba(180,210,255,0.45)'
      for (let i = 0; i < 18; i += 1) {
        const x = (i * 37 + performance.now() / 8) % canvas.width
        ctx.beginPath()
        ctx.moveTo(x, (i * 19) % canvas.height)
        ctx.lineTo(x + 2, ((i * 19) % canvas.height) + 8)
        ctx.stroke()
      }
    }
    const halo = current.mood.enabled ? MOOD_COLOR[current.mood.gantry] : '#3dd6c6'
    ctx.strokeStyle = halo
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc((avatar.col + 0.5) * cell, (avatar.row + 0.5) * cell, cell * 0.34, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#3dd6c6'
    ctx.beginPath()
    ctx.arc((avatar.col + 0.5) * cell, (avatar.row + 0.5) * cell, cell * 0.26, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#06221f'
    ctx.fillText('GV', (avatar.col + 0.28) * cell, (avatar.row + 0.58) * cell)
    ctx.fillStyle = '#f0b429'
    ctx.fillText(`${current.name} · ${stageFor(current.progress.xp).name}`, 8, 16)
    drawVillagePlanes(ctx, canvas, current, cell, playRef.current)
    drawCampusLaunch(ctx, current, cell)
    ctx.restore()
    drawWeather(ctx, current as WorldSave & WeatherWorld, canvas.width, canvas.height, performance.now(), playRef.current && !reduceMotionRef.current)
    const nightSky = seasonNight(current.seasonId, current.architect.hour)
    const orbit = current as WorldSave & OrbitWorld
    if (nightSky && orbit.stationSpotter !== false && stationOverhead(orbit.stationPhase ?? 0)) {
      ctx.fillStyle = 'rgba(8, 16, 28, 0.72)'
      ctx.fillRect(8, canvas.height - 28, 196, 20)
      ctx.fillStyle = '#f0e0a0'
      ctx.font = '12px sans-serif'
      ctx.fillText('Station Passing Overhead!', 14, canvas.height - 14)
    }
  }

  const drawGlobeView = (canvas: HTMLCanvasElement, dt: number) => {
    const globe = globeRef.current
    if (!globe.drag && togglesRef.current.auto) globe.yaw += dt * 0.08
    if (!globe.drag) {
      globe.yaw += globe.vx
      globe.vx *= 0.95
    }
    const travel = travelRef.current
    if (travel && playRef.current) {
      travel.t = Math.min(1, travel.t + dt * 0.45 * speedRef.current)
      explorerRef.current = interpolateGreatCircle(travel.from.lat, travel.from.lon, travel.to.lat, travel.to.lon, travel.t)
      globe.yaw += ((-travel.to.lon * Math.PI) / 180 - globe.yaw) * 0.04
      globe.pitch += ((travel.to.lat * Math.PI) / 180 - globe.pitch) * 0.04
      if (travel.t >= 1) {
        finishTravel(travel.kind, travel.id)
        travelRef.current = null
        const nextTour = tourRef.current.shift()
        if (nextTour) startWonder(nextTour)
      }
    }
    const texture = textureRef.current
    if (!texture) return
    const current = worldRef.current
    const sun = sunPosition(new Date(), current.architect.hour)
    const pins = [
      { ...STARTER_PIN, name: current.townName || current.name, home: true },
      ...current.settlements.filter((item) => item.id !== HOME_SETTLEMENT_ID).map((item) => ({ name: `Fictional · ${item.name}`, lat: item.lat, lon: item.lon, global: isGlobalSettlement(item), desert: isDesertSettlement(item) })),
      ...current.pins,
      ...(orbitalPadPin(current) ? [orbitalPadPin(current)!] : []),
      ...(showWondersRef.current ? WONDERS.map((item) => ({ name: item.name, lat: item.lat, lon: item.lon, wonder: true })) : []),
      ...(showFossilsRef.current ? FOSSIL_SITES.map((item) => ({ name: item.name, lat: item.lat, lon: item.lon, fossil: true })) : []),
    ]
    drawGlobe(canvas, texture, {
      yaw: globe.yaw,
      pitch: globe.pitch,
      zoom: globe.zoom,
      clouds: togglesRef.current.clouds,
      dayNight: togglesRef.current.dayNight,
      lights: togglesRef.current.lights,
      borders: togglesRef.current.borders,
      labels: togglesRef.current.labels,
      track: showTrack,
      cloudShift: performance.now() / 400,
      sun,
      selectedName: selectedCountry,
      pins,
      trackPoints: current.gps.filter((item) => item.lat !== null && item.lon !== null).map((item) => ({ lat: item.lat as number, lon: item.lon as number })),
      explorer: explorerRef.current,
      atmosphere: true,
      aurora: togglesRef.current.dayNight,
      motion: playRef.current && !reduceMotionRef.current,
      showStation: true,
      stationPhase: playRef.current && !reduceMotionRef.current ? (((current as WorldSave & OrbitWorld).stationPhase ?? 0.18) + performance.now() / 80000) % 1 : ((current as WorldSave & OrbitWorld).stationPhase ?? 0.18),
      arcs: (current.showFlightPaths === false ? [] : current.flights.flatMap((flight) => {
        const fromAirport = current.airports.find((item) => item.code === flight.from)
        const toAirport = current.airports.find((item) => item.code === flight.to)
        const from = current.settlements.find((item) => item.id === fromAirport?.settlementId)
        const to = current.settlements.find((item) => item.id === toAirport?.settlementId)
        if (!from || !to) return []
        if (current.showInternationalFlights === false && (isGlobalSettlement(from) || isGlobalSettlement(to))) return []
        const trip = current.trips.find((item) => item.from === from.id && item.to === to.id && item.status === 'In Transit')
        const moving = flight.status === 'In Flight' || Boolean(trip)
        const t = current.pauseFlights || !playRef.current || !moving ? undefined : trip ? tripProgress(trip) : (performance.now() / 5000) % 1
        return [{ from: { lat: from.lat, lon: from.lon }, to: { lat: to.lat, lon: to.lon }, t }]
      })).concat((() => {
        const arc = activeLaunchArc(current)
        return arc ? [arc] : []
      })()),
    })
    drawGlobeRegionInset(canvas, current)
    const badgeCtx = canvas.getContext('2d')
    if (badgeCtx) {
      const narrow = canvas.clientWidth > 0 && canvas.clientWidth < 520
      const label = 'HV-1'
      badgeCtx.font = narrow ? '28px sans-serif' : '14px sans-serif'
      const boxW = narrow ? 92 : 58
      const boxH = narrow ? 36 : 22
      const left = canvas.width - boxW - 10
      const top = canvas.height - boxH - 10
      badgeCtx.fillStyle = 'rgba(8, 16, 28, 0.9)'
      badgeCtx.fillRect(left, top, boxW, boxH)
      badgeCtx.fillStyle = '#fff6d2'
      badgeCtx.fillText(label, left + 10, top + (narrow ? 26 : 16))
    }
    if (current.showJobsHeatmap) {
      const heat = canvas.getContext('2d')
      if (heat) {
        for (const settlement of current.settlements) {
          const point = projectGlobePoint(canvas, settlement.lat, settlement.lon, globe.yaw, globe.pitch, globe.zoom)
          if (!point.visible) continue
          const open = openJobCount(current, settlement.id)
          heat.fillStyle = open > 6 ? 'rgba(240, 180, 41, 0.55)' : 'rgba(61, 214, 198, 0.45)'
          heat.beginPath()
          heat.arc(point.x, point.y, 4 + Math.min(10, open), 0, Math.PI * 2)
          heat.fill()
        }
      }
    }
    const ctx = canvas.getContext('2d')
    if (ctx && current.settlements.some((item) => isGlobalSettlement(item))) {
      const narrow = canvas.clientWidth > 0 && canvas.clientWidth < 520
      const caption = narrow ? 'Fictional AI World Settlement pins' : 'Fictional AI World Settlement pins · distinct from real countries, wonders, and fossil sites'
      ctx.font = narrow ? '15px sans-serif' : '12px sans-serif'
      const y = narrow ? 228 : 18
      const width = Math.min(canvas.width - 16, ctx.measureText(caption).width + 12)
      ctx.fillStyle = 'rgba(8, 16, 28, 0.82)'
      ctx.fillRect(8, y - 14, width, 20)
      ctx.fillStyle = '#d7f5e8'
      ctx.fillText(caption, 12, y)
    }
    if (current.showAllianceArcs !== false) {
      const allianceCtx = canvas.getContext('2d')
      if (allianceCtx) {
        allianceCtx.lineCap = 'round'
        allianceCtx.setLineDash([9, 7])
        for (const arc of allianceArcPairs(current)) {
          const points = allianceCurvePoints(canvas, arc.from, arc.to, globe.yaw, globe.pitch, globe.zoom)
          if (points.length < 2) continue
          const trace = () => {
            allianceCtx.beginPath()
            allianceCtx.moveTo(points[0].x, points[0].y)
            for (const point of points.slice(1)) allianceCtx.lineTo(point.x, point.y)
            allianceCtx.stroke()
          }
          allianceCtx.strokeStyle = arc.color
          allianceCtx.globalAlpha = 0.28
          allianceCtx.lineWidth = 8
          trace()
          allianceCtx.globalAlpha = 1
          allianceCtx.lineWidth = 4.2
          trace()
        }
        allianceCtx.setLineDash([])
        allianceCtx.globalAlpha = 1
        allianceCtx.fillStyle = '#d7f5e8'
        allianceCtx.font = '11px sans-serif'
        const narrow = canvas.clientWidth > 0 && canvas.clientWidth < 520
        allianceCtx.fillText('Fictional civic alliance arcs · Simulated', 12, narrow ? canvas.height - 16 : 36)
      }
    }
    if (current.showStateBorders !== false) drawGlobeStateBorders(canvas, current, globe.yaw, globe.pitch, globe.zoom)
    const parcelCtx = canvas.getContext('2d')
    if (parcelCtx) {
      for (const parcel of current.frontierParcels ?? []) {
        const point = projectGlobePoint(canvas, parcel.lat, parcel.lon, globe.yaw, globe.pitch, globe.zoom)
        if (!point.visible) continue
        parcelCtx.fillStyle = parcel.status === 'unclaimed' ? '#f0e0a0' : '#3dd6c6'
        parcelCtx.beginPath()
        parcelCtx.arc(point.x, point.y, 5, 0, Math.PI * 2)
        parcelCtx.fill()
      }
      if (current.crisisMode) {
        for (const sector of current.crisisSectors ?? []) {
          const point = projectGlobePoint(canvas, sector.lat, sector.lon, globe.yaw, globe.pitch, globe.zoom)
          if (!point.visible) continue
          parcelCtx.strokeStyle = sector.contested ? '#f0b429' : '#7aa2ff'
          parcelCtx.setLineDash(sector.contested ? [4, 3] : [])
          parcelCtx.beginPath()
          parcelCtx.arc(point.x, point.y, 11, 0, Math.PI * 2)
          parcelCtx.stroke()
          parcelCtx.setLineDash([])
          if (sector.civilian !== 'none') {
            parcelCtx.fillStyle = '#d7f5e8'
            parcelCtx.font = '10px sans-serif'
            parcelCtx.fillText(sector.civilian, point.x + 12, point.y + 10)
          }
        }
      }
    }
  }

  const drawSpace = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, dt: number) => {
    const space = spaceRef.current
    if (playRef.current) space.t += dt * speedRef.current
    ctx.fillStyle = '#05070c'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    const stars = Math.round(20 + worldRef.current.architect.stars / 3)
    ctx.fillStyle = '#d7e6ff'
    for (let i = 0; i < stars; i += 1) ctx.fillRect((i * 97) % canvas.width, (i * 53) % canvas.height, 1.4, 1.4)
    if (spaceTabRef.current === 'other') {
      ctx.fillStyle = '#fff'
      ctx.fillText('Other Worlds · fictional exoplanets', 12, 18)
      ctx.strokeStyle = '#3dd6c6'
      ctx.beginPath()
      ctx.moveTo(40, canvas.height - 40)
      ctx.quadraticCurveTo(canvas.width / 2, 40, canvas.width - 50, canvas.height / 2)
      ctx.stroke()
      return
    }
    const cx = canvas.width / 2 + space.panX
    const cy = canvas.height / 2 + space.panY
    for (const body of SPACE_BODIES) {
      if (body.orbit > 0) {
        ctx.strokeStyle = 'rgba(255,255,255,0.18)'
        ctx.beginPath()
        ctx.arc(cx, cy, body.orbit * space.zoom * 0.7, 0, Math.PI * 2)
        ctx.stroke()
      }
      const angle = space.t * (body.orbit ? 8 / body.orbit : 0)
      const x = body.id === 'moon' || body.id === 'station' ? cx + Math.cos(space.t) * 28 : cx + Math.cos(angle) * body.orbit * space.zoom * 0.7
      const y = body.id === 'moon' || body.id === 'station' ? cy + Math.sin(space.t) * 18 : cy + Math.sin(angle) * body.orbit * space.zoom * 0.7
      ctx.fillStyle = body.color
      ctx.beginPath()
      ctx.arc(x, y, body.radius * space.zoom, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#fff'
      ctx.font = '11px sans-serif'
      const labelY = y - 8 - (SPACE_BODIES.indexOf(body) % 3) * 11
      ctx.fillText(body.name, x + 8, labelY)
    }
  }

  const finishTravel = (kind: 'country' | 'wonder' | 'fossil', id: string) => {
    if (kind === 'wonder') {
      const wonder = WONDERS.find((item) => item.id === id)
      if (!wonder) return
      const card = `${wonder.name} · ${wonder.place}, ${wonder.country} (${wonder.continent}). Era: ${wonder.era}. ${wonder.note} Preservation: ${wonder.preservation}${wonder.honorary ? ' Honorary 8th wonder and the sole surviving Ancient Wonder.' : ' One of the New 7 Wonders.'}`
      setWonderCard(wonder)
      setFieldCard(card)
      setBubble(card)
      addGps({ name: wonder.name, domain: 'Earth', country: wonder.country, continent: wonder.continent, lat: wonder.lat, lon: wonder.lon, body: '', note: card })
      const visited = worldRef.current.wondersVisited.includes(wonder.id) ? worldRef.current.wondersVisited : [...worldRef.current.wondersVisited, wonder.id]
      persist({ ...worldRef.current, wondersVisited: visited })
      award(6)
      mood('Inspired', `Why: GantryVane visited ${wonder.name}, a real heritage site studied for engineering and care.`)
      recordEvent('Globe', 'Wonders', `Visited ${wonder.name}.`)
      autoSaveNote(`Wonder: ${wonder.name}`, card, 'Travel', 'world')
      return
    }
    if (kind === 'fossil') {
      const site = FOSSIL_SITES.find((item) => item.id === id)
      if (!site) return
      const card = `${site.name} · ${site.region} (${site.continent}). ${site.taxa}. ${site.period}, ${site.age}. ${site.note}`
      setFossilCard(site)
      setDigReady(site.id)
      setFieldCard(card)
      addGps({ name: site.name, domain: 'Earth', country: site.region, continent: site.continent, lat: site.lat, lon: site.lon, body: '', note: card })
      award(5)
      mood('Curious', `Why: GantryVane reached ${site.name} and is ready for a careful fossil study.`)
      recordEvent('Globe', 'Fossils', `Arrived at ${site.name}.`)
      return
    }
    const country = COUNTRY_CARDS.find((item) => item.name === id)
    if (!country) return
    const card = `${country.name} · ${country.continent} · ${INCOME_NOTE}: ${country.income}. Capital: ${country.capital}. Strengths: ${country.strengths} Everyday challenges: ${country.challenges}`
    setSelectedCountry(country.atlasName)
    setFieldCard(card)
    setBubble(card)
    addGps({ name: country.name, domain: 'Earth', country: country.name, continent: country.continent, lat: country.lat, lon: country.lon, body: '', note: card })
    const visitedCountries = worldRef.current.progress.visitedCountries.includes(country.name) ? worldRef.current.progress.visitedCountries : [...worldRef.current.progress.visitedCountries, country.name]
    const visitedContinents = worldRef.current.progress.visitedContinents.includes(country.continent) ? worldRef.current.progress.visitedContinents : [...worldRef.current.progress.visitedContinents, country.continent]
    persist({ ...worldRef.current, progress: { ...worldRef.current.progress, visitedCountries, visitedContinents } })
    award(4)
    mood('Curious', `Why: GantryVane visited ${country.name} for a respectful educational stop.`)
    recordEvent('Globe', 'Explorer', `Visited ${country.name}.`)
  }

  const startTravel = (kind: 'country' | 'wonder' | 'fossil', id: string, lat: number, lon: number) => {
    setView('globe')
    travelRef.current = { from: { ...explorerRef.current }, to: { lat, lon }, t: 0, kind, id }
    pushLog('GantryVane is following a great-circle arc.')
  }

  const startWonder = (id: string) => {
    const wonder = WONDERS.find((item) => item.id === id)
    if (wonder) startTravel('wonder', wonder.id, wonder.lat, wonder.lon)
  }

  const visitCountry = (name: string) => {
    const country = COUNTRY_CARDS.find((item) => item.name === name)
    if (!country) return
    setSelectedCountry(country.atlasName)
    startTravel('country', country.name, country.lat, country.lon)
  }

  const cooperate = (countryName: string, blueprint: string) => {
    const country = COUNTRY_CARDS.find((item) => item.name === countryName)
    if (!country) return
    const note = `GantryVane Cooperation Blueprint: ${blueprint} for ${country.name}. This is a fictional study partnership, not an official treaty or government program. Strengths noted: ${country.strengths}`
    recordEvent('Globe', 'Cooperation', note)
    autoSaveNote(`Blueprint: ${blueprint}`, note, 'Learning', 'world')
    award(5)
    mood('Proud', `Why: A cooperation blueprint was shared for ${country.name}.`)
    setStatus(note)
  }

  const stage = stageFor(world.progress.xp)
  const earthKm = world.gps.reduce((sum, item) => sum + (item.domain === 'Space' ? 0 : item.legKm), 0)
  const heading = world.gps.length > 1 && world.gps.at(-1)?.lat != null && world.gps.at(-2)?.lat != null
    ? bearingDeg(world.gps.at(-2)!.lat as number, world.gps.at(-2)!.lon as number, world.gps.at(-1)!.lat as number, world.gps.at(-1)!.lon as number)
    : 0
  const countries = COUNTRY_CARDS.filter((item) => (continent === 'All' || item.continent === continent) && (income === 'All' || item.income === income) && item.name.toLowerCase().includes(countryQuery.trim().toLowerCase()))
  const gpsRows = world.gps.filter((item) => (gpsFilter === 'All' || (gpsFilter === 'Space' ? item.domain === 'Space' : item.domain !== 'Space')) && `${item.name} ${item.continent} ${item.country}`.toLowerCase().includes(gpsQuery.trim().toLowerCase()))
  const selected = COUNTRY_CARDS.find((item) => item.name === selectedCountry || item.atlasName === selectedCountry)
  const alien = world.alienWorlds.find((item) => item.id === alienId) ?? world.alienWorlds[0]
  const civic = loadCivic(world)
  const lens = lensById(world.lens)

  const airportFor = (settlementId: string) => world.airports.find((item) => item.settlementId === settlementId)
  const crewNames = (role: string) => world.residents.filter((resident) => jobTitle(world.jobs[resident.id]?.job ?? 'explorer') === role).map((resident) => resident.name)
  const tripFor = (citizenId: string) => world.trips.find((trip) => trip.citizenIds.includes(citizenId) && trip.status !== 'Home')
  const settlementName = (id: string) => world.settlements.find((item) => item.id === id)?.name ?? id

  const sendCitizensOnFlight = () => {
    const origin = airportFor(flightFrom)
    const dest = airportFor(flightTo)
    const plane = world.fleet.find((item) => item.id === flightPlane)
    const citizens = world.residents.filter((resident) => flightCitizens.includes(resident.id))
    if (!origin || !dest || !plane || flightFrom === flightTo) {
      setStatus('Choose a fictional origin, destination, and plane.')
      return
    }
    if (citizens.length < 1 || citizens.length > 8) {
      setStatus('Choose 1 to 8 fictional citizens for the flight.')
      return
    }
    const listed = world.flights.find((flight) => flight.planeId === plane.id)
    const listedFare = listed?.fare ?? 6
    const fareEach = freePass ? 0 : world.allianceFlightPass ? Math.max(1, Math.ceil(listedFare / 2)) : listedFare
    const fare = fareEach * citizens.length
    const taxedFare = fare === 0 ? { world, tax: 0, total: 0, note: 'Free citizen pass. No fictional fare tax.' } : chargeWithTax(world, { kind: 'Transit, Fuel/Charge & Air Travel Fee', subtotal: fare, settlementId: flightFrom, citizenId: citizens[0]?.id, citizenName: citizens[0]?.name, label: `Flight fare ${origin.code} to ${dest.code}`, payer: 'regional' })
    if (taxedFare.error || !taxedFare.world) {
      setStatus(taxedFare.error || 'Not enough virtual regional credits for that fictional fare.')
      return
    }
    const trip: CitizenTrip = {
      id: uid('trip'),
      citizenIds: citizens.map((item) => item.id),
      citizenNames: citizens.map((item) => item.name),
      from: flightFrom,
      to: flightTo,
      planeId: plane.id,
      status: 'In Transit',
      startedAt: Date.now(),
      minutes: listed?.minutes ?? 18,
    }
    const fromSettlement = world.settlements.find((item) => item.id === flightFrom)
    const toSettlement = world.settlements.find((item) => item.id === flightTo)
    const points = [fromSettlement, toSettlement].flatMap((item) => item ? [{
      id: uid('gps'),
      at: Date.now(),
      name: `Fictional Brightvane Region flight · ${item.name}`,
      domain: 'Village' as const,
      country: '',
      continent: '',
      lat: item.lat,
      lon: item.lon,
      body: '',
      legKm: 0,
      note: 'Simulated fictional flight pin. Not a real airport or address.',
    }] : [])
    persist({
      ...taxedFare.world,
      trips: [...world.trips, trip].slice(-40),
      residents: world.residents.map((resident) => citizens.some((item) => item.id === resident.id) ? { ...resident, activity: 'In Transit', why: `Why: A fictional flight to ${settlementName(flightTo)} is underway.` } : resident),
      settlements: world.settlements.map((settlement) => ({
        ...settlement,
        residents: settlement.residents.map((resident) => citizens.some((item) => item.id === resident.id) ? { ...resident, activity: 'In Transit', why: `Why: A fictional flight to ${settlementName(flightTo)} is underway.` } : resident),
      })),
      mood: setMood(world.mood, 'Curious', 'A fictional citizen flight lifted the sample mood.'),
      gps: [...world.gps, ...points].slice(-200),
      flights: world.flights.map((flight) => flight.planeId === plane.id ? { ...flight, status: 'In Flight' as const } : flight),
    })
    const note = `Sent ${citizens.map((item) => item.name).join(', ')} on fictional ${plane.carrier} from ${origin.code} to ${dest.code}. Fare: ${fare === 0 ? 'free citizen pass' : `${fare} virtual credits`}. ${taxedFare.note ?? ''} Simulated schedule only.`
    recordEvent('Village', 'Air', note)
    autoSaveNote('Citizen flight', note, 'Travel', 'world')
    pushLog(note)
    setStatus(note)
  }

  const returnCitizensHome = (tripId: string) => {
    const trip = world.trips.find((item) => item.id === tripId)
    if (!trip) return
    const homeName = settlementName(trip.from)
    persist({
      ...world,
      founderLocationId: trip.citizenIds.includes(FOUNDER_ID) ? trip.from : world.founderLocationId,
      trips: world.trips.map((item) => item.id === tripId ? { ...item, status: 'Home' as const } : item),
      residents: world.residents.map((resident) => trip.citizenIds.includes(resident.id) ? { ...resident, activity: `Home in ${homeName}`, why: 'Why: The fictional trip ended and the citizen returned home.' } : resident),
      settlements: world.settlements.map((settlement) => ({
        ...settlement,
        residents: settlement.residents.map((resident) => trip.citizenIds.includes(resident.id) ? { ...resident, activity: `Home in ${homeName}`, why: 'Why: The fictional trip ended and the citizen returned home.' } : resident),
      })),
      mood: setMood(world.mood, 'Calm', 'Citizens returned from a fictional flight.'),
    })
    const note = `Returned ${trip.citizenNames.join(', ')} home to fictional ${homeName}.`
    recordEvent('Village', 'Air', note)
    autoSaveNote('Return home', note, 'Travel', 'world')
    setStatus(note)
  }

  const proposeAirportCare = () => {
    const civic = loadCivic(world)
    const missing = AIR_PROPOSALS.filter((title) => !civic.proposals.some((item) => item.title === title))
    if (missing.length && civic.proposals.length < 30) {
      saveCivic({ ...civic, proposals: [...missing.map((title) => ({ id: uid('prop'), title, status: 'open' as const, votes: {} })), ...civic.proposals].slice(0, 30) })
    }
    const note = 'Synced fictional airport maintenance and expansion proposals to Town / City Gov.'
    recordEvent('Village', 'Air', note)
    autoSaveNote('Airport proposal', note, 'Village & Jobs', 'world')
    setStatus(note)
  }

  const renderAirPanel = () => {
    const airport = world.airports.find((item) => item.id === selectedAirport) ?? airportFor(world.activeSettlementId)
    return (
      <section className="panel stack" id="airports-panel">
        <h2 style={{ margin: 0 }}>Airports & Passenger Planes</h2>
        <div className="banner warn"><strong>{AIR_BANNER}</strong></div>
        <p className="muted">{INTERNATIONAL_AIR_NOTE}</p>
        <p className="muted">Simulated Schedule. Fictional civilian passenger and cargo hops only. For real emergencies, call 911 or contact your local law enforcement.</p>
        <label className="row"><input type="checkbox" checked={world.showInternationalFlights !== false} onChange={(event) => persist({ ...world, showInternationalFlights: event.target.checked })} /> International flight arcs</label>
        <div className="row">
          <label className="row"><input type="checkbox" checked={world.showRegionRoads !== false} onChange={(event) => persist({ ...world, showRegionRoads: event.target.checked })} /> Roads & Highways</label>
          <label className="row"><input type="checkbox" checked={world.showRegionRail !== false} onChange={(event) => persist({ ...world, showRegionRail: event.target.checked })} /> Rail/Shuttles</label>
          <label className="row"><input type="checkbox" checked={world.showFlightPaths !== false} onChange={(event) => persist({ ...world, showFlightPaths: event.target.checked })} /> Flight Paths</label>
          <label className="row"><input type="checkbox" checked={world.pauseFlights === true} onChange={(event) => persist({ ...world, pauseFlights: event.target.checked })} /> Pause flights</label>
          <button className="ghost" onClick={() => persist({ ...world, pauseFlights: !world.pauseFlights })}>{world.pauseFlights ? 'Play' : 'Pause'}</button>
        </div>
        <div className="row">
          {world.airports.map((item) => (
            <button key={item.id} className={`chip ${airport?.id === item.id ? 'active' : ''}`} onClick={() => setSelectedAirport(item.id)}>{item.name} · {item.code}</button>
          ))}
        </div>
        {airport && (
          <div className="card stack">
            <strong>Airport Inspector: {airport.name}</strong>
            <span>Fictional region code {airport.code} · {airport.kind} · {settlementName(airport.settlementId)}</span>
            <span>{airport.features.join(' · ')}</span>
            <span className="muted">Codes are fictional region codes, not IATA or ICAO. No real booking or payments.</span>
            <button className="ghost" onClick={proposeAirportCare}>Propose Airport Maintenance</button>
            <button className="ghost" onClick={() => { window.location.hash = '#/village-gov' }}>Open Town / City Gov</button>
          </div>
        )}
        <h3 style={{ margin: 0 }}>Flight Board</h3>
        <p className="muted">Simulated Schedule</p>
        {(world.flights ?? []).some((flight) => flight.status === 'Weather Hold' || flight.status === 'Delayed') && <p>Weather Hold: citizens wait safely in the terminal lounge until the simulated weather clears.</p>}
        {world.flights.map((flight) => {
          const plane = world.fleet.find((item) => item.id === flight.planeId)
          return (
            <article className="card stack" key={flight.id}>
              <strong>{flight.carrier} · {flight.from} → {flight.to}</strong>
              <span>{flight.status} · {flight.minutes} simulated minutes · {flight.seats} seats · {flight.fare === 0 ? 'free citizen pass' : `${flight.fare} virtual credits`}</span>
              <span>{plane?.name ?? 'Sample plane'} · {plane?.type}{plane?.type === 'Long-Haul Electric/Hybrid Widebody' ? ' · Illustrative / Future-Concept' : ''}</span>
              <span className="muted">Crew: {flight.crew.map((role) => `${role}${crewNames(role).length ? ` (${crewNames(role).join(', ')})` : ''}`).join(' · ')}</span>
            </article>
          )
        })}
        <h3 style={{ margin: 0 }}>Send Citizens on a Flight</h3>
        <div className="row">
          <select value={flightFrom} onChange={(event) => setFlightFrom(event.target.value)} aria-label="Flight origin">
            {world.settlements.filter((item) => airportFor(item.id)).map((item) => <option key={`from-${item.id}`} value={item.id}>{item.name}</option>)}
          </select>
          <select value={flightTo} onChange={(event) => setFlightTo(event.target.value)} aria-label="Flight destination">
            {world.settlements.filter((item) => airportFor(item.id)).map((item) => <option key={`dest-${item.id}`} value={item.id}>{item.name}</option>)}
          </select>
          <select value={flightPlane} onChange={(event) => setFlightPlane(event.target.value)} aria-label="Flight plane">
            {world.fleet.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.type}</option>)}
          </select>
        </div>
        <div className="row">
          {world.residents.slice(0, 12).map((resident) => (
            <label className="row" key={`fly-${resident.id}`}>
              <input type="checkbox" checked={flightCitizens.includes(resident.id)} onChange={(event) => setFlightCitizens((current) => event.target.checked ? [...current, resident.id].slice(0, 8) : current.filter((id) => id !== resident.id))} />
              {resident.name}
            </label>
          ))}
        </div>
        <label className="row"><input type="checkbox" checked={freePass} onChange={(event) => setFreePass(event.target.checked)} /> Free citizen pass</label>
        {world.allianceFlightPass && <p className="muted">Alliance flight pass is active. Fictional fares are discounted when the free citizen pass is off. Virtual credits only.</p>}
        <button className="primary" onClick={sendCitizensOnFlight}>Send Citizens on a Flight</button>
        {world.trips.filter((trip) => trip.status !== 'Home').map((trip) => (
          <article className="card stack" key={trip.id}>
            <strong>{trip.citizenNames.join(', ')} · {trip.status === 'In Transit' ? 'In Transit' : `Visiting ${settlementName(trip.to)}`}</strong>
            <span>{settlementName(trip.from)} → {settlementName(trip.to)} · {trip.status === 'In Transit' ? `${Math.round(tripProgress(trip) * 100)}%` : 'Landed'}</span>
            <button className="ghost" onClick={() => returnCitizensHome(trip.id)}>Return Home</button>
            <button className="ghost" onClick={() => {
              returnCitizensHome(trip.id)
              visitSettlement(HOME_SETTLEMENT_ID)
            }}>Return to Brightvane</button>
          </article>
        ))}
        <h3 style={{ margin: 0 }}>International Trips & Homes</h3>
        <p className="muted">Virtual Travel Stamps are playful game badges. They are not passports or visas. Language notes link gently to Language Forge and Values & Traditions.</p>
        <div className="row">
          <button className="ghost" onClick={() => { window.location.hash = '#/language-lab' }}>Open Language Forge</button>
          <button className="ghost" onClick={() => { setView('village'); window.location.hash = '#/world?section=village' }}>Open Values & Traditions</button>
          <button className="ghost" onClick={() => visitSettlement(HOME_SETTLEMENT_ID)}>Return to Brightvane</button>
        </div>
        <div className="row">
          <select value={moveCitizenId} onChange={(event) => setMoveCitizenId(event.target.value)} aria-label="Citizen to move">
            <option value="">Choose a citizen</option>
            {world.residents.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          <select value={moveTarget} onChange={(event) => setMoveTarget(event.target.value)} aria-label="Home in another country">
            <option value="">Home in another country</option>
            {world.settlements.filter((item) => isGlobalSettlement(item)).map((item) => <option key={item.id} value={item.id}>{item.name} · {item.country}</option>)}
          </select>
          <button className="ghost" onClick={() => {
            const moved = moveCitizenToSettlement(world, moveCitizenId, moveTarget)
            if (moved.error || !moved.world) {
              setStatus(moved.error || 'Could not move that fictional citizen.')
              return
            }
            persist(moved.world)
            recordEvent('Village', 'Housing', moved.note || 'Moved a fictional citizen.')
            autoSaveNote('Citizen relocation', moved.note || 'Moved a fictional citizen.', 'Village & Jobs', 'world')
            setStatus(moved.note || 'Moved a fictional citizen.')
          }}>Move Citizen to a Home</button>
        </div>
        {(world.travelStamps ?? []).slice(-6).map((stamp) => (
          <article className="card stack" key={stamp.id}>
            <strong>Virtual Travel Stamp · {stamp.settlementName}</strong>
            <span>{stamp.citizenName} · {stamp.country}</span>
            <span className="muted">{stamp.note}</span>
          </article>
        ))}
        <h3 style={{ margin: 0 }}>Global Aid Sim</h3>
        <p className="muted">Share a sample kit with a fictional lower-income town. Virtual credits only. No real donations or money.</p>
        <div className="row">
          <select value={aidKit} onChange={(event) => setAidKit(event.target.value as AidKit)} aria-label="Aid kit">
            {AID_KITS.map((item) => <option key={item}>{item}</option>)}
          </select>
          {world.settlements.filter((item) => item.developing).map((item) => (
            <button key={`aid-${item.id}`} className="ghost" onClick={() => {
              const shared = shareAidKit(world, item.id, aidKit)
              if (shared.error || !shared.world) {
                setStatus(shared.error || 'Could not share that sample kit.')
                return
              }
              persist(shared.world)
              recordEvent('Village', 'Aid', shared.note || 'Shared a sample kit.')
              autoSaveNote('Global aid sim', shared.note || 'Shared a sample kit.', 'Village & Jobs', 'world')
              setStatus(shared.note || 'Shared a sample kit.')
            }}>Share {aidKit} with {item.name}</button>
          ))}
        </div>
      </section>
    )
  }

  useEffect(() => {
    if (!vrOpen || !vrHost.current) return
    let stop: (() => void) | undefined
    void import('../vr/worldVr').then(async (mod) => {
      if (!vrHost.current) return
      const session = await mod.enterWorldVr(vrHost.current, { snapTurn: vrSnap, vignette: vrVignette, immersive: vrImmersive })
      stop = session.stop
    })
    return () => { stop?.() }
  }, [vrOpen, vrSnap, vrVignette, vrImmersive])

  return (
    <div className="stack world-hub gantry-universe">
      <style>{`
        .gantry-universe { position:relative; min-height:100vh; width:100%; max-width:none; margin:0; padding:0 0 2rem; background:radial-gradient(ellipse at 50% 0%,#102b49 0%,#050b16 58%); color:#eef5ff; overflow-x:hidden; }
        .gantry-universe .universe-bar { position:sticky; top:0; z-index:50; display:grid; grid-template-columns:minmax(190px,1.15fr) auto minmax(150px,.8fr); align-items:center; gap:.8rem; padding:.55rem 1rem; background:rgba(2,7,15,.97); border-bottom:1px solid rgba(74,169,255,.55); box-shadow:0 5px 24px #0009; backdrop-filter:blur(18px); }
        .gantry-universe .universe-brand { display:flex; align-items:center; gap:.7rem; font-weight:850; letter-spacing:.12em; color:#f2f8ff; white-space:nowrap; }
        .gantry-universe .universe-brand:before { content:'◉'; display:grid; place-items:center; width:40px; height:40px; border:1px solid #7dd3fc; border-radius:50%; color:#7dd3fc; font-size:1.45rem; box-shadow:0 0 16px #168de977,inset 0 0 12px #168de944; }
        .gantry-universe .universe-switch { display:flex; align-items:stretch; justify-content:center; gap:.2rem; flex-wrap:wrap; }
        .gantry-universe .universe-switch button { border:1px solid transparent; border-radius:9px; background:transparent; color:#dcecff; padding:.58rem .68rem; font-size:.83rem; font-weight:650; }
        .gantry-universe .universe-switch button:hover,.gantry-universe .universe-switch button.active { background:linear-gradient(180deg,#123c60,#0b2038); border-color:#38a9f5; box-shadow:0 0 15px #168de955; color:#fff; }
        .gantry-universe .universe-switch button:nth-child(3),.gantry-universe .universe-switch button:nth-child(4),.gantry-universe .universe-switch button:nth-child(5),.gantry-universe .universe-switch button:nth-child(6) { display:inline-flex; }
        .gantry-universe .gantry-guide { position:fixed; left:1rem; bottom:4.6rem; z-index:45; width:min(390px,calc(100vw - 2rem)); border:1px solid rgba(109,190,255,.7); border-radius:18px; background:linear-gradient(145deg,rgba(7,22,40,.97),rgba(3,10,21,.97)); box-shadow:0 14px 55px #000b,0 0 22px #168de933; padding:1rem; }
        .gantry-universe .gantry-guide-head { display:flex; align-items:center; gap:.8rem; }
        .gantry-universe .gantry-avatar { flex:0 0 54px; width:54px; height:54px; border-radius:50%; background:radial-gradient(circle at 35% 30%,#e6fbff 0 5%,#7dd3fc 13%,#1675ad 43%,#081d3b 72%); box-shadow:0 0 20px #38bdf899,inset 0 0 12px #d9f4ff; border:1px solid #a5e6ff; }
        .gantry-universe .gantry-guide p { margin:.65rem 0; color:#d2e5f8; font-size:.92rem; }
        .gantry-universe .gantry-guide input { width:100%; min-width:0; }
        .gantry-universe .gantry-guide-actions { display:flex; flex-wrap:wrap; gap:.4rem; margin-top:.6rem; }
        .gantry-universe .gantry-guide-actions button { font-size:.82rem; }
        .gantry-universe .gps-hud { position:sticky; bottom:0; z-index:35; display:flex; gap:.6rem; align-items:center; flex-wrap:nowrap; overflow-x:auto; padding:.7rem .85rem; border:1px solid #24527a; border-radius:13px; background:rgba(2,9,19,.96); box-shadow:0 -8px 28px #0008; }
        .gantry-universe .gps-hud span { flex:0 0 auto; padding:.3rem .55rem; border:1px solid #254b6d; border-radius:999px; color:#dcecff; font-size:.76rem; }
        .gantry-universe .world-map-wrap { min-height:65vh; border:1px solid #24527a; border-radius:15px; overflow:hidden; box-shadow:0 14px 40px #0008; }
        .gantry-universe .world-map-wrap canvas { display:block; width:100%; min-height:55vh; }
        @media(max-width:850px) { .gantry-universe .universe-bar { grid-template-columns:1fr; justify-items:center; gap:.35rem; } .gantry-universe .universe-brand { justify-self:start; } .gantry-universe .universe-switch { justify-content:flex-start; width:100%; overflow-x:auto; flex-wrap:nowrap; } .gantry-universe .universe-switch button { flex:0 0 auto; } .gantry-universe .gantry-guide { left:.5rem; bottom:4.3rem; width:min(350px,calc(100vw - 1rem)); } }
      `}</style>
      <header className="universe-bar">
        <div className="universe-brand"><span>GANTRYVANE</span><small style={{ display:'block', fontSize:'.58rem', letterSpacing:'.42em', color:'#8fb7d8' }}>AI WORLD</small></div>
        <nav className="universe-switch" aria-label="Universe navigation">
          <button className={view !== 'space' ? 'active' : ''} onClick={() => setView('village')}>⌂ AI World</button>
          <button className={view === 'space' && spaceTab === 'solar' ? 'active' : ''} onClick={() => { setView('space'); setSpaceTab('solar') }}>◉ Space</button>
          <button className={view === 'space' && spaceTab === 'galaxies' ? 'active' : ''} onClick={() => { setView('space'); setSpaceTab('galaxies') }}>✧ Galactic Atlas</button>
          <button onClick={() => { setView('village'); setShowJobs(true); window.location.hash = '#/world?section=jobs' }}>▣ Jobs</button>
          <button onClick={() => { setView('village'); setGantryGuideReply('Choose a workshop in the world to begin building and learning.') }}>⚙ Workshops</button>
          <button onClick={() => { setView('village'); window.location.hash = '#/world?section=research' }}>⌕ Research</button>
          <button onClick={() => { setView('village'); setMode('build') }}>↗ Build</button>
          <button onClick={() => setGantryGuideOpen((open) => !open)}>{gantryGuideOpen ? 'Hide GANTRY' : 'Meet GANTRY'}</button>
          <button className={showRecruiting ? 'active' : ''} onClick={() => { setShowRecruiting((open) => !open); setGantryGuideOpen(true); setGantryGuideReply('Welcome to GANTRY Recruiting. I will guide the Personal AI onboarding process.'); }}>✦ Recruiting</button>
          <button className={showCountryAtlas ? 'active' : ''} onClick={() => { setShowCountryAtlas((open) => !open); setShowMobilityHub(false); setGantryGuideOpen(false); }}>◎ Countries</button>
          <button className={showMobilityHub ? 'active' : ''} onClick={() => { setShowMobilityHub((open) => !open); setShowIndustryStations(false); setShowCountryAtlas(false); setShowRecruiting(false); setGantryGuideOpen(false); }}>✈ Travel & AI</button>
          <button className={showIndustryStations ? 'active' : ''} onClick={() => { setShowIndustryStations((open) => !open); setShowDeviceOperations(false); setShowMobilityHub(false); setShowCountryAtlas(false); setShowRecruiting(false); setView('space'); setGantryGuideOpen(false); }}>🚀 NASA & SpaceX</button>
          <button className={showDeviceOperations ? 'active' : ''} onClick={() => { setShowDeviceOperations((open) => !open); setShowIndustryStations(false); setShowMobilityHub(false); setShowCountryAtlas(false); setShowRecruiting(false); setGantryGuideOpen(false); }}>⚙ Robots & Machines</button>
        </nav>
      </header>
      {showRecruiting && <div style={{ padding: '1rem', maxWidth: 1180, margin: '0 auto', width: '100%' }}><RecruitingStation /></div>}
      {showCountryAtlas && <div style={{ padding: '1rem', maxWidth: 1320, margin: '0 auto', width: '100%' }}><CountryResearchAtlas /></div>}
      {showMobilityHub && <div style={{ padding: '1rem', maxWidth: 1400, margin: '0 auto', width: '100%' }}><GlobalMobilityHub /></div>}
      {showIndustryStations && <div style={{ padding: '1rem', maxWidth: 1440, margin: '0 auto', width: '100%' }}><SpaceIndustryStations /></div>}
      {showDeviceOperations && <div style={{ padding: '1rem', maxWidth: 1480, margin: '0 auto', width: '100%' }}><DeviceOperationsCenter /></div>}
      {gantryGuideOpen && (
        <aside className="gantry-guide" aria-label="GANTRY AI guide">
          <div className="gantry-guide-head">
            <div className="gantry-avatar" role="img" aria-label="GANTRY holographic AI avatar" />
            <div><strong>GANTRY</strong><div className="muted">Your AI guide · {view === 'space' ? 'Space' : 'Earth'} sector</div></div>
            <button className="ghost" aria-label="Close GANTRY guide" onClick={() => setGantryGuideOpen(false)}>×</button>
          </div>
          <p>{gantryGuideReply}</p>
          <form onSubmit={(event) => {
            event.preventDefault()
            const message = gantryGuideMessage.trim()
            if (!message || findPii(message).length) {
              setGantryGuideReply('Please enter a short request without personal or sensitive information.')
              return
            }
            setGantryGuideReply(localReply('general', message))
            setGantryGuideMessage('')
          }}>
            <input value={gantryGuideMessage} onChange={(event) => setGantryGuideMessage(event.target.value)} placeholder="Ask GANTRY for guidance…" aria-label="Message GANTRY" />
            <button className="primary" type="submit">Talk to GANTRY</button>
          </form>
          <div className="gantry-guide-actions">
            <button className="tab" onClick={() => { setView('village'); setMode('explore'); setGantryGuideReply('I will guide your Earth exploration. Select a building or destination and I can help explain the available activities.') }}>Explore Earth</button>
            <button className="tab" onClick={() => { setView('space'); setGantryGuideReply('Space sector selected. Choose the solar system or another world to begin exploring.') }}>Go to Space</button>
            <button className="tab" onClick={() => { setView('village'); setShowJobs(true); window.location.hash = '#/world?section=jobs'; setGantryGuideReply('I opened the world jobs area. Choose an available role to review its duties and simulation actions.') }}>Find Work</button>
          </div>
          <small className="muted">Guide and local simulation assistant. Connected services and real-world actions require separate authorization.</small>
        </aside>
      )}
      {vrOpen && (
        <div className="vr-overlay">
          <div className="vr-comfort">
            <label><input type="checkbox" checked={vrSnap} onChange={(event) => setVrSnap(event.target.checked)} /> Snap turn</label>
            <label><input type="checkbox" checked={vrVignette} onChange={(event) => setVrVignette(event.target.checked)} /> Comfort vignette</label>
            <button className="ghost" onClick={() => setVrOpen(false)}>Close VR</button>
          </div>
          <div className="vr-stage" ref={vrHost} />
        </div>
      )}
      <div className="banner warn"><strong>{GPS_LABEL}</strong></div>
      <div className="banner">{MOOD_NOTE}</div>
      <div className="card stack">
        <strong>{world.townName || world.name}</strong>
        <span>{govLabel(world.settlements.find((item) => item.id === world.activeSettlementId)?.kind, world.townName || world.name, world.settlements.find((item) => item.id === world.activeSettlementId))}</span>
        <span>Tier: {stage.name} · Population: {world.residents.length} · Globe population: {globePopulation(world).total} · Season: {world.seasonId} · Neighborhoods: {world.neighborhoods.length} · Housing: {world.houses.reduce((sum, house) => sum + house.residentIds.length, 0)} / {world.houses.reduce((sum, house) => sum + HOUSE_CAPACITY[house.style], 0)}</span>
        <span>Safety station: {world.tiles.some((row) => row.includes('station')) ? 'present' : 'not placed'} · Water {world.stewardship.water}% · Food {world.stewardship.food}%</span>
        <span>Restaurants: {world.restaurants.length} · Parks: {world.parks.length} · Dog parks: {world.dogParks.length} · Roads: {world.roads.length} · Bridges: {world.bridges.length} · Range: {world.rangeName || RANGE_NAME}</span>
        <div className="row">
          <input value={townDraft} onChange={(event) => setTownDraft(event.target.value)} aria-label="Town name" />
          <button className="ghost" onClick={() => {
            const name = townDraft.trim()
            if (!name || name.length > 40 || findPii(name).length) {
              setStatus('Enter a short fictional town name with no personal data.')
              return
            }
            persist({ ...world, name, townName: name, settlements: world.settlements.map((item) => item.id === world.activeSettlementId ? { ...item, name } : item), gps: world.gps.map((point, index) => index === 0 ? { ...point, name } : point) })
            recordEvent('Village', 'Town', `Renamed the fictional town to ${name}.`)
            autoSaveNote(`Town renamed: ${name}`, `The fictional AI World town is now ${name}. This is not a real town or agency.`, 'Village & Jobs', 'world')
            setStatus(`Town renamed to ${name}.`)
          }}>Rename Town</button>
        </div>
        <p className="muted">Fictional town simulation. No real street addresses, agencies, or logos. For real emergencies, call 911 or contact your local law enforcement.</p>
      </div>
      <div className="gps-hud">
        <span>{formatLatLon(explorerRef.current.lat, explorerRef.current.lon)}</span>
        <span>{Math.round(heading).toString().padStart(3, '0')}° {compass(heading)}</span>
        <span>{travelRef.current ? 'En Route' : view === 'space' ? 'In Orbit' : view === 'village' ? 'Docked' : 'Exploring'}</span>
        <span>{world.name}</span>
        <span>{earthKm.toFixed(1)} km · {(earthKm * 0.621371).toFixed(1)} mi</span>
        <span>Countries visited: {world.progress.visitedCountries.length} / {COUNTRY_CARDS.length}</span>
        <span>Continents visited: {world.progress.visitedContinents.length} / 7</span>
        <span>Wonders Visited: {world.wondersVisited.length} / 8</span>
        <span>Fossils Cataloged: {world.fossils.length} / 10</span>
        <span>Alien Worlds Visited: {world.alienVisited.length} / {world.alienWorlds.length}</span>
        {world.mood.enabled && <span className="mood-pill" style={{ borderColor: MOOD_COLOR[world.mood.gantry] }}>Simulated mood: {world.mood.gantry}</span>}
      </div>
      {world.mood.enabled && <p className="muted">{world.mood.why}</p>}
      <div className="row">
        <button className="tab" onClick={() => { setVrImmersive(false); setVrOpen(true) }}>Enter 3D World</button>
        <button className="tab" onClick={() => { setVrImmersive(true); setVrOpen(true) }}>Enter VR</button>
        <button className={`tab ${view === 'village' ? 'active' : ''}`} onClick={() => setView('village')}>Towns & Cities</button>
        <button className={`tab ${view === 'region' ? 'active' : ''}`} onClick={() => setView('region')}>Regional Map</button>
        <button className={`tab ${view === 'globe' ? 'active' : ''}`} onClick={() => setView('globe')}>Globe View</button>
        <button className={`tab ${showJobs ? 'active' : ''}`} onClick={() => { setShowJobs(true); window.location.hash = '#/world?section=jobs' }}>Jobs</button>
        <button className="tab" onClick={() => { window.location.hash = '#/world?section=schools'; document.getElementById('schools-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>Schools</button>
        <button className="tab" onClick={() => { window.location.hash = '#/world?section=churches'; document.getElementById('churches-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>Churches</button>
        <button className="tab" onClick={() => { window.location.hash = '#/world?section=landscape'; document.getElementById('landscape-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>Landscape</button>
        <button className="tab" onClick={() => { window.location.hash = '#/world?section=seasons'; document.getElementById('seasons-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>Seasons</button>
        <button className="tab" onClick={() => { window.location.hash = '#/world?section=weather'; document.getElementById('weather-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>Weather</button>
        <button className="tab" onClick={() => { window.location.hash = '#/world?section=atmosphere'; document.getElementById('atmosphere-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>Atmosphere · {airSample(world as WorldSave & OrbitWorld).quality}</button>
        <button className="tab" onClick={() => { window.location.hash = '#/world?section=station'; document.getElementById('station-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>HV-1</button>
        <button className="tab" onClick={() => { window.location.hash = '#/world?section=citizens'; document.getElementById('citizens-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>Citizens</button>
        <button className="tab" onClick={() => { window.location.hash = '#/world?section=economy'; document.getElementById('economy-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>Economy</button>
        <button className="tab" onClick={() => { window.location.hash = '#/world?section=bank'; document.getElementById('bank-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>Banks</button>
        <button className={`tab ${view === 'space' ? 'active' : ''}`} onClick={() => setView('space')}>Space View</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/village-gov' }}>Open Village Gov tab →</button>
        <button className="ghost" onClick={() => { window.location.hash = '#/notes' }}>Open AI Log & Notes →</button>
        <label className="row"><input type="checkbox" checked={world.mood.enabled} onChange={(event) => persist({ ...world, mood: { ...world.mood, enabled: event.target.checked } })} /> Simulated Mood</label>
        <label className="field">World Drama
          <select value={world.dramaMode ?? 'Peaceful Only'} onChange={(event) => {
            const next = event.target.value === 'Good & Rival Drama' ? 'Good & Rival Drama' : 'Peaceful Only'
            persist({ ...world, dramaMode: next })
            recordEvent('Village', 'Drama', `World Drama set to ${next}.`)
            autoSaveNote('World Drama', `World Drama set to ${next}.`, 'Village & Jobs', 'world')
            setStatus(`World Drama set to ${next}.`)
          }}>
            <option>Peaceful Only</option>
            <option>Good & Rival Drama</option>
          </select>
        </label>
        <button className="ghost" onClick={() => {
          const saved = saveNote({ title: 'Mood check-in', body: `${world.mood.gantry}. ${world.mood.why} ${MOOD_NOTE}`, category: 'Ideas', author: 'AI', pinned: false, sourceRef: 'world' })
          setStatus(typeof saved === 'string' ? saved : 'Logged the mood check-in.')
        }}>Log Mood Check-In to AI Notes</button>
      </div>

      <WorldDeviceSupport onSessionStart={(session) => { setView('village'); setXrSession(session) }} onSessionEnd={() => setXrSession(null)} />
      <WorldPrinterSupport />

      <div className="world-map-wrap">
      {(view === 'village' || xrSession !== null) && (
        <VillageScene3D
          tiles={world.tiles}
          xrSession={xrSession}
          onObjectSelected={setSelectedWorldObject}
        />
      )}
      {selectedWorldObject && (
        <section className="card stack" role="status" aria-live="polite" aria-label="Selected world object">
          <div className="row">
            <strong>{selectedWorldObject.label}</strong>
            <button className="ghost" onClick={() => setSelectedWorldObject(null)}>Clear selection</button>
          </div>
          <span>World object: {selectedWorldObject.kind}</span>
          <span>Tile position: row {selectedWorldObject.row + 1}, column {selectedWorldObject.col + 1}</span>
          <div className="row" aria-label="Building access">
            <button className="primary" onClick={() => {
              setEnteredBuilding(selectedWorldObject)
              setStatus(`Entered the simulated interior of ${selectedWorldObject.label}.`)
            }}>Enter building</button>
          </div>
          <div className="row" aria-label="Available object actions">
            {selectedWorldObject.kind === 'school' && (
              <button className="primary" onClick={() => {
                setView('village')
                window.location.hash = '#/world?section=schools'
                document.getElementById('schools-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                setStatus('Opened the existing school simulation.')
              }}>Open School Simulation</button>
            )}
            {['workshop', 'market', 'restaurant', 'hall'].includes(selectedWorldObject.kind) && (
              <button className="primary" onClick={() => {
                setShowJobs(true)
                window.location.hash = '#/world?section=jobs'
                setStatus('Opened the existing jobs and workplace simulation.')
              }}>Open Jobs & Workplace Simulation</button>
            )}
            {['terminal', 'runway', 'hangar', 'seaplane'].includes(selectedWorldObject.kind) && (
              <button className="primary" onClick={() => {
                setView('village')
                document.getElementById('airports-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                setStatus('Opened the existing fictional airport and passenger-flight simulation.')
              }}>Open Airport & Flight Simulation</button>
            )}
            {selectedWorldObject.kind === 'bank' && (
              <button className="primary" onClick={() => {
                setView('village')
                window.location.hash = '#/world?section=bank'
                document.getElementById('bank-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                setStatus('Opened the existing virtual world banking simulation.')
              }}>Open World Banking</button>
            )}
            {['highbay', 'mission'].includes(selectedWorldObject.kind) && (
              <button className="primary" onClick={() => {
                setView('village')
                document.getElementById('spaceport-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                setStatus('Opened the existing fictional spaceport and orbital mission simulation. All launch activity is simulated.')
              }}>Open Spaceport & Orbital Simulation</button>
            )}
            {selectedWorldObject.kind === 'station' && (
              <button className="primary" onClick={() => {
                setView('village')
                window.location.hash = '#/world?section=safety'
                document.getElementById('safety-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                setStatus('Opened the fictional community safety simulation. This is not emergency dispatch or a real police service.')
              }}>Open Community Safety Simulation</button>
            )}
          </div>
          {['clinic', 'hospital', 'laboratory', 'lab', 'research'].includes(selectedWorldObject.kind) && (
            <p className="muted">This location is selectable, but it does not yet have a dedicated connected simulation panel. No real-world medical, laboratory, or emergency service is being invoked.</p>
          )}
          {!['school', 'workshop', 'market', 'restaurant', 'hall', 'terminal', 'runway', 'hangar', 'seaplane', 'bank', 'clinic', 'hospital', 'laboratory', 'lab', 'research'].includes(selectedWorldObject.kind) && (
            <p className="muted">This object is available for inspection. A dedicated simulation action is not connected yet.</p>
          )}
        </section>
      )}
      {enteredBuilding && (
        <section className="card stack" aria-label={`Interior of ${enteredBuilding.label}`}>
          <div className="row">
            <div>
              <strong>{enteredBuilding.label} · Interior</strong>
              <p className="muted">Interactive interior prototype · local AI World simulation</p>
            </div>
            <button className="ghost" onClick={() => setEnteredBuilding(null)}>Exit building</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.65rem', padding: '0.8rem', borderRadius: '14px', background: 'linear-gradient(145deg, #182a35, #0d1822)', border: '1px solid #466071' }}>
            <div style={{ gridColumn: '1 / -1', padding: '0.8rem', minHeight: '76px', border: '1px solid #628294', borderRadius: '10px', background: 'linear-gradient(135deg, #263f4b, #1b2c37)' }}>
              <strong> Main room</strong>
              <p className="muted">Explore the space and interact with its stations.</p>
            </div>
            <button className="tab" onClick={() => setStatus(`You inspected the front desk inside ${enteredBuilding.label}.`)}>Front desk</button>
            <button className="tab" onClick={() => setStatus(`You inspected the work area inside ${enteredBuilding.label}.`)}>Work area</button>
            <button className="tab" onClick={() => setStatus(`You inspected the community room inside ${enteredBuilding.label}.`)}>Community room</button>
            <button className="tab" onClick={() => setStatus(`You inspected the technology station inside ${enteredBuilding.label}.`)}>Technology station</button>
          </div>
          <p className="muted">This is the first interactive interior layout. Furnished 3D rooms, AI occupants, and persistent multiplayer interior state are future build steps.</p>
        </section>
      )}
      <canvas
        ref={canvasRef}
        style={view === 'village' ? { display: 'none' } : undefined}
        className="world-canvas"
        width={720}
        height={540}
        onPointerDown={(event) => {
          const canvas = canvasRef.current
          if (!canvas) return
          canvas.setPointerCapture(event.pointerId)
          if (view === 'village') {
            villageCamRef.current.drag = true
            villageCamRef.current.moved = 0
            villageCamRef.current.lastX = event.clientX
            villageCamRef.current.lastY = event.clientY
            return
          }
          if (view !== 'globe') return
          globeRef.current.drag = true
          globeRef.current.lastX = event.clientX
          globeRef.current.lastY = event.clientY
        }}
        onPointerMove={(event) => {
          const canvas = canvasRef.current
          if (view === 'village' && villageCamRef.current.drag && canvas) {
            const dx = event.clientX - villageCamRef.current.lastX
            const dy = event.clientY - villageCamRef.current.lastY
            const rect = canvas.getBoundingClientRect()
            villageCamRef.current.moved += Math.abs(dx) + Math.abs(dy)
            villageCamRef.current.panX += dx * (canvas.width / Math.max(1, rect.width))
            villageCamRef.current.panY += dy * (canvas.height / Math.max(1, rect.height))
            villageCamRef.current.lastX = event.clientX
            villageCamRef.current.lastY = event.clientY
            return
          }
          if (view === 'globe' && globeRef.current.drag) {
            globeRef.current.yaw += (event.clientX - globeRef.current.lastX) * 0.01
            globeRef.current.pitch = Math.max(-1.2, Math.min(1.2, globeRef.current.pitch + (event.clientY - globeRef.current.lastY) * 0.01))
            globeRef.current.lastX = event.clientX
            globeRef.current.lastY = event.clientY
          }
        }}
        onPointerUp={(event) => {
          const canvas = canvasRef.current
          const draggedMap = villageCamRef.current.moved > 8
          villageCamRef.current.drag = false
          globeRef.current.drag = false
          if (!canvas || (view === 'village' && draggedMap)) return
          if (view === 'region') {
            const rect = canvas.getBoundingClientRect()
            const x = ((event.clientX - rect.left) / rect.width) * canvas.width
            const y = ((event.clientY - rect.top) / rect.height) * canvas.height
            const parcel = (world.frontierParcels ?? []).find((item) => {
              const point = mapPoint(world, item, canvas.width, canvas.height)
              return Math.hypot(point.x - x, point.y - y) < 16
            })
            if (parcel) {
              persist({ ...world, strategyFocus: parcel.id })
              window.location.hash = '#/village-gov?section=lands'
              setStatus(`Opened fictional frontier parcel ${parcel.name}.`)
              return
            }
            const hit = regionHit(world, x, y, canvas.width, canvas.height)
            if (hit && mapLayer !== 'State / Province') {
              visitSettlement(hit)
              return
            }
            const stateId = regionStateHit(world, x, y, canvas.width, canvas.height)
            if (stateId) {
              openStateBoard(stateId)
              return
            }
            if (hit) visitSettlement(hit)
            return
          }
          if (view === 'village') {
            const rect = canvas.getBoundingClientRect()
            const sx = ((event.clientX - rect.left) / rect.width) * canvas.width
            const sy = ((event.clientY - rect.top) / rect.height) * canvas.height
            const cam = villageCamRef.current
            const col = Math.floor(((sx - cam.panX) / cam.zoom) / (canvas.width / world.cols))
            const row = Math.floor(((sy - cam.panY) / cam.zoom) / (canvas.height / world.rows))
            if (row < 0 || col < 0 || row >= world.rows || col >= world.cols) return
            if (mode !== 'build' && (world.tiles[row][col] === 'bank' || world.tiles[row][col] === 'atm')) {
              const branch = (world.bankBranches ?? []).find((item) => item.settlementId === world.activeSettlementId && ((item.row === row && item.col === col) || (item.atmRow === row && item.atmCol === col)))
              if (branch) persist({ ...world, bankFocus: branch.id })
              setStatus(branch ? `Opened fictional ${branch.name}.` : 'Opened a fictional bank tile.')
              document.getElementById('bank-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
            if (mode !== 'build' && world.tiles[row][col] === 'chapel') {
              const church = (world.churches ?? []).find((item) => item.settlementId === world.activeSettlementId && item.row === row && item.col === col)
              if (church) {
                setSelectedChurch(church.id)
                persist({ ...world, churchFocus: church.id })
                setStatus(`Opened fictional ${church.name}.`)
                document.getElementById('churches-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
            }
            if (mode !== 'build' && (world.tiles[row][col] === 'school' || world.tiles[row][col] === 'library')) {
              const school = (world.schools ?? []).find((item) => item.settlementId === world.activeSettlementId && item.row === row && item.col === col)
                ?? (world.tiles[row][col] === 'school' ? (world.schools ?? []).find((item) => item.settlementId === world.activeSettlementId) : undefined)
              if (school) {
                setSelectedSchool(school.id)
                setStatus(`Opened fictional school ${school.name}.`)
                document.getElementById('schools-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
            }
            if (world.tiles[row][col] === 'library') {
              setStatus('Library shelf: open the Sacred Texts reader below.')
            }
            if (mode !== 'build' && isHouseTile(world.tiles[row][col])) {
              const house = world.houses.find((item) => item.row === row && item.col === col)
              if (house) setSelectedHouse(house.id)
            }
            if (mode !== 'build' && world.tiles[row][col] === 'restaurant') {
              const item = world.restaurants.find((entry) => entry.row === row && entry.col === col)
              if (item) setSelectedRestaurant(item.id)
            }
            if (mode !== 'build' && world.tiles[row][col] === 'park') {
              const item = world.parks.find((entry) => entry.row === row && entry.col === col)
              if (item) setSelectedPark(item.id)
            }
            if (mode !== 'build' && world.tiles[row][col] === 'dogpark') {
              const item = world.dogParks.find((entry) => entry.row === row && entry.col === col)
              if (item) setSelectedDogPark(item.id)
            }
            if (mode !== 'build' && isRoadTile(world.tiles[row][col])) {
              const item = world.roads.find((entry) => entry.row === row && entry.col === col)
              if (item) setSelectedRoad(item.id)
            }
            if (mode !== 'build' && isBridgeTile(world.tiles[row][col])) {
              const item = world.bridges.find((entry) => entry.row === row && entry.col === col)
              if (item) setSelectedBridge(item.id)
            }
            if (mode !== 'build' && (world.tiles[row][col] === 'terminal' || world.tiles[row][col] === 'runway' || world.tiles[row][col] === 'hangar' || world.tiles[row][col] === 'seaplane')) {
              const item = world.airports.find((entry) => entry.settlementId === world.activeSettlementId)
              if (item) setSelectedAirport(item.id)
            }
            if (mode === 'follow' && !blocked(world.tiles[row][col])) {
              avatarRef.current.path = findPath(world.tiles, [Math.round(avatarRef.current.row), Math.round(avatarRef.current.col)], [row, col]).slice(1)
              return
            }
            if (mode !== 'build') return
            if (landscapeBrush) {
              const desertBrush = (DESERT_BRUSHES as readonly string[]).includes(landscapeBrush)
              const painted = desertBrush
                ? paintDesert(world, row, col, landscapeBrush as DesertBrush)
                : paintNature(world, row, col, landscapeBrush as LandscapeBrush)
              if (landscapeBrush === 'Erase') {
                const cleared = paintDesert(painted.world ?? world, row, col, 'Erase')
                if (cleared.world) painted.world = cleared.world
              }
              if (painted.error || !painted.world) {
                setStatus(painted.error || 'Could not paint that fictional landscape.')
                return
              }
              persist(painted.world)
              recordEvent('Village', 'Landscape', painted.note || 'Painted a fictional landscape cell.')
              autoSaveNote('Fictional landscape', painted.note || 'Painted a fictional landscape cell.', 'Village & Jobs', 'world')
              setStatus(painted.note || 'Painted a fictional landscape cell.')
              return
            }
            const raw = tool === 'erase' ? 'empty' : tool
            const placed = raw === 'empty' ? 'empty' : snapBridgeTile(world.tiles, row, col, raw)
            const tiles = isRoadTile(placed) ? connectRoad(world.tiles, row, col, placed as RoadTile) : world.tiles.map((line) => [...line])
            if (!isRoadTile(placed)) tiles[row][col] = placed
            const synced = ensureLandscape(ensureCivicLife({ ...world, tiles, civicLifeReady: true, landscapeReady: true, houses: syncHouses(tiles, world.houses), stewardship: stewardshipFromTiles(tiles, civic.budget['Wildlife & Parks'] ?? 20, civic.budget['Solar & Energy'] ?? 20) }))
            const next = { ...synced }
            if (next.autoJobs) next.jobs = chooseJobs(next, '')
            const built = syncSpaceportPads(next)
            if (placed !== 'empty' && world.tiles[row]?.[col] !== placed) {
              const taxedBuild = chargeWithTax(built, { kind: 'Land, Construction & Asset Purchase Fee', subtotal: 4, settlementId: world.activeSettlementId, label: `Built fictional ${TILE_LABEL[placed]}`, payer: 'regional' })
              persist(taxedBuild.world ?? built)
              if (taxedBuild.note) setStatus(taxedBuild.note)
            } else persist(built)
            if (isRoadTile(placed)) recordEvent('Village', 'Roads', `Built a fictional ${TILE_LABEL[placed]} at map cell ${row + 1}-${col + 1}.`)
            if (placed === 'spacepad' || placed === 'launchpad') recordEvent('Village', 'Spaceport', `Placed a fictional spaceport pad at map cell ${row + 1}-${col + 1}.`)
            if (isHouseTile(next.tiles[row][col]) || isHouseTile(world.tiles[row][col])) {
              recordEvent('Village', 'Housing', `Updated a fictional house tile at map cell ${row + 1}-${col + 1}.`)
            }
          }
          if (view === 'globe') {
            const hit = screenToLatLon(canvas, event.clientX, event.clientY, globeRef.current.yaw, globeRef.current.pitch, globeRef.current.zoom)
            if (!hit) return
            const wonder = WONDERS.find((item) => Math.hypot(item.lat - hit.lat, item.lon - hit.lon) < 4)
            if (wonder && showWonders) {
              startWonder(wonder.id)
              return
            }
            const fossil = FOSSIL_SITES.find((item) => Math.hypot(item.lat - hit.lat, item.lon - hit.lon) < 4)
            if (fossil && showFossils) {
              startTravel('fossil', fossil.id, fossil.lat, fossil.lon)
              return
            }
            const globeRect = canvas.getBoundingClientRect()
            const globeX = ((event.clientX - globeRect.left) / globeRect.width) * canvas.width
            const globeY = ((event.clientY - globeRect.top) / globeRect.height) * canvas.height
            const parcel = (world.frontierParcels ?? []).find((item) => {
              const point = projectGlobePoint(canvas, item.lat, item.lon, globeRef.current.yaw, globeRef.current.pitch, globeRef.current.zoom)
              return point.visible && Math.hypot(point.x - globeX, point.y - globeY) < 16
            })
            if (parcel) {
              persist({ ...world, strategyFocus: parcel.id })
              window.location.hash = '#/village-gov?section=lands'
              setStatus(`Opened fictional frontier parcel ${parcel.name}.`)
              return
            }
            const pin = nearestSettlementPin(world, hit.lat, hit.lon)
            if (pin) {
              visitSettlement(pin)
              return
            }
            if (world.showStateBorders !== false) {
              const rect = canvas.getBoundingClientRect()
              const x = ((event.clientX - rect.left) / rect.width) * canvas.width
              const y = ((event.clientY - rect.top) / rect.height) * canvas.height
              const stateId = globeStateHit(canvas, world, x, y, globeRef.current.yaw, globeRef.current.pitch, globeRef.current.zoom)
              if (stateId) {
                openStateBoard(stateId)
                return
              }
            }
            if (world.showAllianceArcs !== false) {
              const rect = canvas.getBoundingClientRect()
              const x = ((event.clientX - rect.left) / rect.width) * canvas.width
              const y = ((event.clientY - rect.top) / rect.height) * canvas.height
              let best: { id: string; dist: number } | null = null
              for (const arc of allianceArcPairs(world)) {
                for (const point of allianceCurvePoints(canvas, arc.from, arc.to, globeRef.current.yaw, globeRef.current.pitch, globeRef.current.zoom)) {
                  const dist = Math.hypot(point.x - x, point.y - y)
                  if (dist < 14 && (!best || dist < best.dist)) best = { id: arc.allianceId, dist }
                }
              }
              if (best) {
                setSelectedAlliance(best.id)
                const alliance = (world.civicAlliances ?? []).find((item) => item.id === best.id)
                setStatus(alliance ? `${ALLIANCE_BANNER}: ${alliance.name}` : ALLIANCE_BANNER)
                return
              }
            }
            const found = hitCountry(hit.lat, hit.lon)
            if (found) setSelectedAtlas(found.name)
            const guide = COUNTRY_CARDS.find((item) => item.atlasName === found?.name || item.name === found?.name)
            if (guide) visitCountry(guide.name)
            else if (found) setSelectedCountry(found.name)
          }
        }}
        onWheel={(event) => {
          if (view === 'village') {
            event.preventDefault()
            villageCamRef.current.zoom = Math.max(1, Math.min(2.6, villageCamRef.current.zoom + (event.deltaY > 0 ? -0.12 : 0.12)))
          }
          if (view === 'globe') globeRef.current.zoom = Math.max(0.7, Math.min(1.8, globeRef.current.zoom + (event.deltaY > 0 ? -0.08 : 0.08)))
        }}
      />
      </div>
      <p className="muted">Drag the town map to pan after Zoom In. Offline realistic Earth visualization with real-time sun angle (stylized cloud layer). Educational schematic scale (sizes & distances compressed for readability).</p>
      {view === 'globe' && <p>Globe population: {globePopulation(world).total} fictional citizens across {world.settlements.length} settlements.</p>}
      {bubble && <div className="learned-badge">{bubble}</div>}
      {fieldCard && (
        <div className="card stack">
          <p style={{ margin: 0 }}>{fieldCard}</p>
          <div className="row">
            <button className="ghost" onClick={() => speakAloud(fieldCard, loadVoicePrefs())}>Read Aloud</button>
            <button className="ghost" onClick={() => {
              const saved = saveNote({ title: 'Field card', body: fieldCard.slice(0, 2000), category: view === 'space' ? 'Space' : 'Travel', author: 'User', pinned: false, sourceRef: 'world' })
              setStatus(typeof saved === 'string' ? saved : 'Saved the field card as a note.')
            }}>Save to AI Notes</button>
          </div>
        </div>
      )}
      {wonderCard && <p className="muted">Wonder card open: {wonderCard.name}. {wonderCard.honorary ? 'Honorary 8th / Ancient Wonder.' : 'New 7 Wonders.'}</p>}

      <div className="row">
        <button className="ghost" onClick={() => setPlaying((value) => !value)}>{playing ? 'Pause' : 'Play'}</button>
        <button className="ghost" onClick={() => { villageCamRef.current.zoom = Math.min(2.6, villageCamRef.current.zoom + 0.3) }}>Zoom In</button>
        <button className="ghost" onClick={() => { villageCamRef.current.zoom = Math.max(1, villageCamRef.current.zoom - 0.3) }}>Zoom Out</button>
        <button className="ghost" onClick={() => { villageCamRef.current.zoom = window.innerWidth < 700 ? 1.6 : 1; villageCamRef.current.panX = 0; villageCamRef.current.panY = 0 }}>Reset Map</button>
        <label className="field">Speed<input type="range" min={0.4} max={2.2} step={0.1} value={speed} onChange={(event) => setSpeed(Number(event.target.value))} /></label>
        <button className={`chip ${mode === 'build' ? 'active' : ''}`} onClick={() => setMode('build')}>Build</button>
        <button className={`chip ${mode === 'explore' ? 'active' : ''}`} onClick={() => setMode('explore')}>Explore</button>
        <button className={`chip ${mode === 'follow' ? 'active' : ''}`} onClick={() => setMode('follow')}>Follow Tap</button>
      </div>

      <section className="panel stack">
        <div className="row">
          {world.settlements.map((item) => (
            <button key={item.id} className={`chip ${world.activeSettlementId === item.id ? 'active' : ''}`} onClick={() => visitSettlement(item.id)}>{item.name}</button>
          ))}
        </div>
        <label className="field">Settlement Switcher
          <select value={world.activeSettlementId} onChange={(event) => visitSettlement(event.target.value)}>
            {world.settlements.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.kind}</option>)}
          </select>
        </label>
        <AllianceSummary world={world} placeId={world.activeSettlementId} placeName={world.settlements.find((item) => item.id === world.activeSettlementId)?.name} />
      </section>

      {(view === 'region' || view === 'globe') && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>World Settlement Browser</h2>
          <div className="banner warn"><strong>{GLOBAL_BANNER}</strong></div>
          <div className="row">
            {WORLD_FILTERS.map((item) => (
              <button key={item} className={`chip ${world.worldMapFilter === item ? 'active' : ''}`} onClick={() => persist({ ...world, worldMapFilter: item })}>{item}</button>
            ))}
          </div>
          <div className="row">
            {world.settlements.filter((item) => settlementMatchesFilter(item, world.worldMapFilter)).map((item) => (
              <button key={`filter-${item.id}`} className={`chip ${world.activeSettlementId === item.id ? 'active' : ''}`} onClick={() => visitSettlement(item.id)}>{isGlobalSettlement(item) ? `${GLOBAL_PIN_LABEL} · ${item.name}` : item.name}</button>
            ))}
          </div>
        </section>
      )}

      {view === 'region' && (
        <section className="panel stack">
          <h2 style={{ margin: 0 }}>Brightvane Region</h2>
          <div className="banner warn"><strong>{REGION_BANNER}</strong></div>
          <p className="muted">Highways, bridges, and shuttle times are simulated. For real emergencies, call 911 or contact your local law enforcement.</p>
          <div className="row">
            {MAP_LAYERS.map((item) => (
              <button key={item} className={`chip ${mapLayer === item ? 'active' : ''}`} onClick={() => {
                setMapLayer(item)
                if (item === 'Neighborhood') setView('village')
                if (item === 'Country' || item === 'Continent / Globe') setView('globe')
                setStatus(`Map layer: ${item}.`)
              }}>{item}</button>
            ))}
            <button className={`chip ${world.showStateBorders !== false ? 'active' : ''}`} onClick={() => persist({ ...world, showStateBorders: world.showStateBorders === false })}>State / Province Borders</button>
          </div>
          <div className="row">
            {(world.fictionalStates ?? []).filter((state) => state.countryId === 'brightvane-region' || world.worldMapFilter !== 'Home Region (Brightvane)').map((state) => (
              <button key={state.id} className="chip" style={{ borderColor: state.color }} onClick={() => openStateBoard(state.id)}>{state.name}</button>
            ))}
          </div>
          {renderAirPanel()}
          <label className="row"><input type="checkbox" checked={world.pauseRegionTravel} onChange={(event) => persist({ ...world, pauseRegionTravel: event.target.checked })} /> Pause regional travel dots</label>
          <div className="row">
            <select value={regionFrom} onChange={(event) => setRegionFrom(event.target.value)}>
              {world.settlements.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
            <select value={regionTo} onChange={(event) => setRegionTo(event.target.value)}>
              {world.settlements.map((item) => <option key={`to-${item.id}`} value={item.id}>{item.name}</option>)}
            </select>
            <button className="primary" onClick={() => {
              const preview = travelPreview(world, regionFrom, regionTo)
              if (!preview) {
                setStatus('Choose two fictional settlements for the travel preview.')
                return
              }
              const note = `Simulated travel from ${world.settlements.find((item) => item.id === regionFrom)?.name} to ${world.settlements.find((item) => item.id === regionTo)?.name}: ${preview.km} km on ${preview.highway}, about ${preview.driveMin} min by EV or ${preview.shuttleMin} min by ${preview.rail}. Not a real traffic feed.`
              recordEvent('Village', 'Region', note)
              autoSaveNote('Regional travel preview', note, 'Travel', 'world')
              setStatus(note)
            }}>Preview Inter-City Travel</button>
          </div>
          <div className="row">
            <button className="ghost" onClick={() => visitSettlement(regionTo)}>Visit Settlement</button>
            <button className="ghost" onClick={() => {
              const target = world.settlements.find((item) => item.id === regionTo)
              if (!target) return
              const guests = world.residents.slice(0, 3)
              persist({ ...world, residents: world.residents.map((resident) => guests.some((item) => item.id === resident.id) ? { ...resident, activity: `Visiting fictional ${target.name}`, why: `Why: A simulated visit to ${target.name} lifted the sample mood.` } : resident) })
              const note = `Sent ${guests.map((item) => item.name).join(', ') || 'sample citizens'} to visit fictional ${target.name}.`
              recordEvent('Village', 'Region', note)
              autoSaveNote('Citizen visit', note, 'Village & Jobs', 'world')
              setStatus(note)
            }}>Send Citizens to Visit</button>
            <button className="ghost" onClick={() => {
              const target = world.settlements.find((item) => item.id === regionTo)
              if (!target) return
              const taxedShuttle = chargeWithTax(world, { kind: 'Transit, Fuel/Charge & Air Travel Fee', subtotal: 4, settlementId: world.activeSettlementId, label: `Supply shuttle toward ${target.name}`, payer: 'regional' })
              if (taxedShuttle.error || !taxedShuttle.world) {
                setStatus(taxedShuttle.error || 'Not enough virtual credits for that fictional shuttle.')
                return
              }
              persist({ ...taxedShuttle.world, stewardship: { ...world.stewardship, food: Math.min(100, world.stewardship.food + 1) } })
              const credits = taxedShuttle.world.economy.regionalCredits ?? 0
              const note = `Routed a fictional food and supply shuttle toward ${target.name}. ${taxedShuttle.note ?? ''} Regional credits: ${credits}.`
              recordEvent('Village', 'Region', note)
              autoSaveNote('Supply shuttle', note, 'Village & Jobs', 'world')
              setStatus(note)
            }}>Route Food/Supply Shuttle</button>
            <button className="ghost" onClick={() => {
              const target = world.settlements.find((item) => item.id === regionTo)
              if (!target) return
              const credits = (world.economy.regionalCredits ?? 80) + 2
              persist({ ...world, economy: { ...world.economy, regionalCredits: credits } })
              const note = `Proposed a fictional sister-city project with ${target.name}. Regional credits: ${credits}.`
              recordEvent('Village', 'Region', note)
              autoSaveNote('Sister-city project', note, 'Village & Jobs', 'world')
              setStatus(note)
            }}>Propose Sister-City Project</button>
          </div>
          <h3 style={{ margin: 0 }}>+ Create Town / City</h3>
          <div className="row">
            <input value={newTownName} onChange={(event) => setNewTownName(event.target.value)} placeholder="Fictional settlement name" aria-label="New settlement name" />
            <select value={newTownCountry} onChange={(event) => setNewTownCountry(event.target.value)} aria-label="Settlement country">
              <option value={HOME_REGION}>{HOME_REGION}</option>
              {COUNTRY_CARDS.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}
            </select>
            <select value={newTownKind} onChange={(event) => setNewTownKind(event.target.value as SettlementKind)}>{SETTLEMENT_KINDS.map((item) => <option key={item}>{item}</option>)}</select>
            <select value={newTownBiome} onChange={(event) => setNewTownBiome(event.target.value as SettlementBiome)}>{SETTLEMENT_BIOMES.map((item) => <option key={item}>{item}</option>)}</select>
            <select value={newTownTheme} onChange={(event) => setNewTownTheme(event.target.value as SettlementTheme)}>{SETTLEMENT_THEMES.map((item) => <option key={item}>{item}</option>)}</select>
            <select value={newTownStyle} onChange={(event) => setNewTownStyle(event.target.value as HomeStyle)} aria-label="Home style">{HOME_STYLES.map((item) => <option key={item}>{item}</option>)}</select>
            <select value={newTownConnect} onChange={(event) => setNewTownConnect(event.target.value)}>
              <option value={HOME_SETTLEMENT_ID}>Flight link to Brightvane</option>
              <option value="quarryfen">Flight link to Quarryfen</option>
              {world.settlements.map((item) => <option key={`connect-${item.id}`} value={item.id}>Connect to {item.name}</option>)}
            </select>
            <label className="row"><input type="checkbox" checked={newTownAirstrip} onChange={(event) => setNewTownAirstrip(event.target.checked)} /> Add Airstrip / Regional Airport</label>
            <label className="row"><input type="checkbox" checked={newTownPack} onChange={(event) => setNewTownPack(event.target.checked)} /> Parks / restaurants / bridges starter pack</label>
            <button className="primary" onClick={() => {
              if (newTownCountry !== HOME_REGION) {
                const created = createGlobalSettlement(world, { name: newTownName, kind: newTownKind, biome: newTownBiome, theme: newTownTheme, country: newTownCountry, architecture: newTownStyle, airstrip: newTownAirstrip, starterPack: newTownPack, connectTo: newTownConnect })
                if (created.error || !created.world) {
                  setStatus(created.error || 'Could not create that fictional settlement.')
                  return
                }
                const newest = created.world.settlements[created.world.settlements.length - 1]
                const withAir = newTownAirstrip && newest ? addAirportToSettlement(created.world as WorldSave, newest.id) : created.world as WorldSave
                persist(ensureInternationalAir(withAir))
                setNewTownAirstrip(false)
                const note = `Created ${GLOBAL_PIN_LABEL} ${newTownName.trim()} in a study link to ${newTownCountry}.`
                recordEvent('Village', 'Region', note)
                autoSaveNote('Settlement created', note, 'Village & Jobs', 'world')
                setNewTownName('')
                setStatus(note)
                return
              }
              const created = createCustomSettlement(world, { name: newTownName, kind: newTownKind, biome: newTownBiome, theme: newTownTheme, connectTo: newTownConnect })
              if (created.error || !created.world) {
                setStatus(created.error || 'Could not create that fictional settlement.')
                return
              }
              const newest = created.world.settlements[created.world.settlements.length - 1]
              persist((newTownAirstrip && newest ? addAirportToSettlement(created.world as WorldSave, newest.id) : created.world) as WorldSave)
              setNewTownAirstrip(false)
              const note = `Created fictional settlement ${newTownName.trim()} and linked it on the regional map.`
              recordEvent('Village', 'Region', note)
              autoSaveNote('Settlement created', note, 'Village & Jobs', 'world')
              setNewTownName('')
              setStatus(note)
            }}>Create Town / City</button>
          </div>
          {world.settlements.map((item) => (
            <article className="card stack" key={`manage-${item.id}`}>
              <strong>{item.name} · {item.kind} · {item.biome}{item.country ? ` · ${item.country}` : ''}</strong>
              <span>{isGlobalSettlement(item) ? `${GLOBAL_PIN_LABEL}. ` : ''}{item.description}</span>
              <span className="muted">Seasonal gathering: {globalThemeCards(item).find((card) => card.season === world.seasonId)?.title ?? globalThemeCards(item)[0]?.title}. {globalThemeCards(item).find((card) => card.season === world.seasonId)?.note ?? globalThemeCards(item)[0]?.note}</span>
              <span className="muted">Fictional citizens: {item.residents.length}. Households: {item.households.length}. Pets: {item.pets.length}.</span>
              {item.architecture && <span className="muted">Home style: {item.architecture}. Livability {item.livability ?? 70}.</span>}
              <div className="row">
                <button className="ghost" onClick={() => { setEditSettlementId(item.id); setEditSettlementName(item.name); setEditSettlementKind(item.kind); setEditSettlementNote(item.description); setEditAirstrip(Boolean(airportFor(item.id))) }}>Edit Settlement</button>
                {item.home ? <span className="muted">Brightvane stays the default home settlement.</span> : (
                  <button className="ghost" onClick={() => {
                    if (!window.confirm(`Delete fictional settlement ${item.name}? Brightvane stays.`)) return
                    const remaining = world.settlements.filter((entry) => entry.id !== item.id)
                    const routes = world.regionRoutes.filter((route) => route.from !== item.id && route.to !== item.id)
                    const airports = world.airports.filter((airport) => airport.settlementId !== item.id)
                    const codes = new Set(airports.map((airport) => airport.code))
                    const flights = world.flights.filter((flight) => codes.has(flight.from) && codes.has(flight.to))
                    const trips = world.trips.filter((trip) => trip.from !== item.id && trip.to !== item.id)
                    const base = { ...world, settlements: remaining, regionRoutes: routes, airports, flights, trips }
                    const next = world.activeSettlementId === item.id ? switchSettlement(base, HOME_SETTLEMENT_ID) : base
                    persist(next)
                    setStatus(`Deleted fictional settlement ${item.name}.`)
                  }}>Delete Settlement</button>
                )}
              </div>
            </article>
          ))}
          {editSettlementId && (
            <div className="card stack">
              <strong>Edit settlement</strong>
              <input value={editSettlementName} onChange={(event) => setEditSettlementName(event.target.value)} aria-label="Edit settlement name" />
              <select value={editSettlementKind} onChange={(event) => setEditSettlementKind(event.target.value as SettlementKind)}>{SETTLEMENT_KINDS.map((item) => <option key={item}>{item}</option>)}</select>
              <input value={editSettlementNote} onChange={(event) => setEditSettlementNote(event.target.value)} aria-label="Edit settlement description" />
              <label className="row"><input type="checkbox" checked={editAirstrip} onChange={(event) => setEditAirstrip(event.target.checked)} /> Add Airstrip / Regional Airport</label>
              <button className="primary" onClick={() => {
                const others = world.settlements.filter((item) => item.id !== editSettlementId).map((item) => item.name)
                const problem = settlementNameProblem(editSettlementName, others)
                if (problem || editSettlementNote.length > 240) {
                  setStatus(problem || 'Settlement description is too long.')
                  return
                }
                const settlements = world.settlements.map((item) => item.id === editSettlementId ? { ...item, name: editSettlementName.trim(), kind: editSettlementKind, description: editSettlementNote.trim() } : item)
                const active = editSettlementId === world.activeSettlementId
                const renamed = { ...world, settlements, name: active ? editSettlementName.trim() : world.name, townName: active ? editSettlementName.trim() : world.townName }
                persist(editAirstrip && !renamed.airports.some((airport) => airport.settlementId === editSettlementId) ? addAirportToSettlement(renamed, editSettlementId) : renamed)
                if (active) setTownDraft(editSettlementName.trim())
                setEditSettlementId('')
                setStatus(`Updated fictional settlement ${editSettlementName.trim()}.`)
              }}>Save Settlement</button>
            </div>
          )}
        </section>
      )}

      {view === 'village' && (
        <section className="panel stack" id="seasons-panel">
          <h2 style={{ margin: 0 }}>Seasons & Traditions</h2>
          <div className="banner warn"><strong>{SEASONS_BANNER}</strong></div>
          <p>Season: {world.seasonId}. Calendar day {world.seasonDay}. Community spirit: {world.communitySpirit}. Season note: {biomeWeather(world.settlements.find((item) => item.id === world.activeSettlementId), world.seasonId)}. Simulated weather: {placeWeather(world as WorldSave & WeatherWorld, world.activeSettlementId)?.kind ?? 'Sunny & Clear'}.</p>
          <div className="row">
            {SEASON_IDS.map((season) => (
              <button key={`season-${season}`} className={`chip ${world.seasonId === season ? 'active' : ''}`} onClick={() => persist(setSeason(world, season))}>{season}</button>
            ))}
          </div>
          <div className="row">
            <label className="row"><input type="checkbox" checked={world.seasonAutoCycle} onChange={(event) => persist({ ...world, seasonAutoCycle: event.target.checked })} /> Auto-Cycle</label>
            <label className="row"><input type="checkbox" checked={world.seasonCyclePaused} onChange={(event) => persist({ ...world, seasonCyclePaused: event.target.checked })} /> Pause calendar</label>
            <label className="field">Cycle speed<input type="range" min={0.5} max={4} step={0.5} value={world.seasonSpeed} onChange={(event) => persist({ ...world, seasonSpeed: Number(event.target.value) })} /></label>
          </div>
          <p className="muted">Animation Pause and reduced motion keep petals, leaves, snow, fireflies, and string-light twinkle still. Tropical towns shift between Lush Wet/Breezy and Sunny Dry. Desert towns show Spring Superbloom, High-Sun Summer, Mild Autumn, and Crisp Starlight Winter.</p>
          {activeCelebration(world) && <p>Active celebration: {activeCelebration(world)?.name}. Decorations: {activeCelebration(world)?.decoration}.</p>}
          {allTraditions(world).filter((item) => item.season === world.seasonId).map((item) => (
            <article className="card stack" key={item.id}>
              <strong>{item.name}</strong>
              <span>{item.places}</span>
              <p style={{ margin: 0 }}>{item.description}</p>
              <span>Meal: {item.meal} · Decoration: {item.decoration}</span>
              <span className="muted">{item.activity}</span>
              <button className="primary" onClick={() => {
                const result = celebrateTradition(world, item.id)
                if (result.error || !result.world) {
                  setStatus(result.error || 'Could not celebrate that tradition.')
                  return
                }
                persist(result.world)
                const civic = loadCivic(result.world)
                const title = `Host ${item.name}`
                if (!civic.proposals.some((proposal) => proposal.title === title) && civic.proposals.length < 30) {
                  saveCivic({ ...civic, proposals: [{ id: uid('prop'), title, status: 'open', votes: {} }, ...civic.proposals] })
                }
                recordEvent('Village', 'Traditions', result.note || item.name)
                autoSaveNote(item.name, result.note || item.description, 'Village & Jobs', 'world')
                mood('Joyful', `Why: A fictional ${item.name} celebration lifted community spirit.`)
                setStatus(result.note || `Celebrated ${item.name}.`)
              }}>Celebrate Tradition</button>
            </article>
          ))}
        </section>
      )}

      {view === 'village' && <WeatherPanel world={world} persist={persist} setStatus={setStatus} />}

      {(view === 'village' || view === 'globe') && <AtmospherePanel world={world} persist={persist} setStatus={setStatus} />}

      {(view === 'village' || view === 'globe') && <StationPanel world={world} persist={persist} setStatus={setStatus} />}

      {view === 'village' && renderAirPanel()}

      <SpaceportPanel
        world={world}
        persist={persist}
        visitSettlement={visitSettlement}
        setStatus={setStatus}
        openOtherWorlds={() => {
          setView('space')
          setSpaceTab('other')
        }}
      />

      <SchoolPanel world={world} persist={persist} setStatus={setStatus} selectedId={selectedSchool} onSelect={setSelectedSchool} />
      <ChurchPanel world={world} persist={persist} setStatus={setStatus} selectedId={selectedChurch} onSelect={setSelectedChurch} onRing={(churchId) => { bellRingRef.current = { id: churchId, at: performance.now() } }} />

      {showJobs && (
        <>
          <JobsBoard world={world} persist={persist} setStatus={setStatus} />
          <DevelopingPanel world={world} persist={persist} setStatus={setStatus} visitSettlement={visitSettlement} />
        </>
      )}

      {view === 'village' && (
        <section className="panel stack" id="landscape-panel">
          <h2 style={{ margin: 0 }}>Nature & Landscaping</h2>
          <p className="muted">{NATURE_BANNER}</p>
          <p>Green canopy score: {canopyScore(world, world.activeSettlementId)}. Season: {world.seasonId} · {world.natureSeason}. Season note: {biomeWeather(world.settlements.find((item) => item.id === world.activeSettlementId), world.seasonId)}. Simulated weather: {placeWeather(world as WorldSave & WeatherWorld, world.activeSettlementId)?.kind ?? 'Sunny & Clear'}.</p>
          <div className="row">
            {LANDSCAPE_BRUSHES.map((brush) => (
              <button key={brush} className={`chip ${landscapeBrush === brush ? 'active' : ''}`} onClick={() => { setLandscapeBrush(brush); setMode('build') }}>{brush}</button>
            ))}
            {DESERT_BRUSHES.map((brush) => (
              <button key={brush} className={`chip ${landscapeBrush === brush ? 'active' : ''}`} onClick={() => { setLandscapeBrush(brush); setMode('build') }}>{brush}</button>
            ))}
          </div>
          <div className="row">
            {SEASON_IDS.map((season) => (
              <button key={season} className={`chip ${world.seasonId === season ? 'active' : ''}`} onClick={() => persist(setSeason(world, season))}>{season}</button>
            ))}
          </div>
          <div className="row">
            <button className="ghost" onClick={() => { const result = mowLawns(world); persist(result.world); setStatus(result.note) }}>Mow / Tend Lawn</button>
            <button className="ghost" onClick={() => { const result = plantFlowerBed(world); if (result.error || !result.world) { setStatus(result.error || 'Could not plant that flower bed.'); return } persist(result.world); mood('Joyful', 'Why: A fictional flower bed was planted.'); setStatus(result.note || 'Planted a flower bed.') }}>Plant Flower Bed</button>
            <button className="ghost" onClick={() => { const result = communityBloomDay(world); persist(result.world); mood('Joyful', 'Why: Community Bloom Day brightened the fictional gardens.'); setStatus(result.note) }}>Community Bloom Day</button>
            <button className="ghost" onClick={() => { const result = harvestOrchardTrees(world); if (result.error || !result.world) { setStatus(result.error || 'Could not harvest those fruit trees.'); return } persist(result.world); setStatus(result.note || 'Harvested fictional fruit trees.') }}>Harvest Orchard Trees</button>
          </div>
          <p className="muted">Landscape Tool: choose Grass, Meadow, Wildflowers, Flower Bed, Oak/Maple, Pine, Fruit Tree, Palm, Willow, Sand, Dune, Red-Rock Mesa, Dry Wash, Cactus, Agave/Sage, Oasis Pool, Desert Bloom, or Erase, then tap the map. Animation Pause and reduced motion keep the breeze, butterflies, bees, and blowing sand still.</p>
          <p className="muted">{DESERT_BANNER}</p>
          <p>Simulated desert sun hours: {desertSunHours(world.settlements.find((item) => item.id === world.activeSettlementId)).toFixed(1)}. Desert biomes get a higher sample solar boost than valley towns.</p>
          {isDesertSettlement(world.settlements.find((item) => item.id === world.activeSettlementId)) && <p>Shade comfort: fictional parks and schools in this desert settlement have sample shade canopies. Drink water, rest in shade, and keep outdoor play short in the simulated heat.</p>}
          {(world.settlements.find((item) => item.id === world.activeSettlementId)?.country === 'Sunder Steppe' || world.settlements.find((item) => item.id === world.activeSettlementId)?.biome === 'Desert Oasis') && <p>Clean-water priority: fictional Sunder Steppe and oasis towns keep wells and oasis pools first.</p>}
          <div className="row">
            <button className="ghost" onClick={() => { const result = prioritizeOasisWater(world); if (result.error || !result.world) { setStatus(result.error || 'Could not raise that oasis water priority.'); return } persist(result.world); setStatus(result.note || 'Raised oasis clean-water priority.') }}>Prioritize Oasis Clean Water</button>
            <button className="ghost" onClick={() => { const note = desertSightingNote(world); recordEvent('Village', 'Wildlife', note); autoSaveNote('Desert wildlife sighting', note, 'Village & Jobs', 'world'); setStatus(note) }}>Log Desert Sighting</button>
            <button className="ghost" onClick={() => { window.location.hash = '#/world?section=space' }}>Open Night Sky / Space View</button>
            <button className="ghost" onClick={() => { window.location.hash = '#/cosmic-origins' }}>Open Cosmic Origins</button>
            <button className="ghost" onClick={() => { window.location.hash = '#/solar-power' }}>Open Solar Power</button>
          </div>
        </section>
      )}

      {view === 'village' && (
        <section className="panel stack">
          <div className="row">
            {TILES.filter((tile) => tile !== 'empty').map((tile) => (
              <button key={tile} className={`chip ${tool === tile && !landscapeBrush ? 'active' : ''}`} onClick={() => { setLandscapeBrush(''); setTool(tile); setMode('build') }}>{TILE_LABEL[tile]}</button>
            ))}
          </div>
          <div className="row">
            <button className="primary" onClick={() => { persist(createStarterVillage()); setTownDraft('Brightvane'); setStatus('Brightvane is the default town preset.') }}>Brightvane</button>
            <button className="ghost" onClick={() => persist(ensureSchools(ensureCareers(ensureFounder(ensureInternationalAir(ensureAirTravel(ensureDevelopingCountries(ensureGlobalSettlements(ensureSettlements(ensureLandscape(ensureCivicLife(ensureNeighborhoods({ ...createStarterVillage(), name: 'Eco-Campus', townName: 'Eco-Campus', tiles: ecoCampusTiles(), greeting: 'Eco-Campus preset. Local simulation only.', houses: [], neighborhoodsReady: false, civicLifeReady: false, landscapeReady: false, settlementsReady: false, airReady: false, globalReady: false, developingReady: false, jobsReady: false, careerOpenings: [], schoolsReady: false, schools: [], churchesReady: false, churches: [], churchDrives: [], churchFocus: '', natureReady: false, natureSeason: 'Summer Lush', naturePlots: [], desertReady: false, desertPlots: [], showDesertWildlife: true, airports: [], fleet: [], flights: [], trips: [], activeSettlementId: HOME_SETTLEMENT_ID, progress: { ...createStarterVillage().progress, xp: 100 } }))))))))))))}>Eco-Campus</button>
            <button className="ghost" onClick={() => persist(ensureSchools(ensureCareers(ensureFounder(ensureInternationalAir(ensureAirTravel(ensureDevelopingCountries(ensureGlobalSettlements(ensureSettlements(ensureLandscape(ensureCivicLife(ensureNeighborhoods({ ...createStarterVillage(), name: 'Classic Village', townName: 'Classic Village', tiles: classicVillageTiles(), greeting: 'Classic Village preset. Local simulation only.', houses: [], neighborhoodsReady: false, civicLifeReady: false, landscapeReady: false, settlementsReady: false, airReady: false, globalReady: false, developingReady: false, jobsReady: false, careerOpenings: [], schoolsReady: false, schools: [], churchesReady: false, churches: [], churchDrives: [], churchFocus: '', natureReady: false, natureSeason: 'Summer Lush', naturePlots: [], desertReady: false, desertPlots: [], showDesertWildlife: true, airports: [], fleet: [], flights: [], trips: [], activeSettlementId: HOME_SETTLEMENT_ID, progress: { ...createStarterVillage().progress, xp: 0 } }))))))))))))}>Classic Village</button>
          </div>
          <label className="row"><input type="checkbox" checked={showResidents} onChange={(event) => setShowResidents(event.target.checked)} /> Show Residents</label>
          <label className="row"><input type="checkbox" checked={showLife} onChange={(event) => setShowLife(event.target.checked)} /> Show Wildlife & Pets</label>
          <label className="row"><input type="checkbox" checked={showNeighborhoods} onChange={(event) => {
            const next = event.target.checked
            setShowNeighborhoods(next)
            persist({ ...world, showNeighborhoods: next })
          }} /> Show Neighborhood Borders / Labels</label>
          <label className="row"><input type="checkbox" checked={showCitizens} onChange={(event) => {
            const next = event.target.checked
            setShowCitizens(next)
            persist({ ...world, showCitizens: next })
          }} /> Show Citizens</label>
          <label className="row"><input type="checkbox" checked={showSafety} onChange={(event) => {
            const next = event.target.checked
            setShowSafety(next)
            persist({ ...world, showSafety: next })
          }} /> Show Village Safety</label>
          <label className="row"><input type="checkbox" checked={showTraffic} onChange={(event) => {
            const next = event.target.checked
            setShowTraffic(next)
            persist({ ...world, showTraffic: next })
          }} /> Traffic Flow</label>
          <label className="row"><input type="checkbox" checked={showRoadNames} onChange={(event) => {
            const next = event.target.checked
            setShowRoadNames(next)
            persist({ ...world, showRoadNames: next })
          }} /> Road Names Layer</label>
          <label className="row"><input type="checkbox" checked={pauseTraffic} onChange={(event) => {
            const next = event.target.checked
            setPauseTraffic(next)
            persist({ ...world, pauseTraffic: next })
          }} /> Pause Traffic</label>
          <label className="row"><input type="checkbox" checked={showPetWalk} onChange={(event) => {
            const next = event.target.checked
            setShowPetWalk(next)
            persist({ ...world, showPetWalk: next })
          }} /> Strolling Dogs & Owners</label>
          <label className="row"><input type="checkbox" checked={showContours} onChange={(event) => {
            const next = event.target.checked
            setShowContours(next)
            persist({ ...world, showContours: next })
          }} /> Contour / Elevation Tint</label>
          <label className="row"><input type="checkbox" checked={showTrailMarkers} onChange={(event) => {
            const next = event.target.checked
            setShowTrailMarkers(next)
            persist({ ...world, showTrailMarkers: next })
          }} /> Trail Markers</label>
          <label className="row"><input type="checkbox" checked={showWildlifeSightings} onChange={(event) => {
            const next = event.target.checked
            setShowWildlifeSightings(next)
            persist({ ...world, showWildlifeSightings: next })
          }} /> Wildlife Sightings</label>
          <p className="muted">Road / Highway Build Tool: choose Neighborhood Lane, Town Street, Main Street Avenue, Route BV-1 Highway, or Highway Ramp, then tap the map. New road tiles auto-connect nearby gaps, mark intersections with crosswalks, and can span pond or creek cells as a fictional bridge.</p>
          {!hasSafetyStation(world.tiles) && <button className="ghost" onClick={() => {
            const tiles = placeSafetyStation(world.tiles)
            const next = { ...world, tiles, safetyStationReady: true }
            if (next.autoJobs) next.jobs = chooseJobs(next, '')
            persist(next)
            setStatus(hasSafetyStation(tiles) ? 'Placed the fictional Village Safety Station.' : 'No empty tile is free for the station. Clear one tile, then place it.')
          }}>Place Village Safety Station</button>}
          <form className="row" onSubmit={(event) => {
            event.preventDefault()
            if (!chat.trim() || findPii(chat).length) {
              setStatus('Keep village chat free of personal data.')
              return
            }
            const reply = localReply('general', chat)
            setBubble(reply.slice(0, 220))
            setChat('')
          }}>
            <input value={chat} onChange={(event) => setChat(event.target.value)} placeholder="Talk to GantryVane in the village" />
            <button className="primary" type="submit">Send</button>
          </form>
        </section>
      )}

      {view === 'globe' && (
        <section className="panel stack">
          <div className="row">
            {(['clouds', 'dayNight', 'lights', 'borders', 'labels', 'auto'] as const).map((key) => (
              <button key={key} className={`chip ${toggles[key] ? 'active' : ''}`} onClick={() => setToggles((current) => ({ ...current, [key]: !current[key] }))}>{key}</button>
            ))}
            <button className={`chip ${showWonders ? 'active' : ''}`} onClick={() => setShowWonders((value) => !value)}>Show 8 Wonders</button>
            <button className={`chip ${showFossils ? 'active' : ''}`} onClick={() => setShowFossils((value) => !value)}>Show Fossil Sites</button>
            <button className={`chip ${showHistory ? 'active' : ''}`} onClick={() => setShowHistory((value) => !value)}>Show History & Treaties</button>
            <button className={`chip ${showTrack ? 'active' : ''}`} onClick={() => setShowTrack((value) => !value)}>Show GPS Track</button>
            <button className={`chip ${world.showJobsHeatmap ? 'active' : ''}`} onClick={() => persist({ ...world, showJobsHeatmap: !world.showJobsHeatmap })}>Jobs Heatmap / Open Roles</button>
            <button className={`chip ${world.showAllianceArcs !== false ? 'active' : ''}`} onClick={() => persist({ ...world, showAllianceArcs: world.showAllianceArcs === false })}>Alliances</button>
            <button className={`chip ${world.showStateBorders !== false ? 'active' : ''}`} onClick={() => persist({ ...world, showStateBorders: world.showStateBorders === false })}>State / Province Borders</button>
            <button className="primary" onClick={() => setView('village')}>Enter {world.townName || world.name}</button>
          </div>
          <div className="row">
            {MAP_LAYERS.map((item) => (
              <button key={`globe-${item}`} className={`chip ${mapLayer === item ? 'active' : ''}`} onClick={() => {
                setMapLayer(item)
                if (item === 'Neighborhood' || item === 'Town / City') setView(item === 'Neighborhood' ? 'village' : 'region')
                setStatus(`Map layer: ${item}.`)
              }}>{item}</button>
            ))}
          </div>
          <div className="row">
            <select value={continent} onChange={(event) => setContinent(event.target.value as 'All' | Continent)}>
              <option value="All">All continents</option>
              {CONTINENTS.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <select value={income} onChange={(event) => setIncome(event.target.value as 'All' | IncomeGroup)}>
              <option value="All">All income groups</option>
              {INCOME_GROUPS.map((item) => <option key={item} value={item}>{item}</option>)}
              <option value="Not classified">Not classified</option>
            </select>
            <input value={countryQuery} onChange={(event) => setCountryQuery(event.target.value)} placeholder="Search countries" />
          </div>
          <p className="muted">{INCOME_NOTE}. Real countries stay Neutral. GantryVane does not claim military treaties or speak as any government.</p>
          <div className="row">
            {(world.fictionalCountries ?? []).map((country) => <button key={country.id} className={`chip ${selectedFictional === country.id ? 'active' : ''}`} onClick={() => setSelectedFictional(country.id)}>{FICTIONAL_COUNTRY_BADGE} · {country.name}</button>)}
          </div>
          {selectedFictional && <DevelopingPanel world={world} persist={persist} setStatus={setStatus} countryId={selectedFictional} visitSettlement={visitSettlement} />}
          {selectedAlliance && (world.civicAlliances ?? []).find((item) => item.id === selectedAlliance) && (
            <article className="card stack" id="alliance-globe-card">
              <strong>{(world.civicAlliances ?? []).find((item) => item.id === selectedAlliance)?.name}</strong>
              <span className="alliance-banner">{ALLIANCE_BANNER}</span>
              <p>{(world.civicAlliances ?? []).find((item) => item.id === selectedAlliance)?.charter}</p>
              <p>Members: {(world.civicAlliances ?? []).find((item) => item.id === selectedAlliance)?.memberIds.length}. Shared virtual budget: {(world.civicAlliances ?? []).find((item) => item.id === selectedAlliance)?.budget}.</p>
              <p className="muted">{((world.civicAlliances ?? []).find((item) => item.id === selectedAlliance)?.focuses ?? []).join(' · ')}</p>
              <button className="ghost" onClick={() => { window.location.hash = '#/village-gov?section=alliances' }}>Open Alliances</button>
            </article>
          )}
          {selectedFictional && <JobsBoard world={world} persist={persist} setStatus={setStatus} country={world.fictionalCountries?.find((item) => item.id === selectedFictional)?.name} compact />}
          <div className="row">
            {countries.map((item) => <button key={item.name} className="chip" onClick={() => visitCountry(item.name)}>{item.name}</button>)}
          </div>
          {(selected || selectedAtlas) && (
            <article className="card stack">
              <strong>{selected?.name ?? selectedAtlas}</strong>
              {selected && <span>{INCOME_NOTE}: {selected.income}</span>}
              {selected && <p style={{ margin: 0 }}>Strengths: {selected.strengths}</p>}
              {selected && <p style={{ margin: 0 }}>Everyday challenges: {selected.challenges}</p>}
              <p className="muted">{GLOBAL_PIN_LABEL} pins in this country are fictional. Real borders, wonders, and fossil sites stay separate.</p>
              <p>Globe population in this country: {globePopulation(world).byCountry.find((item) => item.country === (selected?.name ?? selectedAtlas))?.count ?? settlementsInCountry(world, selected?.name ?? selectedAtlas).reduce((sum, item) => sum + item.residents.length, 0)} fictional citizens.</p>
              {councilForCountry(world, selected?.name ?? selectedAtlas) && <p>Fictional Simulated Governance: {councilForCountry(world, selected?.name ?? selectedAtlas)?.name} · {councilForCountry(world, selected?.name ?? selectedAtlas)?.style}. Chair: {councilForCountry(world, selected?.name ?? selectedAtlas)?.members.find((item) => item.seat === 'Chair')?.citizenName ?? 'Open seat'}.</p>}
              <AllianceSummary world={world} placeId={councilForCountry(world, selected?.name ?? selectedAtlas)?.id} placeName={selected?.name ?? selectedAtlas} />
              {alliancesForPlace(world, selected?.name ?? selectedAtlas).map((item) => <p className="muted" key={`place-ally-${item.id}`}>{item.name} · {item.memberIds.length} members</p>)}
              {settlementsInCountry(world, selected?.name ?? selectedAtlas).map((item) => (
                <div className="row" key={`country-${item.id}`}>
                  <button className="chip" onClick={() => visitSettlement(item.id)}>{GLOBAL_PIN_LABEL} · {item.name}</button>
                  <span className="muted">{item.kind} · {item.architecture}</span>
                </div>
              ))}
              <div className="row">
                <button className="primary" onClick={() => {
                  setNewTownCountry(selected?.name ?? selectedAtlas)
                  setView('region')
                  setStatus(`Choose a fictional name, then Create Town / City in ${selected?.name ?? selectedAtlas}.`)
                }}>+ Add Town / City Here</button>
                <button className="ghost" onClick={() => {
                  const local = settlementsInCountry(world, selected?.name ?? selectedAtlas)
                  const target = local.find((item) => item.id === world.activeSettlementId) ?? local[0]
                  if (!target) {
                    setStatus('Add a fictional town or city here before adding a home.')
                    return
                  }
                  const added = addHomeInSettlement(world, target.id, newTownStyle)
                  if (added.error || !added.world) {
                    setStatus(added.error || 'Could not add that fictional home.')
                    return
                  }
                  persist(added.world)
                  const note = `Added a fictional ${newTownStyle} in ${target.name}.`
                  recordEvent('Village', 'Housing', note)
                  autoSaveNote('Home added', note, 'Village & Jobs', 'world')
                  setStatus(note)
                }}>+ Add Home</button>
              </div>
              {selected && (
                <div className="row">
                  {BLUEPRINTS.map((item) => <button key={item} className="ghost" onClick={() => cooperate(selected.name, item)}>{item}</button>)}
                  <button className="ghost" onClick={() => cooperate(selected.name, 'Share Food/Water Blueprint')}>Share Food/Water Blueprint</button>
                </div>
              )}
              <JobsBoard world={world} persist={persist} setStatus={setStatus} country={selected?.name ?? selectedAtlas} compact />
            </article>
          )}
          <h3 style={{ margin: 0 }}>8 Wonders of the World</h3>
          <p className="muted">New 7 Wonders plus the honorary 8th, the Great Pyramid of Giza, the sole surviving Ancient Wonder.</p>
          <button className="primary" onClick={() => {
            tourRef.current = WONDERS.slice(1).map((item) => item.id)
            startWonder(WONDERS[0].id)
            recordEvent('Globe', 'Wonders', 'Started the Tour All 8 Wonders expedition.')
          }}>Tour All 8 Wonders</button>
          <div className="row">
            {WONDERS.map((item) => <button key={item.id} className="chip" onClick={() => startWonder(item.id)}>{item.name}</button>)}
          </div>
          <h3 style={{ margin: 0 }}>Fossil sites</h3>
          <div className="row">
            {FOSSIL_SITES.map((item) => <button key={item.id} className="chip" onClick={() => startTravel('fossil', item.id, item.lat, item.lon)}>{item.name}</button>)}
          </div>
          {showHistory && HISTORY_CARDS.map((card) => (
            <article className="card stack" key={card.id}>
              <strong>{card.title}</strong>
              <span className="muted">{card.era} · {card.region}</span>
              <p style={{ margin: 0 }}>{card.lesson}</p>
            </article>
          ))}
        </section>
      )}

      {view === 'space' && (
        <section className="panel stack">
          <div className="row">
            <button className={`tab ${spaceTab === 'solar' ? 'active' : ''}`} onClick={() => setSpaceTab('solar')}>Solar System</button>
            <button className={`tab ${spaceTab === 'other' ? 'active' : ''}`} onClick={() => setSpaceTab('other')}>Other Worlds</button>
            <button className={`tab ${spaceTab === 'galaxies' ? 'active' : ''}`} onClick={() => setSpaceTab('galaxies')}>Galaxy Atlas</button>
            <button className={`tab ${spaceTab === 'ship' ? 'active' : ''}`} onClick={() => setSpaceTab('ship')}>GANTRY Ship & Crew</button>
            <button className={`tab ${spaceTab === 'systems' ? 'active' : ''}`} onClick={() => setSpaceTab('systems')}>Star Systems</button>
          </div>
          {spaceTab === 'solar' && (
            <>
              <SolarSystem3D />
              <h3 style={{ margin: 0 }}>Astrobiology & Life Beyond Earth</h3>
              <div className="banner warn"><strong>{ASTRO_NOTE}</strong></div>
              <div className="row">
                {SPACE_BODIES.map((body) => (
                  <button key={body.id} className="chip" onClick={() => {
                    const card = `${body.name}: ${body.note}`
                    setFieldCard(card)
                    addGps({ name: body.name, domain: 'Space', country: '', continent: '', lat: null, lon: null, body: body.id, note: card, legKm: 0 })
                    const visited = world.progress.visitedBodies.includes(body.id) ? world.progress.visitedBodies : [...world.progress.visitedBodies, body.id]
                    persist({ ...worldRef.current, progress: { ...worldRef.current.progress, visitedBodies: visited } })
                    mood('Curious', `Why: GantryVane studied ${body.name} in the educational solar-system view.`)
                    recordEvent('Space', 'Explorer', `Arrived at ${body.name}.`)
                    if (world.scifi && ['mars', 'jupiter', 'saturn'].includes(body.id)) {
                      const scenario = SCIFI_SCENARIOS[body.id === 'mars' ? 0 : body.id === 'jupiter' ? 1 : 2]
                      persist({ ...worldRef.current, scenarios: [{ id: scenario.id, at: Date.now(), title: scenario.title }, ...worldRef.current.scenarios].slice(0, 20) })
                      setFieldCard(`${scenario.title}. ${scenario.body}`)
                    }
                    if (body.id === 'earth') setStatus(`Earth card: Open Globe View or Enter ${world.townName || world.name}.`)
                  }}>{body.name}</button>
                ))}
              </div>
              <div className="card stack">
                <h3 style={{margin:0}}>Planetary moons · exploration catalogue</h3>
                <p className="muted">Real, confirmed Solar System moons. Distances are approximate orbital distances from the parent planet's centre. Objectives are fictional GANTRY gameplay tasks, not current mission plans.</p>
                <div className="row">
                  {PLANET_DESTINATIONS.map((destination)=><button key={destination.id} className={selectedPlanetDestination===destination.id?'chip active':'chip'} onClick={()=>setSelectedPlanetDestination(destination.id)}>{destination.name}</button>)}
                </div>
                {(() => {
                  const destination=PLANET_DESTINATIONS.find((item)=>item.id===selectedPlanetDestination)??PLANET_DESTINATIONS[0]
                  return <article className="card stack" style={{border:'1px solid #328bc4'}}>
                    <div className="row" style={{justifyContent:'space-between',alignItems:'center'}}><strong>{destination.name}</strong><span className="chip active">{destination.status} world</span></div>
                    <span className="muted">{destination.kind} · Orbits {destination.parent} · {destination.distance}</span>
                    <p style={{margin:0}}>{destination.environment}</p>
                    <div><strong>Science context</strong><p style={{margin:'.25rem 0 0'}}>{destination.science}</p></div>
                    <div><strong>Simulated mission objective</strong><p style={{margin:'.25rem 0 0'}}>{destination.objective}</p></div>
                    <div className="stack">
                      <strong>Research field environment · illustrative 3D simulation</strong>
                      <p className="muted">An interactive training environment for testing remote survey workflows. Terrain is procedurally generated and is not a real terrain map, validated landing-site recommendation, or agency data product. Drag to inspect and scroll to zoom.</p>
                      <div className="row">
                        {['Landing Zone Alpha','Ridge Survey','Crater Traverse'].map((site)=><button key={site} className={planetSurveySite===site?'chip active':'chip'} onClick={()=>setPlanetSurveySite(site)}>{site}</button>)}
                      </div>
                      <PlanetSurface3D destinationId={destination.id} site={planetSurveySite}/>
                      <div className="row" style={{justifyContent:'space-between',alignItems:'center'}}>
                        <span className="muted">Training scans recorded: {planetScanCount}</span>
                        <button className="tab" onClick={()=>{setPlanetScanCount((count)=>count+1);const detail=`Training scan at ${destination.name} · ${planetSurveySite}. No real instrument data was collected.`;const scanRecord={id:uid('science'),destination:destination.name,site:planetSurveySite,kind:'scan' as const,detail,at:new Date().toISOString()};setScienceRecords((current)=>[scanRecord,...current].slice(0,100));void persistSharedResearchRecord('field_record',`Scan · ${destination.name}`,scanRecord as unknown as Record<string,unknown>);setFieldCard(detail);setStatus(`Training scan record saved: ${destination.name} · ${planetSurveySite}.`);recordEvent('Research','Field Scan',detail)}}>Run training scan</button>
                        <button className="tab" onClick={()=>collectResearchSample(destination)}>Catalogue sample</button>
                      </div>
                      <div className="card stack">
                        <strong>Research instrument workbench</strong>
                        <p className="muted">Select an instrument interface and run a synthetic test to exercise data capture, storage, and review. These values are generated locally for software testing; they are not measured, calibrated, or scientifically valid.</p>
                        <div className="row">
                          {['Imaging spectrometer','Ground-penetrating radar','Environmental package'].map((instrument)=><button key={instrument} className={researchInstrument===instrument?'chip active':'chip'} onClick={()=>setResearchInstrument(instrument)}>{instrument}</button>)}
                        </div>
                        <button className="tab" onClick={()=>runInstrumentTraining(destination)}>Run instrument interface test</button>
                        <strong>Latest synthetic readings</strong>
                        {instrumentReadings.filter((item)=>item.destination===destination.name).slice(0,1).map((reading)=><div key={reading.id} className="stack"><span>{reading.instrument} · {reading.site}</span>{reading.channels.map((channel)=><div key={channel.label} className="row" style={{justifyContent:'space-between'}}><span>{channel.label}</span><strong>{channel.value} {channel.unit}</strong></div>)}<span className="muted">{new Date(reading.at).toLocaleString()}</span>{reading.metadata&&<div className="card stack"><strong>Reproducibility metadata</strong><span className="muted">Software: {reading.metadata.softwareVersion}</span><span className="muted">Calibration: {reading.metadata.calibrationStatus}</span><span className="muted">Configuration: {reading.metadata.instrumentConfiguration.profileRevision} · seed {reading.metadata.instrumentConfiguration.deterministicSeed}</span><span className="muted">Conditions: {reading.metadata.testConditions.environment} · {reading.metadata.testConditions.destination} · {reading.metadata.testConditions.surveySite}</span><span className="muted">{reading.metadata.dataProvenance}</span></div>}</div>)}
                        {!instrumentReadings.some((item)=>item.destination===destination.name)&&<span className="muted">No instrument interface tests recorded for this destination.</span>}
                      </div>
                      <div className="card stack">
                        <strong>Authenticated research workspace</strong>
                        <span className="muted">{researchSyncStatus}</span>
                        <span className="muted">Shared records available to this account: {sharedResearchRecords.length}. Each account can access only its own records through the authenticated API.</span>
                        <strong>Version review and recovery</strong>
                        <p className="muted">Inspect saved snapshots and restore an earlier version. Restoring creates a new version; it does not erase the history.</p>
                        {sharedResearchRecords.slice(0,12).map((record)=><div className="row" key={record.id} style={{justifyContent:'space-between',alignItems:'center',gap:8}}>
                          <span>{record.title} · {record.type} · v{record.version??1}</span>
                          <button className="chip" onClick={()=>void loadResearchVersions(record.id)}>Review versions</button>
                        </div>)}
                        {reviewRecordId&&<div className="card stack">
                          <strong>Version history</strong>
                          <span className="muted">{reviewStatus}</span>
                          {reviewVersions.map((version)=><div className="row" key={version.id} style={{justifyContent:'space-between',alignItems:'center',gap:8}}>
                            <span>v{version.version} · {version.title}<small className="muted"> {version.changeNote} · {new Date(version.createdAt).toLocaleString()}</small></span>
                            <button className="chip" onClick={()=>void restoreResearchVersion(version.id)}>Restore</button>
                          </div>)}
                          {!reviewVersions.length&&<span className="muted">No version snapshots found for this record.</span>}
                        </div>}
                        {!reviewRecordId&&reviewStatus&&<span className="muted">{reviewStatus}</span>}
                        <strong>Experiment notebook</strong>
                        <p className="muted">Write a testable hypothesis and record context before saving an experiment linked to recent instrument interface runs.</p>
                        <label>Research hypothesis<textarea value={researchHypothesis} onChange={(event)=>setResearchHypothesis(event.target.value)} placeholder="What relationship or signal are you testing?" rows={2}/></label>
                        <label>Method and notes<textarea value={experimentNotes} onChange={(event)=>setExperimentNotes(event.target.value)} placeholder="Record setup, assumptions, variables, and limitations." rows={3}/></label>
                        <button className="tab" onClick={()=>saveResearchExperiment(destination)}>Save experiment record</button>
                        <strong>Saved experiments · {experimentRuns.filter((item)=>item.destination===destination.name).length}</strong>
                        {experimentRuns.filter((item)=>item.destination===destination.name).slice(0,5).map((item)=><div className="card stack" key={item.id}><strong>{item.title}</strong><span>{item.hypothesis||'No hypothesis entered.'}</span>{item.notes&&<span className="muted">{item.notes}</span>}<span className="muted">{item.readingIds.length} linked synthetic runs · {new Date(item.at).toLocaleString()}</span>{item.metadata&&<div className="muted"><span>Method: {item.metadata.method}</span><span>Environment: {item.metadata.environment}</span><span>Software: {item.metadata.softwareVersion}</span><span>Provenance: {item.metadata.dataProvenance}</span><span>Instrument snapshots: {item.metadata.instrumentSnapshots.length} captured</span></div>}</div>)}
                        {!experimentRuns.some((item)=>item.destination===destination.name)&&<span className="muted">No experiment records saved for this destination.</span>}
                        <span className="muted">Notebook entries are local browser records and are not independently validated research results.</span>
                      </div>
                      <div className="card stack">
                        <strong>Research record · {scienceRecords.filter((item)=>item.destination===destination.name).length} entries for {destination.name}</strong>
                        {scienceRecords.filter((item)=>item.destination===destination.name).slice(0,4).map((item)=><div key={item.id} className="row" style={{justifyContent:'space-between'}}><span>{item.kind==='sample'?'Sample':'Scan'} · {item.detail}</span><span className="muted">{new Date(item.at).toLocaleString()}</span></div>)}
                        {!scienceRecords.some((item)=>item.destination===destination.name)&&<span className="muted">No local training records yet.</span>}
                        <span className="muted">Records are stored in this browser only; they are not verified scientific observations.</span>
                      </div>
                    </div>
                    <button className="primary" onClick={()=>{const mission=`Research survey: ${destination.name}`;setPathfinderMission(mission);setPathfinderElapsed(0);setPathfinderMissionPhase('briefed');logPathfinderMission(mission,'Briefed');setSpaceTab('ship');setGantryGuideOpen(true);setGantryGuideReply(`Research briefing prepared for ${destination.name}, orbiting ${destination.parent}. Scientific context: ${destination.science} Research objective: ${destination.objective} This is a simulated training workflow; no real spacecraft or instruments are involved.`);setStatus(`Research briefing prepared: ${mission}.`);recordEvent('Research','Mission Briefing',`Prepared a simulated research workflow for ${destination.name}.`)}}>Prepare research workflow</button>
                  </article>
                })()}
              </div>
              <label className="row"><input type="checkbox" checked={world.scifi} onChange={(event) => persist({ ...world, scifi: event.target.checked })} /> Sci-Fi Possibilities (fictional)</label>
              {world.scifi && (
                <div className="card stack">
                  <strong>Peaceful Exploration Protocol</strong>
                  {PEACE_PROTOCOL.map((item) => <span key={item}>{item}</span>)}
                  {world.scenarios.map((item) => <span key={`${item.id}-${item.at}`}>{item.title}</span>)}
                </div>
              )}
              <h3 style={{ margin: 0 }}>Drake Equation Explorer</h3>
              <p className="muted">{DRAKE_NOTE}</p>
              {(Object.keys(DRAKE_BOUNDS) as (keyof DrakeInputs)[]).map((key) => (
                <label className="field" key={key}>{DRAKE_BOUNDS[key].label}: {drake[key]}
                  <input type="range" min={DRAKE_BOUNDS[key].min} max={DRAKE_BOUNDS[key].max} step={DRAKE_BOUNDS[key].step} value={drake[key]} onChange={(event) => setDrake(clampDrake({ ...drake, [key]: Number(event.target.value) }))} />
                </label>
              ))}
              <p>Estimated N: {drakeN(drake).toLocaleString(undefined, { maximumFractionDigits: 2 })}</p>
              {SCIENCE_CARDS.map((card) => (
                <article className="card stack" key={card.title}>
                  <strong>{card.title}</strong>
                  <span className="muted">{card.stance}</span>
                  <p style={{ margin: 0 }}>{card.body}</p>
                </article>
              ))}
              <AstroStudyPanel
                studied={world.astroStudied}
                onStudied={(astroStudied) => persist({ ...worldRef.current, astroStudied })}
              />
              <button className="ghost" onClick={() => openKnowledge('space')}>Open Knowledge Hub</button>
              <h3 style={{ margin: 0 }}>Probe / Beacon waypoints</h3>
              <p className="muted">Space XP {world.progress.xp} · Visited bodies {world.progress.visitedBodies.length}. These waypoints stay in the shared world save.</p>
              <div className="row">
                <input value={probeName} onChange={(event) => setProbeName(event.target.value)} placeholder="Probe or beacon name" />
                <button className="ghost" onClick={() => {
                  const name = probeName.trim()
                  if (!name || name.length > 40) {
                    setStatus('Enter a short probe or beacon name.')
                    return
                  }
                  persist({ ...worldRef.current, probes: [...worldRef.current.probes, { id: uid('probe'), name, zone: 'Space', note: 'Generic educational waypoint.' }].slice(0, 12) })
                  addGps({ name, domain: 'Space', country: '', continent: '', lat: null, lon: null, body: 'probe', note: 'Probe or beacon waypoint.', legKm: 0 })
                  recordEvent('Space', 'Probe', `Saved waypoint ${name}.`)
                }}>Save probe waypoint</button>
              </div>
              {world.probes.map((probe) => <div className="card" key={probe.id}>{probe.name} · {probe.zone} · {probe.note}</div>)}
            </>
          )}
          {spaceTab === 'systems' && (
            <section className="stack" aria-label="Nearby star systems atlas">
              <div className="banner"><strong>Nearby Star Systems</strong> · Real astronomical destinations in our local stellar neighborhood.</div>
              <p className="muted">Distances are approximate and measured from the Sun. This educational navigation view is schematic, not a scale map. Voyage durations are simulated gameplay.</p>
              <div className="card stack">
                <h3 style={{ margin:0 }}>Local stellar neighborhood</h3>
                <svg viewBox="0 0 720 330" role="img" aria-label="Schematic map of nearby star systems" style={{ width:'100%', height:'auto', borderRadius:12, background:'radial-gradient(ellipse at center,#102b4a,#030812 75%)' }}>
                  {Array.from({length:90},(_,i)=><circle key={i} cx={(i*97+13)%700+10} cy={(i*53+19)%310+10} r={i%9===0?1.6:.7} fill="#cce6ff" opacity=".65"/>)}
                  <circle cx="350" cy="165" r="8" fill="#ffd36a"/><text x="365" y="169" fill="#fff1c2" fontSize="13">Sol · Sun</text>
                  {[
                    {x:250,y:110,name:'Alpha Centauri'},
                    {x:230,y:220,name:"Barnard's Star"},
                    {x:500,y:80,name:'Sirius'},
                    {x:515,y:230,name:'Tau Ceti'},
                    {x:345,y:55,name:'Proxima Centauri'}
                  ].map((star)=><g key={star.name}><path d={`M350 165 L${star.x} ${star.y}`} stroke="#3c8bc2" strokeDasharray="4 6" opacity=".65"/><circle cx={star.x} cy={star.y} r="5" fill="#8dd8ff" stroke="#e5f7ff" strokeWidth="1.5"/><text x={star.x+9} y={star.y-8} fill="#e7f3ff" fontSize="12">{star.name}</text></g>)}
                </svg>
              </div>
              <div className="grid" style={{ gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))', gap:'.7rem' }}>
                {[
                  {id:'proxima-centauri',name:'Proxima Centauri',distance:'about 4.24 light-years',kind:'Red dwarf · Alpha Centauri system',note:'The nearest known star to the Sun. Proxima has known exoplanets, including Proxima b.'},
                  {id:'alpha-centauri',name:'Alpha Centauri',distance:'about 4.37 light-years',kind:'Triple-star system',note:'A nearby system containing Alpha Centauri A, Alpha Centauri B, and Proxima Centauri.'},
                  {id:'barnards-star',name:"Barnard's Star",distance:'about 5.96 light-years',kind:'Red dwarf',note:'A nearby fast-moving red dwarf star.'},
                  {id:'sirius',name:'Sirius',distance:'about 8.6 light-years',kind:'Binary star system',note:'The brightest star in Earth’s night sky, consisting of Sirius A and white dwarf Sirius B.'},
                  {id:'tau-ceti',name:'Tau Ceti',distance:'about 11.9 light-years',kind:'Sun-like star',note:'A nearby Sun-like star studied in searches for planets and planetary system characteristics.'}
                ].map((star)=>(
                  <article className="card stack" key={star.id}>
                    <strong>{star.name}</strong>
                    <span className="muted">{star.kind} · {star.distance}</span>
                    <p style={{ margin:0 }}>{star.note}</p>
                    <button className="primary" onClick={()=>{
                      const note=`Simulated voyage destination: ${star.name} (${star.distance}). ${star.note}`
                      addGps({name:star.name,domain:'Space',country:'',continent:'',lat:null,lon:null,body:star.id,note,legKm:0})
                      setFieldCard(note)
                      setGantryGuideReply(`Pathfinder navigation locked on ${star.name}. The destination is added to the exploration waypoint log. This is a simulated voyage.`)
                      setGantryGuideOpen(true)
                      setStatus(`Star system selected: ${star.name}. Simulated navigation only.`)
                      recordEvent('Space','Star Systems',`Selected ${star.name} as a simulated voyage destination.`)
                    }}>Set Pathfinder Destination</button>
                  </article>
                ))}
              </div>
              <div className="banner warn">Catalog entries describe real astronomical systems. The plotted positions are illustrative and are not precise 3D coordinates.</div>
            </section>
          )}
          {spaceTab === 'ship' && (
            <section className="stack" aria-label="GANTRY ship and crew">
              <div className="banner"><strong>GANTRY COMMAND VESSEL · GV PATHFINDER</strong> · Dedicated exploration ship and resident crew.</div>
              <div className="card stack" style={{ background:'radial-gradient(ellipse at 70% 30%,#163e61,#071323 68%)', border:'1px solid #328bc4' }}>
                <div className="row" style={{ justifyContent:'space-between', alignItems:'center' }}>
                  <div><h2 style={{ margin:'0 0 .3rem' }}>GV-01 PATHFINDER</h2><span className="muted">Deep-space exploration and research vessel · Fictional GANTRY fleet</span></div>
                  <span className="chip active">Commanded by GANTRY</span>
                </div>
                <PathfinderShip3D />
                <div className="row">
                  <span className="chip">Range: Deep space</span><span className="chip">Crew capacity: 12</span><span className="chip">AI-assisted navigation</span><span className="chip">Science laboratory</span>
                </div>
              </div>
              <div className="card stack">
                <h3 style={{ margin:0 }}>Explore the Pathfinder · Ship Decks</h3>
                <p className="muted">Select a deck to inspect its spaces and request a crew briefing. These are interactive ship-layout prototypes; fully walkable 3D interiors are a later build milestone.</p>
                <div className="row">
                  {[
                    {name:'Bridge',desc:'Flight control, navigation, command stations, and GANTRY’s command interface.',crew:'GANTRY and ARIA'},
                    {name:'Engineering',desc:'Reactor monitoring, propulsion diagnostics, power distribution, and repair bays.',crew:'ATLAS'},
                    {name:'Science Lab',desc:'Astronomy workstations, sample analysis, exoplanet research, and observation data.',crew:'NOVA'},
                    {name:'Medical Bay',desc:'Crew care, emergency triage simulations, and health-monitoring stations.',crew:'SAGE'},
                    {name:'Observation Deck',desc:'Panoramic viewing windows, star charts, and deep-space observation.',crew:'ORBIT'},
                    {name:'Crew Quarters',desc:'Rest areas, shared recreation, personal spaces, and crew readiness.',crew:'All Pathfinder crew'}
                  ].map((deck)=>(
                    <button key={deck.name} className={pathfinderDeck===deck.name?'chip active':'chip'} onClick={()=>setPathfinderDeck(deck.name)}>{deck.name}</button>
                  ))}
                </div>
                {(() => {
                  const decks=[
                    {name:'Bridge',desc:'Flight control, navigation, command stations, and GANTRY’s command interface.',crew:'GANTRY and ARIA',stations:['Navigation console','Mission operations','Communications array']},
                    {name:'Engineering',desc:'Reactor monitoring, propulsion diagnostics, power distribution, and repair bays.',crew:'ATLAS',stations:['Power systems','Propulsion diagnostics','Life-support controls']},
                    {name:'Science Lab',desc:'Astronomy workstations, sample analysis, exoplanet research, and observation data.',crew:'NOVA',stations:['Spectral analysis','Planetary geology','Exoplanet research']},
                    {name:'Medical Bay',desc:'Crew care, emergency triage simulations, and health-monitoring stations.',crew:'SAGE',stations:['Medical scanner','Emergency supplies','Crew wellness station']},
                    {name:'Observation Deck',desc:'Panoramic viewing windows, star charts, and deep-space observation.',crew:'ORBIT',stations:['Telescope console','Deep-space sensor feed','Star map table']},
                    {name:'Crew Quarters',desc:'Rest areas, shared recreation, personal spaces, and crew readiness.',crew:'All Pathfinder crew',stations:['Crew cabins','Recreation lounge','Briefing room']}
                  ]
                  const deck=decks.find(item=>item.name===pathfinderDeck)??decks[0]
                  return <article className="card stack" style={{border:'1px solid #328bc4',background:'linear-gradient(145deg,#0d2741,#07111f)'}}>
                    <div className="row" style={{justifyContent:'space-between',alignItems:'center'}}><strong>{deck.name}</strong><span className="chip">Assigned crew: {deck.crew}</span></div>
                    <p style={{margin:0}}>{deck.desc}</p>
                    <PathfinderInterior3D deck={deck.name} />
                    <p className="muted">Drag the 3D room preview to look around. Station controls below open crew briefings.</p>
                    <div className="grid" style={{gridTemplateColumns:'repeat(auto-fit,minmax(145px,1fr))',gap:'.55rem'}}>
                      {deck.stations.map((station,index)=><button className="tab" key={station} onClick={()=>{setGantryGuideOpen(true);setGantryGuideReply(`Pathfinder ${deck.name}: ${station} selected. ${deck.crew} will provide a simulated briefing. No real spacecraft systems are being controlled.`);setStatus(`Opened ${station} on the Pathfinder.`)}}><span style={{display:'block',fontSize:'1.35rem',color:'#7dd3fc'}}>{['◈','⌁','✧'][index]}</span>{station}</button>)}
                    </div>
                    <button className="primary" onClick={()=>{setGantryGuideOpen(true);setGantryGuideReply(`Welcome to the ${deck.name}. ${deck.crew} are assigned here. I can explain the stations and prepare a simulated ship activity.`)}}>Request {deck.crew} briefing</button>
                  </article>
                })()}
              </div>
              <div className="card stack">
                <h3 style={{ margin:0 }}>Bridge · Command Deck</h3>
                <p className="muted">GANTRY is the ship's resident AI commander and guide. Crew members are in-world AI characters; their duties and conversations are simulated until connected to approved live AI services.</p>
                <div className="row">
                  <button className="primary" onClick={() => { setGantryGuideOpen(true); setGantryGuideReply('Welcome aboard the GV-01 Pathfinder. I am in command. I can brief you on our ship, crew, science systems, and available exploration missions.') }}>Talk to GANTRY · Captain</button>
                  <button className="ghost" onClick={() => { setStatus('Pathfinder systems check completed in the simulation.'); recordEvent('Space','Pathfinder','Ran a simulated ship systems check.') }}>Run Systems Check</button>
                </div>
              </div>
              <div className="stack">
                <h3 style={{ margin:0 }}>Pathfinder Crew</h3>
                <div className="grid" style={{ gridTemplateColumns:'repeat(auto-fit,minmax(210px,1fr))', gap:'.7rem' }}>
                  {[
                    {name:'ARIA',role:'Pilot & Flight Operations',detail:'Navigation, orbital maneuvers, and flight planning.',icon:'✦'},
                    {name:'ATLAS',role:'Chief Engineer',detail:'Power, propulsion, life support, and ship maintenance.',icon:'⚙'},
                    {name:'NOVA',role:'Science Officer',detail:'Astronomy, planetary science, exoplanets, and discoveries.',icon:'✧'},
                    {name:'SAGE',role:'Medical & Crew Wellbeing',detail:'Crew health simulations, emergency protocols, and habitat safety.',icon:'✚'},
                    {name:'ORBIT',role:'Communications & Sensor Officer',detail:'Deep-space signals, mapping, probes, and mission telemetry.',icon:'⌁'},
                  ].map((member) => (
                    <article className="card stack" key={member.name}>
                      <div className="row" style={{ alignItems:'center' }}><span style={{ display:'grid',placeItems:'center',width:42,height:42,borderRadius:'50%',background:'#123b5b',border:'1px solid #55bfff',color:'#bdeaff',fontSize:'1.3rem' }}>{member.icon}</span><div><strong>{member.name}</strong><div className="muted">{member.role}</div></div></div>
                      <p style={{ margin:0 }}>{member.detail}</p>
                      <button className="tab" onClick={() => { setGantryGuideOpen(true); setGantryGuideReply(`${member.name}, ${member.role}: ${member.detail} I am ready for an in-world crew briefing.`); setStatus(`Opened ${member.name}'s simulated crew briefing.`) }}>Request Crew Briefing</button>
                    </article>
                  ))}
                </div>
              </div>
              <div className="card stack">
                <h3 style={{ margin:0 }}>Mission Control</h3>
                <p className="muted">Choose a simulated mission. This records an in-world mission selection; it does not control a real spacecraft.</p>
                <div className="row">
                  {['Survey the Moon','Mars Reconnaissance','Map Nearby Star Systems','Deep-Space Galaxy Survey'].map((mission) => (
                    <button className={pathfinderMission===mission?'chip active':'chip'} key={mission} onClick={() => { setPathfinderMission(mission); setPathfinderElapsed(0); setPathfinderMissionPhase('briefed'); logPathfinderMission(mission,'Briefed'); setGantryGuideOpen(true); setGantryGuideReply(`Mission briefing prepared: ${mission}. ARIA will review navigation, ATLAS will check propulsion, NOVA will prepare science objectives, SAGE will review crew safety, and ORBIT will configure sensors. This is a simulated mission.`); setStatus(`Mission briefed: ${mission}.`); recordEvent('Space','Pathfinder Mission',`Prepared briefing for ${mission}.`) }}>{mission}</button>
                  ))}
                </div>
                <div className="card stack" style={{border:'1px solid #328bc4'}}>
                  <div className="row" style={{justifyContent:'space-between',alignItems:'center'}}>
                    <strong>Mission lifecycle</strong>
                    <span className="chip active">{pathfinderMissionPhase==='idle'?'No mission selected':pathfinderMissionPhase==='briefed'?'Briefed · Ready for launch':pathfinderMissionPhase==='underway'?'Underway · Simulation running':'Completed · Simulation'}</span>
                  </div>
                  <p className="muted">{pathfinderMission ? `Current mission: ${pathfinderMission}. Crew assignments and mission progress are simulated locally; no real spacecraft is controlled.` : 'Select a mission above to create a crew briefing and prepare the Pathfinder.'}</p>
                  <div className="grid" style={{gridTemplateColumns:'repeat(auto-fit,minmax(130px,1fr))',gap:'.6rem'}}>
                    <div className="card"><span className="muted">Mission clock</span><strong style={{fontSize:'1.35rem',fontVariantNumeric:'tabular-nums'}}>{formatMissionClock(pathfinderElapsed)}</strong><span className="muted">Simulation time</span></div>
                    <div className="card"><span className="muted">Navigation</span><strong>{pathfinderMissionPhase==='underway'?'Tracking':'Standby'}</strong><span className="muted">ARIA · simulated</span></div>
                    <div className="card"><span className="muted">Engineering</span><strong>{pathfinderMissionPhase==='underway'?'Nominal':'Standby'}</strong><span className="muted">ATLAS · simulated</span></div>
                    <div className="card"><span className="muted">Science sensors</span><strong>{pathfinderMissionPhase==='underway'?'Scanning':'Standby'}</strong><span className="muted">NOVA / ORBIT · simulated</span></div>
                  </div>
                  <div className="row">
                    <button className="primary" disabled={!pathfinderMission || pathfinderMissionPhase!=='briefed'} onClick={()=>{setPathfinderElapsed(0);setPathfinderMissionPhase('underway');logPathfinderMission(pathfinderMission ?? 'Unknown mission','Underway');setStatus(`Simulated mission underway: ${pathfinderMission}.`);setGantryGuideOpen(true);setGantryGuideReply(`Pathfinder mission underway: ${pathfinderMission}. Crew stations are active in the simulation. I will report mission milestones here.`);recordEvent('Space','Pathfinder Mission',`Started simulated mission: ${pathfinderMission}.`)}}>Begin simulated mission</button>
                    <button className="tab" disabled={!pathfinderMission || pathfinderMissionPhase!=='underway'} onClick={()=>{setPathfinderMissionPhase('completed');logPathfinderMission(pathfinderMission ?? 'Unknown mission','Completed');setStatus(`Simulated mission completed: ${pathfinderMission}.`);setGantryGuideOpen(true);setGantryGuideReply(`Mission complete: ${pathfinderMission}. This is a simulated completion report. Crew systems are standing by for the next assignment.`);recordEvent('Space','Pathfinder Mission',`Completed simulated mission: ${pathfinderMission}.`)}}>Complete mission</button>
                    <button className="ghost" disabled={!pathfinderMission} onClick={()=>{setPathfinderMission(null);setPathfinderElapsed(0);setPathfinderMissionPhase('idle');setStatus('Pathfinder mission cleared.')}}>Clear mission</button>
                  </div>
                </div>
                <div className="stack">
                  <strong>Recent mission log · saved on this device</strong>
                  {pathfinderMissionHistory.length ? pathfinderMissionHistory.slice(0,5).map((entry)=><div className="row" key={entry.id} style={{justifyContent:'space-between',gap:'.5rem'}}><span>{entry.mission}</span><span className="chip">{entry.phase}</span><span className="muted">{new Date(entry.at).toLocaleString()}</span></div>) : <p className="muted">No mission activity recorded yet.</p>}
                  {pathfinderMissionHistory.length>0 && <button className="ghost" onClick={()=>setPathfinderMissionHistory([])}>Clear mission history</button>}
                </div>
              </div>
            </section>
          )}
          {spaceTab === 'galaxies' && (
            <section className="stack" aria-label="Galaxy atlas">
              <div className="banner"><strong>GANTRY Galactic Atlas</strong> · Map nearby galaxies and chart deep-space destinations.</div>
              <p className="muted">Schematic educational sky map, not a live telescope survey. Distances are approximate. Intergalactic travel is simulated gameplay, not a real spacecraft capability.</p>
              <div className="card stack">
                <strong>Nearby galaxies · schematic map</strong>
                <svg viewBox="0 0 720 390" role="img" aria-label="Schematic map of the Milky Way and nearby galaxies" style={{ width: '100%', height: 'auto', background: 'radial-gradient(ellipse at center,#142b49,#050a14 72%)', borderRadius: 14 }}>
                  {Array.from({length:85},(_,i)=><circle key={i} cx={(i*83+29)%700+10} cy={(i*47+13)%370+10} r={i%7===0?1.7:.8} fill="#dbeafe" opacity={i%4===0?.9:.48}/>)}
                  <path d="M105 198 C170 120 260 115 340 192 C270 275 170 278 105 198Z" fill="none" stroke="#60a5fa" strokeWidth="2" opacity=".7"/>
                  {[
                    ['milky-way',220,195,'Milky Way'],['large-magellanic-cloud',130,300,'Large Magellanic Cloud'],['small-magellanic-cloud',70,330,'Small Magellanic Cloud'],['andromeda',505,105,'Andromeda'],['triangulum',565,165,'Triangulum'],['whirlpool',625,280,'Whirlpool'],['sombrero',440,315,'Sombrero']
                  ].map(([id,x,y,label])=><g key={String(id)} onClick={()=>setSelectedGalaxyId(String(id))} style={{cursor:'pointer'}}>
                    <circle cx={Number(x)} cy={Number(y)} r={selectedGalaxyId===id?19:13} fill={selectedGalaxyId===id?'#38bdf866':'#60a5fa33'} stroke={selectedGalaxyId===id?'#fde68a':'#93c5fd'} strokeWidth="2"/>
                    <circle cx={Number(x)} cy={Number(y)} r="3" fill="#fff"/><text x={Number(x)+14} y={Number(y)-12} fill="#eaf4ff" fontSize="12">{String(label)}</text>
                  </g>)}
                </svg>
                <div className="row">
                  {[
                    ['milky-way','Milky Way','Spiral galaxy','Home galaxy','Our Solar System is located in the Milky Way.'],
                    ['large-magellanic-cloud','Large Magellanic Cloud','Satellite irregular galaxy','about 163,000 light-years','A satellite galaxy of the Milky Way.'],
                    ['small-magellanic-cloud','Small Magellanic Cloud','Satellite dwarf galaxy','about 200,000 light-years','A nearby dwarf galaxy interacting with the Milky Way.'],
                    ['andromeda','Andromeda Galaxy (M31)','Spiral galaxy','about 2.5 million light-years','The nearest large spiral galaxy to the Milky Way.'],
                    ['triangulum','Triangulum Galaxy (M33)','Spiral galaxy','about 2.7 million light-years','A member of the Local Group.'],
                    ['whirlpool','Whirlpool Galaxy (M51)','Interacting spiral galaxies','about 31 million light-years','A famous interacting galaxy pair.'],
                    ['sombrero','Sombrero Galaxy (M104)','Unbarred spiral galaxy','about 29 million light-years','A bright galaxy with a prominent dust lane.']
                  ].map(([id,name])=><button key={id} className={selectedGalaxyId===id?'chip active':'chip'} onClick={()=>setSelectedGalaxyId(id)}>{name}</button>)}
                </div>
              </div>
              {(() => {
                const data=[
                  {id:'milky-way',name:'Milky Way',kind:'Spiral galaxy',distance:'Home galaxy',note:'Our Solar System is located in the Milky Way.'},
                  {id:'large-magellanic-cloud',name:'Large Magellanic Cloud',kind:'Satellite irregular galaxy',distance:'about 163,000 light-years',note:'A satellite galaxy of the Milky Way.'},
                  {id:'small-magellanic-cloud',name:'Small Magellanic Cloud',kind:'Satellite dwarf galaxy',distance:'about 200,000 light-years',note:'A nearby dwarf galaxy interacting with the Milky Way.'},
                  {id:'andromeda',name:'Andromeda Galaxy (M31)',kind:'Spiral galaxy',distance:'about 2.5 million light-years',note:'The nearest large spiral galaxy to the Milky Way.'},
                  {id:'triangulum',name:'Triangulum Galaxy (M33)',kind:'Spiral galaxy',distance:'about 2.7 million light-years',note:'A member of the Local Group.'},
                  {id:'whirlpool',name:'Whirlpool Galaxy (M51)',kind:'Interacting spiral galaxies',distance:'about 31 million light-years',note:'A famous interacting galaxy pair.'},
                  {id:'sombrero',name:'Sombrero Galaxy (M104)',kind:'Unbarred spiral galaxy',distance:'about 29 million light-years',note:'A bright galaxy with a prominent dust lane.'}
                ]
                const selected=data.find(g=>g.id===selectedGalaxyId)??data[0]
                return <article className="card stack"><strong>{selected.name}</strong><span>{selected.kind} · {selected.distance}</span><p>{selected.note}</p>
                  <button className="primary" onClick={()=>{
                    const note=`Simulated navigation destination: ${selected.name} (${selected.distance}). ${selected.note}`
                    addGps({name:selected.name,domain:'Space',country:'',continent:'',lat:null,lon:null,body:selected.id,note,legKm:0})
                    setFieldCard(note); setGantryGuideReply(`Destination selected: ${selected.name}. I can guide your simulated voyage and help map discoveries.`)
                    recordEvent('Space','Galaxy Atlas',`Selected simulated voyage destination ${selected.name}.`)
                    setStatus(`Galaxy destination selected: ${selected.name}. This is a simulated voyage.`)
                  }}>Set voyage destination</button>
                </article>
              })()}
              <div className="banner warn">Users can chart destinations and save waypoints in the simulation. Real intergalactic travel is not currently possible with known technology.</div>
            </section>
          )}
          {spaceTab === 'other' && alien && (
            <>
              <div className="banner warn"><strong>{OTHER_WORLDS_BANNER}</strong></div>
              <p className="muted">{world.spaceportName || 'VaneOrbit Spaceport'} simulated launch sync: {(world.deployedSats ?? []).length} fictional satellites. Other Worlds stay separate from the civilian campus sketch.</p>
              <canvas ref={alienCanvasRef} className="world-canvas" width={360} height={280} />
              <div className="row">
                {world.alienWorlds.map((item) => <button key={item.id} className={`chip ${alien.id === item.id ? 'active' : ''}`} onClick={() => setAlienId(item.id)}>{item.name}</button>)}
              </div>
              <article className="card stack">
                <strong>{alien.name}</strong>
                <span>{alien.alien} · {alien.culture}</span>
                <p style={{ margin: 0 }}>{alien.lore}</p>
                <span>Alliance: {world.alienAlliance[alien.id] ?? 'Undiscovered'}</span>
                <button className="primary" onClick={() => {
                  const visited = world.alienVisited.includes(alien.id) ? world.alienVisited : [...world.alienVisited, alien.id]
                  const level = world.alienAlliance[alien.id] && world.alienAlliance[alien.id] !== 'Undiscovered' ? world.alienAlliance[alien.id] : 'First Greeting'
                  persist({ ...world, alienVisited: visited, alienAlliance: { ...world.alienAlliance, [alien.id]: level } })
                  addGps({ name: alien.name, domain: 'Space', country: '', continent: '', lat: null, lon: null, body: alien.id, note: `Fictional visit to ${alien.name}.`, legKm: 0 })
                  mood('Inspired', `Why: GantryVane made a fictional visit to ${alien.name}.`)
                  recordEvent('Space', 'Other Worlds', `Visited fictional world ${alien.name}.`)
                }}>Travel the Interstellar Arc</button>
                <div className="row">
                  {['Exchange Greetings', 'Share Solar/EV Tech', 'Share Earth Wonder or Dinosaur Fossil', 'Share Stewardship Values', 'Propose Open-Science Alliance'].map((action) => (
                    <button key={action} className="ghost" onClick={() => {
                      const reply = alienReply(alien, action, alienChat)
                      setAlienReplyText(reply)
                      const level = action === 'Propose Open-Science Alliance' ? nextAlliance(nextAlliance(world.alienAlliance[alien.id])) : nextAlliance(world.alienAlliance[alien.id])
                      persist({ ...worldRef.current, alienAlliance: { ...worldRef.current.alienAlliance, [alien.id]: level }, alienExchanges: [{ at: Date.now(), worldId: alien.id, text: reply.slice(0, 240) }, ...worldRef.current.alienExchanges].slice(0, 40) })
                      recordEvent('Space', 'Other Worlds', reply)
                    }}>{action}</button>
                  ))}
                </div>
                <div className="row">
                  <input value={alienChat} onChange={(event) => setAlienChat(event.target.value)} placeholder="Short fictional message" />
                  <button className="ghost" onClick={() => setAlienReplyText(alienReply(alien, 'chat', alienChat))}>Send</button>
                </div>
                {alienReplyText && <p>{alienReplyText}</p>}
                <button className="ghost" onClick={() => {
                  const saved = saveNote({ title: `Exchange: ${alien.name}`, body: alienReplyText || alien.greeting, category: 'Space', author: 'User', pinned: false, sourceRef: 'world' })
                  setStatus(typeof saved === 'string' ? saved : 'Saved the exchange.')
                }}>Save Exchange to AI Notes</button>
                {alien.custom && <button className="ghost" onClick={() => persist({ ...world, alienWorlds: world.alienWorlds.filter((item) => item.id !== alien.id) })}>Delete custom world</button>}
              </article>
              <h3 style={{ margin: 0 }}>Create Custom Alien World</h3>
              <div className="grid grid-2">
                <input value={customWorld.name} onChange={(event) => setCustomWorld({ ...customWorld, name: event.target.value })} placeholder="Name" />
                <input value={customWorld.biome} onChange={(event) => setCustomWorld({ ...customWorld, biome: event.target.value })} placeholder="Palette / biome" />
                <input value={customWorld.alien} onChange={(event) => setCustomWorld({ ...customWorld, alien: event.target.value })} placeholder="Fictional AI alien name" />
                <input value={customWorld.culture} onChange={(event) => setCustomWorld({ ...customWorld, culture: event.target.value })} placeholder="Culture" />
                <input value={customWorld.greeting} onChange={(event) => setCustomWorld({ ...customWorld, greeting: event.target.value })} placeholder="Greeting phrase" />
                <input value={customWorld.focus} onChange={(event) => setCustomWorld({ ...customWorld, focus: event.target.value })} placeholder="Focus area" />
              </div>
              <textarea value={customWorld.lore} onChange={(event) => setCustomWorld({ ...customWorld, lore: event.target.value })} placeholder="Short lore" />
              <label className="row"><input type="checkbox" checked={customWorld.ring} onChange={(event) => setCustomWorld({ ...customWorld, ring: event.target.checked })} /> Optional ring</label>
              <button className="primary" onClick={() => {
                const created: AlienWorld = { id: uid('alien'), name: customWorld.name.trim(), biome: customWorld.biome.trim() || 'Custom biome', palette: ['#1b2838', '#3dd6c6', '#f0b429'], ring: customWorld.ring, alien: customWorld.alien.trim() || 'Neighbor', culture: customWorld.culture.trim() || 'Story circle', greeting: customWorld.greeting.trim() || 'Hello from a fictional world.', focus: customWorld.focus.trim() || 'Peaceful study', lore: customWorld.lore.trim() || 'A fictional custom world.', custom: true }
                const problem = alienWorldProblem(created)
                if (problem) {
                  setStatus(problem)
                  return
                }
                persist({ ...world, alienWorlds: [...world.alienWorlds, created].slice(0, 12) })
                setAlienId(created.id)
              }}>Save custom world</button>
              <p className="muted">Alliance steps: {ALLIANCE_LEVELS.join(' → ')}</p>
            </>
          )}
        </section>
      )}

      {!spaceFocus && <>
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Food & Water Stewardship</h2>
        <p>Clean Water {world.stewardship.water}% · Community Food {world.stewardship.food}% · Harmony {world.stewardship.harmony}%</p>
        <p className="muted">Gentle simulation. Pets and residents never die or starve. Gauges stay at a safe floor.</p>
        <p className="muted">School cafeterias use this Community Food gauge and virtual lunch credits only. {(world.schools ?? []).filter((school) => school.settlementId === world.activeSettlementId).map((school) => `${school.name}: ${school.lunch}`).join(' · ') || 'No fictional school lunch yet.'}</p>
        <div className="bar-track"><div className="bar-fill" style={{ width: `${world.stewardship.water}%` }} /></div>
        <div className="bar-track"><div className="bar-fill" style={{ width: `${world.stewardship.food}%` }} /></div>
        <div className="row">
          <button className="ghost" onClick={() => {
            persist({ ...world, stewardship: { ...world.stewardship, water: Math.min(100, world.stewardship.water + 4) } })
            mood('Calm', 'Why: A solar water pump check kept the village water gauge steady.')
          }}>Water Pump Check</button>
          <button className="ghost" onClick={() => {
            persist({ ...world, stewardship: { ...world.stewardship, food: Math.min(100, world.stewardship.food + 4) } })
            mood('Joyful', 'Why: The community greenhouse harvest was shared.')
          }}>Harvest Greenhouse</button>
          <button className="ghost" onClick={() => { const result = harvestOrchardTrees(world); if (result.error || !result.world) { setStatus(result.error || 'Could not harvest those fruit trees.'); return } persist(result.world); mood('Joyful', 'Why: Fictional fruit trees were harvested for the shared table.'); setStatus(result.note || 'Harvested fictional fruit trees.') }}>Harvest Orchard Trees</button>
          <button className="ghost" onClick={() => setView('globe')}>Share Food/Water Blueprint</button>
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>{world.townName || world.name} Houses & Neighborhoods</h2>
        <div className="banner warn"><strong>{NEIGHBORHOOD_BANNER}</strong></div>
        <div className="row">
          {world.houses.map((house) => <button key={house.id} className="ghost" onClick={() => setSelectedHouse(house.id)}>{house.name}</button>)}
        </div>
        {world.neighborhoods.map((hood) => {
          const homes = world.houses.filter((house) => house.row >= hood.row0 && house.row <= hood.row1 && house.col >= hood.col0 && house.col <= hood.col1)
          const capacity = homes.reduce((sum, house) => sum + HOUSE_CAPACITY[house.style], 0)
          const occupied = homes.reduce((sum, house) => sum + house.residentIds.length, 0)
          const scores = neighborhoodScores(world.tiles, hood, natureLivabilityBonus(world, world.activeSettlementId, hood.row0, hood.col0, hood.row1, hood.col1))
          const people = [...new Set(homes.flatMap((house) => house.residentIds))].map((id) => world.residents.find((item) => item.id === id)?.name ?? id)
          const households = [...new Set(homes.map((house) => house.householdId).filter(Boolean))].map((id) => world.households.find((item) => item.id === id)?.name ?? id)
          return (
            <article className="card stack" key={hood.id}>
              <strong>{hood.name}</strong>
              <span>Houses: {homes.length}. Occupancy: {occupied} / {capacity}</span>
              <span>Households: {households.join(', ') || 'None assigned'}</span>
              <span>Citizens: {people.join(', ') || 'None assigned'}</span>
              <span>Amenities: {nearbyAmenities(world.tiles, hood).join(', ') || 'None nearby'}</span>
              <span className="muted">Conceptual scores — livability {scores.livability}, walkability {scores.walkability}, solar coverage {scores.solar}. Nearby fictional schools and libraries raise this livability score. These are simulation metrics, not a real survey.</span>
              <div className="row">
                <input defaultValue={hood.name} onBlur={(event) => {
                  const name = event.target.value.trim()
                  if (!name || name.length > 40 || findPii(name).length) return
                  persist({ ...world, neighborhoods: world.neighborhoods.map((item) => item.id === hood.id ? { ...item, name } : item) })
                  recordEvent('Village', 'Housing', `Renamed a fictional neighborhood to ${name}.`)
                }} />
                <button className="ghost" onClick={() => {
                  const home = homes[0]
                  if (home) setSelectedHouse(home.id)
                  setStatus(`Focused ${hood.name} on the village map.`)
                }}>Focus on Map</button>
                <button className="ghost" onClick={() => {
                  const note = `Peaceful safety check-in for fictional neighborhood ${hood.name}. No real patrol or emergency was involved. For real emergencies, call 911 or contact your local law enforcement.`
                  persist({ ...world, safetyLog: [{ id: uid('safe'), at: Date.now(), kind: 'park', text: note.slice(0, 240) }, ...world.safetyLog].slice(0, 40) })
                  recordEvent('Village', 'Housing', note)
                  autoSaveNote(`Neighborhood check-in: ${hood.name}`, note, 'Village & Jobs', 'world')
                  setStatus(note)
                }}>Send GantryVane / Safety Check-In</button>
                <button className="ghost" onClick={() => {
                  persist({ ...world, neighborhoods: world.neighborhoods.filter((item) => item.id !== hood.id) })
                  recordEvent('Village', 'Housing', `Deleted fictional neighborhood ${hood.name}.`)
                }}>Delete Neighborhood</button>
              </div>
            </article>
          )
        })}
        <div className="row">
          <input value={neighborhoodName} onChange={(event) => setNeighborhoodName(event.target.value)} placeholder="Custom fictional neighborhood" />
          <button className="primary" onClick={() => {
            const name = neighborhoodName.trim()
            if (!name || name.length > 40 || findPii(name).length || world.neighborhoods.length >= 12) {
              setStatus('Enter a short fictional neighborhood name with no address or personal data.')
              return
            }
            persist({ ...world, neighborhoods: [...world.neighborhoods, { id: uid('hood'), name, row0: 0, col0: 0, row1: 2, col1: 2 }] })
            recordEvent('Village', 'Housing', `Created fictional neighborhood ${name}.`)
            setNeighborhoodName('')
          }}>Create Neighborhood</button>
        </div>
        {selectedHouse && world.houses.find((house) => house.id === selectedHouse) && (() => {
          const house = world.houses.find((item) => item.id === selectedHouse)!
          const hood = neighborhoodFor(world.neighborhoods, house.row, house.col)
          const household = world.households.find((item) => item.id === house.householdId)
          const pets = household?.petId ? world.pets.find((pet) => pet.id === household.petId)?.name : 'No shared pet'
          return (
            <div className="card stack">
              <strong>Home Inspector: {house.name}</strong>
              <span>Style: {house.style} · Neighborhood: {hood?.name ?? 'Unassigned'} · Capacity: {house.residentIds.length} / {HOUSE_CAPACITY[house.style]}</span>
              <span>Household: {household?.name ?? 'None'} · Citizens: {house.residentIds.map((id) => world.residents.find((item) => item.id === id)?.name ?? id).join(', ') || 'None'}</span>
              <span>Pets: {pets}</span>
              <span className="muted">Comfort note: sample solar/battery and food-water care are steady. This is a fictional home, not a real property.</span>
              <label className="field">Assign household
                <select value={house.householdId} onChange={(event) => {
                  const householdId = event.target.value
                  const members = world.households.find((item) => item.id === householdId)?.memberIds ?? []
                  persist({ ...world, houses: world.houses.map((item) => item.id === house.id ? { ...item, householdId, residentIds: members.slice(0, HOUSE_CAPACITY[item.style]) } : item) })
                  recordEvent('Village', 'Housing', `Assigned a household to fictional home ${house.name}.`)
                }}>
                  <option value="">None</option>
                  {world.households.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>
              <label className="field">Move citizen in or out
                <select defaultValue="" onChange={(event) => {
                  const [action, residentId] = event.target.value.split('|')
                  if (!residentId) return
                  persist({
                    ...world,
                    houses: world.houses.map((item) => {
                      if (item.id !== house.id) return { ...item, residentIds: item.residentIds.filter((id) => id !== residentId) }
                      if (action === 'out') return { ...item, residentIds: item.residentIds.filter((id) => id !== residentId) }
                      if (item.residentIds.length >= HOUSE_CAPACITY[item.style]) return item
                      return { ...item, residentIds: [...new Set([...item.residentIds, residentId])] }
                    }),
                  })
                  recordEvent('Village', 'Housing', `${action === 'out' ? 'Moved a citizen out of' : 'Moved a citizen into'} fictional home ${house.name}.`)
                }}>
                  <option value="">Choose a citizen</option>
                  {world.residents.map((resident) => <option key={`in-${resident.id}`} value={`in|${resident.id}`}>Move in: {resident.name}</option>)}
                  {house.residentIds.map((id) => <option key={`out-${id}`} value={`out|${id}`}>Move out: {world.residents.find((item) => item.id === id)?.name ?? id}</option>)}
                </select>
              </label>
              <button className="ghost" onClick={() => {
                avatarRef.current.path = findPath(world.tiles, [Math.round(avatarRef.current.row), Math.round(avatarRef.current.col)], [house.row, house.col]).slice(1)
                setStatus(`GantryVane is visiting fictional home ${house.name}.`)
                recordEvent('Village', 'Housing', `Visited fictional home ${house.name}.`)
              }}>Visit Home</button>
              <MortgageDesk world={world} persist={persist} setStatus={setStatus} houseId={house.id} settlementId={world.activeSettlementId} />
              <FounderCard world={world} persist={persist} visitSettlement={visitSettlement} setStatus={setStatus} />
            </div>
          )
        })()}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>{world.townName || world.name} Restaurants, Parks, Dog Parks, Roads, Bridges & Mountains</h2>
        <div className="banner warn"><strong>{TOWN_LIFE_BANNER}</strong></div>
        <p className="muted">Virtual credits, wait times, speed limits, and traffic are simulated. For real emergencies, call 911 or contact your local law enforcement.</p>
        <h3 style={{ margin: 0 }}>Restaurants</h3>
        {world.restaurants.map((item) => (
          <article className="card stack" key={item.id}>
            <button className="ghost" onClick={() => setSelectedRestaurant(item.id)}>{item.name}</button>
            <span>{item.cuisine} · Seating {item.seating} · Patio {item.patio ? 'open' : 'closed'} · Wait {item.waitMin} min · Hygiene {loadCivic(world).proposals.some((proposal) => proposal.title === LIFE_PROPOSALS[0] && proposal.status === 'enacted') ? 'Pass' : item.hygiene}</span>
          </article>
        ))}
        {selectedRestaurant && world.restaurants.find((item) => item.id === selectedRestaurant) && (() => {
          const item = world.restaurants.find((entry) => entry.id === selectedRestaurant)!
          const hygiene = loadCivic(world).proposals.some((proposal) => proposal.title === LIFE_PROPOSALS[0] && proposal.status === 'enacted') ? 'Pass' : item.hygiene
          return (
            <div className="card stack">
              <strong>Restaurant Inspector: {item.name}</strong>
              <span>Seating {item.seating}. Patio {item.patio ? 'open' : 'closed'}. Simulated wait {item.waitMin} min. Hours: {item.hours}. Staff jobs: {item.staff.join(', ')}. Town Gov hygiene badge: {hygiene}.</span>
              {restaurantSpecial(world) && <span>{restaurantSpecial(world)}</span>}
              {isSevere(placeWeather(world as WorldSave & WeatherWorld, world.activeSettlementId)?.kind ?? 'Sunny & Clear') && <span>Cozy indoor special: fictional soup or cocoa while the simulated weather is unsettled.</span>}
              {item.menu.map((dish) => <span key={dish.name}>{dish.name} · {localPrice(world, dish.credits)} virtual credits after fictional tariffs · {convertCredits(world, localPrice(world, dish.credits))} · {dish.tags.join(', ')}</span>)}
              <label className="row"><input type="checkbox" checked={item.patio} onChange={(event) => persist({ ...world, restaurants: world.restaurants.map((entry) => entry.id === item.id ? { ...entry, patio: event.target.checked } : entry) })} /> Patio open</label>
              <div className="row">
                <button className="ghost" onClick={() => {
                  const guests = world.residents.slice(0, 3)
                  persist({
                    ...world,
                    residents: world.residents.map((resident) => guests.some((guest) => guest.id === resident.id) ? { ...resident, activity: `Dining at ${item.name}`, why: `Why: ${resident.name} shared a fictional meal.` } : resident),
                    stewardship: { ...world.stewardship, food: Math.min(100, world.stewardship.food + 2), harmony: Math.min(100, world.stewardship.harmony + 1) },
                    mood: setMood(world.mood, 'Joyful', `Why: Citizens dined at fictional ${item.name}.`),
                  })
                  recordEvent('Village', 'Dining', `Sent fictional citizens to dine at ${item.name}.`)
                  autoSaveNote(`Dining: ${item.name}`, `Fictional citizens dined at ${item.name}. Virtual credits only.`, 'Village & Jobs', 'world')
                  setStatus(`Sent citizens to dine at ${item.name}.`)
                }}>Send Citizens to Dine</button>
                <button className="primary" onClick={() => {
                  const dish = item.menu[0]
                  if (!dish) {
                    setStatus('Not enough virtual credits for that sample meal.')
                    return
                  }
                  const taxedMeal = chargeWithTax(world, { kind: 'Sales & Dining Tax', subtotal: dish.credits, settlementId: world.activeSettlementId, citizenId: world.residents[0]?.id, citizenName: world.residents[0]?.name, label: `Sample meal ${dish.name} at ${item.name}`, payer: 'town' })
                  if (taxedMeal.error || !taxedMeal.world) {
                    setStatus(taxedMeal.error || 'Not enough virtual credits for that sample meal.')
                    return
                  }
                  persist({
                    ...taxedMeal.world,
                    stewardship: { ...world.stewardship, food: Math.min(100, world.stewardship.food + 3) },
                    mood: setMood(world.mood, 'Joyful', `Why: A sample meal was ordered at ${item.name}.`),
                  })
                  recordEvent('Village', 'Dining', `Ordered a sample meal at ${item.name}. ${taxedMeal.note ?? ''}`)
                  setStatus(`Ordered ${dish.name} at ${item.name}. ${taxedMeal.note ?? ''}`)
                }}>Order Sample Meal</button>
              </div>
            </div>
          )
        })()}
        <h3 style={{ margin: 0 }}>Parks</h3>
        {world.parks.map((item) => (
          <article className="card stack" key={item.id}>
            <button className="ghost" onClick={() => setSelectedPark(item.id)}>{item.name}</button>
            <span>{item.amenities.join(', ')} · Wildlife: {item.wildlife.join(', ')}</span>
          </article>
        ))}
        {selectedPark && world.parks.find((item) => item.id === selectedPark) && (() => {
          const item = world.parks.find((entry) => entry.id === selectedPark)!
          const parkAction = (label: string, note: string) => {
            persist({ ...world, mood: setMood(world.mood, 'Calm', note), stewardship: { ...world.stewardship, harmony: Math.min(100, world.stewardship.harmony + 1) } })
            recordEvent('Village', 'Parks', note)
            autoSaveNote(label, `${note} Synced with Town Gov park maintenance.`, 'Village & Jobs', 'world')
            setStatus(note)
          }
          return (
            <div className="card stack">
              <strong>Park Inspector: {item.name}</strong>
              <span>Nearby neighborhoods gain a fictional livability boost from this park.</span>
              <div className="row">
                <button className="ghost" onClick={() => parkAction('Host Picnic', `Hosted a fictional picnic at ${item.name}.`)}>Host Picnic</button>
                <button className="ghost" onClick={() => parkAction('Community Cleanup', `Logged a fictional community cleanup at ${item.name}.`)}>Community Cleanup</button>
                <button className="ghost" onClick={() => parkAction('Trail Walk', `Took a fictional trail walk at ${item.name}.`)}>Trail Walk</button>
              </div>
            </div>
          )
        })()}
        <h3 style={{ margin: 0 }}>Dog Parks</h3>
        {world.dogParks.map((item) => (
          <article className="card stack" key={item.id}>
            <button className="ghost" onClick={() => setSelectedDogPark(item.id)}>{item.name}</button>
            <span>{item.features.join(', ')}</span>
          </article>
        ))}
        {selectedDogPark && world.dogParks.find((item) => item.id === selectedDogPark) && (() => {
          const item = world.dogParks.find((entry) => entry.id === selectedDogPark)!
          return (
            <div className="card stack">
              <strong>Dog Park Inspector: {item.name}</strong>
              <span>Fictional pets and owners only. No real veterinary emergency is claimed.</span>
              <div className="row">
                <button className="ghost" onClick={() => {
                  if (isSevere(placeWeather(world as WorldSave & WeatherWorld, world.activeSettlementId)?.kind ?? 'Sunny & Clear')) {
                    setStatus('Outdoor dog playdates pause until the simulated weather eases. Pets stay indoors.')
                    return
                  }
                  persist({ ...world, mood: setMood(world.mood, 'Joyful', `Why: A fictional dog playdate started at ${item.name}.`) })
                  recordEvent('Village', 'Pets', `Started a fictional dog playdate at ${item.name}.`)
                  setStatus(`Started a dog playdate at ${item.name}.`)
                }}>Start Dog Playdate</button>
                <button className="ghost" onClick={() => {
                  persist({ ...world, stewardship: { ...world.stewardship, water: Math.min(100, world.stewardship.water + 1) } })
                  recordEvent('Village', 'Pets', `Checked the fictional water station at ${item.name}.`)
                  setStatus(`Checked the water station at ${item.name}.`)
                }}>Check Water Station</button>
                <button className="ghost" onClick={() => {
                  const note = `A fictional lost-pet report from ${item.name} was routed peacefully to the Brightvane Community Safety desk. No real search was involved. ${SAFETY_EMERGENCY}`
                  persist({ ...world, safetyLog: [{ id: uid('safe'), at: Date.now(), kind: 'pet', text: note.slice(0, 240) }, ...world.safetyLog].slice(0, 40) })
                  recordEvent('Village', 'Safety', note)
                  autoSaveNote('Lost pet desk', note, 'Village & Jobs', 'world')
                  setStatus(note)
                }}>Report Lost Pet</button>
              </div>
            </div>
          )
        })()}
        <h3 style={{ margin: 0 }}>Streets & Highways</h3>
        <p>Road tiles: {world.roads.length}. Fictional names include Brightvane Way, Cedar Creek Blvd, Greenway Ave, Parkside Loop, Brightvane Bypass, and Route BV-1.</p>
        <p className="muted">{townWeatherNote(placeWeather(world as WorldSave & WeatherWorld, world.activeSettlementId)?.kind)} Street lamps and caution beacons follow the simulated weather.</p>
        <p className="muted">EV school bus route preview: {(world.schools ?? []).filter((school) => school.settlementId === world.activeSettlementId).map((school) => school.busRoute).join(' · ') || 'No fictional school bus route yet.'}</p>
        {selectedRoad && world.roads.find((item) => item.id === selectedRoad) && (() => {
          const item = world.roads.find((entry) => entry.id === selectedRoad)!
          return (
            <div className="card stack">
              <strong>Road Inspector: {item.name}</strong>
              <span>Tier: {item.tier} · Simulated speed limit {item.speedLimit} · Lanes {item.lanes}{item.overpass ? ' · Overpass bridge' : ''}{item.mile ? ` · Mile marker ${item.mile}` : ''}</span>
              <span className="muted">Simulated signage only. No real DOT or government logos.</span>
            </div>
          )
        })()}
        <div className="row">
          <select value={routeFrom} onChange={(event) => setRouteFrom(event.target.value)}>
            {lifeLandmarks(world.restaurants, world.parks, world.dogParks, [
              { name: 'Town Hall', row: world.tiles.findIndex((row) => row.includes('hall')), col: world.tiles[world.tiles.findIndex((row) => row.includes('hall'))]?.indexOf('hall') ?? 6 },
              { name: 'Safety Station', row: world.tiles.findIndex((row) => row.includes('station')), col: world.tiles[world.tiles.findIndex((row) => row.includes('station'))]?.indexOf('station') ?? 1 },
              ...(overlookSpot(world.tiles) ? [overlookSpot(world.tiles)!] : []),
              ...world.neighborhoods.map((hood) => ({ name: hood.name, row: hood.row0, col: hood.col0 })),
            ]).map((item) => <option key={`${item.name}-${item.row}-${item.col}`}>{item.name}</option>)}
          </select>
          <select value={routeTo} onChange={(event) => setRouteTo(event.target.value)}>
            {lifeLandmarks(world.restaurants, world.parks, world.dogParks, [
              { name: 'Town Hall', row: world.tiles.findIndex((row) => row.includes('hall')), col: world.tiles[world.tiles.findIndex((row) => row.includes('hall'))]?.indexOf('hall') ?? 6 },
              { name: 'Safety Station', row: world.tiles.findIndex((row) => row.includes('station')), col: world.tiles[world.tiles.findIndex((row) => row.includes('station'))]?.indexOf('station') ?? 1 },
              ...(overlookSpot(world.tiles) ? [overlookSpot(world.tiles)!] : []),
              ...world.neighborhoods.map((hood) => ({ name: hood.name, row: hood.row0, col: hood.col0 })),
            ]).map((item) => <option key={`to-${item.name}-${item.row}-${item.col}`}>{item.name}</option>)}
          </select>
          <button className="primary" onClick={() => {
            const marks = lifeLandmarks(world.restaurants, world.parks, world.dogParks, [
              { name: 'Town Hall', row: world.tiles.findIndex((row) => row.includes('hall')), col: world.tiles[world.tiles.findIndex((row) => row.includes('hall'))]?.indexOf('hall') ?? 6 },
              { name: 'Safety Station', row: world.tiles.findIndex((row) => row.includes('station')), col: world.tiles[world.tiles.findIndex((row) => row.includes('station'))]?.indexOf('station') ?? 1 },
              ...(overlookSpot(world.tiles) ? [overlookSpot(world.tiles)!] : []),
              ...world.neighborhoods.map((hood) => ({ name: hood.name, row: hood.row0, col: hood.col0 })),
            ])
            const from = marks.find((item) => item.name === routeFrom)
            const to = marks.find((item) => item.name === routeTo)
            if (!from || !to || from.row < 0 || to.row < 0) {
              setStatus('Choose two fictional town landmarks for the route preview.')
              return
            }
            const preview = routePreview(world.tiles, [from.row, from.col], [to.row, to.col])
            setRouteLine(preview.path)
            const note = `Simulated GPS route from ${from.name} to ${to.name}: ${preview.km} km, about ${preview.minutes} min. Not a real traffic feed.`
            recordEvent('Village', 'Roads', note)
            autoSaveNote('Town route preview', note, 'Travel', 'world')
            setStatus(note)
          }}>Preview GPS Route</button>
        </div>
        <h3 style={{ margin: 0 }}>Bridges</h3>
        <div className="banner warn"><strong>{LANDSCAPE_BANNER}</strong></div>
        <p>Bridge spans: {world.bridges.length}. Fictional names include Pondside Footbridge, Paws Creek Crossing, Cedar Creek Arch Bridge, Brightvane Crossing Span, and Highvane Gorge Bridge.</p>
        {(placeWeather(world as WorldSave & WeatherWorld, world.activeSettlementId)?.kind === 'High Wind Gusts' || placeWeather(world as WorldSave & WeatherWorld, world.activeSettlementId)?.kind === 'Coastal Squall' || placeWeather(world as WorldSave & WeatherWorld, world.activeSettlementId)?.kind === 'Dense Fog') && <p>Bridge Wind Advisory: fictional crossings use a slower sample pace until the simulated weather eases.</p>}
        {world.bridges.map((item) => (
          <article className="card stack" key={item.id}>
            <button className="ghost" onClick={() => setSelectedBridge(item.id)}>{item.name}</button>
            <span>{item.kind} · {item.loadRating} · {item.clearance} · Decks {item.decks.join(', ')} · Maintenance {loadCivic(world).proposals.some((proposal) => proposal.title === 'Schedule fictional bridge inspection' && proposal.status === 'enacted') ? 'Inspected' : item.maintenance} · Lights {item.lights ? 'on' : 'off'}</span>
          </article>
        ))}
        {selectedBridge && world.bridges.find((item) => item.id === selectedBridge) && (() => {
          const item = world.bridges.find((entry) => entry.id === selectedBridge)!
          const inspected = loadCivic(world).proposals.some((proposal) => proposal.title === 'Schedule fictional bridge inspection' && proposal.status === 'enacted')
          return (
            <div className="card stack">
              <strong>Bridge Inspector: {item.name}</strong>
              <span>Type: {item.kind}. Simulated load rating: {item.loadRating}. Simulated clearance: {item.clearance}. Deck lanes: {item.decks.join(', ')}. Town Gov maintenance: {inspected ? 'Inspected' : item.maintenance}.</span>
              <span className="muted">Illustrative engineering only. This is not a real structural blueprint.</span>
              <label className="field">Span name
                <input value={item.name} onChange={(event) => {
                  const name = event.target.value.slice(0, 48)
                  if (!name.trim() || findPii(name).length) return
                  persist({ ...world, bridges: world.bridges.map((entry) => entry.id === item.id ? { ...entry, name } : entry) })
                }} />
              </label>
              <label className="row"><input type="checkbox" checked={item.lights} onChange={(event) => persist({ ...world, bridges: world.bridges.map((entry) => entry.id === item.id ? { ...entry, lights: event.target.checked } : entry) })} /> Bridge lighting</label>
              <button className="ghost" onClick={() => {
                const note = `Scheduled a fictional bridge inspection for ${item.name}. Town Gov recorded the simulated maintenance request. This is not a real structural inspection.`
                persist({ ...world, bridges: world.bridges.map((entry) => entry.id === item.id ? { ...entry, maintenance: 'Due' } : entry) })
                recordEvent('Village', 'Bridges', note)
                autoSaveNote('Bridge inspection', note, 'Village & Jobs', 'world')
                setStatus(note)
              }}>Schedule Bridge Inspection</button>
            </div>
          )
        })()}
        <h3 style={{ margin: 0 }}>{world.rangeName || RANGE_NAME}</h3>
        <p>Fictional range framing Brightvane. Headwaters falls feed Cedar Creek and the town pond. Trails lead to Highvane Lookout and a cabin-style trailhead kiosk. This is not a real park agency or weather service.</p>
        <div className="row">
          <button className="ghost" onClick={() => {
            const lookout = overlookSpot(world.tiles)
            const hikers = world.residents.slice(0, 3)
            if (lookout) avatarRef.current.path = findPath(world.tiles, [Math.round(avatarRef.current.row), Math.round(avatarRef.current.col)], [lookout.row, lookout.col]).slice(1)
            persist({
              ...world,
              residents: world.residents.map((resident) => hikers.some((item) => item.id === resident.id) ? { ...resident, activity: 'Hiking to Highvane Lookout', why: 'Why: A fictional overlook walk lifted the sample mood.' } : resident),
              mood: setMood(world.mood, 'Inspired', 'Why: Fictional hikers reached Highvane Lookout.'),
            })
            const note = `Sent ${hikers.map((item) => item.name).join(', ') || 'sample hikers'} to Highvane Lookout on the fictional Pine Switchback Trail.`
            recordEvent('Village', 'Trails', note)
            autoSaveNote('Overlook hike', note, 'Village & Jobs', 'world')
            setStatus(note)
          }}>Send Hikers to Overlook</button>
          <button className="ghost" onClick={() => {
            const note = `Simulated trail weather check for ${world.rangeName || RANGE_NAME}: calm sample air, clear overlook, and a gentle creek. This is not a real weather forecast or emergency alert.`
            recordEvent('Village', 'Trails', note)
            autoSaveNote('Trail weather check', note, 'Village & Jobs', 'world')
            setStatus(note)
          }}>Trail Weather Check</button>
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }} id="citizens-panel">{world.townName || world.name} Citizens</h2>
        <div className="banner warn"><strong>FICTIONAL SIMULATED CITIZENS — Not Real People.</strong> Zero real humans, real names, personal data, or addresses.</div>
        <div className="banner warn"><strong>{GLOBAL_CITIZEN_BANNER}</strong></div>
        <p>Globe population: {globePopulation(world).total} fictional citizens. {globePopulation(world).byCountry.slice(0, 8).map((item) => `${item.country}: ${item.count}`).join(' · ')}</p>
        <div className="row">
          {CITIZEN_FILTERS.map((item) => (
            <button key={item} className={`chip ${citizenScope === item ? 'active' : ''}`} onClick={() => setCitizenScope(item)}>{item}</button>
          ))}
          <select value={citizenPlace} onChange={(event) => setCitizenPlace(event.target.value)} aria-label="Citizen place filter">
            <option>All</option>
            {[...new Set(world.settlements.flatMap((item) => [item.continent, item.country, item.name].filter(Boolean) as string[]))].map((item) => <option key={item}>{item}</option>)}
          </select>
        </div>
        {filterRoster(rosterRows(world), citizenScope, citizenQuery, citizenPlace).slice(0, 24).map((row) => (
          <article className="card stack" key={`globe-${row.resident.id}`}>
            <strong>{row.resident.name} · {row.resident.role}</strong>
            <span>{row.settlement.name}{row.settlement.country ? ` · ${row.settlement.country}` : ''} · {row.household?.name ?? 'No household yet'}{row.pet ? ` · Pet: ${row.pet.name}` : ''}</span>
            <span className="muted">{row.resident.bio || row.resident.greeting}</span>
            <span>Food: {row.resident.food || 'shared supper'} · Hobby: {row.resident.hobby || 'neighborhood walks'} · Language: {row.resident.language || 'English'} · Tradition: {row.resident.tradition || 'community gathering'}</span>
            <div className="row">
              <button className="ghost" onClick={() => { visitSettlement(row.settlement.id); setSelectedCitizen(row.resident.id) }}>Open citizen</button>
              <button className="ghost" onClick={() => {
                const result = visitFriend(world, row.resident.id, visitTown)
                if (result.error || !result.world) { setStatus(result.error || 'Could not book that fictional visit.'); return }
                persist(result.world)
                recordEvent('Village', 'Travel', result.note || 'Visit booked.')
                autoSaveNote('Friend visit', result.note || 'Visit booked.', 'Village & Jobs', 'world')
                setStatus(result.note || 'Visit booked.')
              }}>Send to Visit Friend</button>
              <button className="ghost" onClick={() => {
                const result = inviteToTradition(world, row.resident.id, allTraditions(world).find((item) => item.season === world.seasonId)?.name || 'seasonal tradition')
                if (result.error || !result.world) { setStatus(result.error || 'Could not send that invitation.'); return }
                persist(result.world)
                setStatus(result.note || 'Invitation sent.')
              }}>Invite to Seasonal Tradition</button>
            </div>
          </article>
        ))}
        <div className="row">
          <select value={visitTown} onChange={(event) => setVisitTown(event.target.value)} aria-label="Visit destination">
            {world.settlements.map((item) => <option key={`visit-${item.id}`} value={item.id}>{item.name}</option>)}
          </select>
          <select value={penFrom} onChange={(event) => setPenFrom(event.target.value)} aria-label="Pen pal household">
            <option value="">Pen-pal household</option>
            {rosterRows(world).filter((row, index, list) => row.household && list.findIndex((item) => item.household?.id === row.household?.id) === index).slice(0, 80).map((row) => <option key={row.household!.id} value={row.household!.id}>{row.household!.name} · {row.settlement.name}</option>)}
          </select>
          <select value={penTo} onChange={(event) => setPenTo(event.target.value)} aria-label="Pen pal friend household">
            <option value="">Friend household</option>
            {rosterRows(world).filter((row, index, list) => row.household && list.findIndex((item) => item.household?.id === row.household?.id) === index).slice(0, 80).map((row) => <option key={`to-${row.household!.id}`} value={row.household!.id}>{row.household!.name} · {row.settlement.name}</option>)}
          </select>
          <button className="ghost" onClick={() => {
            const result = connectPenPals(world, penFrom, penTo)
            if (result.error || !result.world) { setStatus(result.error || 'Could not connect those fictional households.'); return }
            persist(result.world)
            recordEvent('Village', 'Friends', result.note || 'Pen pals connected.')
            autoSaveNote('Sister-town pen pals', result.note || 'Pen pals connected.', 'Village & Jobs', 'world')
            setStatus(result.note || 'Pen pals connected.')
          }}>Connect as Sister-Town Friends / Pen Pals</button>
        </div>
        {(world.penPals ?? []).slice(0, 6).map((item) => <p className="muted" key={item.id}>{item.note}</p>)}
        <h3 style={{ margin: 0 }}>+ Add Citizen</h3>
        <div className="row">
          <select value={addCitizenTown} onChange={(event) => setAddCitizenTown(event.target.value)} aria-label="Citizen settlement">
            {world.settlements.map((item) => <option key={`add-${item.id}`} value={item.id}>{item.name}</option>)}
          </select>
          <select value={addCitizenHouse} onChange={(event) => setAddCitizenHouse(event.target.value)} aria-label="Citizen household">
            <option value="">New household</option>
            {(world.settlements.find((item) => item.id === addCitizenTown)?.households ?? []).map((house) => <option key={house.id} value={house.id}>{house.name}</option>)}
          </select>
          <label className="row"><input type="checkbox" checked={addCitizenPet} onChange={(event) => setAddCitizenPet(event.target.checked)} /> Optional pet</label>
          <label className="row"><input type="checkbox" checked={addCitizenStudent} onChange={(event) => setAddCitizenStudent(event.target.checked)} /> Student</label>
          <input value={addCitizenTradition} onChange={(event) => setAddCitizenTradition(event.target.value)} aria-label="Favorite tradition" />
          <input value={addCitizenLanguage} onChange={(event) => setAddCitizenLanguage(event.target.value)} aria-label="Greeting language" />
          <button className="primary" onClick={() => {
            const result = addCitizenAnywhere(world, { settlementId: addCitizenTown, name: citizenName, role: citizenNewRole, householdId: addCitizenHouse, pet: addCitizenPet, student: addCitizenStudent, tradition: addCitizenTradition, language: addCitizenLanguage })
            if (result.error || !result.world) { setStatus(result.error || 'Could not add that fictional citizen.'); return }
            persist(result.world)
            setCitizenName('')
            recordEvent('Village', 'Citizens', result.note || 'Citizen added.')
            autoSaveNote('Citizen added', result.note || 'Citizen added.', 'Village & Jobs', 'world')
            setStatus(result.note || 'Citizen added.')
          }}>+ Add Citizen</button>
        </div>
        <button className="ghost" onClick={() => { window.location.hash = '#/language-lab' }}>Open Language Forge greetings</button>
        <FounderCard world={world} persist={persist} visitSettlement={visitSettlement} setStatus={setStatus} openInspector={() => setSelectedCitizen(FOUNDER_ID)} />
        {world.activeSettlementId === 'quarryfen' && (
          <article className="card stack">
            <strong>{CAMPUS_WORKS}</strong>
            <span className="muted">Illustrative EV, solar, battery-storage, and robotics campus. No real company marks and no hardware formulas.</span>
            <span>Clean-energy & EV mood: {world.founderCampusMood ?? 62}</span>
            <FounderCard world={world} persist={persist} visitSettlement={visitSettlement} setStatus={setStatus} compact />
          </article>
        )}
        <div className="row">
          <input value={citizenQuery} onChange={(event) => setCitizenQuery(event.target.value)} placeholder="Search citizens" />
          <select value={citizenRole} onChange={(event) => setCitizenRole(event.target.value)}>
            <option>All</option>
            {[...new Set(world.residents.map((item) => item.role))].map((role) => <option key={role}>{role}</option>)}
          </select>
          <select value={citizenHouse} onChange={(event) => setCitizenHouse(event.target.value)}>
            <option>All</option>
            {world.households.map((house) => <option key={house.id} value={house.id}>{house.name}</option>)}
          </select>
          <select value={citizenMood} onChange={(event) => setCitizenMood(event.target.value)}>
            <option>All</option>
            {['Curious', 'Joyful', 'Calm', 'Inspired', 'Thoughtful', 'Concerned', 'Proud', 'Rested'].map((item) => <option key={item}>{item}</option>)}
          </select>
          <select value={citizenActivity} onChange={(event) => setCitizenActivity(event.target.value)}>
            <option>All</option>
            {[...new Set(world.residents.map((item) => item.activity || TILE_LABEL[item.favorite]))].map((item) => <option key={item}>{item}</option>)}
          </select>
        </div>
        {world.residents.filter((resident) => {
          const house = world.households.find((item) => item.memberIds.includes(resident.id))
          const moodName = world.mood.residents[resident.id] ?? 'Calm'
          const activity = resident.activity || TILE_LABEL[resident.favorite]
          const hay = `${resident.name} ${resident.role} ${activity}`.toLowerCase()
          return hay.includes(citizenQuery.trim().toLowerCase())
            && (citizenRole === 'All' || resident.role === citizenRole)
            && (citizenHouse === 'All' || house?.id === citizenHouse)
            && (citizenMood === 'All' || moodName === citizenMood)
            && (citizenActivity === 'All' || activity === citizenActivity)
        }).map((resident) => {
          const house = world.households.find((item) => item.memberIds.includes(resident.id))
          const bond = world.bonds.find((item) => (item.a === 'gantry' && item.b === resident.id) || (item.b === 'gantry' && item.a === resident.id))
          const moodName = world.mood.residents[resident.id] ?? 'Calm'
          const civicNow = loadCivic(world)
          const voted = civicNow.proposals.filter((item) => item.votes[resident.id]).length
          return (
            <article className="card stack" key={resident.id}>
              <button className="ghost" onClick={() => setSelectedCitizen(resident.id)}>{resident.name} · {resident.role}</button>
              <span className="mood-pill" style={{ borderColor: MOOD_COLOR[moodName] }}>Simulated mood: {moodName}</span>
              <span className="muted">{resident.why || `Why: ${resident.name} is following a calm village routine.`}</span>
              <span>Home: {house?.name ?? 'No household yet'} · Bond: {bond ? `${bondLevel(bond.score)} ${bond.score}` : 'Acquaintance 20'}</span>
              <span>Activity: {resident.activity || TILE_LABEL[resident.favorite]} · Job: {jobTitle(world.jobs[resident.id]?.job ?? 'explorer')}</span>
              <span>Current settlement: {tripFor(resident.id)?.status === 'In Transit' ? 'In Transit' : tripFor(resident.id)?.status === 'Visiting' ? `Visiting ${settlementName(tripFor(resident.id)!.to)}` : settlementName(world.activeSettlementId)}</span>
              {tripFor(resident.id) && <button className="ghost" onClick={() => returnCitizensHome(tripFor(resident.id)!.id)}>Return Home</button>}
              <span className="muted">Civic votes recorded: {voted}</span>
            </article>
          )
        })}
        {selectedCitizen && (world.residents.find((item) => item.id === selectedCitizen) || selectedCitizen === FOUNDER_ID) && (() => {
          const resident = world.residents.find((item) => item.id === selectedCitizen) ?? world.settlements.flatMap((item) => item.residents).find((item) => item.id === FOUNDER_ID)
          if (!resident) return null
          const core = (CORE_RESIDENT_IDS as readonly string[]).includes(resident.id)
          const updateCitizen = (patch: Partial<typeof resident>, note: string, moodName: 'Joyful' | 'Calm' | 'Curious' | 'Inspired') => {
            persist({
              ...world,
              residents: world.residents.map((item) => item.id === resident.id ? { ...item, ...patch } : item),
              settlements: world.settlements.map((settlement) => ({ ...settlement, residents: settlement.residents.map((item) => item.id === resident.id ? { ...item, ...patch } : item) })),
              bonds: bumpBond(world.bonds, 'gantry', resident.id, 4),
              mood: setMood(world.mood, moodName, note, resident.id),
            })
            recordEvent('Village', 'Citizens', note)
            autoSaveNote(`Citizen: ${resident.name}`, note, 'Village & Jobs', 'world')
            setBubble(note)
            setStatus(note)
          }
          return (
            <div className="card stack">
              <strong>Inspector: {resident.name}</strong>
              <strong>Taxes & Paystub</strong>
              <span>Lifetime Virtual Taxes Paid: {(world.citizenTaxes ?? []).find((item) => item.citizenId === resident.id)?.lifetime ?? 0}</span>
              <span>Last paycheck: Gross Pay {(world.citizenTaxes ?? []).find((item) => item.citizenId === resident.id)?.lastGross ?? 0} − Income Tax {(world.citizenTaxes ?? []).find((item) => item.citizenId === resident.id)?.lastTax ?? 0} = Net Deposit {(world.citizenTaxes ?? []).find((item) => item.citizenId === resident.id)?.lastNet ?? 0}</span>
              <span>Property levy {(world.citizenTaxes ?? []).find((item) => item.citizenId === resident.id)?.propertyLevy ?? 0} · Sales tax {(world.citizenTaxes ?? []).find((item) => item.citizenId === resident.id)?.salesTax ?? 0} · Flight tax {(world.citizenTaxes ?? []).find((item) => item.citizenId === resident.id)?.flightTax ?? 0}</span>
              <strong>Housing & Mortgage</strong>
              <span>Owned homes: {world.settlements.flatMap((settlement) => settlement.houses.filter((house) => house.residentIds.includes(resident.id)).map((house) => `${house.name} in ${settlement.name}`)).join(', ') || 'None assigned'}</span>
              <span>Mortgaged homes: {((world as WorldSave & MortgageWorld).mortgages ?? []).filter((item) => item.citizenId === resident.id || world.households.some((household) => household.id === item.householdId && household.memberIds.includes(resident.id))).map((item) => `${item.houseName} · balance ${item.balance} · ${item.status}`).join(', ') || 'None'}</span>
              {resident.id === FOUNDER_ID && <span className="mood-pill">Fictional simulated citizen & engineer</span>}
              <p style={{ margin: 0 }}>{resident.greeting}</p>
              {resident.id === FOUNDER_ID && <FounderCard world={world} persist={persist} visitSettlement={visitSettlement} setStatus={setStatus} />}
              <AlignmentEditor world={world} persist={persist} setStatus={setStatus} kind="citizen" id={resident.id} name={resident.name} />
              <div className="row">
                <button className="ghost" onClick={() => updateCitizen({ activity: 'Saying hello on the walkway', why: `Why: ${resident.name} enjoyed a friendly hello.` }, `Said hi to fictional citizen ${resident.name}.`, 'Joyful')}>Say Hi</button>
                <button className="ghost" onClick={() => updateCitizen({ activity: resident.activity || 'Sharing a village day', why: `Why: ${resident.name} described a calm fictional day.` }, `${resident.name} shared a fictional day: ${resident.activity || TILE_LABEL[resident.favorite]}.`, 'Curious')}>Ask About Day</button>
                <button className="ghost" onClick={() => updateCitizen({ activity: 'Collaborating on a village task', why: `Why: ${resident.name} helped with a shared village task.` }, `Collaborated with fictional citizen ${resident.name}.`, 'Inspired')}>Help / Collaborate</button>
                <button className="ghost" onClick={() => updateCitizen({ activity: 'Walking to the park plaza', why: `Why: ${resident.name} took a peaceful walk to the park plaza.`, favorite: 'trees' }, `Sent fictional citizen ${resident.name} to the park plaza.`, 'Calm')}>Send to Park / Plaza</button>
                <button className="ghost" onClick={() => {
                  const liaison = Object.entries(world.jobs).find(([, job]) => job.job === 'safety')
                  const note = liaison
                    ? `A fictional lost-pet and sidewalk check was routed to the Community Safety liaison. No real search, crime, or emergency was involved. ${SAFETY_EMERGENCY}`
                    : `A fictional sidewalk check was logged. Place the Village Safety Station to route the next check to the liaison. ${SAFETY_EMERGENCY}`
                  updateCitizen({ activity: 'Sidewalk and lost-pet check', why: `Why: ${resident.name} asked for a peaceful sidewalk check.` }, note, 'Calm')
                  if (liaison) {
                    persist({
                      ...worldRef.current,
                      safetyLog: [{ id: uid('safe'), at: Date.now(), kind: 'pet', text: note.slice(0, 240) }, ...worldRef.current.safetyLog].slice(0, 40),
                    })
                  }
                }}>Report Lost Pet / Sidewalk Check</button>
              </div>
              {!core && resident.id.startsWith('citizen-') && (
                <div className="row">
                  <input defaultValue={resident.role} onBlur={(event) => {
                    const role = event.target.value.trim()
                    if (!role || role.length > 48 || findPii(role).length) return
                    persist({ ...world, residents: world.residents.map((item) => item.id === resident.id ? { ...item, role } : item) })
                  }} />
                  <button className="ghost" onClick={() => {
                    persist({
                      ...world,
                      residents: world.residents.filter((item) => item.id !== resident.id),
                      households: world.households.map((house) => ({ ...house, memberIds: house.memberIds.filter((id) => id !== resident.id) })),
                      bonds: world.bonds.filter((bond) => bond.a !== resident.id && bond.b !== resident.id),
                    })
                    setSelectedCitizen('')
                    recordEvent('Village', 'Citizens', `Removed fictional citizen ${resident.name}.`)
                  }}>Remove Custom Citizen</button>
                </div>
              )}
            </div>
          )
        })()}
        <div className="row">
          <button className="primary" onClick={() => {
            if (world.residents.length >= 24) {
              setStatus('The village citizen list is full.')
              return
            }
            const used = new Set(world.residents.map((item) => item.name))
            const name = CITIZEN_NAMES.find((item) => !used.has(item)) ?? `Neighbor ${world.residents.length + 1}`
            const role = CITIZEN_ROLES[world.residents.length % CITIZEN_ROLES.length]
            const citizen = makeCitizen(name, role, world.residents.length)
            persist({
              ...world,
              residents: [...world.residents, citizen],
              households: world.households.map((house) => house.id === 'commons' ? { ...house, memberIds: [...house.memberIds, citizen.id] } : house),
              bonds: bumpBond(world.bonds, 'gantry', citizen.id, 0),
              mood: { ...world.mood, residents: { ...world.mood.residents, [citizen.id]: 'Calm' } },
              jobs: world.autoJobs ? chooseJobs({ ...world, residents: [...world.residents, citizen] }, '') : world.jobs,
            })
            recordEvent('Village', 'Citizens', `Generated fictional citizen ${citizen.name}.`)
            setStatus(`Generated fictional citizen ${citizen.name}.`)
          }}>Generate Random Citizen</button>
          <input value={citizenName} onChange={(event) => setCitizenName(event.target.value)} placeholder="Custom fictional name" />
          <select value={citizenNewRole} onChange={(event) => setCitizenNewRole(event.target.value)}>
            {CITIZEN_ROLES.map((role) => <option key={role}>{role}</option>)}
          </select>
          <button className="ghost" onClick={() => {
            const name = citizenName.trim()
            if (!name || name.length > 32 || findPii(name).length || world.residents.length >= 24) {
              setStatus('Enter a short fictional citizen name with no personal data.')
              return
            }
            const citizen = makeCitizen(name, citizenNewRole, world.residents.length)
            persist({
              ...world,
              residents: [...world.residents, citizen],
              households: world.households.map((house) => house.id === 'commons' ? { ...house, memberIds: [...house.memberIds, citizen.id] } : house),
              bonds: bumpBond(world.bonds, 'gantry', citizen.id, 0),
              mood: { ...world.mood, residents: { ...world.mood.residents, [citizen.id]: 'Calm' } },
            })
            setCitizenName('')
            recordEvent('Village', 'Citizens', `Added fictional citizen ${citizen.name}.`)
          }}>Add Custom Citizen</button>
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Families</h2>
        <p className="muted">Fictional households. Tradition notes stay respectful and non-stereotyping.</p>
        {world.households.map((house) => (
          <article className="card stack" key={house.id}>
            <strong>{house.name}</strong>
            <span>Home: {house.home} · Shared pet: {petHome(world.pets, house.petId)}</span>
            <span>{house.memberIds.map((id) => world.residents.find((item) => item.id === id)?.name ?? id).join(', ')}</span>
            <p style={{ margin: 0 }}>{house.bio}</p>
            <p className="muted">{house.traditionsNote}</p>
            {(world.seasonMemories ?? []).slice(0, 1).map((memory) => <p className="muted" key={memory.at}>{memory.text}</p>)}
            <button className="ghost" onClick={() => mood('Joyful', `Why: A Families moment with ${house.name}.`)}>Share a household moment</button>
          </article>
        ))}
        <div className="row">
          <input value={houseName} onChange={(event) => setHouseName(event.target.value)} placeholder="New household name" />
          <button className="primary" onClick={() => {
            const name = houseName.trim()
            if (!name || name.length > 40) return
            persist({ ...world, households: [...world.households, { id: uid('house'), name, memberIds: [], home: 'Open home tile', petId: '', bio: 'A fictional household created in this browser.', traditionsNote: 'Members may hold different traditions.' }].slice(0, 16) })
            setHouseName('')
          }}>Create Household</button>
        </div>
        <label className="field">Move resident
          <select onChange={(event) => {
            const [residentId, houseId] = event.target.value.split('|')
            if (!residentId || !houseId) return
            persist({
              ...world,
              households: world.households.map((house) => ({
                ...house,
                memberIds: house.id === houseId ? [...new Set([...house.memberIds.filter((id) => id !== residentId), residentId])] : house.memberIds.filter((id) => id !== residentId),
              })),
            })
          }}>
            <option value="">Choose resident and household</option>
            {world.residents.flatMap((resident) => world.households.map((house) => <option key={`${resident.id}-${house.id}`} value={`${resident.id}|${house.id}`}>{resident.name} → {house.name}</option>))}
          </select>
        </label>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Friends</h2>
        <p className="muted">{BOND_LABEL}</p>
        {world.bonds.map((bond) => {
          const other = bond.a === 'gantry' ? bond.b : bond.a
          const name = other === 'gantry' ? 'GantryVane' : world.residents.find((item) => item.id === other)?.name ?? other
          const friend = bond.b === 'gantry' ? bond.a : bond.b
          const friendName = friend === 'gantry' ? 'GantryVane' : world.residents.find((item) => item.id === friend)?.name ?? friend
          const residentMood = world.mood.residents[friend] ?? world.mood.residents[other]
          return (
            <article className="card stack" key={bond.id}>
              <strong>{name} · {friendName}</strong>
              <span>{bondLevel(bond.score)} · {bond.score}</span>
              {world.mood.enabled && residentMood && <span className="muted">Simulated mood: {residentMood}</span>}
              <div className="row">
                <button className="ghost" onClick={() => {
                  persist({ ...world, bonds: bumpBond(world.bonds, bond.a, bond.b, 6) })
                  setBubble(`Hi, ${friendName}!`)
                  mood('Joyful', `Why: A friendly hello with ${friendName}.`)
                  recordEvent('Village', 'Friends', `Said hi to ${friendName}.`)
                }}>Say Hi</button>
                <button className="ghost" onClick={() => {
                  persist({ ...world, bonds: bumpBond(world.bonds, bond.a, bond.b, 8) })
                  setBubble(`${friendName} is collaborating on a village task.`)
                }}>Collaborate</button>
                <button className="ghost" onClick={() => {
                  persist({ ...world, bonds: bumpBond(world.bonds, bond.a, bond.b, 10), stewardship: { ...world.stewardship, harmony: Math.min(100, world.stewardship.harmony + 2) } })
                  setBubble(`Park hangout with ${friendName}.`)
                  mood('Joyful', `Why: A park hangout with ${friendName}.`)
                }}>Park Hangout</button>
              </div>
            </article>
          )
        })}
      </section>

      <section className="panel stack" id="values-traditions">
        <h2 style={{ margin: 0 }}>Values & Traditions</h2>
        <div className="banner warn"><strong>{VALUES_NOTE}</strong></div>
        <p>Default fictional tradition: Path of Shared Stewardship.</p>
        <ul>{TENETS.map((item) => <li key={item}>{item}</li>)}</ul>
        <div className="row">
          {STUDY_LENSES.map((item) => (
            <button key={item.id} className={`chip ${world.lens === item.id ? 'active' : ''}`} onClick={() => {
              persist({ ...world, lens: item.id })
              mood(item.id === 'cosmic' ? 'Curious' : 'Thoughtful', `Why: The study lens is now ${item.name}.`)
            }}>{item.name}</button>
          ))}
        </div>
        <p>{lens.summary}</p>
        <button className="ghost" onClick={() => openKnowledge(lens.knowledgeHint)}>Open Knowledge Hub</button>
        <h3 style={{ margin: 0 }}>Seasonal Traditions</h3>
        <p className="muted">Community gatherings for {world.seasonId}. Optional, respectful, and separate from the study reader.</p>
        {allTraditions(world).filter((item) => item.season === world.seasonId).map((item) => (
          <article className="card stack" key={`values-${item.id}`}>
            <strong>{item.name}</strong>
            <span>{item.description}</span>
            <span className="muted">{item.meal} · {item.decoration} · {item.activity}</span>
          </article>
        ))}
        {globalThemeCards(world.settlements.find((item) => item.id === world.activeSettlementId) ?? world.settlements[0]).map((card) => (
          <p className="muted" key={`${card.season}-${card.title}`}>{card.season}: {card.title}. {card.note}</p>
        ))}
        <h3 style={{ margin: 0 }}>+ Add Custom Tradition</h3>
        <div className="row">
          <input value={traditionName} onChange={(event) => setTraditionName(event.target.value)} placeholder="Tradition name" aria-label="Tradition name" />
          <select value={traditionSeason} onChange={(event) => setTraditionSeason(event.target.value as SeasonId)}>{SEASON_IDS.map((season) => <option key={season}>{season}</option>)}</select>
          <input value={traditionPlaces} onChange={(event) => setTraditionPlaces(event.target.value)} placeholder="Towns or countries" aria-label="Tradition places" />
          <input value={traditionNote} onChange={(event) => setTraditionNote(event.target.value)} placeholder="Description" aria-label="Tradition description" />
          <input value={traditionMeal} onChange={(event) => setTraditionMeal(event.target.value)} placeholder="Food or meal pairing" aria-label="Tradition meal" />
          <select value={traditionDecor} onChange={(event) => setTraditionDecor(event.target.value as Decoration)}>{DECORATIONS.map((item) => <option key={item}>{item}</option>)}</select>
          <input value={traditionActivity} onChange={(event) => setTraditionActivity(event.target.value)} placeholder="Community activity" aria-label="Tradition activity" />
          <button className="primary" onClick={() => {
            const result = addCustomTradition(world, { name: traditionName, season: traditionSeason, places: traditionPlaces, description: traditionNote, meal: traditionMeal, decoration: traditionDecor, activity: traditionActivity })
            if (result.error || !result.world) { setStatus(result.error || 'Could not save that tradition.'); return }
            persist(result.world)
            setTraditionName('')
            recordEvent('Village', 'Traditions', `Added fictional tradition ${traditionName}.`)
            setStatus(`Saved fictional tradition ${traditionName}.`)
          }}>+ Add Custom Tradition</button>
        </div>
        <h3 style={{ margin: 0 }}>Daily Practice / Community Moments</h3>
        <div className="row">
          {DAILY_PRACTICES.map((item) => (
            <button key={item} className="ghost" onClick={() => {
              persist({ ...world, reflections: [{ at: Date.now(), text: item }, ...world.reflections].slice(0, 30), stewardship: { ...world.stewardship, harmony: Math.min(100, world.stewardship.harmony + 1) } })
              recordEvent('Village', 'Traditions', item)
              autoSaveNote(item, `${item}. Fictional community practice.`, 'Learning', 'world')
              mood(item.includes('Study') ? 'Thoughtful' : 'Calm', `Why: ${item}.`)
            }}>{item}</button>
          ))}
        </div>
        <button className="ghost" onClick={() => { window.location.hash = '#/village-gov' }}>Open Village Gov</button>
      </section>

      <SacredReader
        bookmarks={world.bookmarks}
        passagesStudied={world.passagesStudied}
        booksExplored={world.booksExplored}
        onBookmarks={(bookmarks) => persist({ ...worldRef.current, bookmarks })}
        onStudy={(study) => persist({ ...worldRef.current, passagesStudied: study.passagesStudied, booksExplored: study.booksExplored })}
        onRead={() => mood('Calm', 'Why: A quiet reading moment in the Sacred Texts reader.')}
      />

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Fossil Pavilion</h2>
        <p>Fossils Cataloged: {world.fossils.length} / 10</p>
        {digReady && !world.fossils.includes(digReady) && (
          <button className="primary" onClick={() => {
            const site = FOSSIL_SITES.find((item) => item.id === digReady)
            if (!site) return
            persist({ ...world, fossils: [...world.fossils, site.id] })
            award(6)
            mood('Inspired', `Why: A gentle brush-and-excavate step cataloged ${site.taxa}.`)
            recordEvent('Globe', 'Fossils', `Cataloged ${site.name} with careful preservation.`)
            autoSaveNote(`Fossil: ${site.name}`, `${site.taxa}. ${site.note}`, 'Learning', 'world')
            setDigReady('')
          }}>Gentle Brush & Excavate</button>
        )}
        {FOSSIL_SITES.filter((site) => world.fossils.includes(site.id) || fossilCard?.id === site.id).map((site) => (
          <article className="card stack" key={site.id}>
            <strong>{site.taxa}</strong>
            <span>{site.period} · {site.age}</span>
            <span>{site.diet} · {site.size}</span>
            <span>{site.name} · {site.region}</span>
            <p style={{ margin: 0 }}>{site.note}</p>
            <button className="ghost" onClick={() => speakAloud(site.note, loadVoicePrefs())}>Read Aloud</button>
          </article>
        ))}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Virtual Economy & Patrons</h2>
        <div className="banner warn"><strong>{ECONOMY_BANNER}</strong></div>
        <p className="muted">Three fictional tiers use Virtual Civic Credits only.</p>
        {(['Mega-Founder', 'Local Builder'] as const).map((tier) => (
          <div className="stack" key={tier}>
            <h3 style={{ margin: 0 }}>{tier === 'Mega-Founder' ? 'Mega-Founders / Billionaires Tier' : 'Local Millionaires & Small-Business Builders Tier'}</h3>
            {world.economy.patrons.filter((patron) => patron.tier === tier).map((patron) => (
              <article className="card stack" key={patron.id}>
                <strong>{patron.name}</strong>
                <span>{patron.focus}</span>
                <span>Virtual Endowment: {patron.endowment} Virtual Civic Credits</span>
                <span>Transparency Pledge: {patron.pledge} · Civic contribution rate: {patron.contributionRate}% · Impact Score: {patron.impact}</span>
                <label className="field">Contribution rate
                  <input type="range" min={0} max={30} value={patron.contributionRate} onChange={(event) => persist({ ...world, economy: { ...world.economy, patrons: world.economy.patrons.map((item) => item.id === patron.id ? { ...item, contributionRate: Number(event.target.value) } : item) } })} />
                </label>
                <button className="ghost" onClick={() => persist({ ...world, economy: { ...world.economy, patrons: world.economy.patrons.filter((item) => item.id !== patron.id) } })}>Remove fictional patron</button>
              </article>
            ))}
          </div>
        ))}
        <h3 style={{ margin: 0 }}>Everyday Residents & Families Tier</h3>
        <p>{fairnessOverview(world.economy, world.residents.length, world.households.length)}</p>
        <p className="muted">Everyday citizen roles in this fictional tier: {[...new Set(world.residents.map((item) => item.role))].slice(0, 12).join(', ')}.</p>
        {world.residents.map((resident) => <div className="card" key={resident.id}>{resident.name} · {resident.role} · {jobTitle(world.jobs[resident.id]?.job ?? 'explorer')}</div>)}
        <div className="row">
          <select value={pitch} onChange={(event) => setPitch(event.target.value)}>
            {[...MEGA_PITCHES, ...LOCAL_PITCHES].map((item) => <option key={item}>{item}</option>)}
          </select>
          <button className="primary" onClick={() => {
            const patron = world.economy.patrons.find((item) => pitch.includes('Neighborhood') || pitch.includes('Pet park') || pitch.includes('tune-up') || pitch.includes('coding') || pitch.includes('dinner') ? item.tier === 'Local Builder' : item.tier === 'Mega-Founder') ?? world.economy.patrons[0]
            const result = applyGrant(world.economy, patron.id, pitch)
            if ('error' in result) {
              setStatus(result.error)
              return
            }
            persist({
              ...world,
              economy: result.state,
              posts: [{ id: uid('post'), author: patron.name, text: `${result.record.decision}: ${pitch}`, reply: result.record.rationale, at: Date.now() }, ...world.posts].slice(0, 40),
            })
            recordEvent('Village', 'Economy', `${result.record.decision}: ${result.record.rationale}`)
            autoSaveNote(`Grant: ${pitch}`, result.record.rationale, 'Village & Jobs', 'world')
          }}>Pitch project</button>
          <button className="ghost" onClick={() => {
            const patron = world.economy.patrons.find((item) => item.tier === 'Local Builder')
            if (!patron) return
            const result = applyGrant(world.economy, patron.id, 'Sponsor Village Event')
            if ('error' in result) return
            persist({ ...world, economy: result.state, posts: [{ id: uid('post'), author: patron.name, text: 'Sponsored a village event', reply: result.record.rationale, at: Date.now() }, ...world.posts].slice(0, 40) })
            recordEvent('Village', 'Economy', 'A local builder sponsored a village event.')
          }}>Sponsor Village Event</button>
          <button className="ghost" onClick={() => {
            const patron = world.economy.patrons.find((item) => item.id === 'priya') ?? world.economy.patrons.find((item) => item.tier === 'Local Builder')
            if (!patron) return
            const result = applyGrant(world.economy, patron.id, 'Small-Business Grant / Mentorship')
            if ('error' in result) return
            persist({ ...world, economy: result.state })
            recordEvent('Village', 'Economy', result.record.rationale)
          }}>Small-Business Grant / Mentorship</button>
        </div>
        <div className="row">
          <input value={patronName} onChange={(event) => setPatronName(event.target.value)} placeholder="Custom fictional patron" />
          <input value={patronFocus} onChange={(event) => setPatronFocus(event.target.value)} placeholder="Focus area" />
          <select value={patronTier} onChange={(event) => setPatronTier(event.target.value as Patron['tier'])}>
            <option>Mega-Founder</option>
            <option>Local Builder</option>
          </select>
          <button className="ghost" onClick={() => {
            const name = patronName.trim()
            if (!name || name.length > 40) return
            const patron: Patron = { id: uid('patron'), name, tier: patronTier, focus: patronFocus.trim() || 'Community projects', endowment: patronTier === 'Mega-Founder' ? 400 : 80, pledge: 'Draft', contributionRate: 10, impact: 30 }
            persist({ ...world, economy: { ...world.economy, patrons: [...world.economy.patrons, patron].slice(0, 24) } })
            setPatronName('')
          }}>Add fictional patron</button>
        </div>
        <div className="card stack">
          <strong>Civic Accountability & Wealth Trade-offs</strong>
          <p style={{ margin: 0 }}>Transparency reports, public-good matching, and an optional progressive virtual civic contribution can be discussed in Village Gov. The model stays educational and balanced.</p>
          <button className="ghost" onClick={() => { window.location.hash = '#/village-gov' }}>Open Village Gov</button>
          <button className="ghost" onClick={() => { window.location.hash = '#/business' }}>Open Business Studio</button>
        </div>
        <h3 style={{ margin: 0 }}>{world.townName || world.name} Town Square</h3>
        <p className="muted">Local Simulated Community Characters (Not Real People or External Social Network).</p>
        {world.posts.map((post) => <div className="card" key={post.id}><strong>{post.author}</strong><p style={{ margin: '6px 0 0' }}>{post.text}</p><span className="muted">{post.reply}</span></div>)}
      </section>

      <section className="panel stack" id="mythic-lore">
        <h2 style={{ margin: 0 }}>World Architect & Mythic Lore</h2>
        <div className="banner warn"><strong>Creative sandbox & fictional mythology only — GantryVane is software, never a deity, and does not ask for worship or replace any real-world faith.</strong></div>
        <label className="field">Sun Angle / Time of Day: {world.architect.hour}
          <input type="range" min={0} max={23} value={world.architect.hour} onChange={(event) => persist({ ...world, architect: { ...world.architect, hour: Number(event.target.value) } })} />
        </label>
        <label className="field">Season / Climate theme
          <select value={world.architect.season} onChange={(event) => persist({ ...world, architect: { ...world.architect, season: event.target.value } })}>
            {['Mild spring', 'Clear summer', 'Golden autumn', 'Quiet winter'].map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="field">Cloud Cover: {world.architect.clouds}
          <input type="range" min={0} max={100} value={world.architect.clouds} onChange={(event) => persist({ ...world, architect: { ...world.architect, clouds: Number(event.target.value) } })} />
        </label>
        <label className="field">Starfield Brightness: {world.architect.stars}
          <input type="range" min={0} max={100} value={world.architect.stars} onChange={(event) => persist({ ...world, architect: { ...world.architect, stars: Number(event.target.value) } })} />
        </label>
        <label className="field">Peaceful Ambient Weather
          <select value={world.architect.weather} onChange={(event) => persist({ ...world, architect: { ...world.architect, weather: event.target.value } })}>
            {['Gentle breeze', 'Gentle rain', 'Fireflies', 'Clear sky'].map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <h3 style={{ margin: 0 }}>Fictional Folklore / Mythology</h3>
        <input value={loreTitle} onChange={(event) => setLoreTitle(event.target.value)} placeholder="Legend title" />
        <textarea value={loreBody} onChange={(event) => setLoreBody(event.target.value)} placeholder="A star-weaver who lights the lanterns, or a tide-keeper from Veridia Prime." />
        <button className="primary" onClick={() => {
          const title = loreTitle.trim()
          const body = loreBody.trim()
          if (!title || !body || title.length > 60 || body.length > 600) {
            setStatus('Enter a short fictional legend.')
            return
          }
          if (/\b(worship me|i am god|obey me|pray to me)\b/i.test(`${title} ${body}`)) {
            setStatus('Lore cannot claim divine authority or ask for worship.')
            return
          }
          persist({ ...world, lore: [{ id: uid('lore'), title, body }, ...world.lore].slice(0, 20) })
          recordEvent('Village', 'Lore', `Saved fictional folklore: ${title}`)
          autoSaveNote(title, `Fictional Folklore / Mythology. ${body}`, 'Ideas', 'world')
          setLoreTitle('')
          setLoreBody('')
        }}>Save legend</button>
        {world.lore.map((item) => (
          <article className="card stack" key={item.id}>
            <strong>{item.title}</strong>
            <span className="muted">Fictional Folklore / Mythology</span>
            <p style={{ margin: 0 }}>{item.body}</p>
            <button className="ghost" onClick={() => persist({ ...world, lore: world.lore.filter((entry) => entry.id !== item.id) })}>Delete legend</button>
          </article>
        ))}
        <div className="row">
          <button className="ghost" onClick={() => setView('village')}>Open Values & Traditions</button>
          <button className="ghost" onClick={() => { setView('space'); setSpaceTab('other') }}>Open Other Worlds</button>
        </div>
      </section>

      {view === 'village' && <DramaPanel world={world} persist={persist} setStatus={setStatus} />}

      {view === 'village' && <EconomyPanel world={world} persist={persist} setStatus={setStatus} />}

      {view === 'village' && (
        <section className="panel stack" id="safety-panel">
          <h2 style={{ margin: 0 }}>Village Safety / Local Police</h2>
          <div className="banner warn"><strong>{SAFETY_BANNER}</strong></div>
          <div className="banner warn"><strong>Emergency Notice:</strong> {SAFETY_EMERGENCY}</div>
          <p className="muted">Community Safety Officer rounds are peaceful and fictional. No weapons, arrests, surveillance, facial recognition, profiling, or automated dispatch are simulated.</p>
          <p>Station tiles: {world.tiles.flat().filter((tile) => tile === 'station').length}. Assigned officers: {Object.values(world.jobs).filter((job) => job.job === 'safety').length}.</p>
          <p>{schoolWeatherNote(placeWeather(world as WorldSave & WeatherWorld, world.activeSettlementId)?.kind)} {placeWeather(world as WorldSave & WeatherWorld, world.activeSettlementId)?.maintenance ? `Community Safety can help town crews with ${placeWeather(world as WorldSave & WeatherWorld, world.activeSettlementId)?.maintenance}.` : 'No weather maintenance is waiting.'}</p>
          <div className="row">
            {SAFETY_ACTIONS.map((action) => (
              <button key={action.id} className="ghost" onClick={() => {
                const entry = { id: uid('safe'), at: Date.now(), kind: action.id, text: action.text }
                persist({ ...world, safetyLog: [entry, ...world.safetyLog].slice(0, 40) })
                recordEvent('Village', 'Safety', action.text)
                autoSaveNote(action.label, `${SAFETY_BANNER} ${action.text} ${SAFETY_EMERGENCY}`, 'Village & Jobs', 'world')
                if (action.id === 'mediate') {
                  const civicNow = loadCivic(world)
                  const proposals = civicNow.proposals.some((item) => item.title === SAFETY_PROPOSAL)
                    ? civicNow.proposals
                    : [{ id: uid('prop'), title: SAFETY_PROPOSAL, status: 'open' as const, votes: {} }, ...civicNow.proposals]
                  saveCivic({ ...civicNow, proposals })
                  recordEvent('Civic', 'Safety', 'Logged a fictional neighbor mediation for the Village Gov proposal list.')
                }
                pushLog(action.text)
                setBubble(action.text)
                setStatus(action.text)
              }}>{action.label}</button>
            ))}
          </div>
          {world.safetyLog.slice(0, 6).map((item) => <div className="card" key={item.id}>{item.text}</div>)}
          <button className="ghost" onClick={() => { window.location.hash = '#/village-gov' }}>Open Village Gov</button>
        </section>
      )}

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Stage card</h2>
        <strong>{stage.name}</strong>
        <p>Neighborhood → Town → City → Metro Region → Orbital Hub. {world.progress.xp} local progress points.</p>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Village Roles Roster</h2>
        <p className="muted">Local Simulation Autonomy (Rule-Based Scoring, Not Real Employment or AGI).</p>
        <label className="row"><input type="checkbox" checked={world.autoJobs} onChange={(event) => persist({ ...world, autoJobs: event.target.checked })} /> Auto-Choose</label>
        <button className="ghost" onClick={() => persist({ ...world, jobs: chooseJobs(world, '') })}>Re-evaluate Jobs Now</button>
        {Object.entries(world.jobs).map(([id, job]) => (
          <article className="card stack" key={id}>
            <span>{id === 'gantry' ? 'GantryVane' : world.residents.find((item) => item.id === id)?.name ?? id}: {jobTitle(job.job)} · {job.reason}{job.locked ? ' · Pinned' : ''}</span>
            <div className="row">
              <select value={job.job} onChange={(event) => {
                const nextJob = event.target.value as JobId
                const landmark = JOBS.find((item) => item.id === nextJob)?.landmark ?? job.landmark
                persist({ ...world, jobs: { ...world.jobs, [id]: { ...job, job: nextJob, landmark, locked: true, reason: `${id === 'gantry' ? 'GantryVane' : world.residents.find((item) => item.id === id)?.name ?? id} was pinned to ${jobTitle(nextJob)}.` } } })
              }}>
                {JOBS.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
              </select>
              <button className="ghost" onClick={() => persist({ ...world, jobs: { ...world.jobs, [id]: { ...job, locked: !job.locked } } })}>{job.locked ? 'Unpin' : 'Pin / Lock'}</button>
            </div>
          </article>
        ))}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Pets</h2>
        <PetForm onAdd={(pet) => persist({ ...world, pets: [...world.pets, pet].slice(0, 8) })} />
        {world.pets.map((pet) => (
          <article className="card row" key={pet.id}>
            <span>{pet.name} · {pet.species}</span>
            <button className="ghost" onClick={() => { pushLog(`Cared for ${pet.name}.`); mood('Joyful', `Why: ${pet.name} received gentle care.`) }}>Pet</button>
            <button className="ghost" onClick={() => mood('Joyful', `Why: ${pet.name} was fed in the local simulation.`)}>Feed</button>
          </article>
        ))}
      </section>
      </>}

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>GPS travel log</h2>
        <div className="row">
          {(['All', 'Earth', 'Space'] as const).map((item) => <button key={item} className={`chip ${gpsFilter === item ? 'active' : ''}`} onClick={() => setGpsFilter(item)}>{item}</button>)}
          <input value={gpsQuery} onChange={(event) => setGpsQuery(event.target.value)} placeholder="Search travel log" />
          <button className="ghost" onClick={() => download('gantryvane-simulated-track.json', JSON.stringify({ format: 'gantryvane-gps', version: 1, waypoints: world.gps }, null, 2), 'application/json')}>Export Track JSON</button>
          <button className="ghost" onClick={() => download('gantryvane-simulated-track.gpx', exportGpx(world.gps), 'application/gpx+xml')}>Export GPX</button>
          {!confirmClear ? <button className="ghost" onClick={() => setConfirmClear(true)}>Clear History</button> : <button className="ghost" onClick={() => { persist({ ...world, gps: [] }); setConfirmClear(false) }}>Confirm clear history</button>}
        </div>
        {gpsRows.map((item, index) => <div className="card" key={item.id}>{index + 1}. {item.name} · {item.domain} · {item.lat !== null && item.lon !== null ? formatLatLon(item.lat, item.lon) : item.body}</div>)}
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>World Activity Log</h2>
        {log.map((line, index) => <div className="card" key={`${index}-${line}`}>{line}</div>)}
        <div className="row">
          <button className="ghost" onClick={() => download('gantryvane-world.json', JSON.stringify({ ...world, civic: loadCivic(world), backup: backupBundle() }, null, 2), 'application/json')}>Export World JSON</button>
          <label className="ghost file-btn">Import World JSON
            <input type="file" accept="application/json,.json" onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (!file) return
              void file.text().then((raw) => {
                const parsed = parseWorldSave(raw)
                if (parsed.error || !parsed.world) {
                  setStatus(parsed.error ?? 'Import failed.')
                  return
                }
                persist(parsed.world)
                saveAstroStudied(parsed.world.astroStudied)
              })
            }} />
          </label>
        </div>
      </section>
      {status && <p className="muted">{status}</p>}
      <p className="muted">{PEACE_BANNER} Open Village Gov for the conflict-resolution simulator.</p>
    </div>
  )
}

function statePoints(world: WorldSave, stateId: string, project: (item: WorldSave['settlements'][number]) => { x: number; y: number } | null): { x: number; y: number }[] {
  const state = (world.fictionalStates ?? []).find((item) => item.id === stateId)
  if (!state) return []
  return state.settlementIds.flatMap((id) => {
    const settlement = world.settlements.find((item) => item.id === id)
    if (!settlement) return []
    const point = project(settlement)
    return point ? [point] : []
  })
}

function stateLabelAnchor(points: { x: number; y: number }[]): { x: number; y: number } | null {
  if (!points.length) return null
  const top = points.reduce((best, point) => point.y < best.y ? point : best)
  const x = points.reduce((sum, point) => sum + point.x, 0) / points.length
  return { x, y: top.y - 20 }
}

function drawHull(ctx: CanvasRenderingContext2D, hull: { x: number; y: number }[], color: string) {
  if (hull.length < 2) return
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(hull[0].x, hull[0].y)
  for (const point of hull.slice(1)) ctx.lineTo(point.x, point.y)
  ctx.closePath()
  ctx.fillStyle = `${color}33`
  ctx.fill()
  ctx.strokeStyle = color
  ctx.lineWidth = 2
  ctx.globalAlpha = 0.85
  ctx.stroke()
  ctx.restore()
}

function mapLabelSize(canvas: HTMLCanvasElement): number {
  const scale = canvas.clientWidth > 0 ? canvas.width / canvas.clientWidth : 1
  return Math.max(12, Math.round(12 * scale))
}

function drawStateLabel(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, label: string, labelAt: { x: number; y: number } | null, placed?: { x: number; y: number; w: number; h: number }[]): boolean {
  if (!labelAt) return false
  const size = mapLabelSize(canvas)
  ctx.save()
  ctx.font = `${size}px sans-serif`
  const width = ctx.measureText(label).width + 8
  const height = size + 6
  const x = Math.max(4, Math.min(canvas.width - width - 4, labelAt.x - width / 2))
  const y = Math.max(height, Math.min(canvas.height - 6, labelAt.y))
  const box = { x, y: y - height + 4, w: width, h: height }
  if (placed?.some((item) => box.x < item.x + item.w && box.x + box.w > item.x && box.y < item.y + item.h && box.y + box.h > item.y)) {
    ctx.restore()
    return false
  }
  ctx.fillStyle = 'rgba(8, 16, 28, 0.86)'
  ctx.fillRect(box.x, box.y, box.w, box.h)
  ctx.fillStyle = '#f4f7fb'
  ctx.fillText(label, x + 4, y)
  ctx.restore()
  placed?.push(box)
  return true
}

function drawRegionStateBorders(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, current: WorldSave, labels = false) {
  for (const state of current.fictionalStates ?? []) {
    const points = statePoints(current, state.id, (item) => {
      if (!settlementMatchesFilter(item, current.worldMapFilter || 'Home Region (Brightvane)')) return null
      return mapPoint(current, item, canvas.width, canvas.height)
    })
    if (!points.length) continue
    if (!labels) drawHull(ctx, expandHull(convexHull(points), 26), state.color)
    else drawStateLabel(ctx, canvas, state.name, stateLabelAnchor(points))
  }
}

function drawGlobeStateBorders(canvas: HTMLCanvasElement, current: WorldSave, yaw: number, pitch: number, zoom: number) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  for (const state of current.fictionalStates ?? []) {
    const points = statePoints(current, state.id, (item) => {
      const point = projectGlobePoint(canvas, item.lat, item.lon, yaw, pitch, zoom)
      return point.visible ? { x: point.x, y: point.y } : null
    })
    if (!points.length) continue
    drawHull(ctx, expandHull(convexHull(points), 18), state.color)
  }
  drawGlobeStateLegend(canvas, current)
}

function drawGlobeStateLegend(canvas: HTMLCanvasElement, current: WorldSave) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const states = (current.fictionalStates ?? []).filter((state) => state.countryId === 'brightvane-region')
  if (!states.length) return
  const size = mapLabelSize(canvas)
  const row = size + 8
  ctx.save()
  ctx.font = `${size}px sans-serif`
  const width = Math.max(...states.map((state) => ctx.measureText(state.name).width)) + size + 16
  const x = Math.max(8, canvas.width - width - 12)
  let y = canvas.height - 28 - states.length * row
  for (const state of states) {
    ctx.fillStyle = 'rgba(8, 16, 28, 0.9)'
    ctx.fillRect(x, y, width, row - 2)
    ctx.fillStyle = state.color
    ctx.fillRect(x + 6, y + 6, size - 4, size - 4)
    ctx.fillStyle = '#f4f7fb'
    ctx.fillText(state.name, x + size + 8, y + size)
    y += row
  }
  ctx.restore()
}

function regionStateHit(world: WorldSave, x: number, y: number, width: number, height: number): string {
  if (world.showStateBorders === false) return ''
  for (const state of world.fictionalStates ?? []) {
    const points = statePoints(world, state.id, (item) => mapPoint(world, item, width, height))
    const label = stateLabelPoint(points)
    if (label && Math.hypot(label.x - x, label.y - y) < 28) return state.id
    if (pointInHull(x, y, expandHull(convexHull(points), 26))) return state.id
  }
  return ''
}

function globeStateHit(canvas: HTMLCanvasElement, world: WorldSave, x: number, y: number, yaw: number, pitch: number, zoom: number): string {
  for (const state of world.fictionalStates ?? []) {
    const points = statePoints(world, state.id, (item) => {
      const point = projectGlobePoint(canvas, item.lat, item.lon, yaw, pitch, zoom)
      return point.visible ? { x: point.x, y: point.y } : null
    })
    const label = stateLabelPoint(points)
    if (label && Math.hypot(label.x - x, label.y - y) < 24) return state.id
  }
  return ''
}

function regionPoint(item: { lat: number; lon: number }, width: number, height: number): { x: number; y: number } {
  const x = ((item.lon + 34.6) / 2.6) * width
  const y = ((19.6 - item.lat) / 2.4) * height
  return { x: Math.max(36, Math.min(width - 36, x)), y: Math.max(28, Math.min(height - 28, y)) }
}

function worldPoint(item: { lat: number; lon: number }, width: number, height: number): { x: number; y: number } {
  const x = ((item.lon + 180) / 360) * width
  const y = ((90 - item.lat) / 180) * height
  return { x: Math.max(18, Math.min(width - 18, x)), y: Math.max(18, Math.min(height - 18, y)) }
}

function mapPoint(world: WorldSave, item: { lat: number; lon: number }, width: number, height: number): { x: number; y: number } {
  return world.worldMapFilter && world.worldMapFilter !== 'Home Region (Brightvane)' ? worldPoint(item, width, height) : regionPoint(item, width, height)
}

function regionHit(world: WorldSave, x: number, y: number, width: number, height: number): string {
  const visible = world.settlements.filter((item) => settlementMatchesFilter(item, world.worldMapFilter || 'Home Region (Brightvane)'))
  const hit = visible.find((item) => {
    const point = mapPoint(world, item, width, height)
    return Math.hypot(point.x - x, point.y - y) < 22
  })
  return hit?.id ?? ''
}

function allianceCurvePoints(canvas: HTMLCanvasElement, from: { lat: number; lon: number }, to: { lat: number; lon: number }, yaw: number, pitch: number, zoom: number): { x: number; y: number }[] {
  const start = projectGlobePoint(canvas, from.lat, from.lon, yaw, pitch, zoom)
  const end = projectGlobePoint(canvas, to.lat, to.lon, yaw, pitch, zoom)
  if (!start.visible || !end.visible) return []
  const cx = canvas.width / 2
  const cy = canvas.height / 2
  const mx = (start.x + end.x) / 2
  const my = (start.y + end.y) / 2
  let dx = mx - cx
  let dy = my - cy
  const len = Math.hypot(dx, dy)
  if (len < 1) {
    dx = 0
    dy = -1
  } else {
    dx /= len
    dy /= len
  }
  const span = Math.hypot(end.x - start.x, end.y - start.y)
  const lift = Math.max(46, Math.min(128, span * 0.7 + 28))
  const ctrl = { x: mx + dx * lift, y: my + dy * lift }
  const points: { x: number; y: number }[] = []
  for (let step = 0; step <= 24; step += 1) {
    const t = step / 24
    const u = 1 - t
    points.push({
      x: u * u * start.x + 2 * u * t * ctrl.x + t * t * end.x,
      y: u * u * start.y + 2 * u * t * ctrl.y + t * t * end.y,
    })
  }
  return points
}

function nearestSettlementPin(world: WorldSave, lat: number, lon: number): string {
  let best = ''
  let bestScore = Infinity
  for (const item of world.settlements) {
    const limit = isGlobalSettlement(item) ? 2.8 : 0.42
    const distance = Math.hypot(item.lat - lat, item.lon - lon)
    if (distance < limit && distance < bestScore) {
      best = item.id
      bestScore = distance
    }
  }
  return best
}

function drawGlobeRegionInset(canvas: HTMLCanvasElement, current: WorldSave) {
  if (current.showFlightPaths === false || !current.settlements.length) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const narrow = canvas.clientWidth > 0 && canvas.clientWidth < 520
  const width = narrow ? canvas.width - 24 : Math.min(250, canvas.width - 24)
  const height = narrow ? 210 : 148
  const left = 12
  const top = narrow ? 10 : canvas.height - height - 28
  ctx.fillStyle = 'rgba(8, 16, 28, 0.88)'
  ctx.fillRect(left, top, width, height)
  ctx.strokeStyle = '#f0b429'
  ctx.strokeRect(left, top, width, height)
  ctx.fillStyle = '#f0e0a0'
  ctx.font = narrow ? '22px sans-serif' : '11px sans-serif'
  ctx.fillText('Fictional Brightvane Region demo routes', left + 10, top + (narrow ? 28 : 16))
  const point = (item: { lat: number; lon: number }) => ({
    x: left + 28 + ((item.lon + 34.6) / 2.6) * (width - 70),
    y: top + (narrow ? 48 : 28) + ((19.6 - item.lat) / 2.4) * (height - (narrow ? 70 : 42)),
  })
  current.flights.forEach((flight, index) => {
    const fromAirport = current.airports.find((item) => item.code === flight.from)
    const toAirport = current.airports.find((item) => item.code === flight.to)
    const from = current.settlements.find((item) => item.id === fromAirport?.settlementId)
    const to = current.settlements.find((item) => item.id === toAirport?.settlementId)
    if (!from || !to) return
    const a = point(from)
    const b = point(to)
    ctx.strokeStyle = 'rgba(240, 180, 41, 0.95)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    for (let step = 0; step <= 12; step += 1) {
      const sample = flightArcPoint(a, b, step / 12)
      if (step === 0) ctx.moveTo(sample.x, sample.y)
      else ctx.lineTo(sample.x, sample.y)
    }
    ctx.stroke()
    if (!current.pauseFlights && flight.status === 'In Flight') {
      const t = (performance.now() / 4800 + index * 0.17) % 1
      const sample = flightArcPoint(a, b, t)
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(sample.x, sample.y, 2.4, 0, Math.PI * 2)
      ctx.fill()
    }
  })
  for (const item of current.settlements) {
    const sample = point(item)
    ctx.fillStyle = item.id === current.activeSettlementId ? '#f0b429' : isDesertSettlement(item) ? '#e0a15a' : '#7ee0a3'
    ctx.beginPath()
    ctx.arc(sample.x, sample.y, narrow ? 7 : 4, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.font = narrow ? '18px sans-serif' : '10px sans-serif'
    ctx.fillText(item.name, sample.x + 8, sample.y + 4)
  }
  if (current.showAllianceArcs !== false) {
    ctx.save()
    ctx.beginPath()
    ctx.rect(left, top, width, height)
    ctx.clip()
    ctx.setLineDash([6, 4])
    ctx.lineWidth = narrow ? 3 : 2.2
    for (const arc of allianceArcPairs(current)) {
      const a = point(arc.from)
      const b = point(arc.to)
      const mx = (a.x + b.x) / 2
      const my = (a.y + b.y) / 2 - Math.max(14, Math.hypot(b.x - a.x, b.y - a.y) * 0.28)
      ctx.strokeStyle = arc.color
      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.quadraticCurveTo(mx, my, b.x, b.y)
      ctx.stroke()
    }
    ctx.restore()
  }
}

function flightArcPoint(a: { x: number; y: number }, b: { x: number; y: number }, t: number): { x: number; y: number } {
  const mx = (a.x + b.x) / 2
  const my = (a.y + b.y) / 2 - Math.max(28, Math.hypot(b.x - a.x, b.y - a.y) * 0.22)
  const x = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * mx + t * t * b.x
  const y = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * my + t * t * b.y
  return { x, y }
}

function drawPlane(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.fillStyle = 'rgba(8, 16, 28, 0.28)'
  ctx.beginPath()
  ctx.ellipse(3, 8, 9, 3, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#f4f7fb'
  ctx.beginPath()
  ctx.moveTo(10, 0)
  ctx.lineTo(-8, 5)
  ctx.lineTo(-4, 0)
  ctx.lineTo(-8, -5)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawVillagePlanes(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, current: WorldSave, cell: number, playing: boolean) {
  if (current.pauseFlights || !playing) return
  const runwayRow = current.tiles.findIndex((row) => row.includes('runway') || row.includes('seaplane'))
  if (runwayRow < 0) return
  const runwayCol = current.tiles[runwayRow].findIndex((tile) => tile === 'runway' || tile === 'seaplane')
  if (runwayCol < 0) return
  const activeTrip = current.trips.find((trip) => trip.status === 'In Transit' && (trip.from === current.activeSettlementId || trip.to === current.activeSettlementId))
  const localFlight = current.flights.find((flight) => {
    const airport = current.airports.find((item) => item.settlementId === current.activeSettlementId)
    return airport && (flight.from === airport.code || flight.to === airport.code) && (flight.status === 'In Flight' || flight.status === 'Boarding')
  })
  if (!activeTrip && !localFlight) return
  const t = activeTrip ? tripProgress(activeTrip) : (performance.now() / 4200) % 1
  const startX = (runwayCol + 0.5) * cell
  const startY = (runwayRow + 0.5) * cell
  const endX = activeTrip?.to === current.activeSettlementId ? startX : canvas.width * 0.82
  const endY = activeTrip?.to === current.activeSettlementId ? startY : cell * 0.8
  const fromX = activeTrip?.to === current.activeSettlementId ? canvas.width * 0.18 : startX
  const fromY = activeTrip?.to === current.activeSettlementId ? cell * 0.7 : startY
  const point = flightArcPoint({ x: fromX, y: fromY }, { x: endX, y: endY }, t)
  const next = flightArcPoint({ x: fromX, y: fromY }, { x: endX, y: endY }, Math.min(1, t + 0.02))
  drawPlane(ctx, point.x, point.y, Math.atan2(next.y - point.y, next.x - point.x))
}

function drawRegion(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, current: WorldSave, playing: boolean) {
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.fillStyle = '#102033'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  if (current.showStateBorders !== false) drawRegionStateBorders(ctx, canvas, current)
  const worldMode = Boolean(current.worldMapFilter && current.worldMapFilter !== 'Home Region (Brightvane)')
  if (worldMode) {
    ctx.fillStyle = '#f0e0a0'
    ctx.font = '13px sans-serif'
    ctx.fillText('Fictional AI World Settlements · not real towns', 16, 22)
  }
  ctx.lineWidth = 3
  for (const route of current.regionRoutes) {
    if (worldMode) continue
    const from = current.settlements.find((item) => item.id === route.from)
    const to = current.settlements.find((item) => item.id === route.to)
    if (!from || !to) continue
    const a = regionPoint(from, canvas.width, canvas.height)
    const b = regionPoint(to, canvas.width, canvas.height)
    if (current.showRegionRoads !== false) {
      ctx.strokeStyle = '#7aa2ff'
      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
      ctx.stroke()
      ctx.fillStyle = '#d7e6ff'
      ctx.font = '11px sans-serif'
      ctx.fillText(route.highway, (a.x + b.x) / 2 - 24, (a.y + b.y) / 2 - 8)
      ctx.fillText(route.bridge, (a.x + b.x) / 2 - 24, (a.y + b.y) / 2 + 8)
    }
    if (current.showRegionRail !== false) {
      ctx.fillStyle = '#f0e0a0'
      ctx.font = '11px sans-serif'
      ctx.fillText(route.rail, (a.x + b.x) / 2 - 24, (a.y + b.y) / 2 + 22)
    }
    if (!current.pauseRegionTravel && current.showRegionRoads !== false) {
      const t = (performance.now() / 2400 + route.km) % 1
      ctx.fillStyle = '#3dd6c6'
      ctx.beginPath()
      ctx.arc(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 5, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  if (current.showFlightPaths !== false) {
    current.flights.forEach((flight, index) => {
      const fromAirport = current.airports.find((item) => item.code === flight.from)
      const toAirport = current.airports.find((item) => item.code === flight.to)
      const from = current.settlements.find((item) => item.id === fromAirport?.settlementId)
      const to = current.settlements.find((item) => item.id === toAirport?.settlementId)
      if (!from || !to) return
      if (!worldMode && (isGlobalSettlement(from) || isGlobalSettlement(to))) return
      if (worldMode && current.showInternationalFlights === false && (isGlobalSettlement(from) || isGlobalSettlement(to))) return
      if (worldMode && !settlementMatchesFilter(from, current.worldMapFilter) && !settlementMatchesFilter(to, current.worldMapFilter)) return
      const a = mapPoint(current, from, canvas.width, canvas.height)
      const b = mapPoint(current, to, canvas.width, canvas.height)
      ctx.strokeStyle = 'rgba(240, 180, 41, 0.9)'
      ctx.lineWidth = 2
      ctx.beginPath()
      for (let step = 0; step <= 16; step += 1) {
        const point = flightArcPoint(a, b, step / 16)
        if (step === 0) ctx.moveTo(point.x, point.y)
        else ctx.lineTo(point.x, point.y)
      }
      ctx.stroke()
      const trip = current.trips.find((item) => item.from === from.id && item.to === to.id && item.status === 'In Transit')
      if (playing && !current.pauseFlights && (flight.status === 'In Flight' || trip)) {
        const t = trip ? tripProgress(trip) : (performance.now() / 4800 + index * 0.17) % 1
        const point = flightArcPoint(a, b, t)
        const next = flightArcPoint(a, b, Math.min(1, t + 0.02))
        drawPlane(ctx, point.x, point.y, Math.atan2(next.y - point.y, next.x - point.x))
      }
    })
  }
  for (const item of current.settlements) {
    if (!settlementMatchesFilter(item, current.worldMapFilter || 'Home Region (Brightvane)')) continue
    const point = mapPoint(current, item, canvas.width, canvas.height)
    ctx.fillStyle = item.id === current.activeSettlementId ? '#f0b429' : isDesertSettlement(item) ? '#e0a15a' : '#7ee0a3'
    ctx.beginPath()
    ctx.arc(point.x, point.y, worldMode ? 7 : 12, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.font = worldMode ? '11px sans-serif' : '13px sans-serif'
    ctx.fillText(worldMode && isGlobalSettlement(item) ? `Fictional · ${item.name}` : item.name, point.x + 10, point.y + 4)
  }
  for (const parcel of current.frontierParcels ?? []) {
    if (!worldMode && (parcel.lat < 17.2 || parcel.lat > 19.6 || parcel.lon < -34.6 || parcel.lon > -32)) continue
    const point = mapPoint(current, parcel, canvas.width, canvas.height)
    ctx.fillStyle = parcel.status === 'unclaimed' ? '#f0e0a0' : '#3dd6c6'
    ctx.fillRect(point.x - 5, point.y - 5, 10, 10)
    ctx.fillStyle = '#ffffff'
    ctx.font = '11px sans-serif'
    ctx.fillText(parcel.name, point.x + 8, point.y - 6)
  }
  if (current.crisisMode) {
    const sectors = current.crisisSectors ?? []
    for (const sector of sectors) {
      const point = mapPoint(current, sector, canvas.width, canvas.height)
      ctx.strokeStyle = sector.contested ? '#f0b429' : '#7aa2ff'
      ctx.setLineDash(sector.contested ? [5, 4] : [])
      ctx.strokeRect(point.x - 12, point.y - 12, 24, 24)
      ctx.setLineDash([])
      ctx.fillStyle = '#ffffff'
      ctx.font = '10px sans-serif'
      ctx.fillText(`${sector.supply}${sector.civilian !== 'none' ? ` · ${sector.civilian}` : ''}`, point.x + 14, point.y + 12)
    }
    for (let index = 1; index < sectors.length; index += 1) {
      const from = mapPoint(current, sectors[index - 1], canvas.width, canvas.height)
      const to = mapPoint(current, sectors[index], canvas.width, canvas.height)
      ctx.strokeStyle = 'rgba(126, 224, 163, 0.7)'
      ctx.beginPath()
      ctx.moveTo(from.x, from.y)
      ctx.lineTo(to.x, to.y)
      ctx.stroke()
    }
  }
  const orbital = orbitalPadPin(current)
  if (orbital && (!worldMode || current.orbitalPadHost !== 'brightvane' && current.orbitalPadHost !== 'quarryfen')) {
    const point = mapPoint(current, orbital, canvas.width, canvas.height)
    ctx.fillStyle = '#f0b429'
    ctx.beginPath()
    ctx.arc(point.x, point.y, 6, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.font = '11px sans-serif'
    ctx.fillText(orbital.name, point.x + 8, point.y - 8)
  }
  const launchArc = activeLaunchArc(current)
  if (launchArc) {
    const a = mapPoint(current, launchArc.from, canvas.width, canvas.height)
    const b = mapPoint(current, launchArc.to, canvas.width, canvas.height)
    ctx.strokeStyle = 'rgba(126, 224, 163, 0.95)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.quadraticCurveTo((a.x + b.x) / 2, Math.min(a.y, b.y) - 40, b.x, b.y)
    ctx.stroke()
    const t = launchArc.t
    const x = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * ((a.x + b.x) / 2) + t * t * b.x
    const y = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * (Math.min(a.y, b.y) - 40) + t * t * b.y
    ctx.fillStyle = '#f4f7fb'
    ctx.fillRect(x - 3, y - 8, 6, 12)
  }
  if (current.showStateBorders !== false) drawRegionStateBorders(ctx, canvas, current, true)
}

function drawCampusLaunch(ctx: CanvasRenderingContext2D, current: WorldSave, cell: number) {
  const snap = launchSnapshot(current.spaceportLaunch)
  if (snap.phase === 'Idle') return
  let padRow = -1
  let padCol = -1
  current.tiles.forEach((row, r) => row.forEach((tile, c) => {
    if (padRow < 0 && (tile === 'launchpad' || tile === 'spacepad')) {
      padRow = r
      padCol = c
    }
  }))
  if (padRow < 0) return
  const x = (padCol + 0.5) * cell
  const base = (padRow + 0.7) * cell
  const lift = snap.phase === 'T-10' ? 0 : snap.phase === 'Ignition' ? snap.phaseT * cell * 0.3 : cell * (0.4 + snap.phaseT)
  if (snap.phase === 'Ignition' || snap.phase === 'Ascent') {
    ctx.fillStyle = 'rgba(215,230,255,0.4)'
    ctx.beginPath()
    ctx.arc(x, base, cell * 0.28, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = '#f4f7fb'
  ctx.fillRect(x - 3, base - cell * 0.7 - lift, 6, cell * 0.55)
  ctx.fillStyle = '#d7e6ff'
  ctx.font = `${Math.max(8, cell * 0.2)}px sans-serif`
  ctx.fillText(snap.phase === 'T-10' ? `T-${snap.countdown}` : snap.phase, 8, 32)
}

function tileCaption(tile: TileId, current: WorldSave, row: number, col: number): string {
  if (tile === 'bank') return current.bankBranches?.find((item) => item.settlementId === current.activeSettlementId && item.row === row && item.col === col)?.name.split(' ').slice(0, 2).join(' ') ?? 'Bank'
  if (tile === 'atm') return 'ATM'
  if (tile === 'chapel') {
    const place = current.churches?.find((item) => item.settlementId === current.activeSettlementId && item.row === row && item.col === col)?.placeType
    if (place === 'Fellowship Hall') return 'Hall'
    if (place === 'Reflection Garden') return 'Garden'
    if (place === 'Community Church') return 'Church'
    return 'Chapel'
  }
  if (tile === 'school') return current.schools?.find((item) => item.settlementId === current.activeSettlementId && item.row === row && item.col === col)?.name.split(' ').slice(0, 2).join(' ') ?? 'School'
  if (tile === 'library') return current.schools?.find((item) => item.settlementId === current.activeSettlementId && item.kind === 'Community Library' && item.row === row && item.col === col)?.name.split(' ').slice(0, 2).join(' ') ?? 'Library'
  if (tile === 'station') return 'Safety'
  if (isHouseTile(tile)) return 'Home'
  if (tile === 'restaurant') return current.restaurants.find((item) => item.row === row && item.col === col)?.name.split(' ').slice(0, 2).join(' ') ?? 'Dining'
  if (tile === 'park') {
    const name = current.parks.find((item) => item.row === row && item.col === col)?.name ?? 'Park'
    if (name.includes('Central')) return 'Central Green'
    if (name.includes('Trail')) return 'Trail Grove'
    if (name.includes('Botanical')) return 'Botanical'
    if (name.includes('Sports') || name.includes('Meadow')) return 'Sports Park'
    return name.split(' ').slice(0, 2).join(' ')
  }
  if (tile === 'dogpark') return (current.dogParks.find((item) => item.row === row && item.col === col)?.name.includes('Pocket') ? 'Dog Run' : 'Paws Park')
  if (tile === 'highway') return 'BV-1 Bypass'
  if (tile === 'restplaza') return 'EV Plaza'
  if (tile === 'ramp') return 'BV-1 Ramp'
  if (tile === 'footbridge') return current.bridges.find((item) => item.row === row && item.col === col)?.name.split(' ').slice(0, 2).join(' ') ?? 'Footbridge'
  if (tile === 'bridge') return 'Arch Bridge'
  if (tile === 'span') return 'BV-1 Span'
  if (tile === 'gorge') return 'Gorge Bridge'
  if (tile === 'mountain') return 'Highvane'
  if (tile === 'foothill') return 'Foothill'
  if (tile === 'trail') return 'Switchback'
  if (tile === 'overlook') return 'Lookout'
  if (tile === 'kiosk') return current.activeSettlementId === SPACEPORT_ID ? 'Food Kiosk' : 'Trail Kiosk'
  if (tile === 'creek') return 'Creek'
  if (tile === 'falls') return 'Falls'
  if (tile === 'terminal') return current.airports.find((item) => item.settlementId === current.activeSettlementId)?.code ?? 'Terminal'
  if (tile === 'runway') return 'Runway'
  if (tile === 'hangar') return 'Hangar'
  if (tile === 'seaplane') return 'Seaplane'
  if (tile === 'launchpad') return 'Launch'
  if (tile === 'tower') return 'Tower'
  if (tile === 'highbay') return 'High-Bay'
  if (tile === 'refurb') return 'Refurb'
  if (tile === 'mission') return 'Control'
  if (tile === 'satdeck') return 'Sat Deck'
  if (tile === 'recovery') return 'Deck'
  if (tile === 'viewpark') return 'View Park'
  if (tile === 'spacepad') return 'Pad'
  return TILE_LABEL[tile].split(' ')[0]
}

function tileColor(tile: TileId): string {
  const colors: Record<TileId, string> = {
    empty: '#1b3a2a', solar: '#d6a521', ev: '#3d8fd1', workshop: '#8fb7c9', library: '#c9b48f', beacon: '#f0e0a0',
    hover: '#7aa2ff', trees: '#2f8f55', water: '#1d6f8a', road: '#8d99a6', wall: '#6b7280', robot: '#3dd6c6',
    pump: '#4aa3c7', garden: '#5fbf7a', orchard: '#c9844a', greenhouse: '#7dcea0', pavilion: '#d7c4f0', fossil: '#c4a574',
    station: '#6d87a3',
    cottage: '#d7b07a',
    duplex: '#c9844a',
    apartment: '#8fb7c9',
    ecohome: '#7dcea0',
    courtyard: '#c9b48f',
    hall: '#d7c4f0',
    market: '#e0a15a',
    clinic: '#9ec1e6',
    school: '#f0e0a0',
    restaurant: '#e0a15a',
    park: '#3f9d62',
    dogpark: '#c9b48f',
    lane: '#a8b3be',
    street: '#7d8794',
    avenue: '#5f6b78',
    highway: '#3f4a57',
    ramp: '#6d7c8b',
    restplaza: '#3d8fd1',
    footbridge: '#c9b48f',
    bridge: '#8d99a6',
    span: '#6d7c8b',
    gorge: '#7d8794',
    mountain: '#6b7280',
    foothill: '#5f8f62',
    trail: '#c4a574',
    overlook: '#d7c4f0',
    kiosk: '#d7b07a',
    creek: '#2a86a3',
    falls: '#7ec8e3',
    terminal: '#d7c4f0',
    runway: '#9aa7b5',
    hangar: '#7dcea0',
    seaplane: '#3d8fd1',
    launchpad: '#6d7c8b',
    tower: '#8fb7c9',
    highbay: '#7dcea0',
    refurb: '#c9b48f',
    mission: '#d7c4f0',
    satdeck: '#7aa2ff',
    recovery: '#3d8fd1',
    viewpark: '#3f9d62',
    spacepad: '#f0b429',
    chapel: '#d7b07a',
    bank: '#7aa2ff',
    atm: '#7ee0a3',
  }
  return colors[tile]
}

function drawAlienGlobe(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, world: AlienWorld, t: number) {
  ctx.fillStyle = '#05070c'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#d7e6ff'
  for (let i = 0; i < 28; i += 1) ctx.fillRect((i * 47) % canvas.width, (i * 31) % canvas.height, 1.2, 1.2)
  const cx = canvas.width / 2
  const cy = canvas.height / 2
  const radius = 78
  const glow = ctx.createRadialGradient(cx, cy, radius * 0.8, cx, cy, radius * 1.25)
  glow.addColorStop(0, 'rgba(255,255,255,0)')
  glow.addColorStop(1, `${world.palette[1]}55`)
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.arc(cx, cy, radius * 1.25, 0, Math.PI * 2)
  ctx.fill()
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, Math.PI * 2)
  ctx.clip()
  for (let y = -radius; y < radius; y += 3) {
    const wave = Math.sin((y + t * 20) * 0.08) * 18
    ctx.fillStyle = y % 9 === 0 ? world.palette[2] : world.palette[1]
    ctx.fillRect(cx - radius + wave, cy + y, radius * 2, 3)
  }
  ctx.fillStyle = world.palette[0]
  ctx.globalAlpha = 0.35
  ctx.beginPath()
  ctx.arc(cx - 18, cy - 10, 28, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
  if (world.ring) {
    ctx.strokeStyle = world.palette[2]
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.ellipse(cx, cy, radius * 1.45, radius * 0.38, -0.4, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.fillStyle = '#fff'
  ctx.fillText(world.name, 12, 18)
}

function PetForm({ onAdd }: { onAdd: (pet: { id: string; name: string; species: PetSpecies }) => void }) {
  const [name, setName] = useState('')
  const [species, setSpecies] = useState<PetSpecies>('Dog')
  return (
    <div className="row">
      <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Pet name" />
      <select value={species} onChange={(event) => setSpecies(event.target.value as PetSpecies)}>
        {PET_SPECIES.map((item) => <option key={item} value={item}>{item}</option>)}
      </select>
      <button className="primary" onClick={() => {
        const clean = name.trim()
        if (!clean || clean.length > 24) return
        onAdd({ id: uid('pet'), name: clean, species })
        setName('')
      }}>Adopt pet</button>
    </div>
  )
}
