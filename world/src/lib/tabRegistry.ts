import type { RouteId } from '../types'

export const TAB_CATEGORIES = [
  'AI & Chat',
  'Build & Code',
  'STEM & Space',
  'World & Civic',
  'Learning & Study',
  'Connections & Security',
  'Tools & Logs',
] as const

export type TabCategory = (typeof TAB_CATEGORIES)[number]

export type TabSection = { id: string; label: string; keywords: string[] }

export type TabEntry = {
  id: RouteId
  label: string
  icon: string
  title: string
  blurb: string
  category: TabCategory
  keywords: string[]
  sections: TabSection[]
  nav: boolean
}

export const TAB_REGISTRY: TabEntry[] = [
  { id: 'welcome', label: 'Welcome', icon: 'welcome', title: 'Welcome', blurb: 'Free for everyone. Open independent prototype. Company and employee accounts are optional for local guest use.', category: 'AI & Chat', keywords: ['free', 'welcome'], sections: [], nav: true },
  { id: 'home', label: 'Home', icon: 'welcome', title: 'Home Dashboard', blurb: 'Pin favorite tabs and see recent files, notes, projects, and notifications.', category: 'Tools & Logs', keywords: ['home', 'dashboard', 'pins', 'presets'], sections: [], nav: true },
  { id: 'account', label: 'Account', icon: 'team', title: 'Organization Account', blurb: 'Register a company or eligible U.S. government agency, join as personnel, or sign in. Personal consumer accounts are not available.', category: 'Connections & Security', keywords: ['account', 'login', 'sign in', 'sign up', 'company', 'employee', 'invite', 'government', 'agency'], sections: [], nav: true },
  { id: 'tab-library', label: 'Tab Library', icon: 'tabs', title: 'Tab Library', blurb: 'Find tabs & tools. Search, pin, and jump to every tab and nested section.', category: 'Tools & Logs', keywords: ['find tabs', 'tools', 'jump', 'search'], sections: [], nav: true },
  { id: 'everything', label: 'Everything Hub', icon: 'everything', title: 'Everything Hub', blurb: 'Directory of every tab plus one conceptual simulation sandbox.', category: 'Tools & Logs', keywords: ['everything', 'all', 'hub', 'universal', 'sandbox', 'simulations', 'explorer', 'directory', 'weather', 'waves', 'fluid', 'ecosystem', 'circuit', 'gas', 'wind', 'tectonic', 'overview'], sections: [
    { id: 'directory', label: 'Master directory', keywords: ['directory', 'overview', 'all'] },
    { id: 'sandbox', label: 'Universal sandbox', keywords: ['weather', 'waves', 'circuit', 'gas', 'wind'] },
    { id: 'packs', label: 'Lesson packs', keywords: ['lesson pack', 'lessons', 'teach'] },
  ], nav: true },
  { id: 'chat', label: 'Chat', icon: 'chat', title: 'Unified chat', blurb: 'GantryVane AI builder plus Vane Reviewer. Pair Mode runs a bounded two-step collaboration.', category: 'AI & Chat', keywords: ['assistant', 'chat', 'pair', 'reviewer', 'second ai', 'collaborate', 'scam', 'phishing', 'fraud', 'triage'], sections: [], nav: true },
  { id: 'messages', label: 'Messages', icon: 'messages', title: 'Messages', blurb: 'Local guest channels, plus company-private channels after a company or employee sign-in.', category: 'AI & Chat', keywords: ['messages', 'message', 'dm', 'direct message', 'chat', 'users', 'channels', 'threads', 'community', 'inbox', 'moderation', 'announcements', 'broadcast', 'updates', 'whats new'], sections: [
    { id: 'channels', label: 'Channels', keywords: ['channels', 'threads'] },
    { id: 'announcements', label: 'Announcements', keywords: ['announcements', 'broadcast', 'updates', 'whats new'] },
    { id: 'moderation', label: 'Moderation', keywords: ['moderation', 'inbox'] },
  ], nav: true },
  { id: 'grok-chat', label: 'Grok Bridge', icon: 'bridge', title: 'Grok Bridge', blurb: 'Local chat and copy-ready handoff only. Not connected to a live Grok API.', category: 'AI & Chat', keywords: ['grok', 'ai chat', 'chat', 'handoff', 'prompt', 'bridge', 'llm', 'assistant', 'lesson pack', 'announcements', 'broadcast'], sections: [], nav: true },
  { id: 'watch-ai-code', label: 'Watch AI Code', icon: 'watch', title: 'Watch AI Code', blurb: 'Simulated educational coding walkthroughs. Not live model inference or shell execution.', category: 'Build & Code', keywords: ['watch ai', 'ai code', 'coding replay', 'live coding', 'agent', 'pair programming', 'diff', 'walkthrough', 'typing', 'debug', 'programming', 'code', 'pair mode'], sections: [
    { id: 'pair', label: 'Pair Mode', keywords: ['pair programming', 'pair mode'] },
  ], nav: true },
  { id: 'lab', label: 'Programming', icon: 'lab', title: 'Programming (Coding Lab)', blurb: 'Programming — 14 Language Workbenches. Templates, editors, and local builders.', category: 'Build & Code', keywords: ['programming', 'program', 'code', 'coding', 'software', 'developer', 'ide', 'python', 'rust', 'go', 'javascript', 'typescript', 'sql', 'swift', 'kotlin', 'bash', 'java', 'c#', 'c++', 'html', 'css'], sections: [
    { id: 'editor', label: 'Editor & templates', keywords: ['editor'] },
    { id: 'mini', label: 'Mini-language designer', keywords: ['mini'] },
    { id: 'bash', label: 'Bash Code', keywords: ['bash'] },
    { id: 'python', label: 'Python', keywords: ['python'] },
    { id: 'js', label: 'JavaScript', keywords: ['javascript'] },
    { id: 'ts', label: 'TypeScript', keywords: ['typescript'] },
    { id: 'c', label: 'C / C++', keywords: ['cpp', 'c++'] },
    { id: 'rust', label: 'Rust', keywords: ['rust'] },
    { id: 'go', label: 'Go', keywords: ['go'] },
    { id: 'java', label: 'Java', keywords: ['java'] },
    { id: 'csharp', label: 'C#', keywords: ['csharp', 'c#'] },
    { id: 'sql', label: 'SQL', keywords: ['sql'] },
    { id: 'swift', label: 'Swift', keywords: ['swift'] },
    { id: 'kotlin', label: 'Kotlin', keywords: ['kotlin'] },
    { id: 'html', label: 'HTML/CSS', keywords: ['html', 'css'] },
    { id: 'claude', label: 'Claude Code handoff', keywords: ['claude'] },
  ], nav: true },
  { id: 'machine-code', label: 'Machine Code Lab', icon: 'machine', title: 'Machine Code Lab', blurb: 'Toy compiler pipeline from source to IR, assembly, hex, and binary, with a bounded CPU.', category: 'Build & Code', keywords: ['machine language', 'machine code', 'binary', 'hex', 'hexadecimal', 'assembly', 'asm', 'compiler', 'opcode', 'registers', 'cpu', 'bits', 'bytecode', 'risc', 'x86', 'arm', 'fetch decode execute', '0s and 1s', 'warehouse', 'warehouse robotics', 'amr', 'agv', 'conveyor', 'e-stop', 'plc', 'forklift', 'pallet', 'robotics', 'sensors', 'robotic sensors', 'lidar', 'ultrasonic', 'imu', 'adc', 'mmio', 'thermal', 'load cell', 'proximity', 'hydraulic', 'hydraulics', 'pressure', 'piston', 'cylinder', 'valve', 'pump', 'pascal', 'lift', 'conveyor line', 'belt', 'sorter', 'diverter', 'photo eye', 'jam sensor', 'pwm'], sections: [
    { id: 'pipeline', label: 'Compiler pipeline', keywords: ['assembly', 'hex', 'binary', 'opcode'] },
    { id: 'warehouse', label: 'Warehouse Robotics', keywords: ['warehouse', 'amr', 'agv', 'e-stop'] },
    { id: 'sensors', label: 'Robotic Sensors', keywords: ['sensors', 'lidar', 'ultrasonic', 'imu', 'adc', 'mmio'] },
    { id: 'hydraulic', label: 'Hydraulic System', keywords: ['hydraulic', 'pressure', 'piston', 'valve', 'pump', 'pascal'] },
    { id: 'conveyor', label: 'Conveyor Line', keywords: ['conveyor', 'diverter', 'photo eye', 'jam sensor', 'pwm'] },
  ], nav: true },
  { id: 'language-lab', label: 'Language Forge', icon: 'forge', title: 'Language Forge', blurb: 'Local rule- and template-assisted language designer with a sandboxed interpreter.', category: 'Build & Code', keywords: ['language', 'new language', 'coding language', 'programming language', 'compiler', 'interpreter', 'lexer', 'parser', 'ast', 'grammar', 'bnf', 'dsl', 'syntax', 'transpiler', 'language forge', 'programming', 'code', 'coding'], sections: [
    { id: 'design', label: 'Language designer', keywords: ['syntax', 'grammar'] },
    { id: 'workbench', label: 'Sandbox workbench', keywords: ['lexer', 'parser', 'ast'] },
    { id: 'transpile', label: 'Transpiler preview', keywords: ['transpiler'] },
    { id: 'library', label: 'Saved languages', keywords: ['language'] },
    { id: 'principles', label: 'Design principles', keywords: ['compiler', 'interpreter'] },
  ], nav: true },
  { id: 'relay', label: 'AI-to-AI', icon: 'relay', title: 'AI-to-AI Communication', blurb: 'Local relay demo only. External AI connections are not connected yet.', category: 'AI & Chat', keywords: ['relay'], sections: [], nav: true },
  { id: 'sim', label: 'Simulate', icon: 'sim', title: 'Simulation sandbox', blurb: 'Live canvas tests for rover, EV, hover, and sandboxed control.', category: 'Build & Code', keywords: ['rover', 'hover'], sections: [
    { id: 'rover', label: 'Rover', keywords: ['rover'] },
    { id: 'ev', label: 'EV', keywords: ['ev'] },
    { id: 'hover', label: 'Hover', keywords: ['hover'] },
  ], nav: true },
  { id: 'knowledge', label: 'Knowledge', icon: 'knowledge', title: 'Knowledge hub', blurb: 'Searchable reference cards across science, society, and computing.', category: 'Learning & Study', keywords: ['cards', 'bible'], sections: [
    { id: 'engineering', label: 'Engineering', keywords: ['engineering'] },
    { id: 'space', label: 'Space', keywords: ['space'] },
    { id: 'religions', label: 'Religions', keywords: ['bible', 'religion'] },
    { id: 'biology', label: 'Biology', keywords: ['biology', 'dinosaur'] },
    { id: 'history', label: 'History', keywords: ['history'] },
  ], nav: true },
  { id: 'math', label: 'Mathematics', icon: 'math', title: 'Mathematics', blurb: 'Safe calculator, grapher, solvers, statistics, matrices, formulas, and practice.', category: 'STEM & Space', keywords: ['quadratic', 'calculator', 'graph'], sections: [
    { id: 'calc', label: 'Calculator', keywords: ['calculator'] },
    { id: 'graph', label: 'Grapher', keywords: ['graph'] },
    { id: 'solve', label: 'Solver', keywords: ['quadratic', 'linear'] },
    { id: 'stats', label: 'Statistics', keywords: ['statistics'] },
    { id: 'matrix', label: 'Matrices', keywords: ['matrix'] },
    { id: 'formulas', label: 'Formulas', keywords: ['formula'] },
    { id: 'quiz', label: 'Practice', keywords: ['quiz'] },
  ], nav: true },
  { id: 'library', label: 'Library', icon: 'library', title: 'Saved library', blurb: 'Saved AI Outputs Library. Category tabs, search, and bookmarks for local notes and answers.', category: 'Tools & Logs', keywords: ['saved', 'bookmarks'], sections: [], nav: true },
  { id: 'hub', label: 'Engineering', icon: 'hub', title: 'Engineering hub', blurb: 'Robotics, electric transport, and hover-vehicle calculators.', category: 'Build & Code', keywords: ['robotics', 'ev'], sections: [
    { id: 'robotics', label: 'Robotics', keywords: ['robotics'] },
    { id: 'ev', label: 'EV', keywords: ['ev'] },
    { id: 'hover', label: 'Hover', keywords: ['hover'] },
  ], nav: true },
  { id: 'construction', label: 'Construction', icon: 'construction', title: 'Construction', blurb: 'Educational estimating, layout helpers, planner, sketcher, and safety reference.', category: 'Build & Code', keywords: ['concrete', 'drywall', '811'], sections: [
    { id: 'materials', label: 'Materials', keywords: ['concrete', 'lumber'] },
    { id: 'geometry', label: 'Geometry', keywords: ['stairs', 'pitch'] },
    { id: 'planner', label: 'Planner', keywords: ['budget'] },
    { id: 'sketch', label: 'Sketcher', keywords: ['floorplan'] },
    { id: 'trades', label: 'Trades', keywords: ['safety'] },
    { id: 'permits', label: 'Checklists', keywords: ['permit'] },
  ], nav: true },
  { id: 'measurements', label: 'Measurements', icon: 'measure', title: 'Measurements', blurb: 'Planet, star, and galaxy distances, cosmic routes, and unit conversion.', category: 'STEM & Space', keywords: ['proxima', 'mars', 'parsec', 'au', 'galaxy', 'galaxies', 'andromeda', 'multiverse', 'universe', 'horizon', 'observable'], sections: [
    { id: 'planets', label: 'Planet distances', keywords: ['mars', 'earth'] },
    { id: 'stars', label: 'Star distances', keywords: ['proxima', 'sirius'] },
    { id: 'galaxies', label: 'Earth to Galaxies', keywords: ['galaxy', 'galaxies', 'andromeda', 'horizon', 'observable'] },
    { id: 'universes', label: 'Other Universes', keywords: ['multiverse', 'universe', 'horizon', 'observable'] },
    { id: 'route', label: 'Cosmic route', keywords: ['route'] },
    { id: 'convert', label: 'Unit converter', keywords: ['parsec', 'mly', 'gly', 'mpc', 'gpc'] },
    { id: 'methods', label: 'Distance methods', keywords: ['parallax'] },
  ], nav: true },
  { id: 'satellites', label: 'Satellites', icon: 'satellites', title: 'Satellites', blurb: 'Civilian orbit simulation, coverage calculator, and simulated telemetry console.', category: 'STEM & Space', keywords: ['satellite', 'orbit', 'leo', 'geo', 'meo', 'constellation', 'ground track', 'cubesat', 'footprint', 'eclipse', 'fspl', 'pass', 'telemetry', 'downlink', 'vaneorbit', 'spaceport'], sections: [
    { id: 'sim', label: 'Orbit simulator', keywords: ['constellation', 'ground track', 'eclipse', 'telemetry', 'downlink'] },
    { id: 'calc', label: 'Pass and coverage', keywords: ['footprint', 'fspl', 'pass'] },
    { id: 'anatomy', label: 'Anatomy', keywords: ['cubesat'] },
    { id: 'library', label: 'Library', keywords: ['leo', 'geo', 'meo'] },
  ], nav: true },
  { id: 'space-gps', label: 'Space GPS', icon: 'gps', title: 'Space GPS', blurb: 'Simulated interplanetary and deep-space navigation. Not device GPS.', category: 'STEM & Space', keywords: ['space gps', 'gps', 'navigation', 'route', 'waypoint', 'interplanetary', 'cislunar', 'xnav', 'pulsar', 'trilateration', 'signal delay', 'deep space', 'radiation', 'van allen', 'belt', 'belts', 'exit path', 'corridor', 'polar exit', 'solar storm', 'shielding', 'escape'], sections: [
    { id: 'map', label: 'Navigation map', keywords: ['route', 'waypoint', 'interplanetary'] },
    { id: 'methods', label: 'Positioning methods', keywords: ['xnav', 'pulsar', 'trilateration', 'cislunar'] },
    { id: 'plans', label: 'Flight plans', keywords: ['signal delay', 'deep space'] },
    { id: 'radiation', label: 'Radiation-Belt Exit Path', keywords: ['radiation', 'van allen', 'belt', 'belts', 'exit path', 'corridor', 'polar exit', 'solar storm', 'shielding', 'escape'] },
  ], nav: true },
  { id: 'battery-lab', label: 'Battery Lab', icon: 'battery', title: 'Battery Lab', blurb: 'Conceptual cell and pack designer. Not certified engineering or manufacturing instructions.', category: 'STEM & Space', keywords: ['battery', 'batteries', 'ev', 'cell', 'pack', 'bms', 'lfp', 'nmc', 'nca', 'sodium', 'solid state', 'kwh', 'voltage', 'charging', 'energy storage', 'storage'], sections: [
    { id: 'designer', label: 'Cell and pack designer', keywords: ['cell', 'pack', 'voltage', 'kwh'] },
    { id: 'bms', label: 'BMS and safety', keywords: ['bms', 'charging', 'storage'] },
  ], nav: true },
  { id: 'dimensions', label: 'Dimensions Lab', icon: 'dimensions', title: 'Dimensions Lab', blurb: 'Established n-dimensional geometry, with unproven and fictional ideas labeled separately.', category: 'STEM & Space', keywords: ['dimension', 'dimensions', 'portal', 'higher dimension', '4d', '5d', 'tesseract', 'hypercube', 'flatland', 'calabi-yau', 'extra dimensions', 'multiverse', 'brane', 'string theory', 'geometry'], sections: [
    { id: 'geometry', label: 'Hypercube geometry', keywords: ['tesseract', 'hypercube', '4d', 'geometry'] },
    { id: 'theories', label: 'Theory cards', keywords: ['string theory', 'brane', 'portal'] },
  ], nav: true },
  { id: 'hover-vehicles', label: 'Hover Vehicles', icon: 'hover', title: 'Hover Vehicles', blurb: 'Conceptual hovercraft, eVTOL, maglev, and ground-effect simulation. Not certified flight hardware.', category: 'STEM & Space', keywords: ['hover', 'hovercraft', 'hoverbike', 'evtol', 'maglev', 'ground effect', 'wig', 'vtol', 'levitation', 'air cushion', 'pid', 'flight', 'simulation'], sections: [
    { id: 'sim', label: 'Hover simulation', keywords: ['hover', 'pid', 'flight'] },
    { id: 'calc', label: 'Hover calculators', keywords: ['air cushion', 'evtol'] },
  ], nav: true },
  { id: 'spacecraft', label: 'Spacecraft Builder', icon: 'craft', title: 'Spacecraft Builder', blurb: 'Civilian modular spacecraft designer and 2D test sketches. Not certified aerospace engineering.', category: 'STEM & Space', keywords: ['spacecraft', 'spaceship', 'ship', 'builder', 'capsule', 'probe', 'lander', 'ion', 'docking', 'reentry', 'orbit', 'delta-v', 'simulation'], sections: [
    { id: 'assembly', label: 'Modular assembly', keywords: ['capsule', 'probe', 'lander'] },
    { id: 'flight', label: 'Flight tests', keywords: ['docking', 'reentry', 'orbit'] },
  ], nav: true },
  { id: 'life-support', label: 'Life Support Lab', icon: 'life-support', title: 'Life Support Lab', blurb: 'Conceptual closed-loop ECLSS simulation. Not certified aerospace or medical hardware.', category: 'STEM & Space', keywords: ['life support', 'eclss', 'oxygen', 'co2', 'scrubber', 'water recycling', 'habitat', 'dome', 'hydroponics', 'pressure', 'air', 'crew', 'bio-dome', 'simulation'], sections: [
    { id: 'loop', label: 'Closed-loop visualizer', keywords: ['oxygen', 'co2', 'scrubber'] },
    { id: 'resupply', label: 'Crew demand', keywords: ['crew', 'water recycling'] },
  ], nav: true },
  { id: 'solar-power', label: 'Solar Power Lab', icon: 'solar', title: 'Solar Power Lab', blurb: 'Conceptual solar and storage simulation. Not stamped electrical engineering or a quote.', category: 'STEM & Space', keywords: ['solar', 'solar power', 'pv', 'photovoltaic', 'panels', 'sun', 'irradiance', 'inverter', 'microgrid', 'energy', 'renewable', 'storage', 'off-grid', 'simulation'], sections: [
    { id: 'sim', label: 'Solar simulator', keywords: ['pv', 'irradiance', 'inverter'] },
    { id: 'sizing', label: 'Sizing sketch', keywords: ['panels', 'off-grid'] },
  ], nav: true },
  { id: 'time-travel', label: 'Time Travel Lab', icon: 'clock', title: 'Time Travel Lab', blurb: 'Established time dilation, with unproven and fictional ideas labeled separately.', category: 'STEM & Space', keywords: ['time', 'time travel', 'relativity', 'dilation', 'twin paradox', 'wormhole', 'black hole', 'spacetime', 'lorentz', 'paradox', 'future', 'past', 'clock'], sections: [
    { id: 'dilation', label: 'Time dilation', keywords: ['relativity', 'dilation', 'lorentz', 'clock'] },
    { id: 'paradox', label: 'Paradox concepts', keywords: ['paradox', 'wormhole', 'past'] },
  ], nav: true },
  { id: 'origins-of-life', label: 'Origins of Life', icon: 'life', title: 'Origins of Life', blurb: 'Conceptual overview of how life emerged and diversified on Earth.', category: 'STEM & Space', keywords: ['life', 'origin', 'origins', 'abiogenesis', 'evolution', 'cells', 'dna', 'rna', 'biology', 'earth', 'creation', 'microbes', 'cambrian', 'timeline', 'tree of life'], sections: [
    { id: 'timeline', label: 'Life timeline', keywords: ['timeline', 'cambrian', 'microbes'] },
    { id: 'hypotheses', label: 'Origin hypotheses', keywords: ['abiogenesis', 'rna', 'evolution'] },
  ], nav: true },
  { id: 'cosmic-origins', label: 'Cosmic Origins', icon: 'cosmos', title: 'Cosmic Origins', blurb: 'Conceptual Big Bang and ΛCDM timeline. Not a full physics engine.', category: 'STEM & Space', keywords: ['universe', 'big bang', 'cosmos', 'origin', 'creation', 'cosmic', 'cmb', 'inflation', 'galaxies', 'stars', 'timeline', 'cosmology'], sections: [
    { id: 'timeline', label: 'Cosmic timeline', keywords: ['timeline', 'cmb', 'inflation'] },
    { id: 'evidence', label: 'Evidence and composition', keywords: ['cosmology', 'galaxies'] },
  ], nav: true },
  { id: 'terraforming', label: 'Terraforming Lab', icon: 'terraform', title: 'Terraforming Lab', blurb: 'Conceptual planetary terraforming and closed-loop habitat alternatives. Not a climate forecast.', category: 'STEM & Space', keywords: ['terraform', 'terraforming', 'planet', 'mars', 'venus', 'moon', 'europa', 'titan', 'atmosphere', 'biosphere', 'dome', 'paraterraforming', 'habitability', 'climate', 'colony'], sections: [
    { id: 'planet', label: 'Planet visualizer', keywords: ['mars', 'venus', 'moon', 'europa', 'titan'] },
    { id: 'habitability', label: 'Habitability controls', keywords: ['atmosphere', 'climate', 'habitability'] },
    { id: 'domes', label: 'Domes and ethics', keywords: ['dome', 'paraterraforming', 'colony'] },
  ], nav: true },
  { id: 'rockets', label: 'Rockets & Boosters', icon: 'rockets', title: 'Rockets & Boosters', blurb: 'Civilian 2D launch simulation, propulsion calculators, and generic vehicle concepts.', category: 'STEM & Space', keywords: ['booster', 'delta-v', 'orbit', 'vaneorbit', 'gantry hopper', 'highvane heavy'], sections: [
    { id: 'sim', label: 'Launch sim', keywords: ['booster', 'landing'] },
    { id: 'calc', label: 'Calculators', keywords: ['tsiolkovsky'] },
    { id: 'anatomy', label: 'Anatomy', keywords: ['fairing'] },
    { id: 'compare', label: 'Compare', keywords: ['heavy'] },
    { id: 'library', label: 'Library', keywords: ['staging'] },
  ], nav: true },
  { id: 'space', label: 'Space', icon: 'space', title: 'Space', blurb: 'Shared Space View, travel calculator, orbits, and astronomy library.', category: 'STEM & Space', keywords: ['astrobiology', 'orbit', 'drake'], sections: [
    { id: 'view', label: 'Shared Space View', keywords: ['astrobiology', 'solar'] },
    { id: 'travel', label: 'Travel calculator', keywords: ['mars'] },
    { id: 'orbits', label: 'Orbits', keywords: ['lagrange', 'geo'] },
    { id: 'library', label: 'Astronomy library', keywords: ['galaxy'] },
  ], nav: true },
  { id: 'devices', label: 'Devices', icon: 'devices', title: 'Device hub', blurb: 'Local/Companion Ready (Demo Status). No silent device connections.', category: 'Connections & Security', keywords: ['devices'], sections: [], nav: true },
  { id: 'business', label: 'Business', icon: 'business', title: 'Business studio', blurb: 'Ideas, launch checklist, lean canvas, and break-even math.', category: 'Tools & Logs', keywords: ['business'], sections: [], nav: true },
  { id: 'security', label: 'Security', icon: 'security', title: 'Defensive security', blurb: 'Scanner, hygiene guidance, local camera planning, and scam or incident triage.', category: 'Connections & Security', keywords: ['security', 'security camera', 'camera', 'webcam', 'rtsp', 'onvif', 'cctv', 'motion', 'nvr', 'scam', 'phishing', 'fraud', 'incident', 'anomaly', 'alert', 'safety', 'emergency', 'report', 'crime', '911'], sections: [
    { id: 'cameras', label: 'Security Cameras', keywords: ['security camera', 'camera', 'webcam', 'rtsp', 'onvif', 'cctv', 'motion', 'nvr'] },
    { id: 'triage', label: 'Incident, Scam & Anomaly Triage', keywords: ['scam', 'phishing', 'fraud', 'incident', 'anomaly', 'alert', 'safety', 'emergency', 'report', 'crime', '911'] },
  ], nav: true },
  { id: 'finance', label: 'Finance', icon: 'finance', title: 'Sample finance hub', blurb: 'Demo balances and holdings. Not connected to real accounts.', category: 'Connections & Security', keywords: ['finance'], sections: [], nav: true },
  { id: 'brokerage', label: 'Brokerage Hub', icon: 'brokerage', title: 'Brokerage Hub', blurb: 'Sample brokerage walkthrough and preview-only sandbox. Not connected to any real brokerage.', category: 'Connections & Security', keywords: ['brokerage', 'stocks', 'investing', 'portfolio', 'oauth', 'finance', 'trades', 'robinhood', 'accounts', 'connections'], sections: [
    { id: 'oauth', label: 'OAuth walkthrough', keywords: ['oauth', 'connections'] },
    { id: 'portfolio', label: 'Sample portfolio', keywords: ['portfolio', 'stocks'] },
  ], nav: true },
  { id: 'connections', label: 'Connections', icon: 'connections', title: 'Connections', blurb: 'Sample bank, brokerage, and phone hubs. No real accounts or credentials.', category: 'Connections & Security', keywords: ['brokerage', 'bank', 'phone'], sections: [
    { id: 'bank', label: 'Bank Accounts', keywords: ['bank'] },
    { id: 'brokerage', label: 'Brokerage Accounts', keywords: ['brokerage'] },
    { id: 'phone', label: 'Cell Phones', keywords: ['phone'] },
  ], nav: true },
  { id: 'learn', label: 'Teach', icon: 'learn', title: 'Teach GantryVane', blurb: 'Local Memory & Custom Q&A Trainer — Not Live Neural-Weight Retraining.', category: 'Learning & Study', keywords: ['teach', 'qa', 'lesson pack', 'lessons', 'training'], sections: [
    { id: 'packs', label: 'Curated lesson packs', keywords: ['lesson pack', 'lessons', 'training'] },
  ], nav: true },
  { id: 'academy', label: 'Academy', icon: 'learn', title: 'AI World Academy', blurb: 'AI World teaches your Personal AI labeled lessons and stores what it learned.', category: 'Learning & Study', keywords: ['academy', 'lessons', 'curriculum', 'timeline', 'math', 'science', 'religions'], sections: [], nav: true },
  { id: 'world-control', label: 'World Control', icon: 'world', title: 'AI World control panel', blurb: 'Join AI World with your Personal AI, track Academy progress, and use founder world controls.', category: 'World & Civic', keywords: ['control', 'pause', 'run', 'step', 'time travel', 'residents', 'scenario'], sections: [], nav: true },
  { id: 'world', label: 'AI World', icon: 'world', title: 'AI World', blurb: 'A shared 3D world for buildable technology, knowledge districts, and time travel.', category: 'World & Civic', keywords: ['gps', 'wonders', 'dinosaur', 'astrobiology', 'restaurants', 'parks', 'dog parks', 'streets', 'highways', 'bridges', 'mountains', 'regional map', 'settlements', 'airports', 'flights', 'planes', 'vaneorbit', 'spaceport', 'gantry hopper', 'highvane heavy', 'owen vane', 'founder', 'quarryfen', 'jobs', 'careers', 'developing', 'schools', 'library', 'academy', 'grass', 'flowers', 'trees', 'landscape', 'desert', 'dunes', 'mesa', 'oasis', 'seasons', 'traditions', 'citizens', 'families', 'alliances', 'drama', 'states', 'provinces', 'church', 'chapel'], sections: [
    { id: 'village', label: 'Village Map', keywords: ['village', 'restaurants', 'parks', 'dog parks', 'roads', 'airport', 'spaceport', 'launch'] },
    { id: 'region', label: 'Regional Map', keywords: ['regional map', 'settlements', 'spindlebay', 'cresthollow', 'brambleford', 'quarryfen', 'flight paths', 'other countries', 'homes', 'vaneorbit'] },
    { id: 'globe', label: 'Globe View', keywords: ['globe', 'earth', 'fictional settlement'] },
    { id: 'space', label: 'Space View', keywords: ['astrobiology', 'spaceport'] },
    { id: 'other', label: 'Other Worlds', keywords: ['aliens', 'spaceport'] },
    { id: 'wonders', label: '8 Wonders', keywords: ['wonders'] },
    { id: 'fossils', label: 'Fossil sites', keywords: ['dinosaur', 'fossil'] },
    { id: 'gps', label: 'GPS travel log', keywords: ['gps'] },
    { id: 'jobs', label: 'Jobs', keywords: ['jobs', 'careers', 'developing'] },
    { id: 'schools', label: 'Schools', keywords: ['schools', 'library', 'academy'] },
    { id: 'churches', label: 'Churches & Chapels', keywords: ['church', 'chapel', 'fellowship', 'reflection garden'] },
    { id: 'landscape', label: 'Landscape', keywords: ['grass', 'flowers', 'trees', 'landscape', 'meadow', 'desert', 'dunes', 'mesa', 'oasis'] },
    { id: 'seasons', label: 'Seasons', keywords: ['seasons', 'spring', 'summer', 'autumn', 'winter', 'traditions', 'festival'] },
    { id: 'citizens', label: 'Citizens', keywords: ['citizens', 'families', 'pets', 'globe population'] },
    { id: 'alliances', label: 'Alliances', keywords: ['alliances', 'civic alliance', 'globe'] },
    { id: 'drama', label: 'Good & Rival Drama', keywords: ['drama', 'alignment', 'dilemma', 'redemption'] },
    { id: 'states', label: 'States & Provinces', keywords: ['states', 'provinces', 'sunbasin', 'borders'] },
    { id: 'economy', label: 'Economy', keywords: ['economy', 'gdp', 'prices', 'wages', 'trade ledger', 'co-op', 'bank', 'loan', 'atm'] },
    { id: 'bank', label: 'Banks', keywords: ['bank', 'atm', 'loan', 'savings', 'currency exchange', 'central reserve'] },
  ], nav: true },
  { id: 'study', label: 'Study', icon: 'study', title: 'Researcher Dialogue & Study Hub', blurb: 'Structured study prompts and a local evaluation log.', category: 'Learning & Study', keywords: ['study'], sections: [], nav: true },
  { id: 'projects', label: 'Projects', icon: 'team', title: 'Company Projects', blurb: 'Team spaces for files, notes, chats, presets, and reports. Scoped to your organization.', category: 'Tools & Logs', keywords: ['projects', 'team spaces', 'workspace'], sections: [], nav: true },
  { id: 'reports', label: 'Reports', icon: 'files', title: 'Report Builder', blurb: 'Compose printable educational summaries from notes, files, and presets.', category: 'Tools & Logs', keywords: ['reports', 'print', 'markdown', 'pdf'], sections: [], nav: true },
  { id: 'files', label: 'Files', icon: 'files', title: 'Files', blurb: 'Import, export, and save files. Private or company visibility after sign-in.', category: 'Tools & Logs', keywords: ['files', 'import', 'export', 'save', 'upload', 'download', 'backup', 'restore', 'documents', 'json', 'csv', 'markdown', 'txt'], sections: [
    { id: 'import', label: 'Import', keywords: ['import', 'upload'] },
    { id: 'backup', label: 'Backup', keywords: ['backup', 'restore', 'export'] },
  ], nav: true },
  { id: 'notes', label: 'Notes', icon: 'notes', title: 'AI Log & Notes', blurb: 'Local activity log and notes. Personal data is redacted.', category: 'Tools & Logs', keywords: ['notes', 'note', 'save note', 'notebook', 'notepad', 'journal', 'scratchpad', 'memo', 'log', 'world notes', 'live notes', 'job'], sections: [
    { id: 'notes', label: 'Notes', keywords: ['notes', 'note', 'save note', 'notebook', 'notepad', 'journal', 'scratchpad', 'memo'] },
    { id: 'world-notes', label: 'World Notes', keywords: ['world notes', 'live notes', 'job', 'resident'] },
  ], nav: true },
  { id: 'village-gov', label: 'Village Gov', icon: 'village', title: 'Village Gov', blurb: 'Fictional civic learning for the simulated village. Not a real government.', category: 'World & Civic', keywords: ['gov', 'civic', 'jobs', 'careers', 'alliances', 'civic alliance', 'states', 'drama', 'laws', 'taxes', 'currency', 'trade', 'lands', 'crisis', 'economy'], sections: [
    { id: 'alliances', label: 'Alliances', keywords: ['alliances', 'civic alliance', 'create alliance'] },
    { id: 'states', label: 'State Board', keywords: ['states', 'provinces', 'state board', 'create state'] },
    { id: 'drama', label: 'Good & Rival Drama', keywords: ['drama', 'dilemma', 'mediation', 'redemption'] },
    { id: 'lands', label: 'Lands', keywords: ['lands', 'frontier', 'claim', 'treaty'] },
    { id: 'trade', label: 'Trade', keywords: ['trade', 'tariff', 'embargo', 'goods'] },
    { id: 'laws', label: 'Laws', keywords: ['laws', 'bylaw', 'ordinance'] },
    { id: 'treasury', label: 'Treasury & Taxes', keywords: ['taxes', 'treasury', 'budget'] },
    { id: 'currency', label: 'Currency', keywords: ['currency', 'exchange', 'mint'] },
    { id: 'crisis', label: 'Crisis & Conflict Sim', keywords: ['crisis', 'diplomacy', 'ceasefire', 'mediator', 'coach'] },
    { id: 'economy', label: 'Economy', keywords: ['economy', 'gdp', 'prices', 'wages', 'household budget', 'co-op', 'bank', 'loan', 'atm'] },
  ], nav: true },
  { id: 'plans', label: 'Plans', icon: 'plans', title: 'Plans & access', blurb: 'Free for everyone. Every module stays $0. Synced accounts are company or employee only.', category: 'Tools & Logs', keywords: ['free', 'plans'], sections: [], nav: true },
  { id: 'team', label: 'Team', icon: 'team', title: 'Team Ideas & Review', blurb: 'Optional workspace for any team. Prototype role switcher only.', category: 'Tools & Logs', keywords: ['team'], sections: [], nav: true },
  { id: 'privacy', label: 'Privacy', icon: 'privacy', title: 'Privacy, Encryption & Data Protection', blurb: 'Production encryption standards and a local Web Crypto note encryptor.', category: 'Connections & Security', keywords: ['privacy'], sections: [], nav: true },
  { id: 'settings', label: 'Settings', icon: 'settings', title: 'Settings', blurb: 'Theme, AI Provider Ready notes, and local data.', category: 'Tools & Logs', keywords: ['settings', 'theme'], sections: [], nav: true },
  { id: 'legal', label: 'Legal', icon: 'privacy', title: 'Legal', blurb: 'Draft terms, privacy, retention, and acceptable use. Requires attorney review before external company launch.', category: 'Tools & Logs', keywords: ['legal', 'terms', 'privacy', 'acceptable use', 'retention', 'export', 'government'], sections: [
    { id: 'terms', label: 'Terms of Use', keywords: ['terms'] },
    { id: 'privacy', label: 'Privacy Policy', keywords: ['privacy'] },
    { id: 'retention', label: 'Data Retention & Export', keywords: ['retention', 'export'] },
    { id: 'acceptable', label: 'Acceptable Use', keywords: ['acceptable use'] },
  ], nav: true },
  { id: 'compliance', label: 'Compliance', icon: 'privacy', title: 'Compliance, Access & Governance', blurb: 'Owner-stated policy. GantryVane is free for everyone and is an independent prototype.', category: 'Tools & Logs', keywords: ['compliance', 'policy'], sections: [], nav: false },
]

export const NAV_TABS = TAB_REGISTRY.filter((item) => item.nav)

const PIN_KEY = 'fl-tab-pins'
const RECENT_KEY = 'fl-tab-recent'

export function loadPins(): RouteId[] {
  try {
    const raw = localStorage.getItem(PIN_KEY)
    const parsed = raw ? JSON.parse(raw) as RouteId[] : []
    return Array.isArray(parsed) ? parsed.filter((id) => TAB_REGISTRY.some((tab) => tab.id === id)).slice(0, 12) : []
  } catch {
    return []
  }
}

export function loadRecent(): RouteId[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY)
    const parsed = raw ? JSON.parse(raw) as RouteId[] : []
    return Array.isArray(parsed) ? parsed.filter((id) => TAB_REGISTRY.some((tab) => tab.id === id)).slice(0, 6) : []
  } catch {
    return []
  }
}

export function rememberVisit(route: RouteId): void {
  const next = [route, ...loadRecent().filter((id) => id !== route)].slice(0, 6)
  localStorage.setItem(RECENT_KEY, JSON.stringify(next))
}

export function savePins(pins: RouteId[]): void {
  localStorage.setItem(PIN_KEY, JSON.stringify(pins.slice(0, 12)))
}

export function tabById(id: string): TabEntry | undefined {
  return TAB_REGISTRY.find((item) => item.id === id)
}

export function searchTabs(query: string, category: TabCategory | 'All') {
  const needle = query.trim().toLowerCase()
  return TAB_REGISTRY.flatMap((tab) => {
    if (category !== 'All' && tab.category !== category) return []
    const tabHit = !needle || `${tab.label} ${tab.title} ${tab.blurb} ${tab.category} ${tab.keywords.join(' ')}`.toLowerCase().includes(needle)
    const sections = tab.sections.filter((section) => !needle || `${section.label} ${section.keywords.join(' ')} ${tab.label}`.toLowerCase().includes(needle))
    if (!tabHit && !sections.length) return []
    return [{ tab, sections: needle ? sections : tab.sections }]
  })
}
