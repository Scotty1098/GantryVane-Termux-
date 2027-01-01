'use strict';

/**
 * Trusted-host clients for providers exposing the OpenAI chat-completions
 * compatibility surface. Vanecompiler is intentionally injection-only until
 * its supported API contract is supplied by the host.
 */
const PROVIDERS = Object.freeze({
  openrouter: Object.freeze({ credentialEnv: 'OPENROUTER_API_KEY', modelEnv: 'ARIA_OPENROUTER_MODEL', fallbackModel: 'openai/gpt-4.1-mini', baseURL: 'https://openrouter.ai/api/v1' }),
  openai: Object.freeze({ credentialEnv: 'OPENAI_API_KEY', modelEnv: 'ARIA_OPENAI_MODEL', fallbackModel: 'gpt-4.1-mini' }),
  grok: Object.freeze({ credentialEnv: 'XAI_API_KEY', modelEnv: 'ARIA_GROK_MODEL', fallbackModel: 'grok-3-mini', baseURL: 'https://api.x.ai/v1' }),
  gemini: Object.freeze({ credentialEnv: 'GEMINI_API_KEY', modelEnv: 'ARIA_GEMINI_MODEL', fallbackModel: 'gemini-2.5-flash', baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/' })
});

function createAriaProviderClients({ env = process.env, OpenAIClient = null, injectedClients = {} } = {}) {
  if (!env || typeof env !== 'object') throw new TypeError('host environment is required');
  if (!injectedClients || typeof injectedClients !== 'object' || Array.isArray(injectedClients)) {
    throw new TypeError('injectedClients must be an object');
  }
  const clients = Object.create(null);
  const models = Object.create(null);
  const statuses = Object.create(null);

  for (const [id, definition] of Object.entries(PROVIDERS)) {
    const enabled = String(env['ARIA_' + id.toUpperCase() + '_ENABLED'] || '').trim().toLowerCase() === 'true';
    const apiKey = typeof env[definition.credentialEnv] === 'string' ? env[definition.credentialEnv].trim() : '';
    const injected = injectedClients[id] || null;
    const modelValue = env[definition.modelEnv];
    const model = typeof modelValue === 'string' && modelValue.trim() ? modelValue.trim() : definition.fallbackModel;
    models[id] = model;

    if (injected) {
      clients[id] = injected;
      statuses[id] = 'injected';
      continue;
    }
    if (!enabled) {
      statuses[id] = 'disabled';
      continue;
    }
    if (!apiKey) {
      statuses[id] = 'missing_credentials';
      continue;
    }

    let Client = OpenAIClient;
    if (!Client) {
      const imported = require('openai');
      Client = imported.default || imported;
    }
    if (typeof Client !== 'function') throw new TypeError('OpenAI-compatible SDK constructor is unavailable');
    const options = { apiKey };
    if (definition.baseURL) options.baseURL = definition.baseURL;
    clients[id] = new Client(options);
    statuses[id] = 'configured';
  }

  if (injectedClients.vanecompiler) {
    clients.vanecompiler = injectedClients.vanecompiler;
    statuses.vanecompiler = 'injected';
  } else {
    statuses.vanecompiler = String(env.ARIA_VANECOMPILER_ENABLED || '').toLowerCase() === 'true'
      ? (env.VANE_COMPILER_API_KEY ? 'adapter_required' : 'missing_credentials')
      : 'disabled';
  }

  return Object.freeze({
    clients: Object.freeze(clients),
    models: Object.freeze(models),
    statuses: Object.freeze(statuses)
  });
}

module.exports = { PROVIDERS, createAriaProviderClients };
