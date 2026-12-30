function isHexKey(value) {
  return typeof value === "string" && /^[a-f0-9]{64}$/i.test(value);
}

function optionalEnvStatus() {
  return {
    openai: process.env.OPENAI_API_KEY ? "configured" : "missing",
    openaiModel: process.env.OPENAI_MODEL ? "configured" : "default",
    contactsEncryption: isHexKey(process.env.GANTRY_CONTACTS_ENCRYPTION_KEY)
      ? "configured"
      : "missing",
    publicBaseUrl: process.env.PUBLIC_BASE_URL ? "configured" : "missing"
  };
}

function logOptionalEnv() {
  const status = optionalEnvStatus();

  if (status.openai === "missing") {
    console.warn(
      "Optional env OPENAI_API_KEY is missing. Personal AI chat will stay unavailable until it is set."
    );
  }

  if (!process.env.OPENAI_MODEL) {
    console.warn(
      "Optional env OPENAI_MODEL is not set. Using default model gpt-4o-mini."
    );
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
  const model = typeof process.env.OPENAI_MODEL === "string"
    ? process.env.OPENAI_MODEL.trim()
    : "";
  return model || "gpt-4o-mini";
}

module.exports = {
  isHexKey,
  optionalEnvStatus,
  logOptionalEnv,
  getOpenAIModel
};
