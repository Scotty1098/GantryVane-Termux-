'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  DEFAULT_PROVIDER_DEFINITIONS,
  resolveAriaProviderStatuses
} = require('../server/aria-provider-registry');

test('provider inventory reports configured and unavailable without exposing credentials', () => {
  const secret = 'never-return-this-secret';
  const statuses = resolveAriaProviderStatuses({
    env: { OPENAI_API_KEY: secret, GEMINI_API_KEY: '   ' }
  });
  assert.deepEqual(statuses.map(item => [item.id, item.status]), [
    ['openrouter', 'unavailable'],
    ['openai', 'configured'],
    ['grok', 'unavailable'],
    ['gemini', 'unavailable'],
    ['vanecompiler', 'unavailable']
  ]);
  assert.equal(JSON.stringify(statuses).includes(secret), false);
  assert.equal(statuses[1].credentialPresent, true);
});

test('provider can be explicitly disabled even when credentials are present', () => {
  const statuses = resolveAriaProviderStatuses({
    env: { PROVIDER_ENABLED: 'false', PROVIDER_KEY: 'present' },
    definitions: [{
      id: 'test-provider',
      label: 'Test Provider',
      credentialEnv: 'PROVIDER_KEY',
      enabledEnv: 'PROVIDER_ENABLED'
    }]
  });
  assert.equal(statuses[0].status, 'disabled');
  assert.equal(statuses[0].credentialPresent, false);
});

test('provider definitions are validated', () => {
  assert.equal(DEFAULT_PROVIDER_DEFINITIONS.length, 5);
  assert.throws(() => resolveAriaProviderStatuses({ env: {}, definitions: [{}] }), /requires/);
  assert.throws(() => resolveAriaProviderStatuses({ env: {}, definitions: {} }), /array/);
});
