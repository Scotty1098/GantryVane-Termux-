export const PEACE_BANNER = 'Educational history & diplomacy module — non-graphic and non-violent, focused on root causes of conflict, human cost, and peaceful resolution.'

export type HistoryCard = {
  id: string
  title: string
  era: string
  region: string
  causes: string
  ending: string
  lesson: string
}

export const HISTORY_CARDS: HistoryCard[] = [
  { id: 'punic', title: 'Punic Wars', era: '264–146 BCE', region: 'Western and central Mediterranean', causes: 'Rivalry between Rome and Carthage over trade routes, Sicily, and regional influence.', ending: 'The wars ended with Carthage’s defeat. Later Mediterranean law and diplomacy grew from the cost of repeated rivalry.', lesson: 'Competition over trade and security can escalate unless rivals build durable agreements.' },
  { id: 'hundred', title: 'Hundred Years’ War', era: '1337–1453', region: 'France and England', causes: 'Disputed royal claims, feudal obligations, and control of land and trade.', ending: 'Fighting faded after French reconquest of most contested lands. Later treaties and dynastic settlements reduced the old claim.', lesson: 'Long dynastic disputes harm ordinary communities and need political settlement, not endless campaigns.' },
  { id: 'napoleon', title: 'Napoleonic Wars', era: '1803–1815', region: 'Europe and overseas empires', causes: 'Revolutionary upheaval, imperial expansion, and shifting alliances after the French Revolution.', ending: 'The Congress of Vienna in 1814–1815 redrew a balance of power and sought a longer European settlement.', lesson: 'Peace settlements last longer when they address security, borders, and the interests of many states.' },
  { id: 'civil', title: 'American Civil War', era: '1861–1865', region: 'United States', causes: 'Slavery, states’ rights claims tied to slavery, and a constitutional crisis over the Union.', ending: 'The war ended with Union victory, emancipation, and later constitutional amendments. Reconstruction remained unfinished and contested.', lesson: 'A society cannot keep a lasting peace while denying basic human freedom.' },
  { id: 'ww1', title: 'World War I', era: '1914–1918', region: 'Europe and a global network of empires', causes: 'Alliance systems, imperial rivalry, militarized crises, and the failure of diplomacy after the assassination in Sarajevo.', ending: 'The armistice of 1918 and the Treaty of Versailles ended the fighting. The League of Nations tried, imperfectly, to prevent another general war.', lesson: 'Rigid alliances and humiliation in peace terms can plant the next crisis.' },
  { id: 'ww2', title: 'World War II', era: '1939–1945', region: 'Global', causes: 'Expansionist dictatorships, unresolved grievances from earlier settlements, economic shock, and the failure of collective security.', ending: 'The war ended in 1945. The United Nations Charter and the Geneva Conventions set later standards for peace, humanitarian protection, and the laws of war.', lesson: 'Aggressive conquest and crimes against civilians demand accountability and institutions that protect people.' },
  { id: 'cold', title: 'Cold War', era: '1947–1991', region: 'Global ideological rivalry, without direct war between the main rivals', causes: 'Competing political systems, nuclear fear, proxy struggles, and mutual suspicion after World War II.', ending: 'Arms-control talks, the Helsinki process, and the peaceful end of the Soviet bloc reduced the central rivalry. Nuclear risk made restraint essential.', lesson: 'Even deep rivalry can be managed by verification, communication, and agreements that lower the chance of catastrophe.' },
]

export const PEACE_SCENARIOS = [
  'Shared River Water Dispute',
  'Border Energy Grid Outage',
  'Trade & Library Embargo',
  'Misinformation Rumor',
  'Orbital Frequency Overlap',
] as const

export const PEACE_TOOLS = ['Mediation', 'Shared Resource Treaty', 'Humanitarian Aid', 'Independent Verification', 'Transparency Summit'] as const

export type PeaceLog = {
  id: string
  at: number
  scenario: string
  tool: string
  outcome: string
}

export function resolveScenario(scenario: string, tool: string): { outcome: string; peace: number; cost: number } {
  const fit: Record<string, string> = {
    'Shared River Water Dispute': 'Shared Resource Treaty',
    'Border Energy Grid Outage': 'Humanitarian Aid',
    'Trade & Library Embargo': 'Mediation',
    'Misinformation Rumor': 'Independent Verification',
    'Orbital Frequency Overlap': 'Transparency Summit',
  }
  const matched = fit[scenario] === tool
  if (matched) {
    return {
      peace: 8,
      cost: 1,
      outcome: `${tool} fit the fictional ${scenario}. The village recorded a Peace Dividend: steadier morale, safer Food & Water planning, and no Virtual Civic Credits spent on escalation.`,
    }
  }
  return {
    peace: 3,
    cost: 4,
    outcome: `${tool} helped a little, but the fictional ${scenario} still needs a closer match. Conflict Cost rose slightly in morale and planning time. No combat is simulated.`,
  }
}
