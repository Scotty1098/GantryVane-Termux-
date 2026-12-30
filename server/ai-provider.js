const OpenAI = require("openai");

const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai/";
const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";

function trimEnv(name) {
  const value = process.env[name];
  return typeof value === "string" ? value.trim() : "";
}

function resolveAIConfig() {
  const overrideKey = trimEnv("AI_API_KEY");
  const overrideBase = trimEnv("AI_BASE_URL");
  const overrideModel = trimEnv("AI_MODEL");
  const geminiKey = trimEnv("GEMINI_API_KEY");
  const openaiKey = trimEnv("OPENAI_API_KEY");

  if (overrideKey) {
    const geminiLike = /generativelanguage\.googleapis\.com/i.test(overrideBase);
    return {
      provider: geminiLike ? "gemini" : "custom",
      apiKey: overrideKey,
      baseURL: overrideBase || undefined,
      model: overrideModel || (geminiLike ? DEFAULT_GEMINI_MODEL : DEFAULT_OPENAI_MODEL)
    };
  }

  if (geminiKey) {
    return {
      provider: "gemini",
      apiKey: geminiKey,
      baseURL: overrideBase || GEMINI_BASE_URL,
      model: overrideModel || trimEnv("GEMINI_MODEL") || DEFAULT_GEMINI_MODEL
    };
  }

  if (openaiKey) {
    return {
      provider: "openai",
      apiKey: openaiKey,
      baseURL: overrideBase || undefined,
      model: overrideModel || trimEnv("OPENAI_MODEL") || DEFAULT_OPENAI_MODEL
    };
  }

  return null;
}

function isAIConfigured() {
  return Boolean(resolveAIConfig());
}

function getAIModel() {
  const config = resolveAIConfig();
  return config ? config.model : DEFAULT_OPENAI_MODEL;
}

function createAIClient() {
  const config = resolveAIConfig();
  if (!config) return null;
  const options = { apiKey: config.apiKey };
  if (config.baseURL) options.baseURL = config.baseURL;
  return {
    ...config,
    client: new OpenAI({ ...options, timeout: 30000 })
  };
}

function messageText(message) {
  if (!message || typeof message !== "object") return "";
  // Gemini may attach extra_content.google.thought_signature. Ignore it and keep the visible text.
  const content = message.content;
  if (typeof content === "string") return content.trim();
  if (!Array.isArray(content)) return "";
  return content
    .map(part => {
      if (typeof part === "string") return part;
      if (part && typeof part.text === "string") return part.text;
      return "";
    })
    .join("")
    .trim();
}

async function completeChat({ instructions, input }) {
  const active = createAIClient();
  if (!active) {
    const error = new Error("AI is not configured");
    error.status = 503;
    throw error;
  }

  const messages = [];
  if (instructions) messages.push({ role: "system", content: String(instructions) });
  for (const item of input || []) {
    if (!item || typeof item.content !== "string") continue;
    messages.push({
      role: item.role === "assistant" ? "assistant" : "user",
      content: item.content
    });
  }

  const response = await active.client.chat.completions.create({
    model: active.model,
    messages
  }, { timeout: 30000 });

  return messageText(response && response.choices && response.choices[0]
    ? response.choices[0].message
    : null);
}

module.exports = {
  GEMINI_BASE_URL,
  DEFAULT_GEMINI_MODEL,
  resolveAIConfig,
  isAIConfigured,
  getAIModel,
  createAIClient,
  completeChat,
  messageText
};
