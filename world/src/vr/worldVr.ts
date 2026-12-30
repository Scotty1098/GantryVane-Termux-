import { vrCompatibility } from '../../../shared/device-support.mjs'
import catalog from '../../../shared/knowledge-catalog.json'
import { chooseInitialTier, profileFor, saveTier, type QualityTier } from './quality'
import { createResidentStage } from './realisticResidents'

type Comfort = { snapTurn: boolean; vignette: boolean; immersive?: boolean }
type Peer = { id: string; name: string; x: number; y: number; z: number; yaw: number; mode: string }

const DISTRICTS = [
  { id: 'innovation', name: 'Innovation Quarter', x: 0, z: 0, color: 0x3dd6c6 },
  { id: 'math', name: 'Math Hall', x: -18, z: -16, color: 0xa9b7ff },
  { id: 'code', name: 'Code Campus', x: 18, z: -16, color: 0x8aa0b8 },
  { id: 'makerspace', name: 'Makerspace', x: 18, z: 8, color: 0xf0b429 },
  { id: 'earth', name: 'Earth District', x: 0, z: 36, color: 0x3d8fd1 },
  { id: 'space', name: 'Space District', x: 42, z: 0, color: 0x9ad7ff },
  { id: 'religions', name: 'World Religions', x: -42, z: 0, color: 0xe8d7b0 },
  { id: 'library', name: 'Library', x: -16, z: 10, color: 0xb7c4a1 },
  { id: 'observatory', name: 'Observatory', x: 16, z: 10, color: 0x7ee0ff },
]

const ERAS = [
  { id: 'cosmic', label: 'Big Bang', year: -13.8e9 },
  { id: 'prehistoric', label: 'Early humans', year: -100000 },
  { id: 'ancient', label: 'Ancient', year: -2500 },
  { id: 'classical', label: 'Classical', year: -400 },
  { id: 'medieval', label: 'Medieval', year: 1200 },
  { id: 'industrial', label: 'Industrial', year: 1850 },
  { id: 'present', label: 'Present', year: 2026 },
  { id: 'future', label: 'Future ideas', year: 2100 },
]

function token() {
  return localStorage.getItem('gv_session_token') || ''
}

async function api(path: string, body?: unknown) {
  const response = await fetch(path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      Authorization: 'Bearer ' + token(),
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error || 'Request failed')
  return data
}

function hashQuery() {
  const raw = window.location.hash.replace(/^#\/?/, '')
  return new URLSearchParams(raw.split('?')[1] || '')
}

export async function enterWorldVr(host: HTMLElement, comfort: Comfort) {
  const THREE = await import('three')
  const compat = vrCompatibility()
  const scene = new THREE.Scene()
  const hemi = new THREE.HemisphereLight(0xffffff, 0x334422, 0.55)
  scene.add(hemi)
  const sun = new THREE.DirectionalLight(0xfff1d6, 1.35)
  sun.position.set(12, 18, 8)
  sun.castShadow = true
  scene.add(sun)

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(90, 48),
    new THREE.MeshStandardMaterial({ color: 0x2f6b45, roughness: 0.92, metalness: 0.02 }),
  )
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)

  const labels: { mesh: InstanceType<typeof THREE.Mesh>; id: string }[] = []
  for (const district of DISTRICTS) {
    const hall = new THREE.Mesh(
      new THREE.BoxGeometry(8, 4, 8),
      new THREE.MeshStandardMaterial({ color: district.color, roughness: 0.7, metalness: 0.08 }),
    )
    hall.position.set(district.x, 2, district.z)
    hall.castShadow = true
    hall.receiveShadow = true
    scene.add(hall)
    labels.push({ mesh: hall, id: district.id })
  }

  const eraGroup = new THREE.Group()
  scene.add(eraGroup)

  const residentMeshes = new Map<string, InstanceType<typeof THREE.Group>>()

  const companion = new THREE.Group()
  const companionBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.7, 3, 6), new THREE.MeshStandardMaterial({ color: 0x7ee0ff }))
  companionBody.position.y = 0.8
  companion.add(companionBody)
  scene.add(companion)

  const peerMeshes = new Map<string, InstanceType<typeof THREE.Group>>()

  const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 240)
  const rig = new THREE.Group()
  rig.add(camera)
  camera.position.set(0, 1.7, 0)
  rig.position.set(0, 0, 28)
  camera.lookAt(0, 2, 0)
  scene.add(rig)

  let renderer: InstanceType<typeof THREE.WebGLRenderer>
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance' })
  } catch {
    host.replaceChildren()
    const fail = document.createElement('p')
    fail.textContent = 'This browser could not start a 3D view. ' + compat.message
    host.appendChild(fail)
    return { stop: () => host.replaceChildren(), mode: 'unsupported', message: fail.textContent }
  }
  let qualityTier: QualityTier = chooseInitialTier({ immersiveVr: Boolean(comfort.immersive), headset: Boolean(comfort.immersive) })
  let quality = profileFor(qualityTier)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality.pixelRatio))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = quality.shadows
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  sun.castShadow = quality.shadows
  sun.shadow.mapSize.set(quality.shadowMapSize, quality.shadowMapSize)
  renderer.xr.enabled = true
  const { EffectComposer } = await import('three/examples/jsm/postprocessing/EffectComposer.js')
  const { RenderPass } = await import('three/examples/jsm/postprocessing/RenderPass.js')
  const { UnrealBloomPass } = await import('three/examples/jsm/postprocessing/UnrealBloomPass.js')
  const { ShaderPass } = await import('three/examples/jsm/postprocessing/ShaderPass.js')
  const { OutputPass } = await import('three/examples/jsm/postprocessing/OutputPass.js')
  const composer = new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene, camera))
  const depthTarget = new THREE.WebGLRenderTarget(1, 1)
  depthTarget.depthTexture = new THREE.DepthTexture(1, 1)
  const ssaoPass = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      tDepth: { value: depthTarget.depthTexture },
      cameraNear: { value: camera.near },
      cameraFar: { value: camera.far },
      amount: { value: 0.55 },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform sampler2D tDepth;
      uniform float cameraNear;
      uniform float cameraFar;
      uniform float amount;
      varying vec2 vUv;
      float readDepth(vec2 uv) {
        float fragCoordZ = texture2D(tDepth, uv).x;
        float viewZ = (cameraNear * cameraFar) / ((cameraFar - cameraNear) * fragCoordZ - cameraFar);
        return -viewZ;
      }
      void main() {
        vec4 color = texture2D(tDiffuse, vUv);
        float depth = readDepth(vUv);
        float occlusion = 0.0;
        occlusion += step(readDepth(vUv + vec2(0.004, 0.0)), depth - 0.08);
        occlusion += step(readDepth(vUv - vec2(0.004, 0.0)), depth - 0.08);
        occlusion += step(readDepth(vUv + vec2(0.0, 0.004)), depth - 0.08);
        occlusion += step(readDepth(vUv - vec2(0.0, 0.004)), depth - 0.08);
        float ao = 1.0 - amount * (occlusion / 4.0);
        gl_FragColor = vec4(color.rgb * ao, color.a);
      }
    `,
  })
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.18, 0.4, 0.85)
  composer.addPass(ssaoPass)
  composer.addPass(bloomPass)
  composer.addPass(new OutputPass())
  host.replaceChildren()
  const canvas = renderer.domElement
  canvas.style.width = '100%'
  canvas.style.height = '100%'
  canvas.style.touchAction = 'none'
  host.appendChild(canvas)

  const hud = document.createElement('div')
  hud.className = 'world-hud'
  hud.innerHTML = `
    <strong>AI World · Innovation Quarter</strong>
    <p class="world-note">Buildable technology, with knowledge districts for Earth, space, math, code, and respectful study. Residents are simulated AI, not conscious beings.</p>
    <p id="worldStatus">${compat.message}</p>
    <div class="world-row">
      <label>Quality
        <select id="worldQuality">
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </label>
      <button type="button" id="worldCloseup">Close-up</button>
      <button type="button" id="worldThird">Third person</button>
      <button type="button" id="worldShareEra">Share era with room</button>
      <a id="worldHeadset" href="https://gantryvane-termux.onrender.com/world/#/world?section=home3d" target="_blank" rel="noreferrer">Open in headset browser</a>
      <button type="button" id="exitWorldVr">Exit</button>
    </div>
    <label>Time machine <input id="worldYear" type="range" min="0" max="7" value="6" /></label>
    <div class="world-row" id="worldEras"></div>
    <p id="worldEraLabel">Present</p>
    <div class="world-row">
      <input id="worldTalk" maxlength="240" placeholder="Ask Aria, or say take me to the astronomer" />
      <button type="button" id="worldSend">Send</button>
    </div>
    <div id="worldLog" class="world-log"></div>
    <div id="worldFeed" class="world-log"></div>
    <p class="world-note">Coming soon: live printer connections from the phone. You can still export a blueprint and STL after reviewing the model. Nothing prints until you choose to start.</p>
  `
  host.appendChild(hud)
  const qualitySelect = hud.querySelector('#worldQuality') as HTMLSelectElement
  qualitySelect.value = qualityTier
  const closeup = document.createElement('div')
  closeup.className = 'resident-closeup'
  closeup.hidden = true
  host.appendChild(closeup)

  const stick = document.createElement('div')
  stick.className = 'world-stick'
  stick.innerHTML = '<div id="worldKnob"></div>'
  host.appendChild(stick)

  const vignette = document.createElement('div')
  vignette.className = 'vr-vignette'
  vignette.hidden = !comfort.vignette
  host.appendChild(vignette)

  const eraButtons = hud.querySelector('#worldEras') as HTMLElement
  for (const era of ERAS) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = era.label
    button.addEventListener('click', () => setEra(era.id, era.year, era.label))
    eraButtons.appendChild(button)
  }

  let era = 'present'
  let year = 2026
  let shareEra = true
  let thirdPerson = false
  let yaw = 0
  let pitch = -0.08
  const keys = new Set<string>()
  const joy = { x: 0, y: 0 }
  let socket: WebSocket | null = null
  let selfId = ''

  const log = (text: string) => {
    const line = document.createElement('p')
    line.textContent = text
    hud.querySelector('#worldLog')?.prepend(line)
  }

  function skyFor(nextEra: string) {
    const colors: Record<string, number> = {
      cosmic: 0x050814,
      prehistoric: 0x87a0b8,
      ancient: 0xc9b48a,
      classical: 0x9ec4e6,
      medieval: 0x8aa0b4,
      industrial: 0x9aa3ad,
      present: 0x87b7d8,
      future: 0x6f8cff,
    }
    scene.background = new THREE.Color(colors[nextEra] || 0x87b7d8)
    ground.material.color.set(nextEra === 'cosmic' ? 0x101820 : nextEra === 'future' ? 0x245c62 : 0x2f6b45)
  }

  function rebuildEraProps() {
    eraGroup.clear()
    const color = era === 'classical' ? 0xd9d3c5 : era === 'medieval' ? 0x8d6b4a : era === 'industrial' ? 0x6d6258 : 0x7f93a8
    for (let i = 0; i < 6; i += 1) {
      const marker = new THREE.Mesh(new THREE.BoxGeometry(1.2, era === 'cosmic' ? 0.4 : 2.2, 1.2), new THREE.MeshStandardMaterial({ color }))
      marker.position.set(-10 + i * 4, 1.1, 22)
      eraGroup.add(marker)
    }
  }

  let residentStage: Awaited<ReturnType<typeof createResidentStage>> | null = null

  function placeResidents(hour: number) {
    catalog.residents.forEach((resident, index) => {
      const work = DISTRICTS.find(item => item.id === (resident.work === 'sciences' || resident.work === 'humanities' ? 'innovation' : resident.work)) || DISTRICTS[0]
      const angle = index * 0.55
      const x = work.x + Math.cos(angle) * 7
      const z = work.z + 8 + Math.sin(angle) * 3
      const visible = era !== 'cosmic'
      residentStage?.place(resident.id, x, z, visible)
      const mesh = residentStage?.get(resident.id) || residentMeshes.get(resident.id)
      if (mesh) {
        mesh.position.set(x, 0, z)
        mesh.visible = visible
        residentMeshes.set(resident.id, mesh)
      }
    })
  }

  function setEra(nextEra: string, nextYear: number, label: string) {
    era = nextEra
    year = nextYear
    skyFor(era)
    rebuildEraProps()
    const labelNode = hud.querySelector('#worldEraLabel')
    if (labelNode) labelNode.textContent = `${label} · year ${nextYear} · educational time travel`
    socket?.send(JSON.stringify({ type: 'era', era, share: shareEra }))
  }

  skyFor(era)
  rebuildEraProps()

  try {
    const { RGBELoader } = await import('three/examples/jsm/loaders/RGBELoader.js')
    const hdr = await new RGBELoader().loadAsync('/world/assets/hdri/kloppenheim_01_1k.hdr')
    hdr.mapping = THREE.EquirectangularReflectionMapping
    scene.environment = hdr
    scene.background = hdr
  } catch {
    skyFor(era)
  }

  try {
    residentStage = await createResidentStage({ THREE, scene, renderer, host, profile: quality })
    const loadList = catalog.residents.slice(0, quality.maxResidents)
    for (const resident of loadList) {
      try {
        await residentStage.ensure(resident.id, quality)
      } catch (error) {
        console.warn('Resident asset failed to load', resident.id, error)
      }
    }
  } catch (error) {
    console.warn('Realistic residents failed to start', error)
    log('Resident models could not load. The world view stays available.')
  }
  placeResidents(12)

  async function applyQuality(next: QualityTier) {
    if (next === 'high') {
      try {
        const headers: Record<string, string> = {}
        const session = localStorage.getItem('gv_session_token')
        if (session) headers.Authorization = 'Bearer ' + session
        const response = await fetch('/api/world/entitlement', { headers })
        const data = await response.json().catch(() => ({}))
        if (response.ok && data.entitlement?.paywallEnabled && !data.entitlement?.worldPass && !data.entitlement?.vr) {
          const openPaywall = (window as Window & { openPaywall?: (plan: string) => void }).openPaywall
          if (typeof openPaywall === 'function') openPaywall('world_pass')
          qualitySelect.value = qualityTier
          log('High quality and VR follow the AI World Pass when the paywall is on.')
          return
        }
      } catch {
        // Paywall off or entitlement unavailable: keep the chosen tier.
      }
    }
    qualityTier = next
    quality = profileFor(next)
    saveTier(next)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality.pixelRatio))
    renderer.shadowMap.enabled = quality.shadows
    sun.castShadow = quality.shadows
    sun.shadow.mapSize.set(quality.shadowMapSize, quality.shadowMapSize)
    for (const resident of catalog.residents.slice(0, quality.maxResidents)) {
      await residentStage?.ensure(resident.id, quality)
    }
    placeResidents(12)
    log('Quality set to ' + next + '.')
  }
  qualitySelect.addEventListener('change', () => { void applyQuality(qualitySelect.value as QualityTier) })
  hud.querySelector('#worldCloseup')?.addEventListener('click', () => {
    const near = catalog.residents.find((resident) => {
      const mesh = residentMeshes.get(resident.id)
      return mesh && mesh.position.distanceTo(rig.position) < 8
    }) || catalog.residents[1]
    closeup.hidden = false
    closeup.innerHTML = `<strong><span class="resident-ai-badge" style="position:static;display:inline-block;transform:none;margin-right:6px">AI</span>${near.name}</strong><p>${near.role}. Simulated AI resident, not a real human.</p>`
    const mesh = residentMeshes.get(near.id)
    if (mesh) rig.position.set(mesh.position.x, 0, mesh.position.z + 2.4)
  })

  const shot = hashQuery().get('shot') || hashQuery().get('district') || ''
  const spawn = DISTRICTS.find(item => item.id === shot)
  if (spawn) {
    rig.position.set(spawn.x, 0, spawn.z + 28)
    camera.lookAt(spawn.x, 2, spawn.z)
    const title = hud.querySelector('strong')
    if (title) title.textContent = 'AI World · ' + spawn.name
  }
  const intent = sessionStorage.getItem('gv_world_intent')
  if (intent) {
    sessionStorage.removeItem('gv_world_intent')
    log('Aria: ' + intent)
    if (/rome|classical/i.test(intent)) setEra('classical', -100, 'Classical')
    if (/astronomer/i.test(intent)) rig.position.set(16, 0, 22)
  }

  let stereo = !comfort.immersive && compat.mode !== 'webxr'
  let session: XRSession | null = null
  if (comfort.immersive && compat.mode === 'webxr' && navigator.xr) {
    try {
      if (await navigator.xr.isSessionSupported('immersive-vr')) {
        session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'hand-tracking'] })
        await renderer.xr.setSession(session)
        stereo = false
      }
    } catch {
      stereo = true
    }
  }

  const onKey = (event: KeyboardEvent) => {
    if (event.type === 'keydown') keys.add(event.key.toLowerCase())
    else keys.delete(event.key.toLowerCase())
  }
  window.addEventListener('keydown', onKey)
  window.addEventListener('keyup', onKey)

  let dragging = false
  canvas.addEventListener('pointerdown', () => { dragging = true })
  window.addEventListener('pointerup', () => { dragging = false })
  canvas.addEventListener('pointermove', event => {
    if (!dragging) return
    yaw -= event.movementX * 0.005
    pitch = Math.max(-1.1, Math.min(1.1, pitch - event.movementY * 0.004))
  })

  const knob = stick.querySelector('#worldKnob') as HTMLElement
  stick.addEventListener('pointerdown', event => {
    const move = (ev: PointerEvent) => {
      const rect = stick.getBoundingClientRect()
      joy.x = Math.max(-1, Math.min(1, (ev.clientX - rect.left - rect.width / 2) / 36))
      joy.y = Math.max(-1, Math.min(1, (ev.clientY - rect.top - rect.height / 2) / 36))
      knob.style.transform = `translate(${joy.x * 18}px, ${joy.y * 18}px)`
    }
    const up = () => {
      joy.x = 0
      joy.y = 0
      knob.style.transform = ''
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    move(event)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  })

  const resize = () => {
    const width = host.clientWidth || window.innerWidth
    const height = host.clientHeight || window.innerHeight
    renderer.setSize(width, height, false)
    composer.setSize(width, height)
    camera.aspect = stereo ? width / 2 / height : width / height
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize)

  function ensurePeer(peer: Peer) {
    if (peerMeshes.has(peer.id)) return peerMeshes.get(peer.id)!
    const group = new THREE.Group()
    const body = new THREE.Mesh(
      peer.mode === 'vr' ? new THREE.SphereGeometry(0.22, 8, 8) : new THREE.CapsuleGeometry(0.3, 0.8, 3, 6),
      new THREE.MeshStandardMaterial({ color: 0xffd166 }),
    )
    body.position.y = 0.9
    group.add(body)
    scene.add(group)
    peerMeshes.set(peer.id, group)
    return group
  }

  if (token()) {
    const protocol = location.protocol === 'https:' ? 'wss' : 'ws'
    socket = new WebSocket(`${protocol}://${location.host}/world-presence?token=${encodeURIComponent(token())}`)
    socket.addEventListener('message', event => {
      const message = JSON.parse(String(event.data))
      if (message.type === 'welcome') {
        selfId = message.self.id
        for (const peer of message.peers || []) ensurePeer(peer)
        const status = hud.querySelector('#worldStatus')
        if (status) status.textContent = `Connected as ${message.self.name}. ${(message.peers || []).length} other people here.`
      }
      if (message.type === 'join') ensurePeer(message.peer)
      if (message.type === 'pose') {
        const mesh = ensurePeer(message.peer)
        mesh.position.set(message.peer.x, message.peer.y, message.peer.z)
        mesh.rotation.y = message.peer.yaw
      }
      if (message.type === 'leave') {
        const mesh = peerMeshes.get(message.id)
        if (mesh) scene.remove(mesh)
        peerMeshes.delete(message.id)
      }
      if (message.type === 'chat') log(`${message.name}: ${message.text}`)
      if (message.type === 'era' && shareEra) setEra(message.era, year, message.era)
      if (message.type === 'error') log(message.error)
    })
  } else {
    log('Sign in to see other visitors. You can still walk the world.')
  }

  async function refreshFeed() {
    try {
      const data = await api('/api/world/learned')
      const feed = hud.querySelector('#worldFeed')
      if (feed) feed.textContent = (data.feed || []).slice(0, 4).map((item: { title: string }) => 'Learned: ' + item.title).join(' · ') || 'Library board: no new research yet.'
    } catch {
      const feed = hud.querySelector('#worldFeed')
      if (feed) feed.textContent = 'Library board is available after sign-in.'
    }
  }
  void refreshFeed()

  async function sendTalk() {
    const input = hud.querySelector('#worldTalk') as HTMLInputElement
    const text = input.value.trim()
    if (!text) {
      log('Type a message, then press Send.')
      return
    }
    input.value = ''
    const take = text.match(/take me to (?:the )?(.+)/i)
    if (take) {
      const resident = catalog.residents.find(item => item.role.toLowerCase().includes(take[1].toLowerCase()) || item.name.toLowerCase().includes(take[1].toLowerCase()))
      const district = DISTRICTS.find(item => item.name.toLowerCase().includes(take[1].toLowerCase()) || item.id === take[1].toLowerCase())
      if (resident) {
        const mesh = residentMeshes.get(resident.id)
        if (mesh) rig.position.set(mesh.position.x, 0, mesh.position.z + 3)
        log(`Aria: Taking you to ${resident.name}, ${resident.role}.`)
        return
      }
      if (district) {
        rig.position.set(district.x, 0, district.z + 10)
        log(`Aria: Taking you to ${district.name}.`)
        return
      }
    }
    const travel = text.match(/time travel to (.+)|take me to year (-?\d+)/i)
    if (travel) {
      const target = (travel[1] || travel[2] || '').toLowerCase()
      const found = ERAS.find(item => item.label.toLowerCase().includes(target) || String(item.year) === target || item.id === target)
      if (found) setEra(found.id, found.year, found.label)
      else if (/rome/i.test(target)) setEra('classical', -100, 'Classical')
      log('Aria: Era updated. This is educational time travel.')
      return
    }
    socket?.send(JSON.stringify({ type: 'chat', text }))
    const near = catalog.residents.find(resident => {
      const mesh = residentMeshes.get(resident.id)
      return mesh && mesh.position.distanceTo(rig.position) < 6
    })
    try {
      const result = await api(`/api/world/residents/${near?.id || 'librarian'}/talk`, { message: text, era })
      log(`${result.resident}: ${result.reply}`)
      residentStage?.speak(near?.id || 'librarian', String(result.reply || ''))
      if (result.added) log(`Timeline: ${result.added.title} · AI-generated, may contain errors`)
      void refreshFeed()
    } catch (error) {
      log(error instanceof Error ? error.message : 'Could not reach a resident.')
    }
  }
  hud.querySelector('#worldSend')?.addEventListener('click', () => { void sendTalk() })
  hud.querySelector('#worldTalk')?.addEventListener('keydown', event => {
    if ((event as KeyboardEvent).key === 'Enter') {
      event.preventDefault()
      void sendTalk()
    }
  })
  hud.querySelector('#worldThird')?.addEventListener('click', () => { thirdPerson = !thirdPerson })
  hud.querySelector('#worldShareEra')?.addEventListener('click', () => {
    shareEra = !shareEra
    const button = hud.querySelector('#worldShareEra')
    if (button) button.textContent = shareEra ? 'Share era with room' : 'Visit this era alone'
  })
  hud.querySelector('#worldYear')?.addEventListener('input', event => {
    const next = ERAS[Number((event.target as HTMLInputElement).value)] || ERAS[6]
    setEra(next.id, next.year, next.label)
  })

  const clock = new THREE.Clock()
  let poseClock = 0
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05)
    const hour = 8 + ((Date.now() / 1000) % 60) * 0.2
    placeResidents(hour)
    residentStage?.update(dt, camera, host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight)
    sun.position.set(Math.cos(hour) * 16, 8 + Math.sin(hour) * 10, 6)
    const forward = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - joy.y
    const strafe = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0) + joy.x
    if (comfort.snapTurn) {
      if (keys.has('q')) yaw += Math.PI / 6
      if (keys.has('e')) yaw -= Math.PI / 6
      keys.delete('q')
      keys.delete('e')
    } else {
      yaw -= ((keys.has('arrowright') ? 1 : 0) - (keys.has('arrowleft') ? 1 : 0)) * dt * 1.6
    }
    rig.rotation.y = yaw
    camera.rotation.x = pitch
    camera.position.set(0, thirdPerson ? 3.2 : 2.1, thirdPerson ? 5.5 : 0)
    const speed = (era === 'space' ? 6 : 3.2) * dt
    rig.position.x += Math.sin(yaw) * -forward * speed + Math.cos(yaw) * strafe * speed
    rig.position.z += Math.cos(yaw) * -forward * speed - Math.sin(yaw) * strafe * speed
    companion.position.set(rig.position.x - 1.1, 0, rig.position.z + 0.4)
    poseClock += dt
    if (socket && socket.readyState === 1 && poseClock > 0.12) {
      poseClock = 0
      socket.send(JSON.stringify({ type: 'pose', x: rig.position.x, y: 0, z: rig.position.z, yaw, mode: stereo ? 'phone' : 'desktop' }))
    }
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
    } else if (quality.bloom || quality.ssao) {
      ssaoPass.enabled = quality.ssao
      bloomPass.enabled = quality.bloom
      if (quality.ssao) {
        depthTarget.setSize(width, height)
        renderer.setRenderTarget(depthTarget)
        renderer.render(scene, camera)
        renderer.setRenderTarget(null)
      }
      composer.setSize(width, height)
      composer.render()
    } else {
      renderer.render(scene, camera)
    }
  })

  const stop = () => {
    renderer.setAnimationLoop(null)
    session?.end().catch(() => undefined)
    socket?.close()
    window.removeEventListener('keydown', onKey)
    window.removeEventListener('keyup', onKey)
    window.removeEventListener('resize', resize)
    renderer.dispose()
    host.replaceChildren()
  }
  hud.querySelector('#exitWorldVr')?.addEventListener('click', stop)
  return { stop, mode: stereo ? 'stereo' : 'webxr', message: compat.message, selfId }
}
