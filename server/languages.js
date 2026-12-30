const LANGUAGES = [
  { id: "en", name: "English", speech: "en-US" },
  { id: "zh", name: "Chinese", speech: "zh-CN" },
  { id: "hi", name: "Hindi", speech: "hi-IN" },
  { id: "es", name: "Spanish", speech: "es-ES" },
  { id: "fr", name: "French", speech: "fr-FR" },
  { id: "ar", name: "Arabic", speech: "ar-SA" },
  { id: "bn", name: "Bengali", speech: "bn-BD" },
  { id: "pt", name: "Portuguese", speech: "pt-BR" },
  { id: "ru", name: "Russian", speech: "ru-RU" },
  { id: "ur", name: "Urdu", speech: "ur-PK" },
  { id: "id", name: "Indonesian", speech: "id-ID" },
  { id: "de", name: "German", speech: "de-DE" },
  { id: "ja", name: "Japanese", speech: "ja-JP" },
  { id: "sw", name: "Swahili", speech: "sw-KE" },
  { id: "mr", name: "Marathi", speech: "mr-IN" },
  { id: "te", name: "Telugu", speech: "te-IN" },
  { id: "tr", name: "Turkish", speech: "tr-TR" },
  { id: "ta", name: "Tamil", speech: "ta-IN" },
  { id: "vi", name: "Vietnamese", speech: "vi-VN" },
  { id: "ko", name: "Korean", speech: "ko-KR" },
  { id: "it", name: "Italian", speech: "it-IT" },
  { id: "fa", name: "Persian", speech: "fa-IR" },
  { id: "pl", name: "Polish", speech: "pl-PL" },
  { id: "uk", name: "Ukrainian", speech: "uk-UA" },
  { id: "nl", name: "Dutch", speech: "nl-NL" },
  { id: "th", name: "Thai", speech: "th-TH" },
  { id: "gu", name: "Gujarati", speech: "gu-IN" },
  { id: "kn", name: "Kannada", speech: "kn-IN" },
  { id: "ml", name: "Malayalam", speech: "ml-IN" },
  { id: "pa", name: "Punjabi", speech: "pa-IN" },
  { id: "ro", name: "Romanian", speech: "ro-RO" },
  { id: "el", name: "Greek", speech: "el-GR" },
  { id: "cs", name: "Czech", speech: "cs-CZ" },
  { id: "hu", name: "Hungarian", speech: "hu-HU" },
  { id: "sv", name: "Swedish", speech: "sv-SE" },
  { id: "he", name: "Hebrew", speech: "he-IL" },
  { id: "fi", name: "Finnish", speech: "fi-FI" },
  { id: "da", name: "Danish", speech: "da-DK" },
  { id: "no", name: "Norwegian", speech: "nb-NO" },
  { id: "fil", name: "Filipino", speech: "fil-PH" },
  { id: "ms", name: "Malay", speech: "ms-MY" },
  { id: "ne", name: "Nepali", speech: "ne-NP" }
];

function languageByNameOrId(value) {
  const needle = String(value || "").trim().toLowerCase();
  if (!needle) return null;
  return LANGUAGES.find(item =>
    item.id === needle ||
    item.name.toLowerCase() === needle ||
    item.speech.toLowerCase() === needle
  ) || null;
}

function replyLanguageInstruction(value) {
  const language = languageByNameOrId(value);
  if (!language || language.id === "en") return "";
  return " Reply entirely in " + language.name + ", using that language's normal writing system.";
}

module.exports = { LANGUAGES, languageByNameOrId, replyLanguageInstruction };
