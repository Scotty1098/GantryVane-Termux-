import { tileColor, tileHeight, vrCompatibility } from '../../../shared/device-support.mjs'
import { loadWorldSave } from '../lib/worldModel'

type Comfort = { snapTurn: boolean; vignette: boolean }

function activeWorld() {
  return loadWorldSave()
}

function gamepadAxes() {
  const pads = navigator.getGamepads ? [...navigator.getGamepads()] : []
  const pad = pads.find(Boolean)
  if (!pad) return { x: 0, y: 0, turn: 0, teleport: false }
  return {
    x: Math.abs(pad.axes[0] || 0) > 0.2 ? pad.axes[0] : 0,
    y: Math.abs(pad.axes[1] || 0) > 0.2 ? pad.axes[1] : 0,
    turn: Math.abs(pad.axes[2] || 0) > 0.35 ? pad.axes[2] : 0,
    teleport: Boolean(pad.buttons[0] && pad.buttons[0].pressed),
  }
}

export async function enterWorldVr(host: HTMLElement, comfort: Comfort) {
  const THREE = await import('three')
  const compat = vrCompatibility()
  const world = activeWorld()
  const tiles = world?.tiles || []
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x87b7d8)
  scene.add(new THREE.HemisphereLight(0xffffff, 0x334422, 1.1))
  const sun = new THREE.DirectionalLight(0xffffff, 0.8)
  sun.position.set(8, 14, 6)
  scene.add(sun)

  const rows = tiles.length || 12
  const cols = tiles[0]?.length || 16
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const tile = tiles[row]?.[col] || 'empty'
      const height = tileHeight(tile)
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, height, 0.92),
        new THREE.MeshStandardMaterial({ color: tileColor(tile) }),
      )
      mesh.position.set(col - cols / 2, height / 2, row - rows / 2)
      scene.add(mesh)
    }
  }

  const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 200)
  const rig = new THREE.Group()
  rig.add(camera)
  rig.position.set(0, 1.6, rows / 2 + 2)
  scene.add(rig)

  let renderer: InstanceType<typeof THREE.WebGLRenderer>
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
  } catch {
    host.replaceChildren()
    const fail = document.createElement('p')
    fail.textContent = 'This browser could not start a 3D view. AI World VR needs WebGL. ' + compat.message
    host.appendChild(fail)
    return { stop: () => host.replaceChildren(), mode: 'unsupported', message: fail.textContent }
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.xr.enabled = true
  host.replaceChildren()
  const canvas = renderer.domElement
  canvas.style.width = '100%'
  canvas.style.height = '100%'
  host.appendChild(canvas)

  const hud = document.createElement('div')
  hud.className = 'vr-hud'
  hud.innerHTML = `<strong>AI World VR</strong><p>${compat.message}</p><p>Fictional Brightvane simulation. For real emergencies, call 911.</p><button type="button" class="ghost" id="exitWorldVr">Exit VR</button>`
  host.appendChild(hud)

  const vignette = document.createElement('div')
  vignette.className = 'vr-vignette'
  vignette.hidden = !comfort.vignette
  host.appendChild(vignette)

  let stereo = compat.mode !== 'webxr'
  let session: XRSession | null = null
  if (compat.mode === 'webxr' && navigator.xr) {
    try {
      const supported = await navigator.xr.isSessionSupported('immersive-vr')
      if (supported) {
        session = await navigator.xr.requestSession('immersive-vr', {
          optionalFeatures: ['local-floor', 'hand-tracking', 'bounded-floor'],
        })
        await renderer.xr.setSession(session)
        stereo = false
      } else {
        stereo = true
      }
    } catch {
      stereo = true
    }
  }

  const keys = new Set<string>()
  const onKey = (event: KeyboardEvent) => {
    if (event.type === 'keydown') keys.add(event.key.toLowerCase())
    else keys.delete(event.key.toLowerCase())
  }
  window.addEventListener('keydown', onKey)
  window.addEventListener('keyup', onKey)

  let yaw = 0
  const clock = new THREE.Clock()
  const resize = () => {
    const width = host.clientWidth || window.innerWidth
    const height = host.clientHeight || window.innerHeight
    renderer.setSize(width, height, false)
    camera.aspect = stereo ? width / 2 / height : width / height
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize)

  const move = (dt: number) => {
    const pad = gamepadAxes()
    const forward = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - pad.y
    const strafe = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0) + pad.x
    if (comfort.snapTurn) {
      if (keys.has('q') || pad.turn < 0) yaw += Math.PI / 6
      if (keys.has('e') || pad.turn > 0) yaw -= Math.PI / 6
      keys.delete('q')
      keys.delete('e')
    } else {
      yaw -= ((keys.has('arrowright') ? 1 : 0) - (keys.has('arrowleft') ? 1 : 0) + pad.turn) * dt * 1.6
    }
    rig.rotation.y = yaw
    const speed = 2.4 * dt
    rig.position.x += Math.sin(yaw) * -forward * speed + Math.cos(yaw) * strafe * speed
    rig.position.z += Math.cos(yaw) * -forward * speed - Math.sin(yaw) * strafe * speed
    if (pad.teleport) {
      rig.position.x += Math.sin(yaw) * -1.5
      rig.position.z += Math.cos(yaw) * -1.5
    }
  }

  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05)
    move(dt)
    const width = host.clientWidth || window.innerWidth
    const height = host.clientHeight || window.innerHeight
    if (stereo && !renderer.xr.isPresenting) {
      renderer.setScissorTest(true)
      camera.aspect = (width / 2) / height
      camera.updateProjectionMatrix()
      renderer.setViewport(0, 0, width / 2, height)
      renderer.setScissor(0, 0, width / 2, height)
      camera.position.x = -0.03
      renderer.render(scene, camera)
      renderer.setViewport(width / 2, 0, width / 2, height)
      renderer.setScissor(width / 2, 0, width / 2, height)
      camera.position.x = 0.03
      renderer.render(scene, camera)
      camera.position.x = 0
      renderer.setScissorTest(false)
    } else {
      renderer.render(scene, camera)
    }
  })

  const stop = () => {
    renderer.setAnimationLoop(null)
    session?.end().catch(() => undefined)
    window.removeEventListener('keydown', onKey)
    window.removeEventListener('keyup', onKey)
    window.removeEventListener('resize', resize)
    renderer.dispose()
    host.replaceChildren()
  }
  hud.querySelector('#exitWorldVr')?.addEventListener('click', stop)
  return { stop, mode: stereo ? 'stereo' : 'webxr', message: compat.message }
}
