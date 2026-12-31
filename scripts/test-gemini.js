"use strict";

const OpenAI = require("openai");

const apiKey = typeof process.env.GEMINI_API_KEY === "string"
  ? process.env.GEMINI_API_KEY.trim()
  : "";
const model = typeof process.env.GEMINI_MODEL === "string" && process.env.GEMINI_MODEL.trim()
  ? process.env.GEMINI_MODEL.trim()
  : "gemini-3.5-flash-lite";

if (!apiKey) {
  console.error("GEMINI_API_KEY is missing. Add it to the root .env file or export it in this shell.");
  process.exit(1);
}

async function main() {
  const client = new OpenAI({
    apiKey,
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/"
  });

  try {
    const response = await client.chat.completions.create({
      model,
      messages: [
        { role: "user", content: "Reply with exactly: GANTRY_GEMINI_OK" }
      ]
    });

    const output = response?.choices?.[0]?.message?.content;
    if (typeof output !== "string" || !output.trim()) {
      throw new Error("Gemini returned an empty response.");
    }

    console.log("Gemini API connection: SUCCESS");
    console.log("Model:", model);
    console.log("Reply:", output.trim());
  } catch (error) {
    const status = error?.status || error?.statusCode || "unknown";
    console.error("Gemini API connection: FAILED");
    console.error("HTTP status:", status);
    console.error("Reason:", String(error?.message || "Unknown provider error").slice(0, 500));
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error("Gemini smoke test failed:", String(error?.message || error).slice(0, 500));
  process.exitCode = 1;
});
