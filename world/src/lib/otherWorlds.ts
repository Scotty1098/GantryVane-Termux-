export const OTHER_WORLDS_BANNER = 'Fictional sci-fi sandbox — invented exoplanets and simulated AI alien neighbors for creative exploration. Not confirmed astronomy or real alien contact.'

export const ALLIANCE_LEVELS = ['Undiscovered', 'First Greeting', 'Cultural Pen-Pal', 'Open-Science Partner', 'Interstellar Ally'] as const
export type AllianceLevel = (typeof ALLIANCE_LEVELS)[number]

export type AlienWorld = {
  id: string
  name: string
  biome: string
  palette: [string, string, string]
  ring: boolean
  alien: string
  culture: string
  greeting: string
  focus: string
  lore: string
  custom: boolean
}

export function starterAlienWorlds(): AlienWorld[] {
  return [
    { id: 'veridia', name: 'Veridia Prime', biome: 'Teal ocean islands', palette: ['#0b3d4a', '#1fa7a0', '#d7fff6'], ring: false, alien: 'Kora-7', culture: 'The Tide-Keepers', greeting: 'Tide-song welcome. May your waters stay clear.', focus: 'Acoustic translation and clean ocean stewardship', lore: 'A fictional ocean-island world whose neighbors share songs and reef care.', custom: false },
    { id: 'solis', name: 'Solis-4', biome: 'Amber canyons', palette: ['#5a2e12', '#e0a15a', '#ffe7b0'], ring: false, alien: 'Helion-IX', culture: 'The Sun-Weavers', greeting: 'Sun-thread greetings. We chart light together.', focus: 'Efficient solar energy and star charting', lore: 'A fictional canyon world that studies solar sails and careful star maps.', custom: false },
    { id: 'glaciera', name: 'Glaciera V', biome: 'Ringed ice moon', palette: ['#16324f', '#9ad7ff', '#f4fbff'], ring: true, alien: 'Cryo-Luma', culture: 'The Vent-Scholars', greeting: 'Warm-vent hello. A puzzle is a kind of welcome.', focus: 'Math, puzzles, and extremophile science', lore: 'A fictional ice moon with thermal vents and patient scholarship.', custom: false },
    { id: 'aetheris', name: 'Aetheris Canopy', biome: 'Sky-tree clouds', palette: ['#2a1848', '#3fbf8a', '#d7b6ff'], ring: false, alien: 'Vael-3', culture: 'The Cloud-Stewards', greeting: 'Canopy breeze to you. We glide, we listen.', focus: 'Atmospheric science and wind gliding', lore: 'A fictional cloud-forest world that studies air, wind, and gentle travel.', custom: false },
  ]
}

export function alienReply(world: AlienWorld, action: string, message: string): string {
  const topic = message.trim() ? ` You said: “${message.trim().slice(0, 80)}”.` : ''
  if (action === 'Exchange Greetings') return `${world.alien} of ${world.culture}: ${world.greeting}${topic}`
  if (action === 'Share Solar/EV Tech') return `${world.alien}: We welcome peaceful solar and transit notes. Our focus is ${world.focus}. This is a fictional exchange, not a real contact.`
  if (action === 'Share Earth Wonder or Dinosaur Fossil') return `${world.alien}: Thank you for sharing an Earth study card. We will treat it as a museum note, with care and curiosity.`
  if (action === 'Share Stewardship Values') return `${world.alien}: Shared stewardship sounds kind. We can compare notes on clean water, learning, and humility.`
  if (action === 'Propose Open-Science Alliance') return `${world.alien}: An open-science friendship is welcome. We will keep the exchange peaceful, fictional, and transparent.`
  return `${world.alien}: ${world.greeting} I am a simulated neighbor on ${world.name}.${topic}`
}

export function nextAlliance(current: AllianceLevel | undefined): AllianceLevel {
  const index = Math.max(0, ALLIANCE_LEVELS.indexOf(current ?? 'Undiscovered'))
  return ALLIANCE_LEVELS[Math.min(ALLIANCE_LEVELS.length - 1, index + 1)]
}

export function alienWorldProblem(value: unknown): string {
  if (!value || typeof value !== 'object') return 'An alien world is not valid.'
  const world = value as Record<string, unknown>
  if (typeof world.name !== 'string' || world.name.trim().length < 2 || world.name.length > 40) return 'Alien world name must be 2 to 40 characters.'
  if (typeof world.biome !== 'string' || world.biome.length > 40) return 'Alien biome is not valid.'
  if (typeof world.alien !== 'string' || world.alien.length > 32) return 'Alien name is not valid.'
  if (typeof world.culture !== 'string' || world.culture.length > 48) return 'Alien culture is not valid.'
  if (typeof world.greeting !== 'string' || world.greeting.length > 120) return 'Greeting is too long.'
  if (typeof world.focus !== 'string' || world.focus.length > 80) return 'Focus area is too long.'
  if (typeof world.lore !== 'string' || world.lore.length > 240) return 'Lore is too long.'
  if (!Array.isArray(world.palette) || world.palette.length !== 3 || !world.palette.every((item) => typeof item === 'string' && /^#[0-9a-fA-F]{6}$/.test(item))) return 'Alien palette is not valid.'
  return ''
}
