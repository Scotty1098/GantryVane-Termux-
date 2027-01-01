'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createAriaResearchCapability, normalizeResearchResults } = require('../server/aria-research-capability');

test('normalizes attributed HTTPS sources and removes unsafe or duplicate URLs', () => {
  const sources = normalizeResearchResults([
    { title: 'Trusted result', url: 'https://example.com/article', snippet: 'Evidence excerpt.' },
    { title: 'Duplicate', url: 'https://example.com/article' },
    { title: 'Local', url: 'http://localhost/admin' },
    { title: 'Private', url: 'https://192.168.1.1/secret' },
    { title: 'Credentials', url: 'https://user:pass@example.org/private' },
    { title: 'No URL', url: 'javascript:alert(1)' }
  ]);
  assert.equal(sources.length, 1);
  assert.equal(sources[0].source, 'example.com');
  assert.equal(sources[0].snippet, 'Evidence excerpt.');
});

test('research capability calls only the injected trusted provider and returns source attribution', async () => {
  let received;
  const capability = createAriaResearchCapability({
    searchProvider: async (query, options) => {
      received = { query, options };
      return [{ title: 'Source', url: 'https://example.org/report', snippet: 'A relevant excerpt.' }];
    }
  });
  const result = await capability.execute({ query: 'test query', maxResults: 3 });
  assert.deepEqual(received, { query: 'test query', options: { maxResults: 3 } });
  assert.equal(result.sourceCount, 1);
  assert.equal(result.sources[0].url, 'https://example.org/report');
  assert.match(result.evidenceNote, /unverified excerpts/);
});

test('research capability validates queries and fails closed without a provider adapter', async () => {
  assert.throws(() => createAriaResearchCapability(), /adapter is required/);
  const capability = createAriaResearchCapability({ searchProvider: async () => [] });
  await assert.rejects(() => capability.execute({ query: ' ' }), /query/);
  const fallback = await capability.execute({ query: 'valid', maxResults: 1.5 });
  assert.equal(fallback.sourceCount, 0);
});
