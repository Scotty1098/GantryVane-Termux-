function isHexKey(value) {
  return typeof value === "string" && /^[a-f0-9]{64}$/i.test(value);
}

function optionalEnvStatus() {
  const { resolveAIConfig } = require("./ai-provider");
  const ai = resolveAIConfig();
  return {
    openai: process.env.OPENAI_API_KEY ? "configured" : "missing",
    openaiModel: process.env.OPENAI_MODEL ? "configured" : "default",
    gemini: process.env.GEMINI_API_KEY ? "configured" : "missing",
    aiProvider: ai ? ai.provider : null,
    aiModel: ai ? ai.model : null,
    contactsEncryption: isHexKey(process.env.GANTRY_CONTACTS_ENCRYPTION_KEY)
      ? "configured"
      : "missing",
    publicBaseUrl: process.env.PUBLIC_BASE_URL ? "configured" : "missing"
  };
}

function logOptionalEnv() {
  const status = optionalEnvStatus();

  if (!status.aiProvider) {
    console.warn(
      "Optional env GEMINI_API_KEY or OPENAI_API_KEY is missing. Personal AI chat will stay unavailable until one is set."
    );
  } else {
    console.log("AI provider: " + status.aiProvider + " (" + status.aiModel + ")");
  }

  if (status.contactsEncryption === "missing") {
    console.warn(
      "Optional env GANTRY_CONTACTS_ENCRYPTION_KEY is missing or invalid. Phone contact import is disabled until a 64-character hex key is set."
    );
  }

  if (!process.env.DATA_DIR) {
    console.warn(
      "Optional env DATA_DIR is not set. Using the local ./data directory."
    );
  }
}

function getOpenAIModel() {
  const { getAIModel } = require("./ai-provider");
  return getAIModel();
}

module.exports = {
  isHexKey,
  optionalEnvStatus,
  logOptionalEnv,
  getOpenAIModel
};
