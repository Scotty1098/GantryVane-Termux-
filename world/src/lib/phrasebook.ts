import type { LanguageCode } from './languages'

export type PhraseCategory = 'everyday' | 'engineering' | 'workplace' | 'safety'

export type Phrase = {
  id: string
  category: PhraseCategory
  text: Record<LanguageCode, string>
}

export const PHRASE_CATEGORIES: { id: PhraseCategory; label: string }[] = [
  { id: 'everyday', label: 'Everyday' },
  { id: 'engineering', label: 'Engineering' },
  { id: 'workplace', label: 'Workplace' },
  { id: 'safety', label: 'Safety' },
]

export const PHRASES: Phrase[] = [
  phrase('hello', 'everyday', {
    'en-US': 'Hello', 'es-ES': 'Hola', 'fr-FR': 'Bonjour', 'de-DE': 'Hallo', 'pt-BR': 'Olá', 'it-IT': 'Ciao',
    'ja-JP': 'こんにちは', 'ko-KR': '안녕하세요', 'zh-CN': '你好', 'hi-IN': 'नमस्ते', 'ar-SA': 'مرحبًا', 'ru-RU': 'Здравствуйте',
  }),
  phrase('good-morning', 'everyday', {
    'en-US': 'Good morning', 'es-ES': 'Buenos días', 'fr-FR': 'Bonjour', 'de-DE': 'Guten Morgen', 'pt-BR': 'Bom dia', 'it-IT': 'Buongiorno',
    'ja-JP': 'おはようございます', 'ko-KR': '좋은 아침입니다', 'zh-CN': '早上好', 'hi-IN': 'सुप्रभात', 'ar-SA': 'صباح الخير', 'ru-RU': 'Доброе утро',
  }),
  phrase('thank-you', 'everyday', {
    'en-US': 'Thank you', 'es-ES': 'Gracias', 'fr-FR': 'Merci', 'de-DE': 'Danke', 'pt-BR': 'Obrigado', 'it-IT': 'Grazie',
    'ja-JP': 'ありがとう', 'ko-KR': '감사합니다', 'zh-CN': '谢谢', 'hi-IN': 'धन्यवाद', 'ar-SA': 'شكرًا', 'ru-RU': 'Спасибо',
  }),
  phrase('please', 'everyday', {
    'en-US': 'Please', 'es-ES': 'Por favor', 'fr-FR': "S'il vous plaît", 'de-DE': 'Bitte', 'pt-BR': 'Por favor', 'it-IT': 'Per favore',
    'ja-JP': 'お願いします', 'ko-KR': '부탁합니다', 'zh-CN': '请', 'hi-IN': 'कृपया', 'ar-SA': 'من فضلك', 'ru-RU': 'Пожалуйста',
  }),
  phrase('yes', 'everyday', {
    'en-US': 'Yes', 'es-ES': 'Sí', 'fr-FR': 'Oui', 'de-DE': 'Ja', 'pt-BR': 'Sim', 'it-IT': 'Sì',
    'ja-JP': 'はい', 'ko-KR': '예', 'zh-CN': '是', 'hi-IN': 'हाँ', 'ar-SA': 'نعم', 'ru-RU': 'Да',
  }),
  phrase('no', 'everyday', {
    'en-US': 'No', 'es-ES': 'No', 'fr-FR': 'Non', 'de-DE': 'Nein', 'pt-BR': 'Não', 'it-IT': 'No',
    'ja-JP': 'いいえ', 'ko-KR': '아니요', 'zh-CN': '不是', 'hi-IN': 'नहीं', 'ar-SA': 'لا', 'ru-RU': 'Нет',
  }),
  phrase('goodbye', 'everyday', {
    'en-US': 'Goodbye', 'es-ES': 'Adiós', 'fr-FR': 'Au revoir', 'de-DE': 'Auf Wiedersehen', 'pt-BR': 'Tchau', 'it-IT': 'Arrivederci',
    'ja-JP': 'さようなら', 'ko-KR': '안녕히 가세요', 'zh-CN': '再见', 'hi-IN': 'अलविदा', 'ar-SA': 'مع السلامة', 'ru-RU': 'До свидания',
  }),
  phrase('excuse-me', 'everyday', {
    'en-US': 'Excuse me', 'es-ES': 'Disculpe', 'fr-FR': 'Excusez-moi', 'de-DE': 'Entschuldigung', 'pt-BR': 'Com licença', 'it-IT': 'Mi scusi',
    'ja-JP': 'すみません', 'ko-KR': '실례합니다', 'zh-CN': '请问', 'hi-IN': 'क्षमा करें', 'ar-SA': 'عذرًا', 'ru-RU': 'Извините',
  }),
  phrase('need-help', 'everyday', {
    'en-US': 'I need help', 'es-ES': 'Necesito ayuda', 'fr-FR': "J'ai besoin d'aide", 'de-DE': 'Ich brauche Hilfe', 'pt-BR': 'Preciso de ajuda', 'it-IT': 'Ho bisogno di aiuto',
    'ja-JP': '助けが必要です', 'ko-KR': '도움이 필요합니다', 'zh-CN': '我需要帮助', 'hi-IN': 'मुझे मदद चाहिए', 'ar-SA': 'أحتاج إلى مساعدة', 'ru-RU': 'Мне нужна помощь',
  }),
  phrase('do-not-understand', 'everyday', {
    'en-US': 'I do not understand', 'es-ES': 'No entiendo', 'fr-FR': 'Je ne comprends pas', 'de-DE': 'Ich verstehe nicht', 'pt-BR': 'Não entendo', 'it-IT': 'Non capisco',
    'ja-JP': 'わかりません', 'ko-KR': '이해하지 못합니다', 'zh-CN': '我不明白', 'hi-IN': 'मैं समझ नहीं पाया', 'ar-SA': 'لا أفهم', 'ru-RU': 'Я не понимаю',
  }),
  phrase('restroom', 'everyday', {
    'en-US': 'Where is the restroom?', 'es-ES': '¿Dónde está el baño?', 'fr-FR': 'Où sont les toilettes ?', 'de-DE': 'Wo ist die Toilette?', 'pt-BR': 'Onde fica o banheiro?', 'it-IT': "Dov'è il bagno?",
    'ja-JP': 'トイレはどこですか', 'ko-KR': '화장실이 어디입니까', 'zh-CN': '洗手间在哪里', 'hi-IN': 'शौचालय कहाँ है', 'ar-SA': 'أين دورة المياه', 'ru-RU': 'Где туалет',
  }),
  phrase('cost', 'everyday', {
    'en-US': 'How much does this cost?', 'es-ES': '¿Cuánto cuesta esto?', 'fr-FR': 'Combien ça coûte ?', 'de-DE': 'Wie viel kostet das?', 'pt-BR': 'Quanto custa isto?', 'it-IT': 'Quanto costa questo?',
    'ja-JP': 'これはいくらですか', 'ko-KR': '이것은 얼마입니까', 'zh-CN': '这个多少钱', 'hi-IN': 'यह कितने का है', 'ar-SA': 'كم سعر هذا', 'ru-RU': 'Сколько это стоит',
  }),
  phrase('battery-voltage', 'engineering', {
    'en-US': 'Check the battery voltage', 'es-ES': 'Compruebe el voltaje de la batería', 'fr-FR': 'Vérifiez la tension de la batterie', 'de-DE': 'Prüfen Sie die Batteriespannung', 'pt-BR': 'Verifique a tensão da bateria', 'it-IT': 'Controllare la tensione della batteria',
    'ja-JP': 'バッテリーの電圧を確認してください', 'ko-KR': '배터리 전압을 확인하십시오', 'zh-CN': '请检查电池电压', 'hi-IN': 'बैटरी वोल्टेज जाँचें', 'ar-SA': 'تحقق من جهد البطارية', 'ru-RU': 'Проверьте напряжение батареи',
  }),
  phrase('motor-hot', 'engineering', {
    'en-US': 'The motor is overheating', 'es-ES': 'El motor se está sobrecalentando', 'fr-FR': 'Le moteur surchauffe', 'de-DE': 'Der Motor überhitzt', 'pt-BR': 'O motor está superaquecendo', 'it-IT': 'Il motore si sta surriscaldando',
    'ja-JP': 'モーターが過熱しています', 'ko-KR': '모터가 과열되고 있습니다', 'zh-CN': '电机过热了', 'hi-IN': 'मोटर ज़्यादा गरम हो रही है', 'ar-SA': 'المحرك يسخن بشكل زائد', 'ru-RU': 'Двигатель перегревается',
  }),
  phrase('calibrate', 'engineering', {
    'en-US': 'Calibrate the sensor', 'es-ES': 'Calibre el sensor', 'fr-FR': 'Calibrez le capteur', 'de-DE': 'Kalibrieren Sie den Sensor', 'pt-BR': 'Calibre o sensor', 'it-IT': 'Calibrare il sensore',
    'ja-JP': 'センサーを校正してください', 'ko-KR': '센서를 보정하십시오', 'zh-CN': '请校准传感器', 'hi-IN': 'सेंसर को कैलिब्रेट करें', 'ar-SA': 'قم بمعايرة المستشعر', 'ru-RU': 'Откалибруйте датчик',
  }),
  phrase('measure-current', 'engineering', {
    'en-US': 'Measure the current', 'es-ES': 'Mida la corriente', 'fr-FR': 'Mesurez le courant', 'de-DE': 'Messen Sie den Strom', 'pt-BR': 'Meça a corrente', 'it-IT': 'Misurare la corrente',
    'ja-JP': '電流を測定してください', 'ko-KR': '전류를 측정하십시오', 'zh-CN': '请测量电流', 'hi-IN': 'धारा मापें', 'ar-SA': 'قم بقياس التيار', 'ru-RU': 'Измерьте ток',
  }),
  phrase('stop-machine', 'engineering', {
    'en-US': 'Stop the machine', 'es-ES': 'Detenga la máquina', 'fr-FR': 'Arrêtez la machine', 'de-DE': 'Stoppen Sie die Maschine', 'pt-BR': 'Pare a máquina', 'it-IT': 'Fermare la macchina',
    'ja-JP': '機械を停止してください', 'ko-KR': '기계를 정지하십시오', 'zh-CN': '请停止机器', 'hi-IN': 'मशीन रोकें', 'ar-SA': 'أوقف الآلة', 'ru-RU': 'Остановите машину',
  }),
  phrase('torque', 'engineering', {
    'en-US': 'Torque is within range', 'es-ES': 'El par está dentro del rango', 'fr-FR': 'Le couple est dans la plage', 'de-DE': 'Das Drehmoment liegt im Bereich', 'pt-BR': 'O torque está dentro da faixa', 'it-IT': 'La coppia è nei limiti',
    'ja-JP': 'トルクは範囲内です', 'ko-KR': '토크가 범위 안에 있습니다', 'zh-CN': '扭矩在范围内', 'hi-IN': 'टॉर्क सीमा के भीतर है', 'ar-SA': 'عزم الدوران ضمن النطاق', 'ru-RU': 'Крутящий момент в пределах нормы',
  }),
  phrase('meeting', 'workplace', {
    'en-US': 'The meeting starts now', 'es-ES': 'La reunión empieza ahora', 'fr-FR': 'La réunion commence maintenant', 'de-DE': 'Die Besprechung beginnt jetzt', 'pt-BR': 'A reunião começa agora', 'it-IT': 'La riunione inizia ora',
    'ja-JP': '会議は今始まります', 'ko-KR': '회의가 지금 시작됩니다', 'zh-CN': '会议现在开始', 'hi-IN': 'बैठक अभी शुरू होती है', 'ar-SA': 'يبدأ الاجتماع الآن', 'ru-RU': 'Совещание начинается сейчас',
  }),
  phrase('review-doc', 'workplace', {
    'en-US': 'Please review this document', 'es-ES': 'Por favor, revise este documento', 'fr-FR': 'Veuillez relire ce document', 'de-DE': 'Bitte prüfen Sie dieses Dokument', 'pt-BR': 'Por favor, revise este documento', 'it-IT': 'Si prega di rivedere questo documento',
    'ja-JP': 'この文書を確認してください', 'ko-KR': '이 문서를 검토해 주십시오', 'zh-CN': '请审阅这份文件', 'hi-IN': 'कृपया इस दस्तावेज़ की समीक्षा करें', 'ar-SA': 'يرجى مراجعة هذا المستند', 'ru-RU': 'Пожалуйста, проверьте этот документ',
  }),
  phrase('deadline', 'workplace', {
    'en-US': 'The deadline is Friday', 'es-ES': 'La fecha límite es el viernes', 'fr-FR': 'La date limite est vendredi', 'de-DE': 'Die Frist ist Freitag', 'pt-BR': 'O prazo é sexta-feira', 'it-IT': 'La scadenza è venerdì',
    'ja-JP': '締め切りは金曜日です', 'ko-KR': '마감일은 금요일입니다', 'zh-CN': '截止日期是星期五', 'hi-IN': 'समय सीमा शुक्रवार है', 'ar-SA': 'الموعد النهائي يوم الجمعة', 'ru-RU': 'Срок — пятница',
  }),
  phrase('update', 'workplace', {
    'en-US': 'I will send an update', 'es-ES': 'Enviaré una actualización', 'fr-FR': "J'enverrai une mise à jour", 'de-DE': 'Ich sende ein Update', 'pt-BR': 'Vou enviar uma atualização', 'it-IT': 'Invierò un aggiornamento',
    'ja-JP': '更新を送ります', 'ko-KR': '업데이트를 보내겠습니다', 'zh-CN': '我会发送更新', 'hi-IN': 'मैं अपडेट भेजूँगा', 'ar-SA': 'سأرسل تحديثًا', 'ru-RU': 'Я отправлю обновление',
  }),
  phrase('approved', 'workplace', {
    'en-US': 'This task is approved', 'es-ES': 'Esta tarea está aprobada', 'fr-FR': 'Cette tâche est approuvée', 'de-DE': 'Diese Aufgabe ist genehmigt', 'pt-BR': 'Esta tarefa foi aprovada', 'it-IT': 'Questo compito è approvato',
    'ja-JP': 'この作業は承認されました', 'ko-KR': '이 작업은 승인되었습니다', 'zh-CN': '这项任务已批准', 'hi-IN': 'यह कार्य स्वीकृत है', 'ar-SA': 'تمت الموافقة على هذه المهمة', 'ru-RU': 'Эта задача одобрена',
  }),
  phrase('wait', 'workplace', {
    'en-US': 'Please wait a moment', 'es-ES': 'Espere un momento', 'fr-FR': 'Veuillez patienter un instant', 'de-DE': 'Bitte warten Sie einen Moment', 'pt-BR': 'Aguarde um momento', 'it-IT': 'Attendere un momento',
    'ja-JP': '少々お待ちください', 'ko-KR': '잠시만 기다려 주십시오', 'zh-CN': '请稍等', 'hi-IN': 'कृपया एक क्षण प्रतीक्षा करें', 'ar-SA': 'يرجى الانتظار لحظة', 'ru-RU': 'Пожалуйста, подождите немного',
  }),
  phrase('e-stop', 'safety', {
    'en-US': 'Emergency stop', 'es-ES': 'Parada de emergencia', 'fr-FR': "Arrêt d'urgence", 'de-DE': 'Not-Aus', 'pt-BR': 'Parada de emergência', 'it-IT': 'Arresto di emergenza',
    'ja-JP': '緊急停止', 'ko-KR': '비상 정지', 'zh-CN': '紧急停止', 'hi-IN': 'आपातकालीन रोक', 'ar-SA': 'إيقاف الطوارئ', 'ru-RU': 'Аварийная остановка',
  }),
  phrase('glasses', 'safety', {
    'en-US': 'Wear safety glasses', 'es-ES': 'Use gafas de seguridad', 'fr-FR': 'Portez des lunettes de sécurité', 'de-DE': 'Schutzbrille tragen', 'pt-BR': 'Use óculos de segurança', 'it-IT': 'Indossare occhiali di sicurezza',
    'ja-JP': '保護メガネを着用してください', 'ko-KR': '보안경을 착용하십시오', 'zh-CN': '请佩戴护目镜', 'hi-IN': 'सुरक्षा चश्मा पहनें', 'ar-SA': 'ارتدِ نظارات السلامة', 'ru-RU': 'Наденьте защитные очки',
  }),
  phrase('high-voltage', 'safety', {
    'en-US': 'High voltage', 'es-ES': 'Alto voltaje', 'fr-FR': 'Haute tension', 'de-DE': 'Hochspannung', 'pt-BR': 'Alta tensão', 'it-IT': 'Alta tensione',
    'ja-JP': '高電圧', 'ko-KR': '고전압', 'zh-CN': '高压', 'hi-IN': 'उच्च वोल्टेज', 'ar-SA': 'جهد عالٍ', 'ru-RU': 'Высокое напряжение',
  }),
  phrase('do-not-touch', 'safety', {
    'en-US': 'Do not touch', 'es-ES': 'No tocar', 'fr-FR': 'Ne pas toucher', 'de-DE': 'Nicht berühren', 'pt-BR': 'Não toque', 'it-IT': 'Non toccare',
    'ja-JP': '触らないでください', 'ko-KR': '만지지 마십시오', 'zh-CN': '请勿触摸', 'hi-IN': 'छुएँ नहीं', 'ar-SA': 'لا تلمس', 'ru-RU': 'Не трогать',
  }),
  phrase('fire-exit', 'safety', {
    'en-US': 'Fire exit', 'es-ES': 'Salida de incendios', 'fr-FR': 'Sortie de secours', 'de-DE': 'Notausgang', 'pt-BR': 'Saída de emergência', 'it-IT': 'Uscita di emergenza',
    'ja-JP': '非常口', 'ko-KR': '비상구', 'zh-CN': '安全出口', 'hi-IN': 'अग्नि निकास', 'ar-SA': 'مخرج الطوارئ', 'ru-RU': 'Пожарный выход',
  }),
  phrase('call-help', 'safety', {
    'en-US': 'Call for help', 'es-ES': 'Pida ayuda', 'fr-FR': "Appelez à l'aide", 'de-DE': 'Hilfe rufen', 'pt-BR': 'Peça ajuda', 'it-IT': 'Chiedere aiuto',
    'ja-JP': '助けを呼んでください', 'ko-KR': '도움을 요청하십시오', 'zh-CN': '请呼叫帮助', 'hi-IN': 'मदद के लिए पुकारें', 'ar-SA': 'اطلب المساعدة', 'ru-RU': 'Позовите на помощь',
  }),
  phrase('moving-parts', 'safety', {
    'en-US': 'Keep clear of moving parts', 'es-ES': 'Manténgase alejado de las piezas móviles', 'fr-FR': 'Restez à l’écart des pièces mobiles', 'de-DE': 'Abstand zu beweglichen Teilen halten', 'pt-BR': 'Mantenha distância das peças móveis', 'it-IT': 'Tenersi lontani dalle parti in movimento',
    'ja-JP': '可動部に近づかないでください', 'ko-KR': '움직이는 부품에서 떨어지십시오', 'zh-CN': '请远离运动部件', 'hi-IN': 'चलते पुर्जों से दूर रहें', 'ar-SA': 'ابتعد عن الأجزاء المتحركة', 'ru-RU': 'Держитесь подальше от движущихся частей',
  }),
  phrase('injury', 'safety', {
    'en-US': 'Report any injury immediately', 'es-ES': 'Informe cualquier lesión de inmediato', 'fr-FR': 'Signalez immédiatement toute blessure', 'de-DE': 'Jede Verletzung sofort melden', 'pt-BR': 'Relate qualquer lesão imediatamente', 'it-IT': 'Segnalare subito qualsiasi infortunio',
    'ja-JP': 'けがをしたらすぐに報告してください', 'ko-KR': '부상이 있으면 즉시 보고하십시오', 'zh-CN': '如有受伤请立即报告', 'hi-IN': 'किसी भी चोट की तुरंत सूचना दें', 'ar-SA': 'أبلغ عن أي إصابة فورًا', 'ru-RU': 'Немедленно сообщите о любой травме',
  }),
]

function phrase(id: string, category: PhraseCategory, text: Record<LanguageCode, string>): Phrase {
  return { id, category, text }
}

export function normalizePhrase(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[¿?¡!.,;:]+/g, '')
    .replace(/\s+/g, ' ')
}

export type PhraseLookup =
  | { matched: true; phrase: Phrase; sourceText: string; translated: string }
  | { matched: false }

export function lookupPhrase(input: string, source: LanguageCode, target: LanguageCode): PhraseLookup {
  const needle = normalizePhrase(input)
  if (!needle) return { matched: false }

  const inSource = PHRASES.find((item) => normalizePhrase(item.text[source]) === needle)
  const found = inSource ?? PHRASES.find((item) =>
    (Object.values(item.text) as string[]).some((text) => normalizePhrase(text) === needle),
  )
  if (!found) return { matched: false }
  return {
    matched: true,
    phrase: found,
    sourceText: found.text[source],
    translated: found.text[target],
  }
}
