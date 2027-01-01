import { useEffect, useMemo, useState } from 'react'
import { Icon } from './components/Icons'
import { InstallApp } from './components/InstallApp'
import { NotificationBell } from './components/NotificationBell'
import { OnboardingTour } from './components/OnboardingTour'
import { QuickJump } from './components/QuickJump'
import { QuickNoteModal } from './components/QuickNoteModal'
import { NAV_TABS, TAB_REGISTRY, rememberVisit } from './lib/tabRegistry'
import { loadJson, saveJson } from './lib/storage'
import { stopSpeech } from './lib/voice'
import { BusinessStudio } from './modules/BusinessStudio'
import { CodingLab } from './modules/CodingLab'
import { CompliancePage } from './modules/CompliancePage'
import { ConnectionsHub } from './modules/ConnectionsHub'
import { DevicesHub } from './modules/DevicesHub'
import { EngineeringHub } from './modules/EngineeringHub'
import { FinanceHub } from './modules/FinanceHub'
import { KnowledgeHub } from './modules/KnowledgeHub'
import { LearnHub } from './modules/LearnHub'
import { LibraryPage } from './modules/LibraryPage'
import { ConstructionHub } from './modules/ConstructionHub'
import { BlueprintStudio } from './modules/BlueprintStudio'
import { MathHub } from './modules/MathHub'
import { GrokBridgeHub } from './modules/GrokBridgeHub'
import { LanguageForgeHub } from './modules/LanguageForgeHub'
import { MachineCodeHub } from './modules/MachineCodeHub'
import { TerraformingHub } from './modules/TerraformingHub'
import { CosmicOriginsHub } from './modules/CosmicOriginsHub'
import { BatteryLabHub } from './modules/BatteryLabHub'
import { OriginsOfLifeHub } from './modules/OriginsOfLifeHub'
import { TimeTravelHub } from './modules/TimeTravelHub'
import { DimensionsHub } from './modules/DimensionsHub'
import { HoverVehiclesHub } from './modules/HoverVehiclesHub'
import { SpacecraftHub } from './modules/SpacecraftHub'
import { LifeSupportHub } from './modules/LifeSupportHub'
import { SolarPowerHub } from './modules/SolarPowerHub'
import { EverythingHub } from './modules/EverythingHub'
import { BrokerageHub } from './modules/BrokerageHub'
import { WatchAiCodeHub } from './modules/WatchAiCodeHub'
import { ANNOUNCEMENT_EVENT, markAnnouncementsRead, unreadAnnouncementCount } from './lib/announcements'
import { MeasurementsHub } from './modules/MeasurementsHub'
import { MessagesHub } from './modules/MessagesHub'
import { RocketHub } from './modules/RocketHub'
import { SatelliteHub } from './modules/SatelliteHub'
import { SpaceGpsHub } from './modules/SpaceGpsHub'
import { SpaceHub } from './modules/SpaceHub'
import { TabLibrary } from './modules/TabLibrary'
import { NotesHub } from './modules/NotesHub'
import { StudyHub } from './modules/StudyHub'
import { VillageGov } from './modules/VillageGov'
import { WorldHub } from './modules/WorldHub'
import { AgentRelayPage } from './modules/AgentRelayPage'
import { PlansPage } from './modules/PlansPage'
import { AIWorldMembershipPage } from './modules/AIWorldMembershipPage'
import { PrivacyPage } from './modules/PrivacyPage'
import { SecurityCenter } from './modules/SecurityCenter'
import { SettingsPage } from './modules/SettingsPage'
import { SimSandbox } from './modules/SimSandbox'
import { TeamReview } from './modules/TeamReview'
import { WelcomePage } from './modules/WelcomePage'
import { AccountHub } from './modules/AccountHub'
import { FilesHub } from './modules/FilesHub'
import { LegalPage } from './modules/LegalPage'
import { HomeHub } from './modules/HomeHub'
import { ProjectsHub } from './modules/ProjectsHub'
import { ReportsHub } from './modules/ReportsHub'
import { currentUser, refreshSession, SESSION_EVENT, type AccountUser } from './lib/api'
import type { RouteId, ThemeMode } from './types'

const NAV = NAV_TABS
const BOTTOM_NAV: RouteId[] = ['welcome', 'world', 'space', 'messages']
const PRIMARY_NAV: RouteId[] = ['welcome', 'world', 'knowledge', 'lab', 'space', 'messages']

const TITLES = Object.fromEntries(TAB_REGISTRY.map((item) => [item.id, { title: item.title, blurb: item.blurb }])) as Record<RouteId, { title: string; blurb: string }>

function readHash(): { route: RouteId; section: string } {
  const raw = window.location.hash.replace(/^#\/?/, '')
  const [path, query = ''] = raw.split('?')
  const aliased = path === 'programming' ? 'lab' : path === 'announcements' ? 'messages' : path
  const route = (aliased in TITLES ? aliased : 'welcome') as RouteId
  const section = new URLSearchParams(query).get('section') ?? ''
  if (route === 'notes' && !section && (window.location.hash === '#notes' || window.location.hash.startsWith('#notes?'))) {
    return { route, section: 'notes' }
  }
  if (path === 'announcements' && !section) return { route: 'messages', section: 'announcements' }
  return { route, section }
}

export default function App() {
  const [route, setRoute] = useState<RouteId>(() => readHash().route)
  const [section, setSection] = useState(() => readHash().section)
  const [theme, setTheme] = useState<ThemeMode>(() => loadJson<ThemeMode>('fl-theme', 'dark'))
  const [moreOpen, setMoreOpen] = useState(false)
  const [jumpOpen, setJumpOpen] = useState(false)
  const [noteOpen, setNoteOpen] = useState(false)
  const [unreadAnnouncements, setUnreadAnnouncements] = useState(() => unreadAnnouncementCount())
  const [account, setAccount] = useState<AccountUser | null>(() => currentUser())

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    saveJson('fl-theme', theme)
  }, [theme])

  useEffect(() => {
    stopSpeech()
  }, [route])

  useEffect(() => {
    const onHash = () => {
      const next = readHash()
      setRoute(next.route)
      setSection(next.section)
      setMoreOpen(false)
      setJumpOpen(false)
      rememberVisit(next.route)
      window.scrollTo(0, 0)
    }
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setJumpOpen(true)
      }
    }
    const onAnnouncements = () => setUnreadAnnouncements(unreadAnnouncementCount())
    const onSession = () => setAccount(currentUser())
    window.addEventListener('hashchange', onHash)
    window.addEventListener('keydown', onKey)
    window.addEventListener(ANNOUNCEMENT_EVENT, onAnnouncements)
    window.addEventListener(SESSION_EVENT, onSession)
    onAnnouncements()
    void refreshSession()
    if (!window.location.hash) window.location.hash = '#/welcome'
    else rememberVisit(readHash().route)
    return () => {
      window.removeEventListener('hashchange', onHash)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener(ANNOUNCEMENT_EVENT, onAnnouncements)
      window.removeEventListener(SESSION_EVENT, onSession)
    }
  }, [])

  const go = (next: RouteId, nextSection?: string) => {
    window.location.hash = nextSection ? `#/${next}?section=${encodeURIComponent(nextSection)}` : `#/${next}`
    setRoute(next)
    setSection(nextSection ?? '')
    setMoreOpen(false)
    setJumpOpen(false)
    rememberVisit(next)
    window.scrollTo(0, 0)
  }

  const page = useMemo(() => {
    if (route === 'welcome') return <WelcomePage onExplore={() => go('world')} onPlans={() => go('plans')} onTeam={() => go('team')} />
    if (route === 'home') return <HomeHub onOpen={go} />
    if (route === 'projects') return <ProjectsHub />
    if (route === 'reports') return <ReportsHub />
    if (route === 'account') return <AccountHub />
    if (route === 'files') return <FilesHub />
    if (route === 'legal') return <LegalPage />
    if (route === 'lab') return <CodingLab />
    if (route === 'grok-chat') return <GrokBridgeHub />
    if (route === 'language-lab') return <LanguageForgeHub />
    if (route === 'machine-code') return <MachineCodeHub />
    if (route === 'terraforming') return <TerraformingHub />
    if (route === 'cosmic-origins') return <CosmicOriginsHub />
    if (route === 'battery-lab') return <BatteryLabHub />
    if (route === 'origins-of-life') return <OriginsOfLifeHub />
    if (route === 'time-travel') return <TimeTravelHub />
    if (route === 'dimensions') return <DimensionsHub />
    if (route === 'hover-vehicles') return <HoverVehiclesHub />
    if (route === 'spacecraft') return <SpacecraftHub />
    if (route === 'life-support') return <LifeSupportHub />
    if (route === 'solar-power') return <SolarPowerHub />
    if (route === 'everything') return <EverythingHub />
    if (route === 'brokerage') return <BrokerageHub />
    if (route === 'watch-ai-code') return <WatchAiCodeHub />
    if (route === 'relay') return <AgentRelayPage />
    if (route === 'sim') return <SimSandbox />
    if (route === 'knowledge') return <KnowledgeHub />
    if (route === 'library') return <LibraryPage />
    if (route === 'tab-library') return <TabLibrary onJump={go} />
    if (route === 'math') return <MathHub />
    if (route === 'construction') return <ConstructionHub />
    if (route === 'blueprint-studio') return <BlueprintStudio />
    if (route === 'rockets') return <RocketHub />
    if (route === 'space') return <SpaceHub />
    if (route === 'measurements') return <MeasurementsHub />
    if (route === 'satellites') return <SatelliteHub />
    if (route === 'space-gps') return <SpaceGpsHub />
    if (route === 'messages') return <MessagesHub />
    if (route === 'hub') return <EngineeringHub />
    if (route === 'devices') return <DevicesHub />
    if (route === 'business') return <BusinessStudio />
    if (route === 'security') return <SecurityCenter />
    if (route === 'finance') return <FinanceHub />
    if (route === 'connections') return <ConnectionsHub />
    if (route === 'learn') return <LearnHub />
    if (route === 'world') return <WorldHub />
    if (route === 'study') return <StudyHub />
    if (route === 'notes') return <NotesHub />
    if (route === 'village-gov') return <VillageGov />
    if (route === 'plans') return <PlansPage />
    if (route === 'ai-world-membership') return <AIWorldMembershipPage />
    if (route === 'team') return <TeamReview />
    if (route === 'privacy') return <PrivacyPage />
    if (route === 'settings') {
      return (
        <SettingsPage
          theme={theme}
          onTheme={setTheme}
          onOpenPolicy={() => go('compliance')}
          onOpenPrivacy={() => go('privacy')}
          onReset={() => {
            const token = localStorage.getItem('gv_session_token')
            localStorage.clear()
            if (token) localStorage.setItem('gv_session_token', token)
            window.location.reload()
          }}
        />
      )
    }
    return <CompliancePage />
  }, [route, theme])

  return (
    <div className={`app-shell website-shell ${new URLSearchParams(window.location.hash.split('?')[1] || '').get('embedded') === 'personal-ai' ? 'embedded-world' : ''}`}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">GV</div>
          <div>
            <strong>GANTRY NEW EARTH</strong>
            <span>A living open-world simulation</span>
          </div>
        </div>
        <div className="sidebar-caption">YOUR WORLD</div>
        <nav className="nav-list">
          {NAV.filter((item) => PRIMARY_NAV.includes(item.id)).map((item) => (
            <button key={item.id} className={`nav-btn ${route === item.id ? 'active' : ''}`} onClick={() => go(item.id)}>
              <Icon name={item.icon} />
              {item.label}
              {item.id === 'messages' && unreadAnnouncements > 0 && <span className="unread-badge">{unreadAnnouncements}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom"><button className="ghost" onClick={() => setJumpOpen(true)}>⌕ &nbsp; Explore all destinations</button><button className="ghost" onClick={() => go('account')}>Account & access</button><button className="ghost" onClick={() => go('compliance')}>Governance & safety</button></div>
      </aside>

      <div className="main">
        <nav className="website-nav" aria-label="GANTRYVANE website navigation">
          <button className="website-brand" onClick={() => go('welcome')}><span className="brand-mark">GV</span><span><strong>GANTRYVANE</strong><small>NEW EARTH · AI WORLD</small></span></button>
          <div className="website-nav-links">
            <button className={route === 'world' ? 'active' : '' } onClick={() => go('world')}>AI World</button>
            <button className={route === 'construction' ? 'active' : '' } onClick={() => go('construction')}>Build</button>
            <button className={route === 'lab' ? 'active' : '' } onClick={() => go('lab')}>Technology</button>
            <button className={route === 'space' ? 'active' : '' } onClick={() => go('space')}>Universe</button>
            <button onClick={() => { window.location.href = '/#gantry' }}>Personal AI</button>
          </div>
          <button className="website-account" onClick={() => go('account')}>{account ? account.displayName : 'Sign in'}</button>
        </nav>
        <header className="topbar">
          <div>
            <h1>{TITLES[route].title}</h1>
            <p>{TITLES[route].blurb}</p>
            <p className="mission">Designed to help others</p>
          </div>
          <div className="top-actions">
            <button className="ghost" onClick={() => setJumpOpen(true)}>Search tabs</button>
            <NotificationBell />
            <button className="ghost" onClick={() => go('messages', 'announcements')}>
              Announcements
              {unreadAnnouncements > 0 && <span className="unread-badge">{unreadAnnouncements}</span>}
            </button>
            {unreadAnnouncements > 0 && <button className="ghost" onClick={() => { markAnnouncementsRead(); setUnreadAnnouncements(0) }}>Dismiss unread</button>}
            <button className="ghost quick-note-btn" onClick={() => setNoteOpen(true)}>Quick Note</button>
            <InstallApp compact />
            <button className="ghost" onClick={() => { window.location.href = '/#gantry' }}>Personal AI</button>
            <button className="ghost" onClick={() => go('account')}>{account ? account.displayName : 'Account'}</button>
            <button className="ghost" onClick={() => go('plans')}>Free</button>
            <button className="ghost" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
              {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
          </div>
        </header>
        <div className="banner mode-banner">
            {account
            ? `Signed in with GANTRY Personal AI · ${account.displayName} · free for every account`
            : 'Sign in with your free GANTRY Personal AI account to use AI World and every studio tab.'}
        </div>
        <main className="content" key={`${route}:${section}`}>{page}</main>
        <footer className="footer">
          <span>GantryVane is free for everyone. Independent prototype designed to help others.</span>
          <button onClick={() => go('compliance')}>Compliance, Access & Governance</button>
          <button onClick={() => go('privacy')}>Privacy, Encryption & Data Protection</button>
          <button onClick={() => go('legal')}>Legal</button>
          <span>Free for every GANTRY Personal AI account · no API keys in the browser</span>
        </footer>
      </div>

      <nav className="bottom-nav">
        {BOTTOM_NAV.map((id) => {
          const item = NAV.find((entry) => entry.id === id)
          if (!item) return null
          return (
            <button key={item.id} className={`bottom-btn ${route === item.id ? 'active' : ''}`} onClick={() => go(item.id)}>
              <Icon name={item.icon} />
              {item.label}
            </button>
          )
        })}
        <button className={`bottom-btn ${moreOpen ? 'active' : ''}`} onClick={() => setMoreOpen((value) => !value)}>
          <Icon name="more" />
          More
        </button>
      </nav>

      <QuickJump key={jumpOpen ? 'open' : 'closed'} open={jumpOpen} onClose={() => setJumpOpen(false)} onJump={go} />
      <OnboardingTour onOpenAccount={() => go('account')} />
      <QuickNoteModal key={noteOpen ? `note-${route}` : 'note-closed'} open={noteOpen} source={route} sourceLabel={TITLES[route].title} onClose={() => setNoteOpen(false)} />

      {moreOpen && (
        <div className="more-sheet stack">
          {NAV.filter((item) => !BOTTOM_NAV.includes(item.id)).map((item) => (
            <button key={item.id} className="nav-btn" onClick={() => go(item.id)}>
              <Icon name={item.icon} />
              {item.label}
              {item.id === 'messages' && unreadAnnouncements > 0 && <span className="unread-badge">{unreadAnnouncements}</span>}
            </button>
          ))}
          <button className="nav-btn" onClick={() => go('compliance')}>Compliance policy</button>
        </div>
      )}

    </div>
  )
}
