import { feature } from 'topojson-client'
import type { Topology, GeometryCollection } from 'topojson-specification'
import atlas from '../data/countries-110m.json'
import { CONTINENT_COLOR, continentFor, type Continent } from './countries'
import { interpolateGreatCircle } from './gps'

export type GlobeFeature = {
  id: string
  name: string
  continent: Continent
  rings: [number, number][][]
}

const topology = atlas as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>
const collection = feature(topology, topology.objects.countries)

export const GLOBE_FEATURES: GlobeFeature[] = collection.features.map((item) => {
  const name = String(item.properties?.name ?? 'Unknown')
  const id = item.id == null ? '' : String(item.id)
  const geometry = item.geometry
  const rings: [number, number][][] = []
  if (geometry?.type === 'Polygon') {
    for (const ring of geometry.coordinates) rings.push(ring.map((point) => [point[0], point[1]]))
  } else if (geometry?.type === 'MultiPolygon') {
    for (const polygon of geometry.coordinates) {
      for (const ring of polygon) rings.push(ring.map((point) => [point[0], point[1]]))
    }
  }
  return { id, name, continent: continentFor(id, name), rings }
})

export const CITY_LIGHTS: [number, number][] = [
  [40.7, -74.0], [34.0, -118.2], [41.9, -87.6], [19.4, -99.1], [43.7, -79.4],
  [-23.5, -46.6], [-34.6, -58.4], [51.5, -0.1], [48.9, 2.4], [52.5, 13.4],
  [40.4, -3.7], [41.9, 12.5], [55.8, 37.6], [30.0, 31.2], [6.5, 3.4],
  [-1.3, 36.8], [-26.2, 28.0], [28.6, 77.2], [19.1, 72.9], [31.2, 121.5],
  [39.9, 116.4], [35.7, 139.7], [37.6, 127.0], [1.3, 103.8], [-6.2, 106.8],
  [13.8, 100.5], [-33.9, 151.2], [-36.8, 174.8], [25.2, 55.3], [24.7, 46.7],
]

export function sunPosition(date: Date, manualHour: number | null): { lat: number; lon: number } {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0)
  const day = (date.getTime() - start) / 86400000
  const decl = -23.44 * Math.cos(((2 * Math.PI) / 365) * (day + 10))
  const hours = manualHour ?? date.getUTCHours() + date.getUTCMinutes() / 60
  const lon = ((180 - hours * 15 + 540) % 360) - 180
  return { lat: Number.isFinite(decl) ? decl : 0, lon: Number.isFinite(lon) ? lon : 0 }
}

function landColor(lat: number, lon: number, continent: Continent): [number, number, number] {
  if (continent === 'Antarctica' || lat < -62 || lat > 72 || (lat > 60 && lon < -20 && lon > -75)) return [232, 242, 246]
  const desert = (lat > 12 && lat < 32 && lon > -18 && lon < 60) || (lat > 18 && lat < 32 && lon > 35 && lon < 60) || (lat < -18 && lat > -32 && lon > 115 && lon < 145) || (lat > 25 && lat < 45 && lon > 50 && lon < 90) || (lat > 28 && lat < 40 && lon > -118 && lon < -102)
  if (desert) return [196, 164, 98]
  if (Math.abs(lat) < 12) return [46, 122, 72]
  if (lat > 55 || lat < -45) return [120, 140, 118]
  const base = CONTINENT_COLOR[continent]
  const n = Number.parseInt(base.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function buildEarthTexture(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return canvas
  const image = ctx.createImageData(width, height)
  const land = new Uint8Array(width * height)
  const continentAt = new Array<Continent>(width * height).fill('Asia')

  const mask = document.createElement('canvas')
  mask.width = width
  mask.height = height
  const mctx = mask.getContext('2d', { willReadFrequently: true })
  if (mctx) {
    mctx.fillStyle = '#000'
    mctx.fillRect(0, 0, width, height)
    for (const item of GLOBE_FEATURES) {
      mctx.fillStyle = '#fff'
      mctx.beginPath()
      for (const ring of item.rings) {
        ring.forEach((point, index) => {
          const x = ((point[0] + 180) / 360) * width
          const y = ((90 - point[1]) / 180) * height
          if (index === 0) mctx.moveTo(x, y)
          else mctx.lineTo(x, y)
        })
        mctx.closePath()
      }
      mctx.fill()
    }
    const pixels = mctx.getImageData(0, 0, width, height).data
    for (let i = 0; i < land.length; i += 1) land[i] = pixels[i * 4] > 80 ? 1 : 0
  }

  for (const item of GLOBE_FEATURES) {
    for (const ring of item.rings) {
      for (const point of ring) {
        const x = Math.max(0, Math.min(width - 1, Math.floor(((point[0] + 180) / 360) * width)))
        const y = Math.max(0, Math.min(height - 1, Math.floor(((90 - point[1]) / 180) * height)))
        continentAt[y * width + x] = item.continent
      }
    }
  }

  const dist = new Float32Array(width * height)
  dist.fill(99)
  for (let i = 0; i < land.length; i += 1) if (land[i]) dist[i] = 0
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = y * width + x
      if (x > 0) dist[i] = Math.min(dist[i], dist[i - 1] + 1)
      if (y > 0) dist[i] = Math.min(dist[i], dist[i - width] + 1)
    }
  }
  for (let y = height - 1; y >= 0; y -= 1) {
    for (let x = width - 1; x >= 0; x -= 1) {
      const i = y * width + x
      if (x < width - 1) dist[i] = Math.min(dist[i], dist[i + 1] + 1)
      if (y < height - 1) dist[i] = Math.min(dist[i], dist[i + width] + 1)
    }
  }

  for (let y = 0; y < height; y += 1) {
    const lat = 90 - (y / height) * 180
    for (let x = 0; x < width; x += 1) {
      const lon = (x / width) * 360 - 180
      const i = y * width + x
      const p = i * 4
      if (land[i]) {
        const [r, g, b] = landColor(lat, lon, continentAt[i])
        const relief = ((x * 13 + y * 7) % 17) - 8
        image.data[p] = Math.max(0, Math.min(255, r + relief))
        image.data[p + 1] = Math.max(0, Math.min(255, g + relief))
        image.data[p + 2] = Math.max(0, Math.min(255, b + relief))
      } else {
        const shelf = Math.max(0, 1 - dist[i] / 8)
        image.data[p] = 8 + shelf * 30
        image.data[p + 1] = 40 + shelf * 90
        image.data[p + 2] = 78 + shelf * 70
      }
      image.data[p + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  return canvas
}

export type GlobeDrawState = {
  yaw: number
  pitch: number
  zoom: number
  clouds: boolean
  dayNight: boolean
  lights: boolean
  borders: boolean
  labels: boolean
  track: boolean
  cloudShift: number
  sun: { lat: number; lon: number }
  selectedName: string
  pins: { name: string; lat: number; lon: number; home?: boolean; wonder?: boolean; fossil?: boolean; global?: boolean; desert?: boolean }[]
  wonders?: boolean
  trackPoints: { lat: number; lon: number }[]
  explorer: { lat: number; lon: number } | null
  arcs?: { from: { lat: number; lon: number }; to: { lat: number; lon: number }; t?: number }[]
  atmosphere?: boolean
  aurora?: boolean
  motion?: boolean
  stationPhase?: number
  showStation?: boolean
}

export function projectGlobePoint(canvas: HTMLCanvasElement, lat: number, lon: number, yaw: number, pitch: number, zoom: number) {
  const radius = Math.min(canvas.width, canvas.height) * 0.38 * zoom
  return project(lat, lon, yaw, pitch, radius, canvas.width / 2, canvas.height / 2)
}

function project(lat: number, lon: number, yaw: number, pitch: number, radius: number, cx: number, cy: number) {
  const phi = (lat * Math.PI) / 180
  const lambda = (lon * Math.PI) / 180 + yaw
  const x = Math.cos(phi) * Math.sin(lambda)
  const y = Math.sin(phi)
  const z = Math.cos(phi) * Math.cos(lambda)
  const y2 = y * Math.cos(pitch) - z * Math.sin(pitch)
  const z2 = y * Math.sin(pitch) + z * Math.cos(pitch)
  return { x: cx + x * radius, y: cy - y2 * radius, z: z2, visible: z2 > 0.02 }
}

export function drawGlobe(canvas: HTMLCanvasElement, texture: HTMLCanvasElement, state: GlobeDrawState): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const width = canvas.width
  const height = canvas.height
  ctx.fillStyle = '#05070c'
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = '#d7e6ff'
  for (let i = 0; i < 40; i += 1) ctx.fillRect((i * 97) % width, (i * 53) % height, 1.4, 1.4)

  const radius = Math.min(width, height) * 0.38 * state.zoom
  const cx = width / 2
  const cy = height / 2
  const glow = ctx.createRadialGradient(cx, cy, radius * 0.92, cx, cy, radius * 1.18)
  glow.addColorStop(0, 'rgba(120, 190, 255, 0.0)')
  glow.addColorStop(0.7, 'rgba(110, 180, 255, 0.28)')
  glow.addColorStop(1, 'rgba(110, 180, 255, 0)')
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.arc(cx, cy, radius * 1.18, 0, Math.PI * 2)
  ctx.fill()

  const tex = texture.getContext('2d', { willReadFrequently: true })
  const texData = tex?.getImageData(0, 0, texture.width, texture.height).data
  const image = ctx.createImageData(width, height)
  const step = width < 500 ? 2 : 1
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const nx = (x - cx) / radius
      const ny = (cy - y) / radius
      const r2 = nx * nx + ny * ny
      if (r2 > 1) continue
      const nz = Math.sqrt(Math.max(0, 1 - r2))
      const y2 = ny * Math.cos(-state.pitch) - nz * Math.sin(-state.pitch)
      const z2 = ny * Math.sin(-state.pitch) + nz * Math.cos(-state.pitch)
      const lat = (Math.asin(Math.max(-1, Math.min(1, y2))) * 180) / Math.PI
      let lon = (Math.atan2(nx, z2) * 180) / Math.PI - (state.yaw * 180) / Math.PI
      lon = ((lon + 540) % 360) - 180
      if (!Number.isFinite(lat) || !Number.isFinite(lon) || !texData) continue
      const tx = Math.max(0, Math.min(texture.width - 1, Math.floor(((lon + 180) / 360) * texture.width)))
      const ty = Math.max(0, Math.min(texture.height - 1, Math.floor(((90 - lat) / 180) * texture.height)))
      const ti = (ty * texture.width + tx) * 4
      let r = texData[ti]
      let g = texData[ti + 1]
      let b = texData[ti + 2]
      if (state.dayNight) {
        const sun = project(state.sun.lat, state.sun.lon, 0, 0, 1, 0, 0)
        void sun
        const phi = (lat * Math.PI) / 180
        const lam = (lon * Math.PI) / 180
        const sx = Math.cos((state.sun.lat * Math.PI) / 180) * Math.cos((state.sun.lon * Math.PI) / 180)
        const sy = Math.sin((state.sun.lat * Math.PI) / 180)
        const sz = Math.cos((state.sun.lat * Math.PI) / 180) * Math.sin((state.sun.lon * Math.PI) / 180)
        const px = Math.cos(phi) * Math.cos(lam)
        const py = Math.sin(phi)
        const pz = Math.cos(phi) * Math.sin(lam)
        const light = px * sx + py * sy + pz * sz
        const shade = light > 0.08 ? 1 : light > -0.12 ? 0.55 + (light + 0.12) * 2 : 0.28
        r *= shade
        g *= shade
        b *= shade
        if (light > 0.72 && r < 80) {
          r = Math.min(255, r + 28)
          g = Math.min(255, g + 36)
          b = Math.min(255, b + 30)
        }
      }
      if (state.clouds) {
        const cloud = Math.sin((lon + state.cloudShift) * 0.08) * Math.cos(lat * 0.07) + Math.sin((lon * 0.17) + lat * 0.11)
        if (cloud > 0.85) {
          r = r * 0.55 + 120
          g = g * 0.55 + 130
          b = b * 0.55 + 140
        }
      }
      for (let oy = 0; oy < step; oy += 1) {
        for (let ox = 0; ox < step; ox += 1) {
          const px = x + ox
          const py = y + oy
          if (px >= width || py >= height) continue
          const p = (py * width + px) * 4
          image.data[p] = r
          image.data[p + 1] = g
          image.data[p + 2] = b
          image.data[p + 3] = 255
        }
      }
    }
  }
  ctx.putImageData(image, 0, 0)

  if (state.borders) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'
    ctx.lineWidth = 0.6
    for (const item of GLOBE_FEATURES) {
      ctx.beginPath()
      let drawing = false
      for (const ring of item.rings) {
        for (const point of ring) {
          const projected = project(point[1], point[0], state.yaw, state.pitch, radius, cx, cy)
          if (!projected.visible) {
            drawing = false
            continue
          }
          if (!drawing) ctx.moveTo(projected.x, projected.y)
          else ctx.lineTo(projected.x, projected.y)
          drawing = true
        }
      }
      ctx.stroke()
      if (state.selectedName && item.name === state.selectedName) {
        ctx.strokeStyle = '#f0b429'
        ctx.lineWidth = 1.6
        ctx.stroke()
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'
        ctx.lineWidth = 0.6
      }
    }
  }

  if (state.lights && state.dayNight) {
    for (const [lat, lon] of CITY_LIGHTS) {
      const projected = project(lat, lon, state.yaw, state.pitch, radius, cx, cy)
      if (!projected.visible) continue
      ctx.fillStyle = 'rgba(255, 214, 120, 0.85)'
      ctx.beginPath()
      ctx.arc(projected.x, projected.y, 1.6, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  if (state.track && state.trackPoints.length > 1) {
    ctx.strokeStyle = '#3dd6c6'
    ctx.setLineDash([4, 3])
    ctx.beginPath()
    let drawing = false
    state.trackPoints.forEach((point, index) => {
      const projected = project(point.lat, point.lon, state.yaw, state.pitch, radius, cx, cy)
      if (!projected.visible) {
        drawing = false
        return
      }
      if (!drawing) ctx.moveTo(projected.x, projected.y)
      else ctx.lineTo(projected.x, projected.y)
      drawing = true
      ctx.fillStyle = '#f0b429'
      ctx.fillText(String(index + 1), projected.x + 3, projected.y - 3)
    })
    ctx.stroke()
    ctx.setLineDash([])
  }

  if (state.arcs?.length) {
    ctx.strokeStyle = 'rgba(240, 180, 41, 0.85)'
    ctx.lineWidth = 1.6
    for (const arc of state.arcs) {
      ctx.beginPath()
      let drawing = false
      for (let step = 0; step <= 24; step += 1) {
        const t = step / 24
        const point = interpolateGreatCircle(arc.from.lat, arc.from.lon, arc.to.lat, arc.to.lon, t)
        const lat = point.lat
        const lon = point.lon
        const projected = project(lat, lon, state.yaw, state.pitch, radius, cx, cy)
        if (!projected.visible) {
          drawing = false
          continue
        }
        if (!drawing) ctx.moveTo(projected.x, projected.y)
        else ctx.lineTo(projected.x, projected.y)
        drawing = true
      }
      ctx.stroke()
      if (typeof arc.t === 'number') {
        const t = Math.max(0, Math.min(1, arc.t))
        const point = interpolateGreatCircle(arc.from.lat, arc.from.lon, arc.to.lat, arc.to.lon, t)
        const projected = project(point.lat, point.lon, state.yaw, state.pitch, radius, cx, cy)
        if (projected.visible) {
          ctx.fillStyle = '#f0b429'
          ctx.beginPath()
          ctx.arc(projected.x, projected.y, 3.2, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }
    ctx.fillStyle = '#f0e0a0'
    ctx.font = '11px sans-serif'
    ctx.fillText('Fictional flight arcs · Illustrative / Future-Concept', 12, height - 14)
  }

  for (const pin of state.pins) {
    const projected = project(pin.lat, pin.lon, state.yaw, state.pitch, radius, cx, cy)
    if (!projected.visible) continue
    ctx.fillStyle = pin.fossil ? '#e0a15a' : pin.wonder ? '#f6d365' : pin.home ? '#f0b429' : pin.desert ? '#e0a15a' : pin.global ? '#7ee0a3' : '#ff7b72'
    ctx.beginPath()
    ctx.arc(projected.x, projected.y, pin.fossil || pin.wonder ? 5.5 : pin.home ? 5 : pin.global ? 4.2 : 3.5, 0, Math.PI * 2)
    ctx.fill()
    if (pin.wonder || pin.fossil) {
      ctx.strokeStyle = pin.fossil ? '#f3d2a8' : '#fff4c2'
      ctx.lineWidth = 1.4
      ctx.stroke()
    }
    if (state.labels) {
      ctx.fillStyle = '#ffffff'
      ctx.font = '11px sans-serif'
      ctx.fillText(pin.name, projected.x + 6, projected.y - 6)
    }
  }

  if (state.explorer) {
    const projected = project(state.explorer.lat, state.explorer.lon, state.yaw, state.pitch, radius, cx, cy)
    if (projected.visible) {
      ctx.fillStyle = '#3dd6c6'
      ctx.beginPath()
      ctx.arc(projected.x, projected.y, 4.5, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  if (state.atmosphere !== false) {
    const rim = ctx.createRadialGradient(cx, cy, radius * 0.96, cx, cy, radius * 1.22)
    rim.addColorStop(0, 'rgba(120, 190, 255, 0)')
    rim.addColorStop(0.55, 'rgba(126, 196, 255, 0.34)')
    rim.addColorStop(1, 'rgba(126, 196, 255, 0)')
    ctx.fillStyle = rim
    ctx.beginPath()
    ctx.arc(cx, cy, radius * 1.22, 0, Math.PI * 2)
    ctx.fill()
    if (state.dayNight) {
      const sun = project(state.sun.lat, state.sun.lon, state.yaw, state.pitch, radius, cx, cy)
      ctx.strokeStyle = 'rgba(255, 186, 120, 0.45)'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(cx, cy, radius * 1.01, 0, Math.PI * 2)
      ctx.stroke()
      ctx.strokeStyle = 'rgba(255, 214, 160, 0.28)'
      ctx.beginPath()
      ctx.moveTo(sun.x, sun.y)
      ctx.lineTo(cx, cy)
      ctx.stroke()
    }
    if (state.aurora) {
      const drift = state.motion ? Math.sin(state.cloudShift / 8) * 4 : 0
      for (const lat of [68, -64]) {
        ctx.strokeStyle = lat > 0 ? 'rgba(110, 230, 170, 0.78)' : 'rgba(176, 140, 255, 0.72)'
        ctx.lineWidth = 3
        ctx.beginPath()
        let drawing = false
        for (let lon = -180; lon <= 180; lon += 8) {
          const projected = project(lat + drift * 0.15, lon, state.yaw, state.pitch, radius * 1.04, cx, cy)
          if (!projected.visible) {
            drawing = false
            continue
          }
          if (!drawing) ctx.moveTo(projected.x, projected.y)
          else ctx.lineTo(projected.x, projected.y)
          drawing = true
        }
        ctx.stroke()
      }
    }
  }

  if (state.showStation) {
    const phase = state.stationPhase ?? 0
    ctx.strokeStyle = 'rgba(180, 230, 255, 0.7)'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    let drawing = false
    for (let step = 0; step <= 48; step += 1) {
      const turn = step / 48
      const lat = Math.sin(turn * Math.PI * 2) * 48
      const lon = ((turn * 360 * 1.6 + 540) % 360) - 180
      const projected = project(lat, lon, state.yaw, state.pitch, radius * 1.08, cx, cy)
      if (!projected.visible) {
        drawing = false
        continue
      }
      if (!drawing) ctx.moveTo(projected.x, projected.y)
      else ctx.lineTo(projected.x, projected.y)
      drawing = true
    }
    ctx.stroke()
    const lat = Math.sin(phase * Math.PI * 2) * 48
    const lon = ((phase * 360 * 1.6 + 540) % 360) - 180
    const craft = project(lat, lon, state.yaw, state.pitch, radius * 1.08, cx, cy)
    if (craft.visible) {
      ctx.fillStyle = '#f0e0a0'
      ctx.beginPath()
      ctx.arc(craft.x, craft.y, Math.max(6, width / 90), 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

export function hitCountry(lat: number, lon: number): GlobeFeature | null {
  for (const item of GLOBE_FEATURES) {
    for (const ring of item.rings) {
      let inside = false
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
        const xi = ring[i][0]
        const yi = ring[i][1]
        const xj = ring[j][0]
        const yj = ring[j][1]
        const intersect = yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / ((yj - yi) || 1e-6) + xi
        if (intersect) inside = !inside
      }
      if (inside) return item
    }
  }
  return null
}

export function screenToLatLon(canvas: HTMLCanvasElement, clientX: number, clientY: number, yaw: number, pitch: number, zoom: number): { lat: number; lon: number } | null {
  const rect = canvas.getBoundingClientRect()
  const x = ((clientX - rect.left) / rect.width) * canvas.width
  const y = ((clientY - rect.top) / rect.height) * canvas.height
  const radius = Math.min(canvas.width, canvas.height) * 0.38 * zoom
  const nx = (x - canvas.width / 2) / radius
  const ny = (canvas.height / 2 - y) / radius
  const r2 = nx * nx + ny * ny
  if (r2 > 1) return null
  const nz = Math.sqrt(Math.max(0, 1 - r2))
  const y2 = ny * Math.cos(-pitch) - nz * Math.sin(-pitch)
  const z2 = ny * Math.sin(-pitch) + nz * Math.cos(-pitch)
  const lat = (Math.asin(Math.max(-1, Math.min(1, y2))) * 180) / Math.PI
  let lon = (Math.atan2(nx, z2) * 180) / Math.PI - (yaw * 180) / Math.PI
  lon = ((lon + 540) % 360) - 180
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null
  return { lat, lon }
}
