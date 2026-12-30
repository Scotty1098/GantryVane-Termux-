export type QualityTier = 'low' | 'medium' | 'high'

export type QualityProfile = {
  tier: QualityTier
  pixelRatio: number
  shadows: boolean
  shadowMapSize: number
  bloom: boolean
  ssao: boolean
  lod: 'low' | 'mid'
  maxResidents: number
}

const STORAGE_KEY = 'gv_world_quality'

export function detectQualityTier(input: {
  width: number
  deviceMemory?: number
  hardwareConcurrency?: number
  immersiveVr?: boolean
  headset?: boolean
}): QualityTier {
  if (input.immersiveVr || input.headset) return 'high'
  const memory = input.deviceMemory ?? 4
  const cores = input.hardwareConcurrency ?? 4
  if (input.width <= 480 || memory <= 3 || cores <= 4) return 'low'
  if (memory <= 6 || cores <= 6 || input.width < 1100) return 'medium'
  return 'high'
}

export function profileFor(tier: QualityTier): QualityProfile {
  if (tier === 'low') {
    return { tier, pixelRatio: 1, shadows: false, shadowMapSize: 512, bloom: false, ssao: false, lod: 'low', maxResidents: 8 }
  }
  if (tier === 'medium') {
    return { tier, pixelRatio: 1.25, shadows: true, shadowMapSize: 1024, bloom: true, ssao: false, lod: 'mid', maxResidents: 14 }
  }
  return { tier, pixelRatio: 1.5, shadows: true, shadowMapSize: 2048, bloom: true, ssao: true, lod: 'mid', maxResidents: 20 }
}

export function readSavedTier(): QualityTier | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    if (value === 'low' || value === 'medium' || value === 'high') return value
  } catch {
    return null
  }
  return null
}

export function saveTier(tier: QualityTier) {
  try { localStorage.setItem(STORAGE_KEY, tier) } catch { /* ignore */ }
}

export function chooseInitialTier(options: { immersiveVr?: boolean; headset?: boolean }): QualityTier {
  const saved = readSavedTier()
  if (saved) return saved
  const nav = navigator as Navigator & { deviceMemory?: number }
  return detectQualityTier({
    width: window.innerWidth,
    deviceMemory: nav.deviceMemory,
    hardwareConcurrency: navigator.hardwareConcurrency,
    immersiveVr: options.immersiveVr,
    headset: options.headset,
  })
}
