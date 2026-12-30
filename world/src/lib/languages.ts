export const LANGUAGE_CODES = [
  'en-US',
  'es-ES',
  'fr-FR',
  'de-DE',
  'pt-BR',
  'it-IT',
  'ja-JP',
  'ko-KR',
  'zh-CN',
  'hi-IN',
  'ar-SA',
  'ru-RU',
] as const

export type LanguageCode = (typeof LANGUAGE_CODES)[number]

export type LanguageInfo = {
  code: LanguageCode
  label: string
  nativeLabel: string
  dir: 'ltr' | 'rtl'
  greeting: string
  listening: string
  speaking: string
  stopped: string
}

export const LANGUAGES: LanguageInfo[] = [
  { code: 'en-US', label: 'English', nativeLabel: 'English', dir: 'ltr', greeting: 'Hello. Read-aloud and dictation are set to English.', listening: 'Listening…', speaking: 'Speaking…', stopped: 'Speech stopped.' },
  { code: 'es-ES', label: 'Spanish', nativeLabel: 'Español', dir: 'ltr', greeting: 'Hola. La lectura en voz alta y el dictado están en español.', listening: 'Escuchando…', speaking: 'Hablando…', stopped: 'Voz detenida.' },
  { code: 'fr-FR', label: 'French', nativeLabel: 'Français', dir: 'ltr', greeting: 'Bonjour. La lecture à voix haute et la dictée sont en français.', listening: 'Écoute…', speaking: 'Lecture…', stopped: 'Lecture arrêtée.' },
  { code: 'de-DE', label: 'German', nativeLabel: 'Deutsch', dir: 'ltr', greeting: 'Hallo. Vorlesen und Diktat sind auf Deutsch eingestellt.', listening: 'Ich höre zu…', speaking: 'Wird vorgelesen…', stopped: 'Vorlesen gestoppt.' },
  { code: 'pt-BR', label: 'Portuguese', nativeLabel: 'Português', dir: 'ltr', greeting: 'Olá. A leitura em voz alta e o ditado estão em português.', listening: 'Ouvindo…', speaking: 'Falando…', stopped: 'Fala interrompida.' },
  { code: 'it-IT', label: 'Italian', nativeLabel: 'Italiano', dir: 'ltr', greeting: 'Ciao. La lettura ad alta voce e la dettatura sono in italiano.', listening: 'In ascolto…', speaking: 'In lettura…', stopped: 'Lettura interrotta.' },
  { code: 'ja-JP', label: 'Japanese', nativeLabel: '日本語', dir: 'ltr', greeting: 'こんにちは。読み上げと音声入力は日本語に設定されています。', listening: '聞いています…', speaking: '読み上げ中…', stopped: '読み上げを停止しました。' },
  { code: 'ko-KR', label: 'Korean', nativeLabel: '한국어', dir: 'ltr', greeting: '안녕하세요. 읽어 주기와 받아쓰기가 한국어로 설정되어 있습니다.', listening: '듣는 중…', speaking: '읽는 중…', stopped: '읽기를 멈췄습니다.' },
  { code: 'zh-CN', label: 'Mandarin Chinese', nativeLabel: '中文', dir: 'ltr', greeting: '你好。朗读和语音输入已设为中文。', listening: '正在聆听…', speaking: '正在朗读…', stopped: '已停止朗读。' },
  { code: 'hi-IN', label: 'Hindi', nativeLabel: 'हिन्दी', dir: 'ltr', greeting: 'नमस्ते। पढ़कर सुनाना और बोलना हिन्दी में सेट है।', listening: 'सुन रहा है…', speaking: 'पढ़ रहा है…', stopped: 'पढ़ना रोक दिया गया।' },
  { code: 'ar-SA', label: 'Arabic', nativeLabel: 'العربية', dir: 'rtl', greeting: 'مرحبًا. القراءة بصوت عالٍ والإملاء مضبوطان على العربية.', listening: 'جارٍ الاستماع…', speaking: 'جارٍ القراءة…', stopped: 'تم إيقاف القراءة.' },
  { code: 'ru-RU', label: 'Russian', nativeLabel: 'Русский', dir: 'ltr', greeting: 'Здравствуйте. Озвучивание и диктовка настроены на русский язык.', listening: 'Слушаю…', speaking: 'Читаю…', stopped: 'Чтение остановлено.' },
]

export function languageInfo(code: LanguageCode): LanguageInfo {
  return LANGUAGES.find((item) => item.code === code) ?? LANGUAGES[0]
}

export function isLanguageCode(value: string): value is LanguageCode {
  return (LANGUAGE_CODES as readonly string[]).includes(value)
}

export function languagePrefix(code: string): string {
  return code.toLowerCase().split(/[-_]/)[0] ?? code.toLowerCase()
}

export function voiceMatchesLanguage(voiceLang: string, code: LanguageCode): boolean {
  const voice = voiceLang.replace('_', '-').toLowerCase()
  const wanted = code.toLowerCase()
  return voice === wanted || languagePrefix(voice) === languagePrefix(wanted)
}
