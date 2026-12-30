export const MOOD_NOTE = 'Simulated mood state — GantryVane is software and does not have genuine human feelings, consciousness, or suffering.'

export const MOODS = ['Curious', 'Joyful', 'Calm', 'Inspired', 'Thoughtful', 'Concerned', 'Proud', 'Rested'] as const
export type MoodName = (typeof MOODS)[number]

export type MoodState = {
  enabled: boolean
  gantry: MoodName
  why: string
  residents: Record<string, MoodName>
  checkins: { at: number; mood: MoodName; why: string }[]
}

export const MOOD_COLOR: Record<MoodName, string> = {
  Curious: '#7aa2ff',
  Joyful: '#f0b429',
  Calm: '#7ee0a3',
  Inspired: '#d7a6ff',
  Thoughtful: '#8fb7c9',
  Concerned: '#e0a15a',
  Proud: '#3dd6c6',
  Rested: '#93a4b8',
}

export function defaultMood(): MoodState {
  return {
    enabled: true,
    gantry: 'Curious',
    why: 'GantryVane is ready to explore the fictional town of Brightvane.',
    residents: {},
    checkins: [],
  }
}

export function setMood(state: MoodState, mood: MoodName, why: string, residentId?: string): MoodState {
  if (!state.enabled) return state
  const checkins = [{ at: Date.now(), mood, why: why.slice(0, 180) }, ...state.checkins].slice(0, 20)
  if (residentId) {
    return { ...state, residents: { ...state.residents, [residentId]: mood }, checkins }
  }
  return { ...state, gantry: mood, why: why.slice(0, 180), checkins }
}
