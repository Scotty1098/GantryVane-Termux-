import { useEffect, useRef } from 'react'
import * as THREE from 'three'

export type SelectedWorldObject = { row: number; col: number; kind: string; label: string }

type Props = {
  tiles: string[][]
  xrSession?: unknown | null
  onObjectSelected?: (object: SelectedWorldObject | null) => void
}

const COLORS: Record<string, number> = {
  empty: 0x6e9b58, trees: 0x397b45, park: 0x4e9653, garden: 0x72a85c,
  orchard: 0x73934d, greenhouse: 0x7fb58a, water: 0x328eae, creek: 0x328eae,
  road: 0x424b55, lane: 0x58636b, street: 0x4b555e, avenue: 0x3f4851,
  highway: 0x343d46, runway: 0x59636d, ramp: 0x59636d,
}

function seeded(row: number, col: number, salt = 0) {
  const value = Math.sin(row * 127.1 + col * 311.7 + salt * 74.7) * 43758.5453
  return value - Math.floor(value)
}

export function VillageScene3D({ tiles, xrSession = null, onObjectSelected }: Props) {
  const onObjectSelectedRef = useRef(onObjectSelected)
  useEffect(() => {
    onObjectSelectedRef.current = onObjectSelected
  }, [onObjectSelected])
  const hostRef = useRef<HTMLDivElement | null>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const xrSessionRef = useRef(xrSession)

  useEffect(() => {
    xrSessionRef.current = xrSession
    const activeRenderer = rendererRef.current
    if (activeRenderer && xrSession) {
      activeRenderer.xr.enabled = true
      void activeRenderer.xr.setSession(xrSession as Parameters<typeof activeRenderer.xr.setSession>[0]).catch(() => {
        // Keep the desktop scene usable if the headset session cannot bind.
      })
    }
  }, [xrSession])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    let alive = true
    let renderer: THREE.WebGLRenderer
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x9fc5d8)
    scene.fog = new THREE.Fog(0x9fc5d8, 65, 190)

    const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 320)
    const target = new THREE.Vector3(0, 0, 0)
    const xrRaycaster = new THREE.Raycaster()
    let selectedMaterial: THREE.MeshStandardMaterial | null = null
    const selectedOriginalEmissive = new THREE.Color()
    let selectedOriginalEmissiveIntensity = 0
    let yaw = -0.62
    let pitch = 0.82
    let distance = 60
    let walkMode = false
    const pressedKeys = new Set<string>()
    const placeCamera = () => {
      if (walkMode) {
        camera.position.copy(target)
        const direction = new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch))
        camera.lookAt(target.clone().add(direction))
        return
      }
      camera.position.set(
        target.x + Math.sin(yaw) * Math.cos(pitch) * distance,
        target.y + Math.sin(pitch) * distance,
        target.z + Math.cos(yaw) * Math.cos(pitch) * distance,
      )
      camera.lookAt(target)
    }
    const isTypingTarget = (element: EventTarget | null) => element instanceof HTMLElement &&
      (element.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(element.tagName))
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) return
      if (event.key.toLowerCase() === 'v' && !event.repeat) {
        walkMode = !walkMode
        if (walkMode) { target.set(0, 1.65, 0); yaw = -0.62; pitch = 0 }
        else { target.set(0, 0, 0); pitch = 0.82; distance = 60 }
        placeCamera()
        return
      }
      const key = event.key.toLowerCase()
      if (['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(key)) {
        pressedKeys.add(key)
        if (walkMode) event.preventDefault()
      }
    }
    const onKeyUp = (event: KeyboardEvent) => { pressedKeys.delete(event.key.toLowerCase()) }
    const onBlur = () => { pressedKeys.clear() }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)

    const hemi = new THREE.HemisphereLight(0xe6f5ff, 0x536b45, 2.1)
    scene.add(hemi)
    const sun = new THREE.DirectionalLight(0xfff0d5, 3.1)
    sun.position.set(-24, 38, 18)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.camera.left = -45
    sun.shadow.camera.right = 45
    sun.shadow.camera.top = 45
    sun.shadow.camera.bottom = -45
    scene.add(sun)

    const rows = Math.max(tiles.length, 8)
    const cols = Math.max(...tiles.map((row) => row.length), 8)
    const cell = 4.2
    const width = cols * cell
    const depth = rows * cell
    const terrainGeo = new THREE.PlaneGeometry(width * 2.8 + 40, depth * 2.8 + 40, Math.max(32, cols * 3), Math.max(32, rows * 3))
    terrainGeo.rotateX(-Math.PI / 2)
    const pos = terrainGeo.attributes.position
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      pos.setY(i, Math.sin(x * 0.13) * 0.16 + Math.cos(z * 0.11) * 0.13 + seeded(Math.round(x), Math.round(z)) * 0.07)
    }
    terrainGeo.computeVertexNormals()
    const terrain = new THREE.Mesh(terrainGeo, new THREE.MeshStandardMaterial({ color: 0x71985d, roughness: 1 }))
    terrain.receiveShadow = true
    scene.add(terrain)

    const town = new THREE.Group()
    scene.add(town)
    const selectHits = (hits: THREE.Intersection[]) => {
      const hit = hits.find((entry) => {
        let current: THREE.Object3D | null = entry.object
        while (current && current !== town) {
          if (current.userData.worldObject) return true
          current = current.parent
        }
        return false
      })
      if (selectedMaterial) {
        selectedMaterial.emissive.copy(selectedOriginalEmissive)
        selectedMaterial.emissiveIntensity = selectedOriginalEmissiveIntensity
        selectedMaterial = null
      }
      if (!hit) {
        onObjectSelectedRef.current?.(null)
        return
      }
      let selectedObject: THREE.Object3D | null = hit.object
      while (selectedObject && selectedObject !== town && !selectedObject.userData.worldObject) selectedObject = selectedObject.parent
      const details = selectedObject?.userData.worldObject as SelectedWorldObject | undefined
      if (details) onObjectSelectedRef.current?.(details)
      if (hit.object instanceof THREE.Mesh && hit.object.material instanceof THREE.MeshStandardMaterial) {
        selectedMaterial = hit.object.material
        selectedOriginalEmissive.copy(selectedMaterial.emissive)
        selectedOriginalEmissiveIntensity = selectedMaterial.emissiveIntensity
        selectedMaterial.emissive.set(0x35b8ff)
        selectedMaterial.emissiveIntensity = 0.85
      }
    }
    const selectFromController = (controller: THREE.Group) => {
      xrRaycaster.setFromXRController(controller)
      selectHits(xrRaycaster.intersectObjects(town.children, true))
    }
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x454e57, roughness: 0.94 })
    const curbMat = new THREE.MeshStandardMaterial({ color: 0xc6c7bd, roughness: 1 })
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x659653, roughness: 1 })
    const wallColors = [0xe5d7bd, 0xd9c8a9, 0xbfc9c8, 0xe7e1d5, 0xc7b69d]
    const roofColors = [0x8c5541, 0x59646c, 0x9b7255, 0x6d5148]

    const addTree = (x: number, z: number, scale: number) => {
      const tree = new THREE.Group()
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * scale, 0.14 * scale, 0.8 * scale, 7), new THREE.MeshStandardMaterial({ color: 0x765239 }))
      trunk.position.y = 0.4 * scale
      tree.add(trunk)
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.62 * scale, 9, 7), new THREE.MeshStandardMaterial({ color: seeded(Math.round(x), Math.round(z)) > 0.5 ? 0x397847 : 0x4f8c4c, roughness: 1 }))
      crown.scale.set(1, 1.15, 0.92)
      crown.position.y = 1.15 * scale
      crown.castShadow = true
      tree.add(crown)
      tree.position.set(x, 0, z)
      town.add(tree)
    }

    const addBuilding = (x: number, z: number, row: number, col: number, kind: string) => {
      const commercial = ['school', 'library', 'restaurant', 'market', 'clinic', 'bank', 'terminal', 'hangar', 'workshop', 'hall', 'chapel', 'tower', 'highbay', 'mission'].includes(kind)
      const centerDistance = Math.hypot(row - (rows - 1) / 2, col - (cols - 1) / 2) / Math.max(1, Math.hypot(rows, cols) / 2)
      const urbanCore = Math.max(0, 1 - centerDistance * 1.65)
      const highRise = commercial && urbanCore > 0.28 && seeded(row, col, 8) > 0.24
      const w = highRise ? 1.9 + seeded(row, col, 9) * 0.8 : commercial ? 2.5 : 2.0 + seeded(row, col) * 0.45
      const d = highRise ? 1.9 + seeded(row, col, 10) * 0.6 : commercial ? 2.35 : 1.9
      const h = highRise
        ? 5.5 + urbanCore * 8 + seeded(row, col, 2) * 5
        : commercial ? 2.8 + urbanCore * 2.5 + seeded(row, col, 2) * 1.2
          : 1.8 + urbanCore * 2.4 + seeded(row, col, 3) * 1.1
      const building = new THREE.Group()
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: wallColors[Math.floor(seeded(row, col, 4) * wallColors.length)], roughness: 0.88 }))
      wall.position.y = h / 2
      wall.castShadow = true
      wall.receiveShadow = true
      building.add(wall)
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, highRise ? 0.22 : commercial ? 0.42 : 0.7, 4), new THREE.MeshStandardMaterial({ color: roofColors[Math.floor(seeded(row, col, 5) * roofColors.length)], roughness: 0.9 }))
      roof.rotation.y = Math.PI / 4
      roof.position.y = h + (highRise ? 0.1 : commercial ? 0.18 : 0.3)
      roof.scale.set(1, 0.75, 1)
      roof.castShadow = true
      building.add(roof)
      const entranceData = {
        row, col, kind,
        label: kind.replace(/[-_]/g, ' ').replace(/^./, (letter) => letter.toUpperCase()),
      } satisfies SelectedWorldObject
      const doorMat = new THREE.MeshStandardMaterial({ color: 0x273b48, roughness: 0.72 })
      const door = new THREE.Mesh(new THREE.BoxGeometry(Math.min(0.72, w * 0.32), Math.min(1.35, h * 0.48), 0.09), doorMat)
      door.position.set(0, Math.min(1.35, h * 0.48) / 2 + 0.08, d / 2 + 0.045)
      door.userData.worldObject = entranceData
      building.add(door)
      const entryLight = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.12, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x9ce9d0, emissive: 0x397f68, emissiveIntensity: 0.8 }),
      )
      entryLight.position.set(Math.min(0.55, w * 0.3), 1.55, d / 2 + 0.06)
      entryLight.userData.worldObject = entranceData
      building.add(entryLight)
      const windowMat = new THREE.MeshStandardMaterial({ color: 0x9ed5df, emissive: 0x19333a, roughness: 0.35 })
      for (const side of [-1, 1]) {
        const window = new THREE.Mesh(new THREE.BoxGeometry(highRise ? 0.24 : 0.34, highRise ? 0.28 : 0.38, 0.035), windowMat)
        window.position.set(side * w * 0.23, h * 0.58, d / 2 + 0.02)
        building.add(window)
      }
      building.userData.worldObject = {
        row, col, kind,
        label: kind.replace(/[-_]/g, ' ').replace(/^./, (letter) => letter.toUpperCase()),
      } satisfies SelectedWorldObject
      building.position.set(x, 0, z)
      town.add(building)
    }

    tiles.forEach((line, row) => line.forEach((raw, col) => {
      const kind = String(raw || 'empty').toLowerCase()
      const x = (col - (cols - 1) / 2) * cell
      const z = (row - (rows - 1) / 2) * cell
      const baseColor = COLORS[kind] ?? (kind.includes('park') ? 0x4e9653 : 0x73985d)
      const ground = new THREE.Mesh(new THREE.BoxGeometry(cell * 0.98, 0.12, cell * 0.98), new THREE.MeshStandardMaterial({ color: baseColor, roughness: 1 }))
      const objectLabel = kind.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' ')
      ground.userData.worldObject = { row, col, kind, label: objectLabel.charAt(0).toUpperCase() + objectLabel.slice(1) } satisfies SelectedWorldObject
      ground.position.set(x, 0.02, z)
      ground.receiveShadow = true
      town.add(ground)

      if (['road', 'lane', 'street', 'avenue', 'highway', 'runway', 'ramp'].includes(kind)) {
        const asphalt = new THREE.Mesh(new THREE.BoxGeometry(cell * 0.98, 0.08, cell * 0.98), roadMat)
        asphalt.position.set(x, 0.11, z)
        town.add(asphalt)
        if (kind !== 'runway') {
          const dash = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.015, cell * 0.5), new THREE.MeshStandardMaterial({ color: 0xe8dfbb }))
          dash.position.set(x, 0.16, z)
          town.add(dash)
        }
      } else if (['water', 'creek', 'falls'].includes(kind)) {
        const water = new THREE.Mesh(new THREE.BoxGeometry(cell, 0.09, cell), new THREE.MeshStandardMaterial({ color: 0x398eae, roughness: 0.22, metalness: 0.08 }))
        water.position.set(x, 0.12, z)
        town.add(water)
      } else if (['trees', 'park', 'garden', 'orchard', 'empty', 'dogpark', 'viewpark'].includes(kind)) {
        const count = kind === 'empty' ? 2 : 3
        for (let t = 0; t < count; t += 1) {
          const ox = (seeded(row, col, t + 10) - 0.5) * cell * 0.7
          const oz = (seeded(row, col, t + 20) - 0.5) * cell * 0.7
          if (kind !== 'empty' || seeded(row, col, t + 30) > 0.45) addTree(x + ox, z + oz, 0.65 + seeded(row, col, t + 40) * 0.35)
        }
      } else if (!['solar', 'ev', 'robot', 'beacon', 'pump'].includes(kind)) {
        addBuilding(x, z, row, col, kind)
      } else {
        const marker = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.28, 1.2), new THREE.MeshStandardMaterial({ color: kind === 'solar' ? 0xd5a52c : kind === 'ev' ? 0x378fcb : 0x3f9f9a, metalness: 0.25, roughness: 0.5 }))
        marker.position.set(x, 0.2, z)
        town.add(marker)
      }
    }))

    // Surrounding districts extend the view beyond one settlement into a connected metro region.
    // Deterministic placement keeps the city layout stable across renders.
    const districtOffsets = Array.from({ length: 8 }, (_, index) => {
      const angle = (Math.PI * 2 * index) / 8 + Math.PI / 8
      const radius = index % 2 === 0 ? 0.72 : 0.9
      return {
        x: Math.cos(angle) * width * radius,
        z: Math.sin(angle) * depth * radius,
        radius: index % 2 === 0 ? 0.34 : 0.29,
        towers: 6 + (index % 4) * 2,
      }
    })
    const districtRoadMat = new THREE.MeshStandardMaterial({ color: 0x3c4650, roughness: 0.96 })
    const districtGlass = [
      new THREE.MeshStandardMaterial({ color: 0x829ba9, roughness: 0.42, metalness: 0.22 }),
      new THREE.MeshStandardMaterial({ color: 0xb8c4c7, roughness: 0.5, metalness: 0.12 }),
      new THREE.MeshStandardMaterial({ color: 0x6e8797, roughness: 0.38, metalness: 0.28 }),
    ]
    // Continuous arterial links connect each outer district back to the central town.
    // Each segment is aligned from the town center to its district center.
    districtOffsets.forEach((district) => {
      const length = Math.hypot(district.x, district.z)
      const connector = new THREE.Mesh(new THREE.BoxGeometry(length, 0.1, 3.4), districtRoadMat)
      connector.position.set(district.x / 2, 0.14, district.z / 2)
      connector.rotation.y = -Math.atan2(district.z, district.x)
      town.add(connector)
      const shoulder = new THREE.Mesh(new THREE.BoxGeometry(length, 0.035, 4.4), curbMat)
      shoulder.position.set(district.x / 2, 0.105, district.z / 2)
      shoulder.rotation.y = -Math.atan2(district.z, district.x)
      town.add(shoulder)
    })

    districtOffsets.forEach((district, districtIndex) => {
      const centerX = district.x
      const centerZ = district.z
      const arterial = new THREE.Mesh(new THREE.BoxGeometry(width * 0.82, 0.09, 2.6), districtRoadMat)
      arterial.position.set(centerX * 0.48, 0.12, centerZ * 0.48)
      town.add(arterial)
      const crossStreet = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.09, depth * 0.76), districtRoadMat)
      crossStreet.position.set(centerX * 0.48, 0.13, centerZ * 0.48)
      town.add(crossStreet)

      // A readable local street grid gives each outer district an urban block structure.
      // Roads remain visual simulation geometry and do not imply real-world routing.
      const blockSpan = Math.min(width, depth) * district.radius * 1.55
      for (let street = -2; street <= 2; street += 1) {
        const offset = street * blockSpan * 0.2
        const eastWest = new THREE.Mesh(new THREE.BoxGeometry(blockSpan, 0.075, 1.45), districtRoadMat)
        eastWest.position.set(centerX + offset, 0.115, centerZ)
        town.add(eastWest)
        const northSouth = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.075, blockSpan), districtRoadMat)
        northSouth.position.set(centerX, 0.115, centerZ + offset)
        town.add(northSouth)
      }

      for (let index = 0; index < 28; index += 1) {
        const angle = seeded(districtIndex, index, 51) * Math.PI * 2
        const radius = (0.28 + seeded(districtIndex, index, 52) * 0.72) * Math.min(width, depth) * district.radius
        const x = centerX + Math.cos(angle) * radius
        const z = centerZ + Math.sin(angle) * radius
        const tower = index < district.towers
        const w = tower ? 2.4 + seeded(districtIndex, index, 53) * 2.2 : 2.1 + seeded(districtIndex, index, 54) * 1.6
        const d = tower ? 2.4 + seeded(districtIndex, index, 55) * 2 : 2.0 + seeded(districtIndex, index, 56) * 1.4
        const h = tower ? 10 + seeded(districtIndex, index, 57) * 19 : 3.2 + seeded(districtIndex, index, 58) * 5.5
        const material = districtGlass[Math.floor(seeded(districtIndex, index, 59) * districtGlass.length)]
        const block = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material)
        block.position.set(x, h / 2, z)
        block.castShadow = true
        block.receiveShadow = true
        town.add(block)
        if (tower) {
          const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.58, 0.55, d * 0.58), material)
          crown.position.set(x, h + 0.28, z)
          town.add(crown)
        }
      }
    })

    // Small street lamps add scale and make road corridors readable.
    for (let row = 0; row < rows; row += 3) {
      for (let col = 0; col < cols; col += 3) {
        const kind = tiles[row]?.[col]
        if (['road', 'lane', 'street', 'avenue'].includes(String(kind))) {
          const x = (col - (cols - 1) / 2) * cell + 1.1
          const z = (row - (rows - 1) / 2) * cell
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.6, 6), new THREE.MeshStandardMaterial({ color: 0x4d5357 }))
          pole.position.set(x, 0.9, z)
          town.add(pole)
          const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffe4a1, emissive: 0x5b4822 }))
          lamp.position.set(x, 1.75, z)
          town.add(lamp)
        }
      }
    }

    // Living-city layer: lightweight deterministic traffic and pedestrian agents.
    // These are local visual simulations, not real people or a live traffic feed.
    type TrafficAgent = { group: THREE.Group; axis: 'x' | 'z'; lane: number; offset: number; speed: number; phase: number }
    type PedestrianAgent = { group: THREE.Group; centerX: number; centerZ: number; radius: number; phase: number; speed: number }
    const trafficAgents: TrafficAgent[] = []
    const pedestrianAgents: PedestrianAgent[] = []
    const vehiclePaint = [0xc94e42, 0x263b50, 0xd8d9d4, 0x20272e, 0x6e8b88, 0xb78a48]
      .map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.22 }))
    const vehicleGlass = new THREE.MeshStandardMaterial({ color: 0x7199a9, roughness: 0.2, metalness: 0.48 })
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x151a1e, roughness: 0.95 })
    for (let index = 0; index < 18; index += 1) {
      const axis: 'x' | 'z' = index % 2 ? 'x' : 'z'
      const lane = (Math.floor(index / 2) - 4) * 5.4 + (index % 2 ? 1.05 : -1.05)
      const group = new THREE.Group()
      const paint = vehiclePaint[index % vehiclePaint.length]
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.48, 2.05), paint)
      body.position.y = 0.48
      group.add(body)
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.42, 1.0), vehicleGlass)
      cabin.position.set(0, 0.91, -0.08)
      group.add(cabin)
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.12, 10), tireMat)
        wheel.rotation.z = Math.PI / 2
        wheel.position.set(sx * 0.55, 0.27, sz * 0.68)
        group.add(wheel)
      }
      const headlampMat = new THREE.MeshStandardMaterial({ color: 0xffedc2, emissive: 0x6b572d })
      for (const sx of [-1, 1]) {
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.035), headlampMat)
        lamp.position.set(sx * 0.34, 0.53, 1.04)
        group.add(lamp)
      }
      town.add(group)
      trafficAgents.push({ group, axis, lane, offset: seeded(index, 3, 81) * width * 2.2, speed: 2.2 + seeded(index, 4, 82) * 3.2, phase: index % 2 ? 1 : -1 })
    }
    const skinMats = [0xb98567, 0x8c5e48, 0xd2a17e, 0x6d493a].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.92 }))
    const clothingMats = [0x416b88, 0x9a6659, 0x536d4c, 0x77678c, 0x9b8054, 0x354653].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.95 }))
    for (let index = 0; index < 42; index += 1) {
      const district = districtOffsets[index % districtOffsets.length]
      const centerX = district.x * (0.72 + seeded(index, 1, 91) * 0.5)
      const centerZ = district.z * (0.72 + seeded(index, 2, 92) * 0.5)
      const group = new THREE.Group()
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.52, 3, 6), clothingMats[index % clothingMats.length])
      body.position.y = 0.62
      group.add(body)
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 7), skinMats[index % skinMats.length])
      head.position.y = 1.08
      group.add(head)
      const legMat = clothingMats[(index + 2) % clothingMats.length]
      for (const side of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.34, 2, 5), legMat)
        leg.position.set(side * 0.09, 0.22, 0)
        group.add(leg)
      }
      group.position.set(centerX, 0.12, centerZ)
      town.add(group)
      pedestrianAgents.push({
        group, centerX, centerZ,
        radius: 1.5 + seeded(index, 3, 93) * 3.2,
        phase: seeded(index, 4, 94) * Math.PI * 2,
        speed: 0.28 + seeded(index, 5, 95) * 0.35,
      })
    }

    placeCamera()
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
    } catch {
      host.innerHTML = '<div class="scene-fallback">This device could not start WebGL 3D. Try the 3D scene on a browser with hardware acceleration enabled.</div>'
      return
    }
    rendererRef.current = renderer
    renderer.xr.enabled = true
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.1
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.touchAction = 'none'
    host.prepend(renderer.domElement)

    const xrControllers = [renderer.xr.getController(0), renderer.xr.getController(1)]
    const xrControllerRays: THREE.Line[] = []
    const xrSelectHandlers: Array<() => void> = []
    xrControllers.forEach((controller) => {
      const ray = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -12)]),
        new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.85 }),
      )
      const handleSelect = () => selectFromController(controller)
      xrControllerRays.push(ray)
      xrSelectHandlers.push(handleSelect)
      controller.add(ray)
      controller.addEventListener('select', handleSelect)
      scene.add(controller)
    })

    let lastX = 0
    let lastY = 0
    let pinchDistance = 0
    const activePointers = new Map<number, { x: number; y: number }>()
    const pointerStarts = new Map<number, { x: number; y: number }>()
    const distanceBetween = () => {
      const points = [...activePointers.values()]
      return points.length < 2 ? 0 : Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y)
    }
    const down = (event: PointerEvent) => {
      activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
      pointerStarts.set(event.pointerId, { x: event.clientX, y: event.clientY })
      lastX = event.clientX; lastY = event.clientY
      pinchDistance = distanceBetween()
      renderer.domElement.setPointerCapture(event.pointerId)
    }
    const move = (event: PointerEvent) => {
      if (!activePointers.has(event.pointerId)) return
      activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
      if (activePointers.size >= 2) {
        const nextPinch = distanceBetween()
        if (pinchDistance > 0 && nextPinch > 0) distance = Math.max(12, Math.min(70, distance - (nextPinch - pinchDistance) * 0.045))
        pinchDistance = nextPinch
        placeCamera()
        return
      }
      yaw -= (event.clientX - lastX) * 0.006
      pitch = Math.max(0.18, Math.min(1.42, pitch + (event.clientY - lastY) * 0.005))
      lastX = event.clientX; lastY = event.clientY
      placeCamera()
    }
    const up = (event: PointerEvent) => {
      const start = pointerStarts.get(event.pointerId)
      const moved = start ? Math.hypot(event.clientX - start.x, event.clientY - start.y) : Infinity
      if (activePointers.size === 1 && moved < 7) {
        const rect = renderer.domElement.getBoundingClientRect()
        const pointer = new THREE.Vector2(
          ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
          -((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
        )
        xrRaycaster.setFromCamera(pointer, camera)
        selectHits(xrRaycaster.intersectObjects(town.children, true))
      }
      activePointers.delete(event.pointerId)
      pointerStarts.delete(event.pointerId)
      pinchDistance = distanceBetween()
      const remaining = [...activePointers.values()][0]
      if (remaining) { lastX = remaining.x; lastY = remaining.y }
    }
    const cancel = (event: PointerEvent) => {
      activePointers.delete(event.pointerId)
      pointerStarts.delete(event.pointerId)
      pinchDistance = distanceBetween()
    }
    const wheel = (event: WheelEvent) => { distance = Math.max(12, Math.min(70, distance + event.deltaY * 0.025)); placeCamera() }
    renderer.domElement.addEventListener('pointerdown', down)
    renderer.domElement.addEventListener('pointermove', move)
    renderer.domElement.addEventListener('pointerup', up)
    renderer.domElement.addEventListener('pointercancel', cancel)
    renderer.domElement.addEventListener('wheel', wheel, { passive: true })

    const resize = () => {
      if (!alive || !host.clientWidth || !host.clientHeight) return
      const w = host.clientWidth
      const h = host.clientHeight
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(host)
    resize()
    let resetWasPressed = false
    const simulationClock = new THREE.Clock()
    renderer.setAnimationLoop(() => {
      if (!alive) return
      const delta = Math.min(simulationClock.getDelta(), 0.05)
      const elapsed = simulationClock.elapsedTime
      trafficAgents.forEach((agent) => {
        const span = Math.max(width, depth) * 1.55
        const travel = ((agent.offset + elapsed * agent.speed * agent.phase) % span + span) % span - span / 2
        if (agent.axis === 'x') {
          agent.group.position.set(travel, 0, agent.lane)
          agent.group.rotation.y = agent.phase > 0 ? Math.PI / 2 : -Math.PI / 2
        } else {
          agent.group.position.set(agent.lane, 0, travel)
          agent.group.rotation.y = agent.phase > 0 ? 0 : Math.PI
        }
      })
      pedestrianAgents.forEach((agent) => {
        const angle = agent.phase + elapsed * agent.speed
        agent.group.position.x = agent.centerX + Math.cos(angle) * agent.radius
        agent.group.position.z = agent.centerZ + Math.sin(angle * 0.73) * agent.radius * 0.72
        agent.group.rotation.y = -Math.sin(angle) * 0.45
        agent.group.position.y = 0.12 + Math.abs(Math.sin(angle * 3.2)) * 0.025
      })
      if (walkMode && pressedKeys.size) {
        const forward = Number(pressedKeys.has('w') || pressedKeys.has('arrowup')) - Number(pressedKeys.has('s') || pressedKeys.has('arrowdown'))
        const strafe = Number(pressedKeys.has('d') || pressedKeys.has('arrowright')) - Number(pressedKeys.has('a') || pressedKeys.has('arrowleft'))
        const length = Math.hypot(forward, strafe) || 1
        const step = 7.5 * delta / length
        target.x = Math.max(-width * 1.25, Math.min(width * 1.25, target.x + (-Math.sin(yaw) * forward + Math.cos(yaw) * strafe) * step))
        target.z = Math.max(-depth * 1.25, Math.min(depth * 1.25, target.z + (-Math.cos(yaw) * forward - Math.sin(yaw) * strafe) * step))
        placeCamera()
      }
      const xrSession = renderer.xr.getSession() as unknown as { inputSources?: Array<{ handedness?: string; gamepad?: Gamepad | null }> } | null
      const xrSources = xrSession?.inputSources ?? []
      const leftXRPad = xrSources.find((source) => source.handedness === 'left')?.gamepad
      const rightXRPad = xrSources.find((source) => source.handedness === 'right')?.gamepad
      const browserGamepad = Array.from(navigator.getGamepads?.() ?? []).find((pad): pad is Gamepad => Boolean(pad?.connected))
      const gamepad = xrSession ? null : browserGamepad
      const axisValue = (pad: Gamepad | null | undefined, index: number) => {
        const value = pad?.axes[index] ?? 0
        return Math.abs(value) < 0.14 ? 0 : value
      }
      if (xrSession && (leftXRPad || rightXRPad)) {
        // WebXR xr-standard input sources expose thumbstick axes per hand.
        const moveX = axisValue(leftXRPad, 0)
        const moveZ = axisValue(leftXRPad, 1)
        const lookX = axisValue(rightXRPad, 0)
        const lookY = axisValue(rightXRPad, 1)
        yaw -= lookX * 0.035
        pitch = Math.max(0.18, Math.min(1.42, pitch + lookY * 0.025))
        target.x += (-Math.cos(yaw) * moveX + Math.sin(yaw) * moveZ) * 0.16
        target.z += (-Math.sin(yaw) * moveX - Math.cos(yaw) * moveZ) * 0.16
        placeCamera()
      } else if (gamepad) {
        const moveX = axisValue(gamepad, 0)
        const moveZ = axisValue(gamepad, 1)
        const lookX = axisValue(gamepad, 2)
        const lookY = axisValue(gamepad, 3)
        yaw -= lookX * 0.035
        pitch = Math.max(0.18, Math.min(1.42, pitch + lookY * 0.025))
        target.x += (-Math.cos(yaw) * moveX + Math.sin(yaw) * moveZ) * 0.16
        target.z += (-Math.sin(yaw) * moveX - Math.cos(yaw) * moveZ) * 0.16
        const zoomIn = gamepad.buttons[7]?.value ?? 0
        const zoomOut = gamepad.buttons[6]?.value ?? 0
        distance = Math.max(12, Math.min(70, distance + (zoomOut - zoomIn) * 0.45))
        const resetPressed = Boolean(gamepad.buttons[0]?.pressed)
        if (resetPressed && !resetWasPressed) {
          yaw = -0.62
          pitch = 0.82
          distance = 60
          target.set(0, 0, 0)
        }
        resetWasPressed = resetPressed
        placeCamera()
      } else {
        resetWasPressed = false
      }
      renderer.render(scene, camera)
    })
    if (xrSessionRef.current) {
      void renderer.xr.setSession(xrSessionRef.current as Parameters<typeof renderer.xr.setSession>[0]).catch(() => {
        // Keep the desktop scene usable if the headset session cannot bind.
      })
    }

    return () => {
      alive = false
      observer.disconnect()
      renderer.domElement.removeEventListener('pointerdown', down)
      renderer.domElement.removeEventListener('pointermove', move)
      renderer.domElement.removeEventListener('pointerup', up)
      renderer.domElement.removeEventListener('pointercancel', cancel)
      renderer.domElement.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose()
          const material = object.material
          if (Array.isArray(material)) material.forEach((item) => item.dispose())
          else material.dispose()
        }
      })
      if (selectedMaterial) {
        selectedMaterial.emissive.copy(selectedOriginalEmissive)
        selectedMaterial.emissiveIntensity = selectedOriginalEmissiveIntensity
        selectedMaterial = null
      }
      xrControllers.forEach((controller, index) => {
        controller.removeEventListener('select', xrSelectHandlers[index])
        controller.remove(xrControllerRays[index])
        xrControllerRays[index].geometry.dispose()
        const rayMaterial = xrControllerRays[index].material
        if (Array.isArray(rayMaterial)) rayMaterial.forEach((material) => material.dispose())
        else rayMaterial.dispose()
        scene.remove(controller)
      })
      renderer.setAnimationLoop(null)
      if (rendererRef.current === renderer) rendererRef.current = null
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [tiles])

  return (
    <div className="village-3d-shell">
      <div ref={hostRef} className="village-3d-canvas" aria-label="Interactive town and city environment. Drag to orbit and scroll to zoom; press V to toggle first-person walking, then use WASD or arrow keys. In VR, use thumbsticks to move and look." />
      <div className="village-3d-hint">GANTRY NEW EARTH · explore the city · press V for first-person walking · WASD / arrow keys to move · drag to look · gamepad and VR controls supported</div>
    </div>
  )
}
