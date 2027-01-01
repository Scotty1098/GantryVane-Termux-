export type RouteId =
  | 'welcome'
  | 'lab'
  | 'relay'
  | 'sim'
  | 'hub'
  | 'knowledge'
  | 'library'
  | 'math'
  | 'construction'
  | 'blueprint-studio'
  | 'rockets'
  | 'space'
  | 'measurements'
  | 'satellites'
  | 'space-gps'
  | 'messages'
  | 'grok-chat'
  | 'language-lab'
  | 'machine-code'
  | 'terraforming'
  | 'cosmic-origins'
  | 'battery-lab'
  | 'origins-of-life'
  | 'time-travel'
  | 'dimensions'
  | 'hover-vehicles'
  | 'spacecraft'
  | 'life-support'
  | 'solar-power'
  | 'everything'
  | 'brokerage'
  | 'watch-ai-code'
  | 'tab-library'
  | 'devices'
  | 'business'
  | 'security'
  | 'finance'
  | 'connections'
  | 'learn'
  | 'world'
  | 'study'
  | 'notes'
  | 'village-gov'
  | 'plans'
  | 'ai-world-membership'
  | 'team'
  | 'privacy'
  | 'settings'
  | 'compliance'
  | 'account'
  | 'files'
  | 'legal'
  | 'home'
  | 'projects'
  | 'reports'

export type ChatMode =
  | 'general'
  | 'coding'
  | 'simulations'
  | 'robotics'
  | 'knowledge'
  | 'business'
  | 'security'
  | 'finance'

export type ThemeMode = 'dark' | 'light'

export type AgentSpeaker = 'gantryvane' | 'reviewer'
export type AgentMode = 'gantryvane' | 'reviewer' | 'pair'

export type ChatMessage = {
  id: string
  role: 'user' | 'assistant'
  text: string
  mode: ChatMode
  createdAt: number
  learnedTitle?: string
  speaker?: AgentSpeaker
}

export type KeywordMap = {
  let: string
  set: string
  print: string
  repeat: string
  if: string
  else: string
  while: string
}

export type BusinessPlan = {
  ideasDomain: string
  ideasBudget: string
  ideasSkill: string
  checklist: Record<string, boolean>
  canvas: Record<string, string>
  price: number
  variableCost: number
  fixedCost: number
  updatedAt: number
}

export type LibraryCategory =
  | 'General'
  | 'Coding'
  | 'Simulations'
  | 'Robotics'
  | 'Knowledge'
  | 'Business'
  | 'Security'
  | 'Finance'
  | 'Devices'
  | 'Notes'

export type LibraryItem = {
  id: string
  title: string
  body: string
  category: LibraryCategory
  source: 'chat' | 'knowledge' | 'note'
  bookmarked: boolean
  createdAt: number
}
