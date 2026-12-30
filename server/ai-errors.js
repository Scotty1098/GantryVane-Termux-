const { isAIConfigured } = require("./ai-provider");

function classifyAIError(error) {
  const status = Number(error && (error.status || error.statusCode)) || null;
  const code = String((error && (error.code || error.error?.code)) || "").toLowerCase();
  const type = String((error && (error.type || error.error?.type)) || "").toLowerCase();
  const message = String((error && error.message) || "").toLowerCase();
  const combined = [code, type, message].join(" ");

  if (
    status === 429 ||
    combined.includes("rate limit") ||
    combined.includes("resource_exhausted") ||
    combined.includes("too many requests")
  ) {
    return {
      httpStatus: 429,
      cause: "rate_limited",
      userMessage: "AI is busy, try again in a minute."
    };
  }

  if (
    combined.includes("credit_balance_exhausted") ||
    combined.includes("insufficient_quota") ||
    combined.includes("billing") ||
    combined.includes("exceeded your current quota") ||
    combined.includes("needs credits")
  ) {
    return {
      httpStatus: 503,
      cause: "credit_balance_exhausted",
      userMessage: "AI is temporarily unavailable — the AI account needs credits."
    };
  }

  if (
    status === 401 ||
    combined.includes("invalid_api_key") ||
    combined.includes("incorrect api key") ||
    combined.includes("invalid api key")
  ) {
    return {
      httpStatus: 503,
      cause: "invalid_api_key",
      userMessage: "AI is temporarily unavailable — the AI account key is invalid or missing."
    };
  }

  if (!isAIConfigured()) {
    return {
      httpStatus: 503,
      cause: "not_configured",
      userMessage: "AI is temporarily unavailable — the AI service is not configured."
    };
  }

  return {
    httpStatus: 502,
    cause: "provider_error",
    userMessage: "AI is temporarily unavailable. Please try again later."
  };
}

function logAIError(scope, error) {
  const classified = classifyAIError(error);
  console.error(scope, {
    cause: classified.cause,
    name: error && error.name ? error.name : "Error",
    status: error && (error.status || error.statusCode) || null,
    code: error && error.code ? error.code : null,
    type: error && error.type ? error.type : null,
    requestId: error && (error.requestID || error.request_id) || null,
    message: String((error && error.message) || "No message").slice(0, 400)
  });
  return classified;
}

function sendAIError(res, error, scope) {
  const classified = logAIError(scope, error);
  return res.status(classified.httpStatus).json({
    success: false,
    error: classified.userMessage
  });
}

module.exports = {
  classifyAIError,
  logAIError,
  sendAIError
};
