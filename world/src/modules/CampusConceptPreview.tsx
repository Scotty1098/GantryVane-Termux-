import type { CSSProperties } from 'react'

type CampusProject = {
  title: string
  type: string
  dimensions: { width?: number; depth?: number; height?: number }
  location: { district: string; region: string }
}

type Block = { label: string; x: number; y: number; w: number; d: number; h: number; color: string }

export function CampusConceptPreview({ project }: { project: CampusProject }) {
  const healthcare = project.type === 'healthcare'
  const blocks: Block[] = healthcare ? [
    { label: 'Clinical tower', x: 35, y: 31, w: 23, d: 22, h: 48, color: '#7caec4' },
    { label: 'Diagnostics', x: 13, y: 49, w: 19, d: 17, h: 20, color: '#93b9c6' },
    { label: 'Research', x: 62, y: 18, w: 20, d: 19, h: 25, color: '#86a9ba' },
    { label: 'Emergency', x: 61, y: 54, w: 22, d: 15, h: 16, color: '#c58c78' },
    { label: 'Utilities', x: 13, y: 17, w: 13, d: 12, h: 11, color: '#9cae8c' },
    { label: 'Parking', x: 35, y: 69, w: 20, d: 10, h: 5, color: '#89939a' },
  ] : [
    { label: 'Main facility', x: 35, y: 31, w: 27, d: 24, h: 38, color: '#7caec4' },
    { label: 'Support', x: 13, y: 49, w: 20, d: 17, h: 18, color: '#93b9c6' },
    { label: 'Research', x: 63, y: 18, w: 19, d: 19, h: 23, color: '#86a9ba' },
    { label: 'Services', x: 62, y: 55, w: 22, d: 15, h: 14, color: '#c58c78' },
    { label: 'Utilities', x: 13, y: 17, w: 13, d: 12, h: 11, color: '#9cae8c' },
  ]
  const plane: CSSProperties = {
    position: 'relative', width: 'min(100%, 620px)', aspectRatio: '1.22',
    margin: '8px auto 0', borderRadius: 16, overflow: 'hidden',
    background: 'linear-gradient(145deg, #294657, #172d3a 65%, #1c3a38)',
    border: '1px solid rgba(151,204,219,.35)',
    boxShadow: '0 18px 38px rgba(0,0,0,.28)',
  }
  const site: CSSProperties = {
    position: 'absolute', left: '8%', top: '8%', width: '84%', height: '84%',
    transform: 'perspective(900px) rotateX(58deg) rotateZ(-34deg) scale(.92)',
    transformStyle: 'preserve-3d', borderRadius: 12,
    background: 'repeating-linear-gradient(0deg, #6d8a65 0 22px, #78936e 22px 24px)',
    border: '2px solid #9bb28b', boxShadow: '0 26px 20px rgba(0,0,0,.34)',
  }
  const road: CSSProperties = { position: 'absolute', background: '#424e56', border: '1px solid #68747a', boxShadow: '0 2px 0 #29353a' }
  return (
    <section className="panel stack" aria-label="Generated 3D campus concept">
      <div>
        <p className="eyebrow">AI-GENERATED MASSING STUDY · SIMULATION</p>
        <h3 style={{ margin: '0 0 6px' }}>3D campus concept</h3>
        <p className="muted">A conceptual site arrangement generated from the saved project category and dimensions. Buildings are illustrative massing blocks, not architectural drawings.</p>
      </div>
      <div style={plane}>
        <div style={site}>
          <div style={{ ...road, left: '-4%', top: '43%', width: '108%', height: '7%' }} />
          <div style={{ ...road, left: '45%', top: '-4%', width: '7%', height: '108%' }} />
          <div style={{ position: 'absolute', left: '8%', top: '8%', width: '84%', height: '84%', border: '1px dashed rgba(230,245,218,.42)' }} />
          {blocks.map((block) => {
            const building: CSSProperties = {
              position: 'absolute', left: `${block.x}%`, top: `${block.y}%`,
              width: `${block.w}%`, height: `${block.d}%`,
              background: `linear-gradient(145deg, ${block.color}, #456675)`,
              border: '1px solid rgba(225,244,250,.72)',
              transform: `translateZ(${block.h / 2}px)`,
              boxShadow: '5px 7px 0 rgba(13,28,36,.42), 0 0 0 1px rgba(255,255,255,.08)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#f3fbff', fontSize: 'clamp(7px, 1.15vw, 11px)', fontWeight: 700,
              textShadow: '0 1px 2px #20323b', textAlign: 'center', padding: 2,
            }
            return <div key={block.label} style={building}>{block.label}</div>
          })}
          <div style={{ position: 'absolute', left: '4%', top: '4%', width: '4%', height: '4%', borderRadius: '50%', background: '#b5d68d', boxShadow: '0 0 0 5px rgba(181,214,141,.15)' }} />
          <div style={{ position: 'absolute', right: '4%', bottom: '5%', width: '4%', height: '4%', borderRadius: '50%', background: '#b5d68d', boxShadow: '0 0 0 5px rgba(181,214,141,.15)' }} />
        </div>
        <div style={{ position: 'absolute', left: 14, bottom: 12, color: '#d6e8ec', fontSize: 11, letterSpacing: '.08em' }}>CONCEPT VIEW · NOT TO SCALE</div>
      </div>
      <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <span><strong>{project.title}</strong></span>
        <span className="muted">{project.dimensions.width} × {project.dimensions.depth} × {project.dimensions.height} m</span>
      </div>
      <small className="muted">{project.location.district}, {project.location.region} · Human review required before any real-world use.</small>
    </section>
  )
}
