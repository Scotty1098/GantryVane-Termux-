'use strict';

/**
 * Safe provider readiness inventory. Reports configuration presence only;
 * never returns secret values, endpoint credentials, or environment contents.
 */
const DEFAULT_PROVIDER_DEFINITIONS = Object.freeze([
  Object.freeze({ id: 'openrouter', label: 'OpenRouter', credentialEnv: 'OPENROUTER_API_KEY', enabledEnv: 'ARIA_OPENROUTER_ENABLED' }),
  Object.freeze({ id: 'openai', label: 'OpenAI', credentialEnv: 'OPENAI_API_KEY' }),
  Object.freeze({ id: 'grok', label: 'Grok', credentialEnv: 'XAI_API_KEY' }),
  Object.freeze({ id: 'gemini', label: 'Gemini', credentialEnv: 'GEMINI_API_KEY' }),
  Object.freeze({ id: 'vanecompiler', label: 'Vanecompiler', credentialEnv: 'VANE_COMPILER_API_KEY' })
]);

function resolveAriaProviderStatuses({
  env = process.env,
  definitions = DEFAULT_PROVIDER_DEFINITIONS
} = {}) {
  if (!env || typeof env !== 'object') {
    throw new TypeError('environment map is required');
  }
  if (!Array.isArray(definitions)) {
    throw new TypeError('provider definitions must be an array');
  }

  return Object.freeze(definitions.map(definition => {
    if (!definition || typeof definition.id !== 'string' ||
        typeof definition.label !== 'string' ||
        typeof definition.credentialEnv !== 'string') {
      throw new TypeError('provider definition requires id, label, and credentialEnv');
    }
    const enabledName = definition.enabledEnv || null;
    const explicitlyDisabled = enabledName && String(env[enabledName] || '').trim().toLowerCase() === 'false';
    const configured = typeof env[definition.credentialEnv] === 'string' &&
      env[definition.credentialEnv].trim().length > 0;
    const status = explicitlyDisabled ? 'disabled' : configured ? 'configured' : 'unavailable';
    return Object.freeze({
      id: definition.id,
      label: definition.label,
      status,
      credentialPresent: configured && !explicitlyDisabled
    });
  }));
}

module.exports = {
  DEFAULT_PROVIDER_DEFINITIONS,
  resolveAriaProviderStatuses
};
