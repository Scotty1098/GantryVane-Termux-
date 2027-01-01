import { useState } from 'react'
import { ConstructionWorkforcePanel } from './ConstructionWorkforcePanel'

type CampusProject = {
  title: string
  type: string
  dimensions: { width?: number; depth?: number; height?: number }
  location: { district: string; region: string }
}

type Block = { label: string; x: number; y: number; w: number; d: number; h: number; color: string }

const HEALTHCARE_BLOCKS: Block[] = [
  { label: 'Clinical tower', x: 35, y: 31, w: 23, d: 22, h: 48, color: '#7caec4' },
  { label: 'Diagnostics', x: 13, y: 49, w: 19, d: 17, h: 20, color: '#93b9c6' },
  { label: 'Research', x: 62, y: 18, w: 20, d: 19, h: 25, color: '#86a9ba' },
  { label: 'Emergency', x: 61, y: 54, w: 22, d: 15, h: 16, color: '#c58c78' },
  { label: 'Utilities', x: 13, y: 17, w: 13, d: 12, h: 11, color: '#9cae8c' },
  { label: 'Parking', x: 35, y: 69, w: 20, d: 10, h: 5, color: '#89939a' },
]
const GENERAL_BLOCKS: Block[] = [
  { label: 'Main facility', x: 35, y: 31, w: 27, d: 24, h: 38, color: '#7caec4' },
  { label: 'Support', x: 13, y: 49, w: 20, d: 17, h: 18, color: '#93b9c6' },
  { label: 'Research', x: 63, y: 18, w: 19, d: 19, h: 23, color: '#86a9ba' },
  { label: 'Services', x: 62, y: 55, w: 22, d: 15, h: 14, color: '#c58c78' },
  { label: 'Utilities', x: 13, y: 17, w: 13, d: 12, h: 11, color: '#9cae8c' },
]

const TYPE_BLOCKS: Record<string, Block[]> = {
  residential: [
    { label: 'Homes', x: 18, y: 28, w: 17, d: 16, h: 12, color: '#c6ad86' },
    { label: 'Homes', x: 39, y: 17, w: 17, d: 16, h: 12, color: '#c6ad86' },
    { label: 'Apartments', x: 62, y: 30, w: 20, d: 18, h: 29, color: '#9eb6c0' },
    { label: 'Community', x: 22, y: 57, w: 19, d: 15, h: 17, color: '#c6c1a0' },
    { label: 'Shops', x: 58, y: 59, w: 22, d: 13, h: 13, color: '#c58c78' },
  ],
  commercial: [
    { label: 'Office tower', x: 34, y: 23, w: 22, d: 20, h: 52, color: '#7caec4' },
    { label: 'Business hub', x: 60, y: 25, w: 22, d: 17, h: 32, color: '#91b7c5' },
    { label: 'Retail', x: 15, y: 53, w: 22, d: 16, h: 14, color: '#c58c78' },
    { label: 'Conference', x: 43, y: 59, w: 21, d: 14, h: 19, color: '#9cae8c' },
    { label: 'Parking', x: 15, y: 17, w: 14, d: 12, h: 5, color: '#89939a' },
  ],
  industrial: [
    { label: 'Production', x: 30, y: 27, w: 34, d: 24, h: 20, color: '#9cae8c' },
    { label: 'Warehouse', x: 62, y: 22, w: 21, d: 24, h: 17, color: '#899da7' },
    { label: 'Assembly', x: 15, y: 53, w: 24, d: 17, h: 18, color: '#b6a17f' },
    { label: 'Utilities', x: 60, y: 58, w: 20, d: 13, h: 13, color: '#c58c78' },
  ],
  civic: [
    { label: 'Civic hall', x: 34, y: 29, w: 27, d: 22, h: 28, color: '#c6c1a0' },
    { label: 'Public services', x: 13, y: 51, w: 23, d: 16, h: 17, color: '#93b9c6' },
    { label: 'Library', x: 62, y: 20, w: 20, d: 18, h: 20, color: '#9cae8c' },
    { label: 'Community', x: 61, y: 56, w: 21, d: 14, h: 15, color: '#c58c78' },
  ],
  'public-safety': [
    { label: 'Training', x: 32, y: 25, w: 28, d: 23, h: 22, color: '#93b9c6' },
    { label: 'Learning', x: 13, y: 52, w: 21, d: 16, h: 15, color: '#c6c1a0' },
    { label: 'Simulation', x: 62, y: 20, w: 20, d: 18, h: 17, color: '#9cae8c' },
    { label: 'Support', x: 62, y: 56, w: 20, d: 14, h: 13, color: '#c58c78' },
  ],
  'defense-research': [
    { label: 'Research lab', x: 32, y: 26, w: 29, d: 23, h: 27, color: '#93b9c6' },
    { label: 'Materials lab', x: 13, y: 52, w: 21, d: 16, h: 18, color: '#9cae8c' },
    { label: 'Aerospace lab', x: 62, y: 20, w: 20, d: 18, h: 22, color: '#7caec4' },
    { label: 'Utilities', x: 62, y: 56, w: 20, d: 14, h: 13, color: '#c58c78' },
  ],
  education: [
    { label: 'Learning center', x: 32, y: 26, w: 28, d: 22, h: 25, color: '#c6c1a0' },
    { label: 'Science', x: 13, y: 51, w: 21, d: 16, h: 19, color: '#93b9c6' },
    { label: 'Library', x: 62, y: 20, w: 20, d: 18, h: 18, color: '#9cae8c' },
    { label: 'Student center', x: 62, y: 56, w: 20, d: 14, h: 15, color: '#c58c78' },
  ],
  transport: [
    { label: 'Terminal', x: 30, y: 27, w: 36, d: 22, h: 19, color: '#93b9c6' },
    { label: 'Operations', x: 13, y: 53, w: 20, d: 15, h: 16, color: '#9cae8c' },
    { label: 'Maintenance', x: 64, y: 19, w: 19, d: 18, h: 14, color: '#b6a17f' },
    { label: 'Parking', x: 60, y: 57, w: 23, d: 13, h: 5, color: '#89939a' },
  ],
  energy: [
    { label: 'Power center', x: 31, y: 26, w: 29, d: 22, h: 25, color: '#c6ad86' },
    { label: 'Storage', x: 13, y: 53, w: 21, d: 16, h: 15, color: '#93b9c6' },
    { label: 'Grid systems', x: 63, y: 20, w: 20, d: 18, h: 19, color: '#9cae8c' },
    { label: 'Operations', x: 62, y: 56, w: 20, d: 14, h: 14, color: '#c58c78' },
  ],
  utilities: [
    { label: 'Water systems', x: 31, y: 26, w: 29, d: 22, h: 18, color: '#7caec4' },
    { label: 'Treatment', x: 13, y: 53, w: 21, d: 16, h: 17, color: '#93b9c6' },
    { label: 'Service depot', x: 63, y: 20, w: 20, d: 18, h: 14, color: '#b6a17f' },
    { label: 'Control', x: 62, y: 56, w: 20, d: 14, h: 16, color: '#9cae8c' },
  ],
}

function CampusBlock({ block, selected, onSelect }: { block: Block; selected: boolean; onSelect: () => void }) {
  const x = 70 + block.x * 3.6
  const y = 45 + block.y * 2.2
  const w = block.w * 3.6
  const d = block.d * 2.2
  const h = block.h * 1.05
  const a = [x, y - h]
  const b = [x + w, y + w * 0.42 - h]
  const c = [x + w - d * 0.42, y + w * 0.42 + d * 0.58 - h]
  const e = [x - d * 0.42, y + d * 0.58 - h]
  const baseB = [b[0], b[1] + h]
  const baseC = [c[0], c[1] + h]
  const baseE = [e[0], e[1] + h]
  const points = (coords: number[][]) => coords.map((point) => point.join(',')).join(' ')
  const centerX = (a[0] + b[0] + c[0] + e[0]) / 4
  const centerY = (a[1] + b[1] + c[1] + e[1]) / 4
  return (
    <g role="button" tabIndex={0} aria-label={'Select ' + block.label + ' building concept'} aria-pressed={selected} onClick={onSelect} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect() } }} style={{ cursor: 'pointer' }}>
      <polygon points={points([b, c, baseC, baseB])} fill="#304b59" stroke="#b8d2d9" strokeWidth="1" />
      <polygon points={points([e, c, baseC, baseE])} fill="#456675" stroke="#b8d2d9" strokeWidth="1" />
      <polygon points={points([a, b, c, e])} fill={selected ? '#d4e9a4' : block.color} stroke={selected ? '#ffffff' : '#e1f4fa'} strokeWidth={selected ? 2.6 : 1.2} />
      {([[[b, c, baseB, baseC], 'right'], [[e, c, baseE, baseC], 'left']] as const).map(([corners, face]) => {
        const [topStart, topEnd, bottomStart, bottomEnd] = corners
        const rows = Math.max(1, Math.min(5, Math.round(block.h / 12)))
        const columns = Math.max(2, Math.min(5, Math.round(block.w / 6)))
        const point = (u: number, v: number) => {
          const topX = topStart[0] + (topEnd[0] - topStart[0]) * u
          const topY = topStart[1] + (topEnd[1] - topStart[1]) * u
          const bottomX = bottomStart[0] + (bottomEnd[0] - bottomStart[0]) * u
          const bottomY = bottomStart[1] + (bottomEnd[1] - bottomStart[1]) * u
          return [topX + (bottomX - topX) * v, topY + (bottomY - topY) * v]
        }
        return <g key={face} fill="#b8dce8" stroke="#294653" strokeWidth=".7" opacity=".9">
          {Array.from({ length: rows * columns }, (_, index) => {
            const row = Math.floor(index / columns)
            const column = index % columns
            const u = (column + 0.5) / columns
            const v = (row + 0.5) / rows
            const p1 = point(u - 0.055, v - 0.055)
            const p2 = point(u + 0.055, v - 0.055)
            const p3 = point(u + 0.055, v + 0.055)
            const p4 = point(u - 0.055, v + 0.055)
            return <polygon key={face + '-window-' + index} points={points([p1, p2, p3, p4])} />
          })}
        </g>
      })}
      <path d={`M${e[0]},${e[1]} L${baseE[0]},${baseE[1]} M${b[0]},${b[1]} L${baseB[0]},${baseB[1]}`} stroke="#e1f4fa" strokeWidth=".8" opacity=".65" />
      <text x={centerX} y={centerY + 3} fill="#f7fcff" fontSize="9" fontWeight="700" textAnchor="middle" paintOrder="stroke" stroke="#263b46" strokeWidth="2">{block.label}</text>
    </g>
  )
}

const CONSTRUCTION_STAGES = [
  { name: 'Site preparation', detail: 'Simulated surveying, site clearing, access planning, and temporary work zones.' },
  { name: 'Groundworks', detail: 'Conceptual excavation zones, grading, drainage corridors, and foundation preparation.' },
  { name: 'Structural assembly', detail: 'Illustrative building frames and primary structural volumes are placed in the simulation.' },
  { name: 'Building envelope', detail: 'Exterior walls, roofs, glazing, and weather-protection layers are represented.' },
  { name: 'Systems installation', detail: 'Simulated electrical, water, communications, climate, and facility systems are coordinated.' },
  { name: 'Testing and review', detail: 'The simulated project enters inspection checkpoints and a human professional review gate.' },
]

export function CampusConceptPreview({ project, initialStage = -1, onStageChange }: { project: CampusProject; initialStage?: number; onStageChange?: (stage: number) => void }) {
  const [selectedBlock, setSelectedBlock] = useState('')
  const [constructionStage, setConstructionStage] = useState(initialStage)
  const blocks = project.type === 'healthcare' ? HEALTHCARE_BLOCKS : TYPE_BLOCKS[project.type] ?? GENERAL_BLOCKS
  const width = project.dimensions.width ?? 0
  const depth = project.dimensions.depth ?? 0
  const height = project.dimensions.height ?? 0
  const heightScale = Math.max(0.55, Math.min(2.1, height / 28))
  const footprintScale = Math.max(0.72, Math.min(1.38, Math.sqrt((width || 180) / (depth || 120))))
  const selected = blocks.find((block, index) => block.label + '-' + index === selectedBlock) ?? null
  return (
    <section className="panel stack" aria-label="Generated 3D campus concept">
      <div>
        <p className="eyebrow">AI-GENERATED MASSING STUDY · SIMULATION</p>
        <h3 style={{ margin: '0 0 6px' }}>3D campus concept</h3>
        <p className="muted">An axonometric site concept generated from the saved project category and dimensions. Facility arrangement and relative building heights adapt to the selected project type. Select a building to inspect its concept role. Buildings are illustrative massing blocks, not architectural drawings.</p>
      </div>
      <div style={{ width: '100%', maxWidth: 620, margin: '8px auto 0', borderRadius: 14, overflow: 'hidden', background: 'linear-gradient(145deg, #294657, #172d3a 68%, #1c3a38)', border: '1px solid rgba(151,204,219,.35)' }}>
        <svg viewBox="0 0 520 330" role="img" aria-label={`Axonometric conceptual site plan for ${project.title}`} style={{ display: 'block', width: '100%', height: 'auto' }}>
          <defs>
            <linearGradient id="campus-ground" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8aa77a"/><stop offset="1" stopColor="#55785f"/></linearGradient>
          </defs>
          <polygon points="260,26 474,150 260,286 46,150" fill="url(#campus-ground)" stroke="#b1c79b" strokeWidth="2" />
          <polygon points="260,60 426,156 260,260 94,156" fill="none" stroke="#d1dfc0" strokeDasharray="5 5" opacity=".6" />
          <polygon points="238,39 282,39 459,143 437,158 260,55 83,158 61,143" fill="#424e56" stroke="#78858a" strokeWidth="1" />
          <polygon points="238,39 282,39 282,279 238,279" fill="#424e56" stroke="#78858a" strokeWidth="1" opacity=".95" />
          <path d="M260 26 L260 286 M46 150 L474 150" stroke="#d8e0d5" strokeDasharray="3 8" opacity=".5" />
          <g aria-label="Campus access roads and parking" strokeLinejoin="round">
            <path d="M72 222 C95 258 158 275 260 275 C365 275 427 250 450 213" fill="none" stroke="#3d4a50" strokeWidth="17" />
            <path d="M72 222 C95 258 158 275 260 275 C365 275 427 250 450 213" fill="none" stroke="#d8d6bd" strokeWidth="1.5" strokeDasharray="7 7" />
            <path d="M82 218 C96 197 112 186 136 177" fill="none" stroke="#3d4a50" strokeWidth="12" />
            <path d="M82 218 C96 197 112 186 136 177" fill="none" stroke="#d8d6bd" strokeWidth="1.2" strokeDasharray="5 5" />
            <path d="M382 185 C408 194 425 205 440 222" fill="none" stroke="#3d4a50" strokeWidth="12" />
            <path d="M382 185 C408 194 425 205 440 222" fill="none" stroke="#d8d6bd" strokeWidth="1.2" strokeDasharray="5 5" />
            <polygon points="77,184 126,156 160,176 111,205" fill="#56636a" stroke="#c4d0d1" strokeWidth="1.2" />
            {Array.from({ length: 5 }, (_, index) => <path key={'parking-bay-' + index} d={`M${88 + index * 12},${180 - index * 6} l8,5`} stroke="#f0e9c9" strokeWidth="1.5" />)}
            <polygon points="350,219 392,195 423,213 381,238" fill="#56636a" stroke="#c4d0d1" strokeWidth="1.2" />
            {Array.from({ length: 4 }, (_, index) => <path key={'parking-bay-east-' + index} d={`M${360 + index * 11},${216 - index * 6} l8,5`} stroke="#f0e9c9" strokeWidth="1.5" />)}
            <path d="M315 180 L348 199 L338 205 L305 186 Z" fill="#d9e3e2" stroke="#7e9294" strokeWidth="1" />
            <path d="M312 180 L323 174 L356 193 L345 199 Z" fill="#b8d7e2" stroke="#eaf8fc" strokeWidth="1" />
          </g>
          <g aria-label="Emergency drop-off and service access">
            <path d="M375 162 L405 145 L427 158 L397 175 Z" fill="#7c4b42" stroke="#f0c4ad" strokeWidth="1.2" />
            <path d="M389 157 L403 149 L417 157 L403 165 Z" fill="#f4e8d7" stroke="#fff" strokeWidth="1" />
            <path d="M403 149 L403 165 M396 157 L410 157" stroke="#b54d45" strokeWidth="2" />
            <path d="M399 177 L417 187 L425 182 L407 172" fill="none" stroke="#e7d8ad" strokeWidth="2" strokeDasharray="3 2" />
            <text x="403" y="140" fill="#f4e8d7" fontSize="7" fontWeight="700" textAnchor="middle">EMERGENCY</text>
          </g>
          <g aria-label="Helipad concept">
            <ellipse cx="125" cy="75" rx="24" ry="13" fill="#56636a" stroke="#dce8e9" strokeWidth="1.2" />
            <ellipse cx="125" cy="75" rx="17" ry="8" fill="none" stroke="#f3f5e9" strokeWidth="1" />
            <text x="125" y="79" fill="#ffffff" fontSize="10" fontWeight="700" textAnchor="middle">H</text>
            <path d="M125 88 L125 102" stroke="#e9e6c8" strokeWidth="2" strokeDasharray="3 3" />
            <text x="125" y="61" fill="#f4e8d7" fontSize="7" fontWeight="700" textAnchor="middle">HELIPAD</text>
          </g>
          <g aria-label="Pedestrian walkways" fill="none" stroke="#e5dfc5" strokeWidth="3" strokeLinecap="round" opacity=".9">
            <path d="M205 205 L235 187 L260 202 L285 188" />
            <path d="M285 188 L307 201 L326 190" />
            <path d="M165 112 L184 123 L202 112" />
          </g>
          <g fill="#78a66d" stroke="#c3dfa6" strokeWidth="1.2">
            <circle cx="75" cy="115" r="8"/><circle cx="92" cy="126" r="6"/><circle cx="430" cy="91" r="8"/>
            <circle cx="448" cy="105" r="6"/><circle cx="175" cy="255" r="7"/><circle cx="194" cy="262" r="6"/>
            <circle cx="332" cy="255" r="7"/><circle cx="350" cy="249" r="6"/>
          </g>
          <g fill="#e5efcf" fontSize="8" fontWeight="700" letterSpacing=".5">
            <text x="82" y="211">PARKING</text>
            <text x="368" y="246">PARKING</text>
            <text x="276" y="269">CAMPUS ACCESS LOOP</text>
          </g>
          {constructionStage >= 0 && <g fill="none" stroke="#f1d38b" strokeWidth="2" strokeDasharray="5 4" opacity=".95">
            <polygon points="90,150 260,52 430,150 260,252" />
            <path d="M115 165 L260 82 L405 165" />
          </g>}
          {constructionStage >= 1 && <g fill="#d8c39b" stroke="#f7e5c4" strokeWidth="1.2" opacity=".9">
            {blocks.map((block, index) => {
              const x = 70 + (50 + (block.x - 50) * footprintScale) * 3.6
              const y = 45 + block.y * 2.2
              const w = block.w * footprintScale * 3.6
              const d = block.d * 2.2
              return <polygon key={'foundation-' + index} points={`${x},${y} ${x + w},${y + w * .42} ${x + w - d * .42},${y + w * .42 + d * .58} ${x - d * .42},${y + d * .58}`} />
            })}
          </g>}
          {constructionStage >= 2 && constructionStage < 5 && <g stroke="#f3d58c" strokeWidth="2.5" fill="none">
            <path d="M90 118 L90 44 L175 44 M90 58 L165 58 M165 44 L165 58" />
            <path d="M90 44 L75 54 M90 44 L105 54" />
            <path d="M435 95 L435 36 L365 36 M435 50 L375 50" />
          </g>}
          {constructionStage >= 3 && <g fill="none" stroke="#d7edf5" strokeWidth="2" strokeDasharray="3 3" opacity=".9">
            <path d="M118 145 L118 119 L165 92 L165 118 M350 205 L350 177 L397 150 L397 177" />
          </g>}
          {constructionStage >= 4 && <g fill="none" strokeWidth="3" strokeLinecap="round">
            <path d="M135 192 L210 148 L260 176 L330 136" stroke="#70d6df" />
            <path d="M185 220 L245 186 L310 224 L374 188" stroke="#e6b76f" />
          </g>}
          {constructionStage >= 5 && <g fill="#a9d98b" stroke="#f4ffe8" strokeWidth="2">
            <circle cx="132" cy="120" r="7"/><circle cx="260" cy="152" r="7"/><circle cx="385" cy="178" r="7"/>
            <path d="M128 120 l3 3 6 -7 M256 152 l3 3 6 -7 M381 178 l3 3 6 -7" stroke="#244435" fill="none" strokeWidth="2"/>
          </g>}
          <g>
            <rect x="340" y="12" width="165" height="25" rx="7" fill="#102632" opacity=".9" />
            <text x="422" y="29" textAnchor="middle" fill="#e5f2f5" fontSize="10" fontWeight="700">{constructionStage < 0 ? 'CONCEPT OVERVIEW' : 'SIMULATION · STAGE ' + (constructionStage + 1)}</text>
          </g>
          {blocks.map((block, index) => <CampusBlock key={`${block.label}-${index}`} block={{ ...block, x: 50 + (block.x - 50) * footprintScale, w: block.w * footprintScale, h: block.h * heightScale }} selected={selectedBlock === block.label + '-' + index} onSelect={() => setSelectedBlock(block.label + '-' + index)} />)}
          <g fill="#b5d68d" stroke="#e1efce" strokeWidth="1">
            <circle cx="105" cy="111" r="6"/><circle cx="405" cy="215" r="7"/><circle cx="354" cy="75" r="5"/><circle cx="166" cy="239" r="6"/>
          </g>
          <text x="16" y="314" fill="#d6e8ec" fontSize="10" letterSpacing="1.2">CONCEPT VIEW · NOT TO SCALE</text>
        </svg>
      </div>
      <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <span><strong>{project.title}</strong></span>
        <span className="muted">{width} × {depth} × {height} m</span>
      </div>
      <div className="card stack" aria-live="polite">
        <strong>{selected ? selected.label : 'Campus facilities'}</strong>
        <span className="muted">{selected ? 'Concept footprint: ' + Math.round(width * selected.w / 100) + ' m × ' + Math.round(depth * selected.d / 100) + ' m · Illustrative height: ' + Math.round(height * selected.h / 48) + ' m' : 'Select a building in the site view to inspect its conceptual role and relative dimensions.'}</span>
      </div>
      <section className="card stack" aria-label="Simulated construction sequence">
        <div>
          <p className="eyebrow">CONSTRUCTION SIMULATION</p>
          <strong>Campus build sequence</strong>
          <p className="muted">Explore a staged, illustrative construction sequence. This does not schedule or direct real construction work.</p>
        </div>
        <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <strong>{constructionStage < 0 ? 'Concept ready for simulation' : CONSTRUCTION_STAGES[constructionStage].name}</strong>
          <span className="muted">{constructionStage < 0 ? '0 / 6 stages' : (constructionStage + 1) + ' / 6 stages'}</span>
        </div>
        <div style={{ height: 8, borderRadius: 99, background: 'rgba(140,160,170,.22)', overflow: 'hidden' }}>
          <div style={{ width: ((constructionStage + 1) / 6 * 100) + '%', height: '100%', background: '#79b6a0', transition: 'width .2s ease' }} />
        </div>
        <p className="muted">{constructionStage < 0 ? 'Start the simulation to review the conceptual site preparation phase.' : CONSTRUCTION_STAGES[constructionStage].detail}</p>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <button className="primary" onClick={() => { const next = Math.min(CONSTRUCTION_STAGES.length - 1, constructionStage + 1); setConstructionStage(next); onStageChange?.(next) }} disabled={constructionStage === CONSTRUCTION_STAGES.length - 1}>{constructionStage < 0 ? 'Begin simulation' : 'Advance simulation stage'}</button>
          <button className="ghost" onClick={() => { setConstructionStage(-1); onStageChange?.(-1) }} disabled={constructionStage < 0}>Reset sequence</button>
        </div>
        {constructionStage === CONSTRUCTION_STAGES.length - 1 && <div className="banner warn">Simulation sequence complete. Real-world design, code compliance, inspections, and construction require independent review and approval by qualified professionals and authorities.</div>}
      </section>
      <ConstructionWorkforcePanel activeStage={constructionStage} />
      <small className="muted">{project.location.district}, {project.location.region} · Human review required before any real-world use.</small>
    </section>
  )
}
