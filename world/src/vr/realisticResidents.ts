import { lookFor, visemeForChar, VISEMES, type ResidentLook } from './residentLooks'
import type { QualityProfile } from './quality'

type ThreeNS = typeof import('three')

type ResidentActor = {
  id: string
  look: ResidentLook
  group: InstanceType<ThreeNS['Group']>
  mixer: InstanceType<ThreeNS['AnimationMixer']> | null
  meshes: InstanceType<ThreeNS['SkinnedMesh']>[]
  badge: HTMLDivElement
  blinkAt: number
  speakingUntil: number
  speech: string
  speechIndex: number
  lod: 'low' | 'mid'
}

const ASSET_ROOT = '/world/assets'

function assetUrl(path: string) {
  return ASSET_ROOT + path
}

export async function createResidentStage(options: {
  THREE: ThreeNS
  scene: InstanceType<ThreeNS['Scene']>
  renderer: InstanceType<ThreeNS['WebGLRenderer']>
  host: HTMLElement
  profile: QualityProfile
}) {
  const { THREE, scene, renderer, host } = options
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js')
  const { DRACOLoader } = await import('three/examples/jsm/loaders/DRACOLoader.js')
  const { KTX2Loader } = await import('three/examples/jsm/loaders/KTX2Loader.js')
  const { MeshoptDecoder } = await import('three/examples/jsm/libs/meshopt_decoder.module.js')

  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(MeshoptDecoder)
  // Draco's decoder evaluates strings, which this app's CSP blocks.
  // Meshopt LODs load without eval. KTX2 is attached only when the files use it.
  try {
    const ktx2 = new KTX2Loader()
    ktx2.setTranscoderPath(assetUrl('/decoders/basis/'))
    ktx2.detectSupport(renderer)
    loader.setKTX2Loader(ktx2)
  } catch {
    // Meshopt/WebP assets still load without the KTX2 transcoder.
  }
  void DRACOLoader

  const clipCache = new Map<string, InstanceType<ThreeNS['AnimationClip']>[]>()
  async function clipsFor(skeleton: 'female' | 'male') {
    const cached = clipCache.get(skeleton)
    if (cached) return cached
    const gltf = await loader.loadAsync(assetUrl('/residents/anims/rocketbox-anims-' + skeleton + '.glb'))
    clipCache.set(skeleton, gltf.animations)
    return gltf.animations
  }

  const actors = new Map<string, ResidentActor>()
  const badgeLayer = document.createElement('div')
  badgeLayer.className = 'resident-badges'
  host.appendChild(badgeLayer)

  function findMorphMesh(root: InstanceType<ThreeNS['Object3D']>) {
    const meshes: InstanceType<ThreeNS['SkinnedMesh']>[] = []
    root.traverse((node) => {
      const mesh = node as InstanceType<ThreeNS['SkinnedMesh']>
      if (mesh.isSkinnedMesh || (mesh as unknown as { isMesh?: boolean }).isMesh) {
        mesh.castShadow = true
        mesh.receiveShadow = true
        if (mesh.morphTargetDictionary) meshes.push(mesh)
        const material = mesh.material as InstanceType<ThreeNS['MeshStandardMaterial']> | undefined
        if (material && 'roughness' in material) {
          material.roughness = Math.min(material.roughness ?? 0.6, 0.72)
          material.metalness = 0.02
        }
      }
    })
    return meshes
  }

  function setMorph(actor: ResidentActor, name: string, value: number) {
    for (const mesh of actor.meshes) {
      const index = mesh.morphTargetDictionary?.[name]
      if (index == null || !mesh.morphTargetInfluences) continue
      mesh.morphTargetInfluences[index] = value
    }
  }

  async function loadActor(residentId: string, lod: 'low' | 'mid') {
    const look = lookFor(residentId)
    const url = assetUrl('/residents/' + lod + '/' + look.avatar + '.' + lod + '.glb')
    const gltf = await loader.loadAsync(url)
    const group = new THREE.Group()
    const model = gltf.scene
    model.scale.setScalar(look.scale)
    model.traverse((node) => {
      const mesh = node as InstanceType<ThreeNS['Mesh']>
      const material = mesh.material as InstanceType<ThreeNS['MeshStandardMaterial']> | undefined
      if (material?.color && /head|body|skin/i.test(material.name || mesh.name || '')) {
        material.color.multiply(new THREE.Color(look.skinTint))
      }
    })
    group.add(model)
    const box = new THREE.Box3().setFromObject(model)
    model.position.y -= box.min.y
    scene.add(group)

    const badge = document.createElement('div')
    badge.className = 'resident-ai-badge'
    badge.textContent = 'AI'
    badge.title = look.label + ' is a simulated AI resident, not a real human.'
    badgeLayer.appendChild(badge)

    const clips = await clipsFor(look.skeleton)
    const mixer = new THREE.AnimationMixer(model)
    const idle = clips.find((clip) => /idle_breathe|idle$/i.test(clip.name)) || clips[0]
    if (idle) mixer.clipAction(idle).play()

    const actor: ResidentActor = {
      id: residentId,
      look,
      group,
      mixer,
      meshes: findMorphMesh(model),
      badge,
      blinkAt: performance.now() + 1200 + Math.random() * 2400,
      speakingUntil: 0,
      speech: '',
      speechIndex: 0,
      lod,
    }
    actors.set(residentId, actor)
    return actor
  }

  async function ensure(residentId: string, profile: QualityProfile) {
    const existing = actors.get(residentId)
    if (existing && existing.lod === profile.lod) return existing
    if (existing) {
      scene.remove(existing.group)
      existing.badge.remove()
      actors.delete(residentId)
    }
    return loadActor(residentId, profile.lod)
  }

  function speak(residentId: string, text: string) {
    const actor = actors.get(residentId)
    if (!actor) return
    actor.speech = text
    actor.speechIndex = 0
    actor.speakingUntil = performance.now() + Math.min(8000, 400 + text.length * 45)
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.rate = 1
      window.speechSynthesis.cancel()
      window.speechSynthesis.speak(utterance)
    }
  }

  function update(dt: number, camera: InstanceType<ThreeNS['Camera']>, width: number, height: number) {
    const now = performance.now()
    const cameraWorld = new THREE.Vector3()
    camera.getWorldPosition(cameraWorld)
    for (const actor of actors.values()) {
      actor.mixer?.update(dt)
      actor.group.lookAt(cameraWorld.x, actor.group.position.y, cameraWorld.z)
      if (now >= actor.blinkAt) {
        setMorph(actor, 'AK_09_EyeBlinkLeft', 1)
        setMorph(actor, 'AK_10_EyeBlinkRight', 1)
        actor.blinkAt = now + 1800 + Math.random() * 2800
      } else if (now + 120 > actor.blinkAt) {
        setMorph(actor, 'AK_09_EyeBlinkLeft', 0)
        setMorph(actor, 'AK_10_EyeBlinkRight', 0)
      }
      for (const name of VISEMES) setMorph(actor, name, 0)
      if (now < actor.speakingUntil && actor.speech) {
        const char = actor.speech[Math.floor(actor.speechIndex) % actor.speech.length] || ' '
        actor.speechIndex += dt * 12
        setMorph(actor, visemeForChar(char), 0.85)
        setMorph(actor, 'AK_25_JawOpen', 0.35)
      } else {
        setMorph(actor, 'AK_25_JawOpen', 0)
      }

      const projected = actor.group.position.clone()
      projected.y += 1.85 * actor.look.scale
      projected.project(camera)
      const visible = projected.z < 1
      actor.badge.hidden = !visible
      actor.badge.style.transform = `translate(${(projected.x * 0.5 + 0.5) * width}px, ${(-projected.y * 0.5 + 0.5) * height}px)`
    }
  }

  function place(residentId: string, x: number, z: number, visible: boolean) {
    const actor = actors.get(residentId)
    if (!actor) return
    actor.group.position.set(x, 0, z)
    actor.group.visible = visible
    actor.badge.hidden = !visible
  }

  function get(residentId: string) {
    return actors.get(residentId)?.group
  }

  return { ensure, speak, update, place, get, actors }
}
