export type Idea = {
  title: string
  domain: string
  budget: 'low' | 'medium' | 'high'
  skills: string[]
  summary: string
}

export const IDEAS: Idea[] = [
  {
    title: 'Depot charge planner for delivery vans',
    domain: 'EV',
    budget: 'medium',
    skills: ['software', 'operations'],
    summary: 'Schedule overnight charging windows from route length, charger count, and tariff hours.',
  },
  {
    title: 'Used EV battery health reports',
    domain: 'EV',
    budget: 'low',
    skills: ['software', 'sales'],
    summary: 'Turn OBD logs into a plain-language range and degradation report for independent dealers.',
  },
  {
    title: 'Warehouse rover inspection kit',
    domain: 'Robotics',
    budget: 'high',
    skills: ['robotics', 'software'],
    summary: 'A small rover plus checklist software for night inventory and spill checks.',
  },
  {
    title: 'PID tuning notebook for student robots',
    domain: 'Robotics',
    budget: 'low',
    skills: ['software', 'teaching'],
    summary: 'Interactive lessons that show overshoot, settle time, and safe gain ranges.',
  },
  {
    title: 'Field service dispatch board',
    domain: 'Software',
    budget: 'medium',
    skills: ['software', 'operations'],
    summary: 'A simple board for technicians, parts, and same-day EV charger repairs.',
  },
  {
    title: 'Local maker spare-parts shop',
    domain: 'E-commerce',
    budget: 'low',
    skills: ['sales', 'operations'],
    summary: 'Sell belts, wheels, and connectors with compatibility notes for common kits.',
  },
  {
    title: 'Trailer aero and range estimator',
    domain: 'EV',
    budget: 'medium',
    skills: ['software', 'engineering'],
    summary: 'Estimate towing range loss from trailer mass, frontal area, and highway speed.',
  },
  {
    title: 'Hover demo safety checklist app',
    domain: 'Robotics',
    budget: 'low',
    skills: ['software', 'teaching'],
    summary: 'A preflight checklist for classroom hovercraft and thrust-stand demos.',
  },
]

export const CHECKLIST_ITEMS = [
  { id: 'problem', label: 'Write the customer problem in one sentence' },
  { id: 'buyer', label: 'Name the first buyer and how they pay' },
  { id: 'offer', label: 'Define the smallest paid offer' },
  { id: 'cost', label: 'List startup costs and monthly fixed costs' },
  { id: 'channel', label: 'Pick one acquisition channel to test' },
  { id: 'legal', label: 'Check licenses, insurance, and safety rules' },
  { id: 'metrics', label: 'Choose three weekly metrics' },
  { id: 'review', label: 'Schedule a two-week review date' },
]

export const CANVAS_FIELDS = [
  { id: 'problem', label: 'Problem' },
  { id: 'customers', label: 'Customer segments' },
  { id: 'value', label: 'Unique value' },
  { id: 'solution', label: 'Solution' },
  { id: 'channels', label: 'Channels' },
  { id: 'revenue', label: 'Revenue streams' },
  { id: 'costs', label: 'Cost structure' },
  { id: 'metrics', label: 'Key metrics' },
  { id: 'advantage', label: 'Unfair advantage' },
]
