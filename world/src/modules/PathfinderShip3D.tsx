import { useEffect, useRef } from 'react'
import * as THREE from 'three'

/** Interactive illustrative 3D model of GANTRY's fictional GV-01 Pathfinder. */
export function PathfinderShip3D() {
  const hostRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    let renderer: THREE.WebGLRenderer
    let alive = true
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x030a16)
    scene.fog = new THREE.FogExp2(0x030a16, 0.0017)
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 1800)
    camera.position.set(12, 18, 42)
    const ambient = new THREE.HemisphereLight(0x9bcfff, 0x101b2b, 1.7)
    scene.add(ambient)
    const key = new THREE.DirectionalLight(0xd9efff, 2.4)
    key.position.set(-18, 24, 20)
    scene.add(key)
    const blue = new THREE.PointLight(0x168fff, 125, 70)
    blue.position.set(0, 2, -12)
    scene.add(blue)

    const stars: number[] = []
    for (let i = 0; i < 1700; i += 1) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(100 + Math.random() * 700)
      stars.push(v.x, v.y, v.z)
    }
    const starGeo = new THREE.BufferGeometry()
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3))
    scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xc9e6ff, size: 0.85 })))

    const ship = new THREE.Group()
    scene.add(ship)
    const hullMat = new THREE.MeshStandardMaterial({ color: 0xaebdca, metalness: 0.78, roughness: 0.28 })
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x172b40, metalness: 0.62, roughness: 0.34 })
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x1686c7, metalness: 0.35, roughness: 0.12, transparent: true, opacity: 0.88, emissive: 0x062a4c })
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x48caff })
    const core = new THREE.Mesh(new THREE.CapsuleGeometry(2.2, 17, 8, 16), hullMat)
    core.rotation.z = Math.PI / 2
    ship.add(core)
    const nose = new THREE.Mesh(new THREE.ConeGeometry(2.2, 7, 24), hullMat)
    nose.rotation.z = -Math.PI / 2
    nose.position.x = 11.5
    ship.add(nose)
    const rear = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 3.1, 2.4, 28), darkMat)
    rear.rotation.z = Math.PI / 2
    rear.position.x = -10
    ship.add(rear)
    const cockpit = new THREE.Mesh(new THREE.SphereGeometry(2.35, 28, 18), glassMat)
    cockpit.scale.set(1.55, 0.72, 1.05)
    cockpit.position.set(3.2, 1.75, 0)
    ship.add(cockpit)
    const bridgeBand = new THREE.Mesh(new THREE.BoxGeometry(8, 0.24, 4.8), glowMat)
    bridgeBand.position.set(1.5, 2.25, 0)
    ship.add(bridgeBand)
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(13, 0.38, 8.2), darkMat)
      wing.position.set(-1.5, -0.45, side * 6.1)
      wing.rotation.y = side * -0.12
      ship.add(wing)
      const wingLight = new THREE.Mesh(new THREE.BoxGeometry(9, 0.08, 0.12), glowMat)
      wingLight.position.set(-1.4, -0.18, side * 6.1)
      ship.add(wingLight)
      const engine = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.8, 4.2, 20), darkMat)
      engine.rotation.z = Math.PI / 2
      engine.position.set(-11.2, -0.15, side * 2.3)
      ship.add(engine)
      const exhaust = new THREE.Mesh(new THREE.CircleGeometry(1.15, 24), new THREE.MeshBasicMaterial({ color: 0x43caff, transparent: true, opacity: 0.9, side: THREE.DoubleSide }))
      exhaust.position.set(-13.35, -0.15, side * 2.3)
      exhaust.rotation.y = Math.PI / 2
      ship.add(exhaust)
    }
    const dorsal = new THREE.Mesh(new THREE.BoxGeometry(9, 1.1, 2.2), hullMat)
    dorsal.position.set(-2, 2.0, 0)
    ship.add(dorsal)
    const spine = new THREE.Mesh(new THREE.BoxGeometry(18, 0.18, 0.22), glowMat)
    spine.position.set(-1, 2.7, 0)
    ship.add(spine)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(7.8, 0.16, 10, 96), new THREE.MeshStandardMaterial({ color: 0x5d91b7, metalness: 0.8, roughness: 0.3, emissive: 0x062c50 }))
    ring.position.set(-1, 0, 0)
    ring.rotation.x = Math.PI / 2
    ship.add(ring)
    ship.scale.setScalar(1.12)

    // A distant blue planet and its moon establish scale without implying a real location.
    const planet = new THREE.Mesh(new THREE.SphereGeometry(15, 48, 32), new THREE.MeshStandardMaterial({ color: 0x174d80, roughness: 0.9 }))
    planet.position.set(48, -25, -95)
    scene.add(planet)
    const atmosphere = new THREE.Mesh(new THREE.SphereGeometry(15.7, 48, 32), new THREE.MeshBasicMaterial({ color: 0x258bd4, transparent: true, opacity: 0.12, side: THREE.BackSide }))
    atmosphere.position.copy(planet.position)
    scene.add(atmosphere)
    const moon = new THREE.Mesh(new THREE.SphereGeometry(3.2, 24, 18), new THREE.MeshStandardMaterial({ color: 0x8997a5, roughness: 1 }))
    moon.position.set(25, 4, -80)
    scene.add(moon)

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
    } catch {
      host.textContent = '3D ship preview is unavailable on this device. Enable browser hardware acceleration to view the Pathfinder.'
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.touchAction = 'pan-y'
    host.appendChild(renderer.domElement)

    let yaw = 0.22
    let pitch = 0.16
    let distance = 46
    let dragging = false
    let lastX = 0
    let lastY = 0
    const placeCamera = () => {
      camera.position.set(Math.sin(yaw) * Math.cos(pitch) * distance, Math.sin(pitch) * distance, Math.cos(yaw) * Math.cos(pitch) * distance)
      camera.lookAt(0, 0, 0)
    }
    placeCamera()
    const down = (event: PointerEvent) => { dragging = true; lastX = event.clientX; lastY = event.clientY; renderer.domElement.setPointerCapture(event.pointerId) }
    const move = (event: PointerEvent) => {
      if (!dragging) return
      yaw -= (event.clientX - lastX) * 0.006
      pitch = Math.max(-1.0, Math.min(1.0, pitch + (event.clientY - lastY) * 0.004))
      lastX = event.clientX
      lastY = event.clientY
      placeCamera()
    }
    const up = () => { dragging = false }
    const wheel = (event: WheelEvent) => { distance = Math.max(24, Math.min(95, distance + event.deltaY * 0.035)); placeCamera() }
    renderer.domElement.addEventListener('pointerdown', down)
    renderer.domElement.addEventListener('pointermove', move)
    renderer.domElement.addEventListener('pointerup', up)
    renderer.domElement.addEventListener('pointercancel', up)
    renderer.domElement.addEventListener('wheel', wheel, { passive: true })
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
    renderer.setAnimationLoop(() => {
      if (!alive) return
      const t = clock.getElapsedTime()
      if (!dragging) ship.rotation.y = Math.sin(t * 0.12) * 0.08
      ship.position.y = Math.sin(t * 0.5) * 0.35
      renderer.render(scene, camera)
    })
    return () => {
      alive = false
      observer.disconnect()
      renderer.setAnimationLoop(null)
      renderer.domElement.removeEventListener('pointerdown', down)
      renderer.domElement.removeEventListener('pointermove', move)
      renderer.domElement.removeEventListener('pointerup', up)
      renderer.domElement.removeEventListener('pointercancel', up)
      renderer.domElement.removeEventListener('wheel', wheel)
      renderer.dispose()
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
          object.geometry.dispose()
          const materials = Array.isArray(object.material) ? object.material : [object.material]
          materials.forEach((material) => material.dispose())
        }
      })
      if (renderer.domElement.parentElement === host) host.removeChild(renderer.domElement)
    }
  }, [])

  return <div ref={hostRef} aria-label="Interactive 3D model of GANTRY's GV-01 Pathfinder spacecraft" role="img" style={{ width: '100%', height: 'min(42vh, 330px)', minHeight: 220, borderRadius: 14, overflow: 'hidden', border: '1px solid #2d78a8', background: 'radial-gradient(ellipse at center,#12375a,#030a16 72%)', cursor: 'grab' }} />
}
