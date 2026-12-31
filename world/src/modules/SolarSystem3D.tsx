import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { SPACE_BODIES } from '../lib/space'

type Planet = { id: string; name: string; color: string; radius: number; orbit: number; speed: number }

const PLANETS: Planet[] = [
  { id: 'mercury', name: 'Mercury', color: '#a9a39a', radius: 0.75, orbit: 13, speed: 0.024 },
  { id: 'venus', name: 'Venus', color: '#d8ad70', radius: 1.15, orbit: 19, speed: 0.017 },
  { id: 'earth', name: 'Earth', color: '#3288c9', radius: 1.25, orbit: 26, speed: 0.012 },
  { id: 'mars', name: 'Mars', color: '#b85b3c', radius: 0.95, orbit: 34, speed: 0.009 },
  { id: 'jupiter', name: 'Jupiter', color: '#c49b76', radius: 4.2, orbit: 49, speed: 0.005 },
  { id: 'saturn', name: 'Saturn', color: '#d8c18b', radius: 3.6, orbit: 65, speed: 0.0038 },
  { id: 'uranus', name: 'Uranus', color: '#8acbd0', radius: 2.5, orbit: 80, speed: 0.0028 },
  { id: 'neptune', name: 'Neptune', color: '#466bd0', radius: 2.4, orbit: 96, speed: 0.0021 },
]

export function SolarSystem3D() {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const [selected, setSelected] = useState('earth')
  const [status, setStatus] = useState('Drag to look around · pinch or scroll to zoom · select a planet to travel')
  const focusRef = useRef<(id: string) => void>(() => undefined)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    } catch {
      host.innerHTML = '<div class="scene-fallback">3D graphics are unavailable on this device. Try a browser with WebGL enabled.</div>'
      return
    }
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x020611)
    const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 700)
    let yaw = -0.48
    let pitch = 0.58
    let distance = 150
    const target = new THREE.Vector3(0, 0, 0)
    const updateCamera = () => {
      camera.position.set(target.x + Math.sin(yaw) * Math.cos(pitch) * distance, target.y + Math.sin(pitch) * distance, target.z + Math.cos(yaw) * Math.cos(pitch) * distance)
      camera.lookAt(target)
    }
    updateCamera()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.touchAction = 'none'
    host.prepend(renderer.domElement)

    scene.add(new THREE.AmbientLight(0x53627f, 0.55))
    const sunlight = new THREE.PointLight(0xffe4a3, 3200, 500, 1.35)
    sunlight.position.set(0, 0, 0)
    scene.add(sunlight)

    const starGeometry = new THREE.BufferGeometry()
    const starPositions = new Float32Array(5200 * 3)
    for (let i = 0; i < 5200; i += 1) {
      const radius = 260 + Math.random() * 260
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta)
      starPositions[i * 3 + 1] = radius * Math.cos(phi)
      starPositions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta)
    }
    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3))
    scene.add(new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: 0xdde8ff, size: 0.65, sizeAttenuation: true })))

    const sun = new THREE.Mesh(new THREE.SphereGeometry(6.5, 48, 32), new THREE.MeshBasicMaterial({ color: 0xffc64b }))
    scene.add(sun)
    const sunGlow = new THREE.Mesh(new THREE.SphereGeometry(8.4, 32, 24), new THREE.MeshBasicMaterial({ color: 0xff9b2f, transparent: true, opacity: 0.13, side: THREE.BackSide }))
    scene.add(sunGlow)

    const planetMeshes = new Map<string, THREE.Mesh>()
    const planetGroups = new Map<string, THREE.Group>()
    const selectable: THREE.Object3D[] = []
    const orbitMaterial = new THREE.LineBasicMaterial({ color: 0x52627d, transparent: true, opacity: 0.48 })
    PLANETS.forEach((planet) => {
      const points: THREE.Vector3[] = []
      for (let i = 0; i <= 180; i += 1) {
        const angle = (i / 180) * Math.PI * 2
        points.push(new THREE.Vector3(Math.cos(angle) * planet.orbit, 0, Math.sin(angle) * planet.orbit))
      }
      const orbitLine = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points), orbitMaterial)
      scene.add(orbitLine)
      const group = new THREE.Group()
      scene.add(group)
      const material = new THREE.MeshStandardMaterial({ color: planet.color, roughness: 0.82, metalness: 0.02 })
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(planet.radius, 40, 28), material)
      mesh.userData.planetId = planet.id
      group.add(mesh)
      selectable.push(mesh)
      planetMeshes.set(planet.id, mesh)
      planetGroups.set(planet.id, group)
      if (planet.id === 'earth') {
        const cloud = new THREE.Mesh(new THREE.SphereGeometry(1.27, 36, 24), new THREE.MeshStandardMaterial({ color: 0xd9efff, transparent: true, opacity: 0.12, roughness: 1 }))
        group.add(cloud)
        const moonOrbit = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.025, 6, 96), orbitMaterial)
        moonOrbit.rotation.x = Math.PI / 2
        group.add(moonOrbit)
        const moon = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 16), new THREE.MeshStandardMaterial({ color: 0xc9cbd0, roughness: 1 }))
        moon.position.set(3.2, 0, 0)
        group.add(moon)
      }
      if (planet.id === 'saturn') {
        const ring = new THREE.Mesh(new THREE.RingGeometry(4.6, 7.1, 96), new THREE.MeshStandardMaterial({ color: 0xcdbb91, side: THREE.DoubleSide, transparent: true, opacity: 0.82, roughness: 0.9 }))
        ring.rotation.x = Math.PI / 2.35
        group.add(ring)
      }
    })

    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    const onClick = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const hit = raycaster.intersectObjects(selectable, false)[0]
      const id = hit?.object.userData.planetId
      if (typeof id === 'string') focusRef.current(id)
    }
    let dragging = false
    let lastX = 0
    let lastY = 0
    const down = (event: PointerEvent) => { dragging = true; lastX = event.clientX; lastY = event.clientY; renderer.domElement.setPointerCapture(event.pointerId) }
    const move = (event: PointerEvent) => {
      if (!dragging) return
      yaw -= (event.clientX - lastX) * 0.006
      pitch = Math.max(-1.35, Math.min(1.35, pitch + (event.clientY - lastY) * 0.004))
      lastX = event.clientX; lastY = event.clientY
      updateCamera()
    }
    const up = () => { dragging = false }
    const wheel = (event: WheelEvent) => { event.preventDefault(); distance = Math.max(12, Math.min(300, distance * (1 + Math.sign(event.deltaY) * 0.1))); updateCamera() }
    renderer.domElement.addEventListener('pointerdown', down)
    renderer.domElement.addEventListener('pointermove', move)
    renderer.domElement.addEventListener('pointerup', up)
    renderer.domElement.addEventListener('pointercancel', up)
    renderer.domElement.addEventListener('click', onClick)
    renderer.domElement.addEventListener('wheel', wheel, { passive: false })

    const resize = () => {
      const width = host.clientWidth || 1
      const height = host.clientHeight || 440
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(host)
    resize()
    let frame = 0
    let raf = 0
    let visible = true
    const visibility = () => { visible = !document.hidden }
    document.addEventListener('visibilitychange', visibility)
    const animate = () => {
      raf = requestAnimationFrame(animate)
      if (!visible) return
      frame += 1
      sun.rotation.y += 0.0012
      PLANETS.forEach((planet) => {
        const group = planetGroups.get(planet.id)
        if (!group) return
        const angle = frame * planet.speed
        group.position.set(Math.cos(angle) * planet.orbit, 0, Math.sin(angle) * planet.orbit)
        const mesh = planetMeshes.get(planet.id)
        if (mesh) mesh.rotation.y += 0.003
      })
      renderer.render(scene, camera)
    }
    animate()

    focusRef.current = (id: string) => {
      const planet = PLANETS.find((item) => item.id === id)
      const group = planetGroups.get(id)
      if (!planet || !group) return
      setSelected(id)
      target.copy(group.position)
      distance = Math.max(planet.radius * 5, 11)
      updateCamera()
      setStatus('Travel focus: ' + planet.name + ' · select another world to continue')
    }

    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', visibility)
      observer.disconnect()
      renderer.domElement.removeEventListener('pointerdown', down)
      renderer.domElement.removeEventListener('pointermove', move)
      renderer.domElement.removeEventListener('pointerup', up)
      renderer.domElement.removeEventListener('pointercancel', up)
      renderer.domElement.removeEventListener('click', onClick)
      renderer.domElement.removeEventListener('wheel', wheel)
      renderer.dispose()
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.Line) {
          object.geometry.dispose()
          const materials = Array.isArray(object.material) ? object.material : [object.material]
          materials.forEach((material) => material.dispose())
        }
      })
      renderer.domElement.remove()
    }
  }, [])

  const selectedBody = SPACE_BODIES.find((body) => body.id === selected)
  return (
    <section className="panel stack">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <div><h2 style={{ margin: 0 }}>Solar System · 3D Explorer</h2><p className="muted">Interactive orbital model · eight planets · Earth and Moon</p></div>
        <span className="evidence-badge">3D simulation</span>
      </div>
      <div ref={hostRef} style={{ width: '100%', height: 'min(62vh, 560px)', minHeight: 340, borderRadius: 14, overflow: 'hidden', background: '#020611' }} />
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <button className="chip" onClick={() => focusRef.current('mercury')}>Mercury</button>
        <button className="chip" onClick={() => focusRef.current('venus')}>Venus</button>
        <button className="chip" onClick={() => focusRef.current('earth')}>Earth & Moon</button>
        <button className="chip" onClick={() => focusRef.current('mars')}>Mars</button>
        <button className="chip" onClick={() => focusRef.current('jupiter')}>Jupiter</button>
        <button className="chip" onClick={() => focusRef.current('saturn')}>Saturn</button>
        <button className="chip" onClick={() => focusRef.current('uranus')}>Uranus</button>
        <button className="chip" onClick={() => focusRef.current('neptune')}>Neptune</button>
      </div>
      <p className="muted">{status}</p>
      <p className="muted">Scale note: planet sizes and orbital distances are compressed independently for visibility. This is an interactive educational simulation, not a live ephemeris or mission-navigation tool.</p>
      {selectedBody && <article className="card stack"><strong>{selectedBody.name}</strong><span>{selectedBody.category} · {selectedBody.km}</span><p style={{ margin: 0 }}>{selectedBody.climate}</p><p style={{ margin: 0 }}>{selectedBody.note}</p></article>}
    </section>
  )
}
