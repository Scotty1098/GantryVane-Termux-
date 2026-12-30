import { useEffect, useState } from 'react'
import { api, apiUrl, refreshSession } from './api'
import { isLanguageCode, voiceMatchesLanguage, type LanguageCode } from './languages'
import { loadJson, saveJson } from './storage'

export type VoicePrefs = {
  lang: LanguageCode
  voiceName: string
  rate: number
  autoSpeak: boolean
  serverVoice: boolean
}

export const DEFAULT_VOICE_PREFS: VoicePrefs = {
  lang: 'en-US',
  voiceName: '',
  rate: 1,
  autoSpeak: false,
  serverVoice: true,
}

const PREFS_KEY = 'fl-voice-prefs'
const PREFS_EVENT = 'fl-voice'

export function loadVoicePrefs(): VoicePrefs {
  const stored = loadJson<Partial<VoicePrefs>>(PREFS_KEY, {})
  const lang = typeof stored.lang === 'string' && isLanguageCode(stored.lang) ? stored.lang : DEFAULT_VOICE_PREFS.lang
  const rate = typeof stored.rate === 'number' && stored.rate >= 0.6 && stored.rate <= 1.6 ? stored.rate : 1
  return {
    lang,
    voiceName: typeof stored.voiceName === 'string' ? stored.voiceName : '',
    rate,
    autoSpeak: stored.autoSpeak === true,
    serverVoice: stored.serverVoice !== false,
  }
}

export function saveVoicePrefs(prefs: VoicePrefs): void {
  saveJson(PREFS_KEY, prefs)
  window.dispatchEvent(new Event(PREFS_EVENT))
}

export function useVoicePrefs(): [VoicePrefs, (patch: Partial<VoicePrefs>) => void] {
  const [prefs, setPrefs] = useState<VoicePrefs>(() => loadVoicePrefs())

  useEffect(() => {
    const sync = () => setPrefs(loadVoicePrefs())
    window.addEventListener(PREFS_EVENT, sync)
    return () => window.removeEventListener(PREFS_EVENT, sync)
  }, [])

  const update = (patch: Partial<VoicePrefs>) => {
    const next = { ...loadVoicePrefs(), ...patch }
    saveVoicePrefs(next)
  }

  return [prefs, update]
}

export function speechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

let speechAbort: AbortController | null = null
let speechAudio: HTMLAudioElement | null = null
let speechUrl = ''

export function stopSpeech(): void {
  speechAbort?.abort()
  speechAbort = null
  if (speechAudio) {
    speechAudio.pause()
    speechAudio.removeAttribute('src')
    speechAudio.load()
    speechAudio = null
  }
  if (speechUrl) {
    URL.revokeObjectURL(speechUrl)
    speechUrl = ''
  }
  if (speechSupported()) window.speechSynthesis.cancel()
}

export function listVoices(): SpeechSynthesisVoice[] {
  if (!speechSupported()) return []
  return window.speechSynthesis.getVoices()
}

export function voicesForLanguage(voices: SpeechSynthesisVoice[], lang: LanguageCode): SpeechSynthesisVoice[] {
  const matched = voices.filter((voice) => voiceMatchesLanguage(voice.lang, lang))
  return matched.length ? matched : voices
}

export function speakText(
  text: string,
  prefs: VoicePrefs,
  lang: LanguageCode = prefs.lang,
  onEnd?: () => void,
): boolean {
  if (!speechSupported() || !text.trim()) return false
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = lang
  utterance.rate = prefs.rate
  const voices = listVoices()
  const preferred = voices.find((voice) => voice.name === prefs.voiceName && voiceMatchesLanguage(voice.lang, lang))
  const fallback = voices.find((voice) => voiceMatchesLanguage(voice.lang, lang))
  if (preferred || fallback) utterance.voice = preferred ?? fallback ?? null
  utterance.onend = () => onEnd?.()
  utterance.onerror = () => onEnd?.()
  window.speechSynthesis.speak(utterance)
  return true
}

export const SERVER_SPEECH_LABEL = 'AI-Generated Speech (xAI Custom Voice)'

async function playServerSpeech(text: string, language: string, onEnd?: () => void): Promise<boolean> {
  const abort = new AbortController()
  speechAbort = abort
  try {
    const response = await fetch(apiUrl('/api/ai/tts'), {
      method: 'POST',
      credentials: 'include',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text, language }),
      signal: abort.signal,
    })
    if (!response.ok || !(response.headers.get('content-type') || '').includes('audio/')) return false
    const blob = await response.blob()
    if (abort.signal.aborted || !blob.size) return false
    const url = URL.createObjectURL(blob)
    const audio = new Audio(url)
    speechUrl = url
    speechAudio = audio
    audio.onended = () => {
      stopSpeech()
      onEnd?.()
    }
    audio.onerror = () => {
      stopSpeech()
      onEnd?.()
    }
    await audio.play()
    return true
  } catch {
    stopSpeech()
    return false
  }
}

export async function speakAloud(
  text: string,
  prefs: VoicePrefs,
  lang: LanguageCode = prefs.lang,
  onEnd?: () => void,
): Promise<'server' | 'browser' | false> {
  if (!text.trim()) return false
  stopSpeech()
  if (prefs.serverVoice) {
    const session = await refreshSession()
    if (session) {
      const status = await api<{ ttsConfigured?: boolean }>('/api/ai/status')
      if (status.ok && status.data.ttsConfigured) {
        const played = await playServerSpeech(text.slice(0, 4000), lang || 'en', onEnd)
        if (played) return 'server'
      }
    }
  }
  return speakText(text, prefs, lang, onEnd) ? 'browser' : false
}

type RecognitionResultEvent = {
  results: ArrayLike<ArrayLike<{ transcript: string }>>
}

type RecognitionErrorEvent = {
  error: string
}

export type SpeechRecognitionLike = {
  lang: string
  interimResults: boolean
  continuous: boolean
  start: () => void
  stop: () => void
  abort: () => void
  onresult: ((event: RecognitionResultEvent) => void) | null
  onerror: ((event: RecognitionErrorEvent) => void) | null
  onend: (() => void) | null
}

type RecognitionConstructor = new () => SpeechRecognitionLike

export function recognitionConstructor(): RecognitionConstructor | null {
  if (typeof window === 'undefined') return null
  const speechWindow = window as Window & {
    SpeechRecognition?: RecognitionConstructor
    webkitSpeechRecognition?: RecognitionConstructor
  }
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition ?? null
}

export function recognitionSupported(): boolean {
  return recognitionConstructor() !== null
}
