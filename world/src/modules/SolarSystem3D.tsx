import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

type Body = { name: string; kind: string; radius: number; distance: number; color: number; period: number; note: string; ring?: boolean }

const BODIES: Body[] = [
  { name: 'Mercury', kind: 'Terrestrial planet', radius: 0.48, distance: 9, color: 0x8d8984, period: 0.24, note: 'Smallest planet; heavily cratered and closest to the Sun.' },
  { name: 'Venus', kind: 'Terrestrial planet', radius: 0.78, distance: 14, color: 0xd8b27b, period: 0.62, note: 'Dense atmosphere and extreme greenhouse heating.' },
  { name: 'Earth', kind: 'Terrestrial planet', radius: 0.83, distance: 20, color: 0x397fbd, period: 1, note: 'Our home world, with liquid-water oceans and a protective atmosphere.' },
  { name: 'Mars', kind: 'Terrestrial planet', radius: 0.62, distance: 27, color: 0xb65f43, period: 1.88, note: 'A cold desert world with ancient river and lake evidence.' },
  { name: 'Jupiter', kind: 'Gas giant', radius: 2.35, distance: 39, color: 0xc69b72, period: 11.86, note: 'Largest planet, with powerful storms and many moons.' },
  { name: 'Saturn', kind: 'Gas giant', radius: 2.0, distance: 53, color: 0xd5c08f, period: 29.45, note: 'Gas giant famous for its extensive icy ring system.', ring: true },
  { name: 'Uranus', kind: 'Ice giant', radius: 1.35, distance: 67, color: 0x83c4cc, period: 84.0, note: 'An ice giant that rotates with an extreme axial tilt.' },
  { name: 'Neptune', kind: 'Ice giant', radius: 1.3, distance: 81, color: 0x4268b7, period: 164.8, note: 'Distant ice giant with very fast atmospheric winds.' },
  { name: 'Ceres', kind: 'Dwarf planet', radius: 0.34, distance: 94, color: 0xaaa69e, period: 4.6, note: 'Largest object in the main asteroid belt; an icy, rocky dwarf planet.' },
  { name: 'Pluto', kind: 'Dwarf planet', radius: 0.42, distance: 101, color: 0xc6a98b, period: 248, note: 'Kuiper Belt dwarf planet with a complex system of five known moons.' },
  { name: 'Haumea', kind: 'Dwarf planet', radius: 0.28, distance: 108, color: 0xc8c3b7, period: 284, note: 'Rapidly rotating elongated dwarf planet with a ring and two known moons.' },
  { name: 'Makemake', kind: 'Dwarf planet', radius: 0.31, distance: 115, color: 0xb78d76, period: 306, note: 'Bright Kuiper Belt dwarf planet with one known moon.' },
  { name: 'Eris', kind: 'Dwarf planet', radius: 0.4, distance: 122, color: 0xd8d8d3, period: 558, note: 'Massive distant dwarf planet in the scattered disc; has one known moon.' },
]

const JPL_TARGETS: Record<string, string> = {
  'Voyager 1': '-31', 'Voyager 2': '-32', 'Cassini': '-82', 'Juno': '-61', 'New Horizons': '-98',
  Mercury: '199', Venus: '299', Earth: '399', Mars: '499',
  Jupiter: '599', Saturn: '699', Uranus: '799', Neptune: '899',
  Ceres: '1;', Pluto: '999', Haumea: '136108;', Makemake: '136472;', Eris: '136199;',
}

export function SolarSystem3D() {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const [selected, setSelected] = useState<Body>(BODIES[2])
  const [running, setRunning] = useState(true)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    let alive = true
    let renderer: THREE.WebGLRenderer
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x020711)
    scene.fog = new THREE.FogExp2(0x020711, 0.0018)
    const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 5000)
    camera.position.set(0, 42, 118)
    const ambient = new THREE.HemisphereLight(0x9cbbe0, 0x17131b, 0.7)
    scene.add(ambient)
    const sunLight = new THREE.PointLight(0xffd59a, 1900, 260, 1.5)
    sunLight.position.set(0, 0, 0)
    scene.add(sunLight)
    const sun = new THREE.Mesh(new THREE.SphereGeometry(4.5, 48, 36), new THREE.MeshBasicMaterial({ color: 0xffc15a }))
    scene.add(sun)
    const glow = new THREE.Mesh(new THREE.SphereGeometry(5.4, 32, 24), new THREE.MeshBasicMaterial({ color: 0xffa53a, transparent: true, opacity: 0.12 }))
    scene.add(glow)
    const starPositions: number[] = []
    for (let i = 0; i < 2200; i += 1) {
      const direction = new THREE.Vector3().randomDirection().multiplyScalar(160 + Math.random() * 220)
      starPositions.push(direction.x, direction.y, direction.z)
    }
    const starGeometry = new THREE.BufferGeometry()
    starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3))
    const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: 0xdcecff, size: 0.7, sizeAttenuation: true }))
    scene.add(stars)

    // Procedural asteroid belt and distant Kuiper-belt objects provide a navigable context layer.
    const asteroidPositions: number[] = []
    const asteroidColors: number[] = []
    for (let i = 0; i < 4200; i += 1) {
      const angle = Math.random() * Math.PI * 2
      const radius = 42 + Math.random() * 10
      asteroidPositions.push(Math.cos(angle) * radius, (Math.random() - 0.5) * 1.2, Math.sin(angle) * radius)
      const shade = 0.35 + Math.random() * 0.35
      asteroidColors.push(shade, shade * 0.92, shade * 0.82)
    }
    const asteroidGeometry = new THREE.BufferGeometry()
    asteroidGeometry.setAttribute('position', new THREE.Float32BufferAttribute(asteroidPositions, 3))
    asteroidGeometry.setAttribute('color', new THREE.Float32BufferAttribute(asteroidColors, 3))
    const asteroidBelt = new THREE.Points(asteroidGeometry, new THREE.PointsMaterial({ size: 0.18, vertexColors: true, sizeAttenuation: true }))
    scene.add(asteroidBelt)
    const kuiperPositions: number[] = []
    for (let i = 0; i < 1800; i += 1) {
      const angle = Math.random() * Math.PI * 2
      const radius = 105 + Math.random() * 28
      kuiperPositions.push(Math.cos(angle) * radius, (Math.random() - 0.5) * 7, Math.sin(angle) * radius)
    }
    const kuiperGeometry = new THREE.BufferGeometry()
    kuiperGeometry.setAttribute('position', new THREE.Float32BufferAttribute(kuiperPositions, 3))
    const kuiperBelt = new THREE.Points(kuiperGeometry, new THREE.PointsMaterial({ color: 0x8ba8c8, size: 0.24, transparent: true, opacity: 0.65, sizeAttenuation: true }))
    scene.add(kuiperBelt)

    const planetMeshes: Array<{ body: Body; pivot: THREE.Group; mesh: THREE.Mesh }> = []
    const liveVectors = new Map<string, THREE.Vector3>()
    const orbitMaterial = new THREE.MeshBasicMaterial({ color: 0x6c839d, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
    BODIES.forEach((body, index) => {
      const orbit = new THREE.Mesh(new THREE.RingGeometry(body.distance - 0.025, body.distance + 0.025, 160), orbitMaterial)
      orbit.rotation.x = -Math.PI / 2
      scene.add(orbit)
      const pivot = new THREE.Group()
      scene.add(pivot)
      const material = new THREE.MeshStandardMaterial({ color: body.color, roughness: 0.88, metalness: 0.02 })
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(body.radius, 36, 28), material)
      mesh.position.x = body.distance
      mesh.userData.body = body
      mesh.castShadow = true
      pivot.add(mesh)
      if (body.ring) {
        const ring = new THREE.Mesh(new THREE.RingGeometry(body.radius * 1.35, body.radius * 2.25, 72), new THREE.MeshStandardMaterial({ color: 0xb6a17c, roughness: 0.85, side: THREE.DoubleSide, transparent: true, opacity: 0.78 }))
        ring.rotation.x = -Math.PI / 2.35
        ring.position.x = body.distance
        pivot.add(ring)
      }
      if (body.name === 'Earth') {
        const moonPivot = new THREE.Group()
        const moon = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), new THREE.MeshStandardMaterial({ color: 0xb9b8b0, roughness: 1 }))
        moon.position.x = 1.8
        moonPivot.add(moon)
        mesh.add(moonPivot)
        ;(pivot.userData.moons ||= []).push(moonPivot)
      }
      pivot.rotation.y = index * 0.42
      planetMeshes.push({ body, pivot, mesh })
    })

    // NASA deep-space probes are placed from their own JPL Horizons state vectors.
    const probeMeshes = new Map<string, THREE.Group>()
    const probeNames = ['Voyager 1', 'Voyager 2', 'Cassini', 'Juno', 'New Horizons']
    probeNames.forEach((name, index) => {
      const probe = new THREE.Group()
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.32, 0.38), new THREE.MeshStandardMaterial({ color: 0xe7d6a4, metalness: 0.55, roughness: 0.42 }))
      probe.add(core)
      const panelMaterial = new THREE.MeshStandardMaterial({ color: 0x2869a7, metalness: 0.35, roughness: 0.5, side: THREE.DoubleSide })
      const panelA = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.035, 0.72), panelMaterial)
      panelA.position.x = -1.05
      const panelB = panelA.clone()
      panelB.position.x = 1.05
      probe.add(panelA, panelB)
      const antenna = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.22, 20), new THREE.MeshStandardMaterial({ color: 0xc9cdd4, metalness: 0.6, roughness: 0.35 }))
      antenna.rotation.z = Math.PI / 2
      antenna.position.z = 0.35
      probe.add(antenna)
      probe.scale.setScalar(index < 2 ? 0.9 : 0.55)
      probe.visible = false
      probe.userData.label = name
      scene.add(probe)
      probeMeshes.set(name, probe)
    })

    // SpaceX vehicle silhouettes are placed beside Earth as scale-reference models,
    // not live telemetry or representations of a current flight.
    const spacexModels = new THREE.Group()
    const rocketBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 5.8, 20), new THREE.MeshStandardMaterial({ color: 0xd9dde2, metalness: 0.72, roughness: 0.3 }))
    const rocketNose = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.15, 20), new THREE.MeshStandardMaterial({ color: 0xbfc7d1, metalness: 0.65, roughness: 0.3 }))
    rocketNose.position.y = 3.45
    rocketBody.position.y = 0
    const rocketFins = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 0.12), new THREE.MeshStandardMaterial({ color: 0x303943, metalness: 0.4 }))
    rocketFins.position.y = -2.1
    const falcon = new THREE.Group()
    falcon.add(rocketBody, rocketNose, rocketFins)
    falcon.scale.setScalar(0.42)
    const starshipBody = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.55, 7.8, 24), new THREE.MeshStandardMaterial({ color: 0x9ea8b2, metalness: 0.88, roughness: 0.22 }))
    const starshipNose = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.6, 24), new THREE.MeshStandardMaterial({ color: 0xbfc7d1, metalness: 0.82, roughness: 0.2 }))
    starshipNose.position.y = 4.65
    const starship = new THREE.Group()
    starship.add(starshipBody, starshipNose)
    starship.scale.setScalar(0.34)
    const dragon = new THREE.Mesh(new THREE.CapsuleGeometry(0.58, 0.9, 6, 12), new THREE.MeshStandardMaterial({ color: 0xeeeeea, metalness: 0.4, roughness: 0.35 }))
    dragon.scale.setScalar(0.7)
    const dragonGroup = new THREE.Group()
    dragonGroup.add(dragon)
    dragonGroup.rotation.z = Math.PI / 2
    spacexModels.add(falcon, starship, dragonGroup)
    falcon.position.set(3, 1.5, 1)
    starship.position.set(-3, 2, -1)
    dragonGroup.position.set(0, -2, 3)
    spacexModels.userData.isIllustrative = true
    scene.add(spacexModels)

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
    } catch {
      host.textContent = 'This device could not start the 3D solar system. Try a browser with hardware acceleration enabled.'
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.12
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.touchAction = 'none'
    host.appendChild(renderer.domElement)

    let yaw = 0
    let pitch = 0.3
    let distance = 126
    let dragging = false
    let lastX = 0
    let lastY = 0
    let speedScale = 1
    let paused = false
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    const placeCamera = () => {
      camera.position.set(Math.sin(yaw) * Math.cos(pitch) * distance, Math.sin(pitch) * distance, Math.cos(yaw) * Math.cos(pitch) * distance)
      camera.lookAt(0, 0, 0)
    }
    placeCamera()
    const down = (event: PointerEvent) => { dragging = true; lastX = event.clientX; lastY = event.clientY; renderer.domElement.setPointerCapture(event.pointerId) }
    const move = (event: PointerEvent) => {
      if (!dragging) return
      yaw -= (event.clientX - lastX) * 0.004
      pitch = Math.max(-1.1, Math.min(1.1, pitch + (event.clientY - lastY) * 0.003))
      lastX = event.clientX; lastY = event.clientY; placeCamera()
    }
    const up = () => { dragging = false }
    const wheel = (event: WheelEvent) => { distance = Math.max(12, Math.min(2200, distance + event.deltaY * 0.07)); placeCamera() }
    const click = (event: PointerEvent) => {
      if (dragging) return
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1)
      raycaster.setFromCamera(pointer, camera)
      const hit = raycaster.intersectObjects(planetMeshes.map((item) => item.mesh), false)[0]
      const body = hit?.object.userData.body as Body | undefined
      if (body) host.dispatchEvent(new CustomEvent('gantry-planet-select', { detail: body }))
    }
    renderer.domElement.addEventListener('pointerdown', down)
    renderer.domElement.addEventListener('pointermove', move)
    renderer.domElement.addEventListener('pointerup', up)
    renderer.domElement.addEventListener('pointercancel', up)
    renderer.domElement.addEventListener('wheel', wheel, { passive: true })
    renderer.domElement.addEventListener('click', click)
    const resize = () => {
      if (!alive || !host.clientWidth || !host.clientHeight) return
      renderer.setSize(host.clientWidth, host.clientHeight, false)
      camera.aspect = host.clientWidth / host.clientHeight
      camera.updateProjectionMatrix()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(host)
    resize()
    const clock = new THREE.Clock()
    const onJplVectors = (event: Event) => {
      const vectors = (event as CustomEvent<Record<string, [number, number, number]>>).detail
      Object.entries(vectors).forEach(([name, xyz]) => liveVectors.set(name, new THREE.Vector3(xyz[0] * 4, xyz[2] * 4, xyz[1] * 4)))
    }
    host.addEventListener('gantry-jpl-vectors', onJplVectors)
    renderer.setAnimationLoop(() => {
      if (!alive) return
      const elapsed = clock.getElapsedTime()
      if (!paused) {
        planetMeshes.forEach(({ body, pivot, mesh }) => {
          const livePosition = liveVectors.get(body.name)
          if (livePosition) {
            pivot.rotation.y = 0
            mesh.position.copy(livePosition)
          } else {
            pivot.rotation.y = elapsed * 0.045 * speedScale / Math.sqrt(body.period)
          }
          mesh.rotation.y += 0.002 * speedScale
          const moons = pivot.userData.moons as THREE.Group[] | undefined
          moons?.forEach((moon) => { moon.rotation.y = elapsed * 0.7 * speedScale })
        })
        sun.rotation.y += 0.0008
      }
      const earthPosition = liveVectors.get('Earth') ?? new THREE.Vector3(20, 0, 0)
      spacexModels.position.copy(earthPosition)
      probeMeshes.forEach((probe, name) => {
        const position = liveVectors.get(name)
        if (position) {
          probe.position.copy(position)
          probe.visible = true
        }
      })
      renderer.render(scene, camera)
    })
    const onPlanet = (event: Event) => {
      const body = (event as CustomEvent<Body>).detail
      setSelected(body)
    }
    host.addEventListener('gantry-planet-select', onPlanet)
    const setRun = (event: Event) => { paused = !(event as CustomEvent<boolean>).detail }
    host.addEventListener('gantry-solar-run', setRun)
    const setSpeed = (event: Event) => { speedScale = (event as CustomEvent<number>).detail }
    host.addEventListener('gantry-solar-speed', setSpeed)
    return () => {
      alive = false
      host.removeEventListener('gantry-planet-select', onPlanet)
      host.removeEventListener('gantry-jpl-vectors', onJplVectors)
      host.removeEventListener('gantry-solar-run', setRun)
      host.removeEventListener('gantry-solar-speed', setSpeed)
      observer.disconnect()
      renderer.domElement.removeEventListener('pointerdown', down)
      renderer.domElement.removeEventListener('pointermove', move)
      renderer.domElement.removeEventListener('pointerup', up)
      renderer.domElement.removeEventListener('pointercancel', up)
      renderer.domElement.removeEventListener('wheel', wheel)
      renderer.domElement.removeEventListener('click', click)
      renderer.setAnimationLoop(null)
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
          object.geometry.dispose()
          const materials = Array.isArray(object.material) ? object.material : [object.material]
          materials.forEach((material) => material.dispose())
        }
      })
      renderer.dispose()
    }
  }, [])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    const onSelect = (event: Event) => setSelected((event as CustomEvent<Body>).detail)
    host.addEventListener('gantry-planet-select', onSelect)
    return () => host.removeEventListener('gantry-planet-select', onSelect)
  }, [])

  useEffect(() => {
    hostRef.current?.dispatchEvent(new CustomEvent('gantry-solar-run', { detail: running }))
  }, [running])

  const setSpeedScale = (value: number) => {
    hostRef.current?.dispatchEvent(new CustomEvent('gantry-solar-speed', { detail: value }))
  }

  return (
    <section className="panel stack solar-system-3d">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <div><h3 style={{ margin: 0 }}>3D Solar System Explorer</h3><p className="muted" style={{ margin: '4px 0 0' }}>Select a planet · drag to orbit · pinch or scroll to zoom</p></div>
        <span className="pill">LIVE 3D MODEL</span>
      </div>
      <div ref={hostRef} className="solar-system-canvas" aria-label="Interactive 3D model of the Solar System with JPL ephemeris positions, asteroid belt and Kuiper Belt. Drag to rotate and scroll to zoom; select a planet for information." />
      <JplEphemerisBridge hostRef={hostRef} targets={JPL_TARGETS} />
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <button className="tab" onClick={() => setRunning((value) => !value)}>{running ? 'Pause orbits' : 'Resume orbits'}</button>
        <label className="field">Orbit speed<input type="range" min="0.25" max="4" step="0.25" defaultValue="1" onChange={(event) => setSpeedScale(Number(event.target.value))} /></label>
      </div>
      <div className="card stack">
        <strong>{selected.name} · {selected.kind}</strong>
        <p style={{ margin: 0 }}>{selected.note}</p>
      </div>
      <p className="muted">Celestial positions are requested from JPL Horizons and rendered in a compressed 3D scale. NASA probes appear at published Horizons positions when available. Falcon 9, Starship and Dragon are illustrative vehicle models near Earth, not live spacecraft telemetry. Planet sizes are enlarged for visibility. This is an educational visualization, not a navigation or mission-control system.</p>
      <NevadaPublicCameraPanel />
      <UniverseCatalogPanel />
    </section>
  )
}


function JplEphemerisBridge({ hostRef, targets }: { hostRef: { current: HTMLDivElement | null }; targets: Record<string, string> }) {
  const [status, setStatus] = useState('Connecting to JPL Horizons…')
  const [updated, setUpdated] = useState('')
  useEffect(() => {
    let active = true
    const load = async () => {
      const now = new Date()
      const start = now.toISOString().slice(0, 16).replace('T', ' ')
      const stopDate = new Date(now.getTime() + 60_000)
      const stop = stopDate.toISOString().slice(0, 16).replace('T', ' ')
      const results: Record<string, [number, number, number]> = {}
      const entries = Object.entries(targets)
      let failures = 0
      await Promise.all(entries.map(async ([name, command]) => {
        const params = new URLSearchParams({
          format: 'json', COMMAND: command, OBJ_DATA: 'NO', MAKE_EPHEM: 'YES',
          EPHEM_TYPE: 'VECTORS', CENTER: '500@10', START_TIME: start, STOP_TIME: stop,
          STEP_SIZE: '1 m', REF_PLANE: 'ECLIPTIC', REF_SYSTEM: 'ICRF',
          OUT_UNITS: 'AU-D', VEC_TABLE: '1', VEC_CORR: 'NONE', CSV_FORMAT: 'YES', VEC_LABELS: 'NO',
        })
        try {
          const response = await fetch('https://ssd.jpl.nasa.gov/api/horizons.api?' + params.toString())
          if (!response.ok) throw new Error(String(response.status))
          const payload = await response.json() as { result?: string; error?: string }
          const result = payload.result ?? ''
          const section = result.split('$SOE')[1]?.split('$EOE')[0]?.trim()
          const line = section?.split('\n').map((row) => row.trim()).find((row) => row && !row.startsWith('!'))
          if (!line) throw new Error(payload.error ?? 'No vector row')
          const fields = line.split(',').map((field) => field.trim().replace(/^['"]|['"]$/g, ''))
          const xyz = fields.slice(2, 5).map(Number)
          if (xyz.length !== 3 || xyz.some((value) => !Number.isFinite(value))) throw new Error('Invalid vector data')
          results[name] = [xyz[0], xyz[1], xyz[2]]
        } catch {
          failures += 1
        }
      }))
      if (!active) return
      const count = Object.keys(results).length
      if (count) {
        hostRef.current?.dispatchEvent(new CustomEvent('gantry-jpl-vectors', { detail: results }))
        setUpdated(new Date().toLocaleTimeString())
        setStatus(`JPL Horizons · ${count}/${entries.length} bodies positioned from current ephemerides${failures ? ` · ${failures} unavailable` : ''}`)
      } else {
        setStatus('JPL Horizons is temporarily unavailable; illustrative orbit mode remains active.')
      }
    }
    void load()
    const interval = window.setInterval(() => { void load() }, 15 * 60 * 1000)
    return () => { active = false; window.clearInterval(interval) }
  }, [hostRef, targets])
  return <p className="muted" role="status">{status}{updated ? ` · Updated ${updated}` : ''}</p>
}

type CatalogCategory = 'Moons' | 'Dwarf planets' | 'Asteroids & comets' | 'Exoplanets' | 'Stars' | 'Galaxies' | 'Nebulae' | 'Clusters'
const CATALOG: Record<Exclude<CatalogCategory, 'Exoplanets'>, string[]> = {
  'Moons': ['Earth — Moon', 'Mars — Phobos', 'Mars — Deimos', 'Jupiter — Io', 'Jupiter — Europa', 'Jupiter — Ganymede', 'Jupiter — Callisto', 'Saturn — Titan', 'Saturn — Enceladus', 'Saturn — Mimas', 'Uranus — Titania', 'Uranus — Miranda', 'Neptune — Triton', 'Pluto — Charon'],
  'Dwarf planets': ['Ceres', 'Pluto', 'Haumea', 'Makemake', 'Eris', 'Gonggong', 'Quaoar', 'Sedna', 'Orcus', 'Salacia'],
  'Asteroids & comets': ['Vesta', 'Pallas', 'Hygiea', 'Bennu', 'Ryugu', 'Apophis', 'Eros', 'Itokawa', 'Comet 1P/Halley', 'Comet 67P/Churyumov–Gerasimenko', 'Comet 2I/Borisov', '1I/ʻOumuamua'],
  'Stars': ['Sun', 'Proxima Centauri', 'Alpha Centauri A', 'Alpha Centauri B', 'Barnard’s Star', 'Sirius A', 'Sirius B', 'Vega', 'Betelgeuse', 'Rigel', 'Polaris', 'TRAPPIST-1'],
  'Galaxies': ['Milky Way', 'Andromeda Galaxy (M31)', 'Triangulum Galaxy (M33)', 'Large Magellanic Cloud', 'Small Magellanic Cloud', 'Whirlpool Galaxy (M51)', 'Sombrero Galaxy (M104)', 'Centaurus A', 'Messier 87', 'Pinwheel Galaxy (M101)'],
  'Nebulae': ['Orion Nebula (M42)', 'Carina Nebula', 'Eagle Nebula (M16)', 'Pillars of Creation', 'Crab Nebula (M1)', 'Ring Nebula (M57)', 'Helix Nebula', 'Horsehead Nebula', 'Tarantula Nebula', 'Lagoon Nebula (M8)'],
  'Clusters': ['Pleiades (M45)', 'Hyades', 'Omega Centauri', 'Hercules Cluster (M13)', '47 Tucanae', 'Virgo Cluster', 'Coma Cluster', 'Bullet Cluster', 'Perseus Cluster', 'Fornax Cluster'],
}

function UniverseCatalogPanel() {
  const [category, setCategory] = useState<CatalogCategory>('Moons')
  const [query, setQuery] = useState('')
  const [exo, setExo] = useState<Array<{ pl_name: string; hostname: string; discoverymethod?: string }>>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    if (category !== 'Exoplanets' || exo.length) return
    let active = true
    setLoading(true)
    setError('')
    const sql = "select top 100 pl_name,hostname,discoverymethod from pscomppars where default_flag=1 order by pl_name"
    fetch('https://exoplanetarchive.ipac.caltech.edu/TAP/sync?query=' + encodeURIComponent(sql) + '&format=json')
      .then((response) => { if (!response.ok) throw new Error('Archive returned ' + response.status); return response.json() })
      .then((rows) => { if (active) setExo(rows as Array<{ pl_name: string; hostname: string; discoverymethod?: string }>) })
      .catch(() => { if (active) setError('Live catalog could not be reached from this connection. Try again later; the NASA archive remains the source of record.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [category, exo.length])
  const items = (category === 'Exoplanets' ? exo.map((item) => `${item.pl_name} · ${item.hostname}${item.discoverymethod ? ` · ${item.discoverymethod}` : ''}`) : CATALOG[category])
  const filtered = items.filter((item) => item.toLowerCase().includes(query.toLowerCase()))
  const categories: CatalogCategory[] = ['Moons', 'Dwarf planets', 'Asteroids & comets', 'Exoplanets', 'Stars', 'Galaxies', 'Nebulae', 'Clusters']
  return (
    <div className="card stack">
      <div><h3 style={{ margin: 0 }}>Explore the Solar System & Universe</h3><p className="muted" style={{ margin: '4px 0 10px' }}>Browse known worlds and deep-space objects. Exoplanet entries load live from NASA’s catalog.</p></div>
      <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
        {categories.map((item) => <button key={item} className={category === item ? 'primary' : 'tab'} onClick={() => setCategory(item)}>{item}</button>)}
      </div>
      <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${category.toLowerCase()}…`} aria-label={`Search ${category}`} />
      {loading && <p className="muted">Loading confirmed exoplanets from NASA…</p>}
      {error && <p className="muted">{error}</p>}
      <div className="catalog-results" style={{ maxHeight: 260, overflowY: 'auto' }}>
        {filtered.map((item) => <div key={item} className="row" style={{ justifyContent: 'space-between', padding: '7px 2px', borderBottom: '1px solid rgba(150,170,200,.16)' }}><span>{item}</span><span className="muted">Catalog</span></div>)}
        {!loading && filtered.length === 0 && <p className="muted">No matching entries in this loaded list.</p>}
      </div>
      <p className="muted">This is a growing discovery index, not a claim that every object in the observable universe is individually cataloged here. Distances and 3D positions require source-specific measurements; unmeasured or uncertain values must remain marked as estimates.</p>
      <div className="row" style={{ flexWrap: 'wrap', gap: 12 }}>
        <a href="https://science.nasa.gov/eyes/" target="_blank" rel="noreferrer">NASA Eyes — 3D missions and solar system</a>
        <a href="https://ssd.jpl.nasa.gov/horizons/" target="_blank" rel="noreferrer">JPL Horizons — orbital data</a>
        <a href="https://exoplanetarchive.ipac.caltech.edu/" target="_blank" rel="noreferrer">NASA Exoplanet Archive</a>
        <a href="https://ned.ipac.caltech.edu/" target="_blank" rel="noreferrer">NASA/IPAC galaxy database</a>
      </div>
    </div>
  )
}


type NevadaCamera = {
  id: number
  roadway: string
  direction: string
  latitude: number | null
  longitude: number | null
  viewerUrl: string
  viewDescription?: string
}

function NevadaPublicCameraPanel() {
  const [cameras, setCameras] = useState<NevadaCamera[]>([])
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('Checking the Nevada 511 public camera directory…')
  const [loading, setLoading] = useState(false)
  const [configured, setConfigured] = useState(false)

  const loadCameras = async () => {
    setLoading(true)
    setStatus('Loading Nevada 511 camera locations…')
    try {
      const response = await fetch('/api/public-cameras/nevada', {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      })
      const payload = await response.json() as {
        success?: boolean
        configured?: boolean
        cameras?: NevadaCamera[]
        message?: string
      }
      setConfigured(Boolean(payload.configured))
      if (!response.ok || !payload.success) {
        setCameras([])
        setStatus(payload.message || 'Nevada 511 camera directory is not available right now.')
        return
      }
      const valid = Array.isArray(payload.cameras) ? payload.cameras.filter((camera) =>
        Number.isSafeInteger(camera.id) &&
        typeof camera.roadway === 'string' &&
        typeof camera.viewerUrl === 'string' &&
        /^https:\/\/(www\\.)?nvroads\\.com\//i.test(camera.viewerUrl)
      ) : []
      setCameras(valid)
      setStatus(valid.length
        ? `Nevada 511 · ${valid.length.toLocaleString()} camera views available`
        : 'The directory responded, but no enabled public viewer links were returned.')
    } catch {
      setCameras([])
      setStatus('Could not reach the GANTRY camera directory. Check the connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void loadCameras() }, [])

  const filtered = cameras.filter((camera) =>
    `${camera.roadway} ${camera.direction}`.toLowerCase().includes(query.trim().toLowerCase())
  ).slice(0, 60)

  return (
    <section className="card stack" aria-labelledby="nevada-camera-heading">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h3 id="nevada-camera-heading" style={{ margin: 0 }}>Nevada Public Camera Network</h3>
          <p className="muted" style={{ margin: '4px 0 0' }}>Official Nevada 511 camera directory · live viewer opens on the NDOT website</p>
        </div>
        <span className="pill">PUBLIC SOURCE</span>
      </div>
      <p className="muted" role="status">{status}</p>
      {!configured && (
        <p className="muted">Server setup required: add an approved Nevada 511 developer key as the private environment variable <code>NEVADA_511_API_KEY</code>. Never put the key in browser code or GitHub source.</p>
      )}
      <div className="row" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search roadway or direction (e.g. Fernley, I-80)"
          aria-label="Search Nevada public cameras"
          style={{ flex: '1 1 220px', minWidth: 0 }}
        />
        <button className="tab" type="button" onClick={() => void loadCameras()} disabled={loading}>
          {loading ? 'Refreshing…' : 'Refresh cameras'}
        </button>
        <a href="https://www.nvroads.com/" target="_blank" rel="noreferrer">Open official Nevada 511 map</a>
      </div>
      {filtered.length > 0 ? (
        <div className="catalog-results" style={{ maxHeight: 360, overflowY: 'auto' }}>
          {filtered.map((camera) => (
            <article key={camera.id} className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '10px 2px', borderBottom: '1px solid rgba(150,170,200,.16)' }}>
              <div style={{ minWidth: 0 }}>
                <strong>{camera.roadway}</strong>
                <p className="muted" style={{ margin: '3px 0 0' }}>
                  {camera.direction}
                  {camera.latitude !== null && camera.longitude !== null
                    ? ` · ${camera.latitude.toFixed(4)}, ${camera.longitude.toFixed(4)}`
                    : ''}
                </p>
              </div>
              <a href={camera.viewerUrl} target="_blank" rel="noreferrer">Open live view ↗</a>
            </article>
          ))}
        </div>
      ) : (
        <p className="muted">{cameras.length ? 'No cameras match that search.' : 'Camera locations will appear here when the authorized API key is configured.'}</p>
      )}
      <p className="muted">Feeds remain hosted by Nevada 511. GANTRY links to the agency’s public viewer; it does not record, identify people, or track individual vehicles. Availability and viewing terms are controlled by the source agency.</p>
    </section>
  )
}
