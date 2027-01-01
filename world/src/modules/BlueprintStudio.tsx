import { useEffect, useState } from 'react'
import { api, refreshSession } from '../lib/api'
import { CampusConceptPreview } from './CampusConceptPreview'

type ProjectType = 'healthcare' | 'residential' | 'commercial' | 'industrial' | 'civic' | 'public-safety' | 'defense-research' | 'education' | 'transport' | 'energy' | 'utilities'
type Project = {
  id: string
  title: string
  type: ProjectType
  status: string
  simulationProgress: number
  summary: string
  dimensions: { width?: number; depth?: number; height?: number }
  location: { district: string; region: string }
  review: { humanReviewRequired: boolean; professionalApproval: boolean; certifiedEngineeringRelease: boolean }
  simulationOnly: boolean
  createdAt: number
}
const TYPES: { value: ProjectType; label: string }[] = [
  { value: 'healthcare', label: 'Healthcare campus' },
  { value: 'residential', label: 'Residential district' },
  { value: 'commercial', label: 'Commercial district' },
  { value: 'industrial', label: 'Industrial facility' },
  { value: 'civic', label: 'Civic center' },
  { value: 'public-safety', label: 'Public-safety training facility' },
  { value: 'defense-research', label: 'Defense research facility' },
  { value: 'education', label: 'Education campus' },
  { value: 'transport', label: 'Transport hub' },
  { value: 'energy', label: 'Energy facility' },
  { value: 'utilities', label: 'Utilities infrastructure' },
]

export function BlueprintStudio() {
  const [signedIn, setSignedIn] = useState(false)
  const [projects, setProjects] = useState<Project[]>([])
  const [title, setTitle] = useState('Brightvane Regional Hospital Campus')
  const [type, setType] = useState<ProjectType>('healthcare')
  const [summary, setSummary] = useState('Preliminary simulated campus concept with patient care, diagnostics, research, emergency access, utilities, and landscaped public areas.')
  const [width, setWidth] = useState('180')
  const [depth, setDepth] = useState('120')
  const [height, setHeight] = useState('28')
  const [district, setDistrict] = useState('Research District')
  const [region, setRegion] = useState('Brightvane')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [previewId, setPreviewId] = useState('')
  const [projectSearch, setProjectSearch] = useState('')
  const [projectFilter, setProjectFilter] = useState<'all' | ProjectType>('all')

  const visibleProjects = projects.filter((project) => {
    const query = projectSearch.trim().toLowerCase()
    const matchesText = !query || [project.title, project.summary, project.location.district, project.location.region].some((value) => value.toLowerCase().includes(query))
    return matchesText && (projectFilter === 'all' || project.type === projectFilter)
  })

  const refresh = async () => {
    const result = await api<{ projects: Project[] }>('/api/civilization/projects')
    if (result.ok) setProjects(result.data.projects)
    else setStatus(result.error)
  }

  useEffect(() => {
    void refreshSession().then((user) => {
      setSignedIn(Boolean(user))
      if (user) void refresh()
    })
  }, [])

  const saveProject = async () => {
    if (!title.trim()) { setStatus('Enter a project title.'); return }
    const dimensions = { width: Number(width), depth: Number(depth), height: Number(height) }
    if (Object.values(dimensions).some((value) => !Number.isFinite(value) || value <= 0)) {
      setStatus('Enter positive dimensions in meters.'); return
    }
    setBusy(true)
    const result = await api<{ project: Project }>('/api/civilization/projects', {
      method: 'POST',
      body: { title, type, summary, dimensions, location: { district, region } },
    })
    setBusy(false)
    if (!result.ok) { setStatus(result.error); return }
    setProjects((current) => [result.data.project, ...current])
    setStatus('Preliminary concept saved to your private GANTRY project library.')
  }

  return (
    <div className="stack">
      <section className="panel stack">
        <div>
          <p className="eyebrow">GANTRY AI WORLD · ENGINEERING RESEARCH</p>
          <h2 style={{ margin: '0 0 8px' }}>AI Blueprint Studio</h2>
          <p className="muted">Create a structured project brief, explore a preliminary 3D facility concept, and step through an illustrative construction simulation. Outputs are not certified drawings or real construction instructions.</p>
        </div>
        {!signedIn ? (
          <div className="banner warn">Sign in to save civilization projects. Your existing Personal AI account is used; no separate account is created.</div>
        ) : (
          <>
            <label className="field">Project name<input value={title} maxLength={120} onChange={(event) => setTitle(event.target.value)} /></label>
            <label className="field">Project category
              <select value={type} onChange={(event) => setType(event.target.value as ProjectType)}>
                {TYPES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
            <label className="field">Project brief<textarea value={summary} maxLength={4000} rows={4} onChange={(event) => setSummary(event.target.value)} /></label>
            <h3 style={{ marginBottom: 0 }}>Concept dimensions · meters</h3>
            <div className="row">
              <label className="field">Width<input type="number" min="0.1" step="0.1" value={width} onChange={(event) => setWidth(event.target.value)} /></label>
              <label className="field">Depth<input type="number" min="0.1" step="0.1" value={depth} onChange={(event) => setDepth(event.target.value)} /></label>
              <label className="field">Height<input type="number" min="0.1" step="0.1" value={height} onChange={(event) => setHeight(event.target.value)} /></label>
            </div>
            <h3 style={{ marginBottom: 0 }}>Simulated location</h3>
            <div className="row">
              <label className="field">District<input value={district} maxLength={120} onChange={(event) => setDistrict(event.target.value)} /></label>
              <label className="field">Region<input value={region} maxLength={120} onChange={(event) => setRegion(event.target.value)} /></label>
            </div>
            <button className="primary" disabled={busy} onClick={() => void saveProject()}>{busy ? 'Saving…' : 'Save preliminary project'}</button>
          </>
        )}
        {status && <p role="status">{status}</p>}
      </section>
      <section className="panel stack">
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0 }}>Saved civilization projects</h2>
          <span className="muted">{visibleProjects.length} of {projects.length} projects</span>
        </div>
        {projects.length > 0 && <>
          <label className="field">Search project library<input value={projectSearch} onChange={(event) => setProjectSearch(event.target.value)} placeholder="Search title, brief, district, or region" /></label>
          <label className="field">Filter by project category
            <select value={projectFilter} onChange={(event) => setProjectFilter(event.target.value as 'all' | ProjectType)}>
              <option value="all">All categories</option>
              {TYPES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
        </>}
        {projects.length === 0 ? <p className="muted">No saved projects yet. Create the first concept above.</p> : visibleProjects.length === 0 ? <p className="muted">No projects match this search and category. Clear the search or choose All categories.</p> : visibleProjects.map((project) => (
          <article className="card stack" key={project.id}>
            <strong>{project.title}</strong>
            <span className="muted">{TYPES.find((item) => item.value === project.type)?.label || project.type} · {project.status}</span>
            <p>{project.summary}</p>
            <small>{project.dimensions.width} × {project.dimensions.depth} × {project.dimensions.height} m · {project.location.district}, {project.location.region}</small>
            <small>Simulation only · Human review required · Not certified engineering</small>
            <button className="ghost" onClick={() => setPreviewId((current) => current === project.id ? '' : project.id)}>
              {previewId === project.id ? 'Hide 3D concept' : 'Generate 3D concept'}
            </button>
            {previewId === project.id && <CampusConceptPreview project={project} initialStage={project.simulationProgress ?? -1} onStageChange={(stage) => {
              setProjects((current) => current.map((item) => item.id === project.id ? { ...item, simulationProgress: stage } : item))
              void api<{ project: Project }>('/api/civilization/projects/' + encodeURIComponent(project.id), {
                method: 'PATCH',
                body: { simulationProgress: stage },
              }).then((result) => {
                if (!result.ok) setStatus('Could not save simulation progress: ' + result.error)
                else setProjects((current) => current.map((item) => item.id === project.id ? result.data.project : item))
              })
            }} />}
          </article>
        ))}
      </section>
    </div>
  )
}
