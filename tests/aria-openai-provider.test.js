'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createAriaOpenAIProvider } = require('../server/aria-openai-provider');

test('OpenAI provider remains disabled by default and does not construct a client', () => {
  let constructed = false;
  class FakeOpenAI { constructor() { constructed = true; } }
  const result = createAriaOpenAIProvider({
    env: { OPENAI_API_KEY: 'secret-value' },
    OpenAIClient: FakeOpenAI
  });
  assert.equal(result.status, 'disabled');
  assert.equal(result.configured, true);
  assert.equal(result.client, null);
  assert.equal(constructed, false);
  assert.equal(JSON.stringify(result).includes('secret-value'), false);
});

test('enabled provider constructs a trusted client with host-only credentials', () => {
  let options;
  class FakeOpenAI { constructor(value) { options = value; this.chat = { completions: { create() {} } }; } }
  const result = createAriaOpenAIProvider({
    env: {
      ARIA_OPENAI_ENABLED: 'true',
      OPENAI_API_KEY: 'host-secret',
      ARIA_OPENAI_MODEL: 'gpt-test'
    },
    OpenAIClient: FakeOpenAI
  });
  assert.equal(result.status, 'configured');
  assert.equal(result.model, 'gpt-test');
  assert.deepEqual(options, { apiKey: 'host-secret' });
  assert.equal(JSON.stringify({ ...result, client: null }).includes('host-secret'), false);
});

test('enabled provider without a key reports missing credentials', () => {
  const result = createAriaOpenAIProvider({
    env: { ARIA_OPENAI_ENABLED: 'true' },
    OpenAIClient: class { constructor() { throw new Error('must not construct'); } }
  });
  assert.equal(result.status, 'missing_credentials');
  assert.equal(result.client, null);
});

test('provider model falls back to OPENAI_MODEL then a safe default', () => {
  assert.equal(createAriaOpenAIProvider({ env: { OPENAI_MODEL: 'gpt-custom' } }).model, 'gpt-custom');
  assert.equal(createAriaOpenAIProvider({ env: {} }).model, 'gpt-4.1-mini');
});
