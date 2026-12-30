import { learnedProblem, loadLearned, parseKeywords, saveLearned, type LearnCategory, type LearnedEntry } from './learning'
import { findPii } from './pii'

export const LESSON_PACK_FORMAT = 'gantryvane-lesson-pack'
export const PACK_PROGRESS_KEY = 'fl-lesson-packs'

export type LessonStance = 'Established fact' | 'Leading model' | 'Open question' | 'Fictional concept'

export type PackLesson = {
  id: string
  title: string
  keywords: string[]
  answer: string
  category: LearnCategory
  stance: LessonStance
}

export type LessonPack = {
  format: typeof LESSON_PACK_FORMAT
  version: 1
  id: string
  title: string
  summary: string
  lessons: PackLesson[]
}

function lesson(id: string, title: string, keywords: string[], stance: LessonStance, answer: string, category: LearnCategory = 'General'): PackLesson {
  return { id, title, keywords, answer: `${stance}: ${answer}`, category, stance }
}

export const CURATED_PACKS: LessonPack[] = [
  {
    format: LESSON_PACK_FORMAT,
    version: 1,
    id: 'cosmic-time',
    title: 'Cosmic Origins & Time Travel',
    summary: 'Big Bang cosmology, the CMB, open questions, and labeled time-dilation facts.',
    lessons: [
      lesson('pack-cosmic-time-1', 'Big Bang and Lambda-CDM', ['lambda cdm model', 'big bang cosmology'], 'Leading model', 'The Big Bang model describes an early hot, dense universe that expanded and cooled. Lambda-CDM is the leading cosmological model: dark energy, cold dark matter, and ordinary matter. It fits a wide range of observations and still leaves open questions.'),
      lesson('pack-cosmic-time-2', 'Cosmic microwave background', ['cosmic microwave background', 'cmb radiation'], 'Established fact', 'The cosmic microwave background is relic radiation from when the universe became transparent, about 380,000 years after the hot early phase. Its spectrum and tiny temperature variations are measured evidence used by cosmology.'),
      lesson('pack-cosmic-time-3', 'Open questions in cosmology', ['open cosmology questions', 'dark matter open question'], 'Open question', 'The nature of dark matter and dark energy, the details of inflation, and the earliest moments remain open research questions. A useful model is not the same as a complete explanation.'),
      lesson('pack-cosmic-time-4', 'Special relativity time dilation', ['special relativity dilation', 'moving clock dilation'], 'Established fact', 'Special relativity says a moving clock runs slow relative to a clock at rest in another frame. The effect grows as speed approaches the speed of light. This is measured, including in particle and clock experiments.'),
      lesson('pack-cosmic-time-5', 'General relativity time dilation', ['gravitational time dilation', 'general relativity clocks'], 'Established fact', 'General relativity says clocks run at different rates in different gravitational potentials. A clock deeper in a gravity well ticks more slowly relative to a higher clock. This is measured and used in navigation.'),
      lesson('pack-cosmic-time-6', 'GPS clock correction', ['gps clock correction', 'gps plus 38 microseconds'], 'Established fact', 'GPS satellite clocks need a net relativistic correction of about +38 microseconds per day. Special relativity slows the moving clocks, and weaker gravity speeds them up. Without the combined correction, positions would drift quickly.'),
      lesson('pack-cosmic-time-7', 'Wormholes remain unproven', ['wormhole unproven idea', 'traversable wormhole status'], 'Open question', 'Wormholes appear in some solutions of general relativity, but no traversable wormhole has been observed. Stable, human-scale shortcuts are unproven speculation, not established travel technology.'),
    ],
  },
  {
    format: LESSON_PACK_FORMAT,
    version: 1,
    id: 'dimensions-multiverse',
    title: 'Dimensions & Multiverse',
    summary: 'Established n-dimensional geometry, with unproven and fictional ideas labeled separately.',
    lessons: [
      lesson('pack-dimensions-multiverse-1', 'Zero through five dimensions', ['zero to five dimensions', 'hypercube dimension counts'], 'Established fact', 'A point is 0D, a line is 1D, a square is 2D, a cube is 3D, a tesseract is 4D, and a penteract is 5D. An n-cube has 2^n vertices and n times 2^(n-1) edges. These are mathematical counts.'),
      lesson('pack-dimensions-multiverse-2', 'Cross sections of higher shapes', ['flatland cross section', 'hypersphere slice radius'], 'Established fact', 'A lower-dimensional slice shows only the part of a shape that meets a plane. A sphere passing through a plane appears as a circle that grows and then shrinks. This is geometry, not a portal.'),
      lesson('pack-dimensions-multiverse-3', 'Mathematical n-dimensional spaces', ['mathematical n dimensional space', 'vector space coordinates'], 'Established fact', 'Linear algebra uses n coordinates even when n is larger than 3. Those spaces are established mathematics. They are not evidence that physical space has extra directions.'),
      lesson('pack-dimensions-multiverse-4', 'Everyday spacetime', ['three space plus time', 'everyday spacetime dimensions'], 'Established fact', 'Everyday physics uses three space dimensions plus time. Relativity treats spacetime as a four-dimensional geometry. That 4D spacetime is not the same claim as extra spatial dimensions.'),
      lesson('pack-dimensions-multiverse-5', 'Compact extra dimensions unproven', ['compact extra dimensions', 'kaluza klein unproven'], 'Leading model', 'Kaluza-Klein and string-theory models can add compact extra dimensions, sometimes pictured as tiny curled loops. No confirmed experiment has detected extra spatial dimensions.'),
      lesson('pack-dimensions-multiverse-6', 'Many Worlds is an interpretation', ['many worlds interpretation', 'parallel universe evidence'], 'Leading model', 'Many-Worlds is an interpretation of quantum theory in which outcomes branch. There is no confirmed observation of another universe and no measured distance to one.'),
      lesson('pack-dimensions-multiverse-7', 'Portals are fictional', ['dimensional portal fiction', 'no real dimension portal'], 'Fictional concept', 'Stories use gates and rifts to travel between dimensions. There is no known real-world physics or technology that opens a portal to another dimension.'),
    ],
  },
  {
    format: LESSON_PACK_FORMAT,
    version: 1,
    id: 'life-terraforming',
    title: 'Origins of Life & Terraforming',
    summary: 'Open questions about life’s origin, major Earth transitions, and planetary baselines.',
    lessons: [
      lesson('pack-life-terraforming-1', 'Abiogenesis remains open', ['abiogenesis open question', 'origin of life unknown'], 'Open question', 'Abiogenesis is the scientific question of how life arose from non-living chemistry. Researchers study plausible pathways, but the path from chemistry to the first cell has not been reproduced start to finish.'),
      lesson('pack-life-terraforming-2', 'Great Oxidation Event', ['great oxidation event', 'oxygen rise earth'], 'Established fact', 'The Great Oxidation Event was a major rise of oxygen in Earth’s atmosphere, roughly 2.4 billion years ago, linked to photosynthetic microbes. It changed surface chemistry and later habitats.'),
      lesson('pack-life-terraforming-3', 'Cambrian diversification', ['cambrian animal diversification', 'cambrian period fossils'], 'Established fact', 'The Cambrian Period, beginning about 539 million years ago, is known for rapid diversification of animal body plans in the fossil record. It followed a long earlier history of microbial life.'),
      lesson('pack-life-terraforming-4', 'Mars baseline', ['mars thin atmosphere baseline', 'mars habitat baseline'], 'Established fact', 'Mars has a thin carbon-dioxide atmosphere, about 0.6 percent of Earth sea-level pressure, cold average temperatures, and 0.38 g gravity. Near-term habitat ideas focus on sealed domes, not open-air cities.'),
      lesson('pack-life-terraforming-5', 'Moon and Venus baselines', ['moon vacuum baseline', 'venus surface baseline'], 'Established fact', 'The Moon is near vacuum with two-week nights. Venus has a crushing atmosphere near 92 bar and surface temperatures around 464 C. Those baselines make open surface cities impractical with current methods.'),
      lesson('pack-life-terraforming-6', 'Planetary protection', ['planetary protection basics', 'protect other worlds contamination'], 'Established fact', 'Planetary protection aims to avoid contaminating other worlds with Earth life and to protect Earth from returned samples. It is a research and mission practice, not a claim that alien life has been found.'),
      lesson('pack-life-terraforming-7', 'Terraforming remains hypothetical', ['terraforming hypothetical timescale', 'planet terraforming not forecast'], 'Open question', 'Full planetary terraforming remains hypothetical and would span centuries to millennia, or may be impractical. Illustrative climate sketches are not certified forecasts.'),
    ],
  },
  {
    format: LESSON_PACK_FORMAT,
    version: 1,
    id: 'rockets-space',
    title: 'Rockets, Spacecraft & Space GPS',
    summary: 'Rocket equation, staging, propulsion contrasts, belts, light-time, and simulated telemetry.',
    lessons: [
      lesson('pack-rockets-space-1', 'Tsiolkovsky delta-v', ['tsiolkovsky delta v', 'rocket equation masses'], 'Established fact', 'The Tsiolkovsky rocket equation says delta-v equals exhaust speed times the natural log of initial mass divided by final mass. More propellant or higher exhaust speed raises delta-v, with diminishing returns.', 'Engineering'),
      lesson('pack-rockets-space-2', 'Why rockets stage', ['why rockets stage', 'staging drops empty mass'], 'Established fact', 'Staging drops empty tanks and engines so the remaining vehicle has a better mass ratio. Staging adds separation events and complexity.', 'Engineering'),
      lesson('pack-rockets-space-3', 'Chemical versus ion drives', ['ion versus chemical thrust', 'ion drive low thrust'], 'Established fact', 'Chemical stages produce high thrust for short burns. Ion and Hall-effect drives have high exhaust speed and very low thrust, so they accelerate slowly over long periods.', 'Engineering'),
      lesson('pack-rockets-space-4', 'Van Allen belts', ['van allen radiation belts', 'trapped particle belts'], 'Established fact', 'The Van Allen belts are regions of trapped charged particles around Earth. Spacecraft trajectories and shielding plans treat them as a radiation environment, not as a wall.'),
      lesson('pack-rockets-space-5', 'Light-time lag', ['space light time lag', 'mars signal delay'], 'Established fact', 'Radio signals travel at light speed, so deep-space commands and telemetry have a delay. One-way light time to Mars is minutes, depending on distance. A local simulator is not a live spacecraft link.'),
      lesson('pack-rockets-space-6', 'Simulated telemetry', ['simulated satellite telemetry', 'local downlink console'], 'Established fact', 'GantryVane satellite telemetry is a local simulation. It does not command a real spacecraft and does not read a live downlink.'),
      lesson('pack-rockets-space-7', 'Space GPS is simulated', ['simulated space gps', 'not device location gps'], 'Established fact', 'The Space GPS tab is a simulated navigation map. It does not read device location and is not a flight system.'),
    ],
  },
  {
    format: LESSON_PACK_FORMAT,
    version: 1,
    id: 'hover-energy',
    title: 'Hover, Battery & Solar Labs',
    summary: 'Cushion pressure, disk loading, PID basics, battery safety, and solar derating.',
    lessons: [
      lesson('pack-hover-energy-1', 'Cushion pressure', ['hover cushion pressure', 'pressure equals force over area'], 'Established fact', 'Cushion pressure is force divided by cushion area. Lift fans must also replace air leaking under the skirt, so real hovercraft power is more than a static pressure number.', 'Engineering'),
      lesson('pack-hover-energy-2', 'Disk loading and hover power', ['rotor disk loading', 'ideal hover power'], 'Established fact', 'Disk loading is thrust divided by rotor disk area. Ideal hover power rises quickly with thrust and falls as disk area grows. Real rotors need more power than the ideal momentum estimate.', 'Engineering'),
      lesson('pack-hover-energy-3', 'PID altitude basics', ['pid altitude basics', 'proportional integral derivative hover'], 'Established fact', 'A PID loop combines present error, accumulated error, and error change. Educational hover sketches use bounded gains and are not certified flight-controller code.', 'Engineering'),
      lesson('pack-hover-energy-4', 'LFP battery caution', ['lfp battery safety', 'lithium iron phosphate caution'], 'Established fact', 'LFP cells are relatively stable among lithium-ion families and still need a BMS, fusing, and thermal control. Do not short, puncture, or DIY-assemble high-voltage packs.', 'Engineering'),
      lesson('pack-hover-energy-5', 'NMC and sodium-ion notes', ['nmc battery caution', 'sodium ion battery note'], 'Established fact', 'NMC cells offer higher energy density with tighter thermal limits. Sodium-ion is a developing family with its own voltage window. Both still require qualified handling and recycling.', 'Engineering'),
      lesson('pack-hover-energy-6', 'Solar temperature derating', ['solar temperature derating', 'pv heat reduces output'], 'Established fact', 'Photovoltaic output usually falls as module temperature rises above the rating point. Shade, dust, and inverter limits also reduce delivered power. This is a conceptual estimate, not a stamped design.', 'Engineering'),
      lesson('pack-hover-energy-7', 'DC solar safety', ['solar dc safety reminder', 'rapid shutdown electrician'], 'Established fact', 'Rooftop and battery DC can injure or start a fire. Use listed equipment, rapid shutdown where required, permits, and a licensed electrician. This app does not provide wiring instructions.', 'Engineering'),
    ],
  },
  {
    format: LESSON_PACK_FORMAT,
    version: 1,
    id: 'machine-automation',
    title: 'Machine Code & Automation',
    summary: 'Compiler pipeline, MMIO sensors, hydraulics, and conveyor safety interlocks.',
    lessons: [
      lesson('pack-machine-automation-1', 'Source to binary pipeline', ['source ir assembly hex', 'compiler pipeline stages'], 'Established fact', 'A teaching compiler pipeline can show source, intermediate representation, assembly, hex, and binary. GantryVane’s Machine Code Lab is a toy pipeline, not a production toolchain.', 'Coding'),
      lesson('pack-machine-automation-2', 'MMIO sensors', ['mmio sensor registers', 'memory mapped io basics'], 'Established fact', 'Memory-mapped I/O lets a program read sensor registers and write actuator registers at fixed addresses. Classroom sketches stay inside the toy CPU and do not drive real machines.', 'Coding'),
      lesson('pack-machine-automation-3', 'Pascal law hydraulics', ['pascal law hydraulics', 'confined fluid pressure'], 'Established fact', 'Pascal’s law says pressure applied to a confined fluid is transmitted throughout the fluid. Force scales with piston area. Educational sketches are not certified hydraulic designs.', 'Engineering'),
      lesson('pack-machine-automation-4', 'Conveyor interlocks', ['conveyor safety interlock', 'guard interlock conveyor'], 'Established fact', 'A conveyor interlock stops or blocks motion when a guard is open or a jam is detected. Interlocks are safety functions and need real engineering review on real equipment.', 'Engineering'),
      lesson('pack-machine-automation-5', 'Emergency stop', ['conveyor emergency stop', 'estop removes motion'], 'Established fact', 'An emergency stop is meant to remove hazardous motion quickly. It does not replace guards, training, or a safe restart procedure.', 'Engineering'),
      lesson('pack-machine-automation-6', 'Warehouse sketches stay local', ['warehouse robotics sketch', 'local amr classroom sketch'], 'Established fact', 'Warehouse robot, sensor, hydraulic, and conveyor views in this app are classroom sketches. They do not control a real robot, valve, or belt.', 'Engineering'),
    ],
  },
  {
    format: LESSON_PACK_FORMAT,
    version: 1,
    id: 'programming-math',
    title: 'Programming, Language Forge & Math',
    summary: 'Compile, test, and debug; lexing and parsing; safe evaluation; algebra and stats.',
    lessons: [
      lesson('pack-programming-math-1', 'Compile test debug loop', ['compile test debug loop', 'edit run check cycle'], 'Established fact', 'A basic programming loop is edit, run or compile, test, and debug. A failing test is information. Fix one cause, then run the check again.', 'Coding'),
      lesson('pack-programming-math-2', 'Lexing and parsing', ['lexing and parsing', 'tokens and syntax tree'], 'Established fact', 'A lexer turns source text into tokens. A parser checks grammar and builds a structure such as an abstract syntax tree. Language Forge uses this idea for small teaching languages.', 'Coding'),
      lesson('pack-programming-math-3', 'Abstract syntax tree', ['abstract syntax tree', 'ast program structure'], 'Established fact', 'An abstract syntax tree represents program structure: expressions, statements, and nesting. Tools walk the tree to interpret, check, or translate code.', 'Coding'),
      lesson('pack-programming-math-4', 'Avoid unsafe eval', ['avoid unsafe eval', 'do not eval untrusted text'], 'Established fact', 'eval and new Function turn text into running code. Prefer parsing data with a small allowlist or JSON.parse. GantryVane’s safe checkers do not execute untrusted scripts through eval.', 'Coding'),
      lesson('pack-programming-math-5', 'Algebra check', ['algebra equation check', 'solve and substitute back'], 'Established fact', 'After solving an equation, substitute the result back into the original equation. A mismatch means an algebra or arithmetic error.', 'General'),
      lesson('pack-programming-math-6', 'Mean and spread', ['mean and standard deviation', 'sample statistics basics'], 'Established fact', 'The mean is the sum divided by the count. Spread measures such as standard deviation describe how far values sit from the mean. Small samples can mislead.', 'General'),
      lesson('pack-programming-math-7', 'Language Forge sandbox', ['language forge sandbox', 'teaching language interpreter'], 'Established fact', 'Language Forge designs small teaching languages and runs them in a sandboxed interpreter with step limits. It is not a production compiler.', 'Coding'),
    ],
  },
  {
    format: LESSON_PACK_FORMAT,
    version: 1,
    id: 'safety-honest-ai',
    title: 'Safety, Security & Honest AI Limits',
    summary: 'Scam cues, camera hardening, prototype limits, and read-only connection patterns.',
    lessons: [
      lesson('pack-safety-honest-ai-1', 'Phishing and scam cues', ['phishing scam cues', 'urgent payment scam signs'], 'Established fact', 'Common scam cues include unexpected urgency, requests to move money or share codes, look-alike links, and pressure to keep the request secret. Pause and verify through a known official channel.', 'Security'),
      lesson('pack-safety-honest-ai-2', 'Camera hardening basics', ['camera hardening basics', 'change default camera password'], 'Established fact', 'Harden cameras by changing default credentials on the device itself, keeping firmware updated, limiting network exposure, and turning off unused remote access. This app does not scan other people’s cameras.', 'Security'),
      lesson('pack-safety-honest-ai-3', 'No live crime detection', ['no live crime detection', 'triage cannot dispatch help'], 'Established fact', 'GantryVane triage can check local scam indicators and keep a factual incident log. It cannot detect real-world crime or dispatch emergency services. For active danger, contact local emergency services.', 'Security'),
      lesson('pack-safety-honest-ai-4', 'Read-only OAuth versus passwords', ['read only oauth pattern', 'do not share brokerage password'], 'Established fact', 'A production read-only connection should use the broker or aggregator’s official sign-in and a limited scope. Do not share a brokerage password with an app. This prototype is not connected to any real brokerage.', 'Security'),
      lesson('pack-safety-honest-ai-5', 'Prototype limits', ['gantryvane prototype limits', 'local browser prototype limits'], 'Established fact', 'GantryVane is a browser prototype. Chat uses local logic, Messages stay on this device, and Grok Bridge is a manual handoff. None of those is a live multi-user service or a live Grok API.'),
      lesson('pack-safety-honest-ai-6', 'Teach memory is local', ['teach gantryvane local memory', 'lesson pack local retrieval'], 'Established fact', 'Teach GantryVane stores Q&A lessons in this browser and retrieves them by keyword. Installing a lesson pack does not retrain a model and does not sync to other devices.'),
      lesson('pack-safety-honest-ai-7', 'Announcements stay local', ['local announcement feed', 'browser only broadcast notice'], 'Established fact', 'Announcements in Messages are stored in this browser only. They do not push to other visitors or devices until a real backend with authentication and a database is added.'),
    ],
  },
]

export function packById(id: string): LessonPack | undefined {
  return CURATED_PACKS.find((pack) => pack.id === id)
}

export function loadInstalledPackIds(): string[] {
  try {
    const raw = localStorage.getItem(PACK_PROGRESS_KEY)
    const parsed = raw ? JSON.parse(raw) as unknown : []
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string') : []
  } catch {
    return []
  }
}

function saveInstalledPackIds(ids: string[]): void {
  localStorage.setItem(PACK_PROGRESS_KEY, JSON.stringify([...new Set(ids)]))
}

export function packProblem(pack: LessonPack): string {
  if (pack.format !== LESSON_PACK_FORMAT || pack.version !== 1) return 'Use a GantryVane lesson pack, version 1.'
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(pack.id) || pack.id.length > 40) return 'Pack id must be a short lowercase slug.'
  if (pack.title.trim().length < 3 || pack.title.length > 80) return 'Pack title must be 3 to 80 characters.'
  if (!Array.isArray(pack.lessons) || pack.lessons.length < 1 || pack.lessons.length > 12) return 'A pack needs 1 to 12 lessons.'
  const ids = new Set<string>()
  for (const item of pack.lessons) {
    if (!item.id || ids.has(item.id)) return 'Each lesson needs a unique id.'
    ids.add(item.id)
    const problem = learnedProblem({ title: item.title, keywords: item.keywords, answer: item.answer, source: pack.title })
    if (problem) return problem
  }
  const blob = JSON.stringify(pack)
  if (findPii(blob).length) return 'Do not put passwords, SSNs, account numbers, API keys, or other sensitive personal data into a lesson pack.'
  return ''
}

function toEntry(pack: LessonPack, item: PackLesson): LearnedEntry {
  const now = Date.now()
  return {
    id: item.id,
    title: item.title,
    keywords: parseKeywords(item.keywords.join(',')),
    answer: item.answer,
    category: item.category,
    source: `Lesson pack: ${pack.id}`,
    enabled: true,
    createdAt: now,
    updatedAt: now,
  }
}

export function installLessonPack(pack: LessonPack): { added: number; error?: string } {
  const problem = packProblem(pack)
  if (problem) return { added: 0, error: problem }
  const current = loadLearned()
  const missing = pack.lessons.filter((item) => !current.some((entry) => entry.id === item.id)).map((item) => toEntry(pack, item))
  if (current.length + missing.length > 200) return { added: 0, error: 'Local memory is full. Remove a lesson before installing this pack.' }
  saveLearned([...missing, ...current])
  saveInstalledPackIds([...loadInstalledPackIds(), pack.id])
  return { added: missing.length }
}

export function uninstallLessonPack(packId: string): number {
  const current = loadLearned()
  const next = current.filter((entry) => entry.source !== `Lesson pack: ${packId}` && !entry.id.startsWith(`pack-${packId}-`))
  saveLearned(next)
  saveInstalledPackIds(loadInstalledPackIds().filter((id) => id !== packId))
  return current.length - next.length
}

export function packProgress() {
  const installed = loadInstalledPackIds().filter((id) => CURATED_PACKS.some((pack) => pack.id === id) || loadLearned().some((entry) => entry.source === `Lesson pack: ${id}`))
  const active = loadLearned().filter((entry) => entry.enabled && entry.source.startsWith('Lesson pack: ')).length
  return { installed: installed.length, total: CURATED_PACKS.length, active }
}

export function exportLessonPack(pack: LessonPack): string {
  return JSON.stringify(pack, null, 2)
}

export function parseLessonPack(raw: string): { ok: true; pack: LessonPack } | { ok: false; error: string } {
  if (raw.length > 200_000) return { ok: false, error: 'That lesson pack is larger than the 200 KB local limit.' }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, error: 'That text is not valid JSON.' }
  }
  if (!parsed || typeof parsed !== 'object') return { ok: false, error: 'The lesson pack schema is not valid.' }
  const item = parsed as Record<string, unknown>
  if (!Array.isArray(item.lessons)) return { ok: false, error: 'The lesson pack schema is not valid.' }
  const lessons: PackLesson[] = []
  for (const lessonItem of item.lessons) {
    if (!lessonItem || typeof lessonItem !== 'object') return { ok: false, error: 'One lesson is not valid.' }
    const row = lessonItem as Record<string, unknown>
    if (typeof row.id !== 'string' || typeof row.title !== 'string' || typeof row.answer !== 'string' || !Array.isArray(row.keywords)) {
      return { ok: false, error: 'One lesson is missing id, title, keywords, or answer.' }
    }
    const category = row.category === 'Engineering' || row.category === 'Coding' || row.category === 'Security' || row.category === 'Business' || row.category === 'General' ? row.category : 'General'
    const stance: LessonStance = row.stance === 'Leading model' || row.stance === 'Open question' || row.stance === 'Fictional concept' || row.stance === 'Established fact' ? row.stance : 'Established fact'
    lessons.push({
      id: row.id,
      title: row.title,
      keywords: parseKeywords(row.keywords.filter((keyword) => typeof keyword === 'string').join(',')),
      answer: row.answer,
      category,
      stance,
    })
  }
  const pack: LessonPack = {
    format: LESSON_PACK_FORMAT,
    version: 1,
    id: typeof item.id === 'string' ? item.id : '',
    title: typeof item.title === 'string' ? item.title : '',
    summary: typeof item.summary === 'string' ? item.summary : '',
    lessons,
  }
  if ((item.format !== LESSON_PACK_FORMAT && item.format !== 'lesson_pack') || item.version !== 1) return { ok: false, error: 'Use format gantryvane-lesson-pack or lesson_pack, version 1.' }
  const problem = packProblem(pack)
  if (problem) return { ok: false, error: problem }
  return { ok: true, pack }
}

export function lessonPackPrompt(topic: string): string {
  const safeTopic = topic.trim().slice(0, 120) || 'a classroom science topic'
  return [
    'Write one GantryVane lesson pack as JSON only. No markdown fence.',
    `Topic: ${safeTopic}`,
    'Separate established facts, leading models, open questions, and fictional concepts.',
    'No weapons, no medical claims, no unsafe DIY steps, and no private personal data.',
    'Schema:',
    JSON.stringify({
      format: LESSON_PACK_FORMAT,
      version: 1,
      id: 'short-slug',
      title: 'Pack title',
      summary: 'One sentence',
      lessons: [{ id: 'pack-short-slug-1', title: 'Lesson title', keywords: ['trigger phrase'], answer: 'Established fact: ...', category: 'General', stance: 'Established fact' }],
    }, null, 2),
    'Use 6 to 8 lessons. Keywords are comma-safe phrases of 3 to 80 characters.',
  ].join('\n')
}
