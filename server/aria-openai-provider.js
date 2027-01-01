'use strict';

/**
 * Trusted-host OpenAI provider bootstrap for Aria.
 *
 * Reads credentials only from the host environment. It never returns or logs
 * the API key, performs no network request during construction, and remains
 * disabled unless ARIA_OPENAI_ENABLED=true.
 */

function createAriaOpenAIProvider({
  env = process.env,
  OpenAIClient = null
} = {}) {
  if (!env || typeof env !== 'object') {
    throw new TypeError('host environment is required');
  }

  const enabled = String(env.ARIA_OPENAI_ENABLED || '').trim().toLowerCase() === 'true';
  const apiKey = typeof env.OPENAI_API_KEY === 'string' ? env.OPENAI_API_KEY.trim() : '';
  const model = typeof env.ARIA_OPENAI_MODEL === 'string' && env.ARIA_OPENAI_MODEL.trim()
    ? env.ARIA_OPENAI_MODEL.trim()
    : (typeof env.OPENAI_MODEL === 'string' && env.OPENAI_MODEL.trim()
      ? env.OPENAI_MODEL.trim()
      : 'gpt-4.1-mini');

  if (!enabled) {
    return Object.freeze({
      status: 'disabled',
      enabled: false,
      configured: Boolean(apiKey),
      model,
      client: null
    });
  }

  if (!apiKey) {
    return Object.freeze({
      status: 'missing_credentials',
      enabled: true,
      configured: false,
      model,
      client: null
    });
  }

  let Client = OpenAIClient;
  if (!Client) {
    const imported = require('openai');
    Client = imported.default || imported;
  }
  if (typeof Client !== 'function') {
    throw new TypeError('OpenAI client constructor is unavailable');
  }

  const client = new Client({ apiKey });
  return Object.freeze({
    status: 'configured',
    enabled: true,
    configured: true,
    model,
    client
  });
}

module.exports = { createAriaOpenAIProvider };
