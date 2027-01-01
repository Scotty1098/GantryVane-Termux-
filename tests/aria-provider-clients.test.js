'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createAriaProviderClients } = require('../server/aria-provider-clients');

test('creates only explicitly enabled OpenAI-compatible provider clients', () => {
  const constructed = [];
  class FakeClient {
    constructor(options) { constructed.push(options); }
  }
  const result = createAriaProviderClients({
    env: {
      ARIA_OPENROUTER_ENABLED: 'true',
      OPENROUTER_API_KEY: 'router-secret',
      ARIA_GROK_ENABLED: 'true',
      XAI_API_KEY: 'grok-secret',
      ARIA_GEMINI_ENABLED: 'true',
      GEMINI_API_KEY: 'gemini-secret',
      ARIA_GEMINI_MODEL: 'gemini-test',
      OPENAI_API_KEY: 'openai-secret'
    },
    OpenAIClient: FakeClient
  });
  assert.equal(result.statuses.openrouter, 'configured');
  assert.equal(result.models.openrouter, 'openai/gpt-4.1-mini');
  assert.equal(result.statuses.grok, 'configured');
  assert.equal(result.statuses.gemini, 'configured');
  assert.equal(result.statuses.openai, 'disabled');
  assert.equal(result.models.gemini, 'gemini-test');
  assert.equal(constructed.length, 3);
  assert.equal(constructed[0].baseURL, 'https://openrouter.ai/api/v1');
  assert.equal(constructed[0].baseURL, 'https://api.x.ai/v1');
  assert.equal(constructed[1].baseURL, 'https://generativelanguage.googleapis.com/v1beta/openai/');
  assert.equal(JSON.stringify(result).includes('secret'), false);
});

test('supports injected Vanecompiler adapter without assuming its API format', () => {
  const adapter = { run: async () => 'ok' };
  const result = createAriaProviderClients({ env: {}, injectedClients: { vanecompiler: adapter } });
  assert.equal(result.clients.vanecompiler, adapter);
  assert.equal(result.statuses.vanecompiler, 'injected');
});

test('reports enabled providers with absent credentials without constructing clients', () => {
  const result = createAriaProviderClients({
    env: { ARIA_GROK_ENABLED: 'true' },
    OpenAIClient: class { constructor() { throw new Error('must not construct'); } }
  });
  assert.equal(result.statuses.grok, 'missing_credentials');
});
