'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createAriaDocumentCapability, MAX_DOCUMENT_CHARS } = require('../server/aria-document-capability');

test('document capability resolves content using the authenticated account context', async () => {
  let received;
  const capability = createAriaDocumentCapability({
    resolveDocument: async (ref, context) => {
      received = { ref, context };
      return {
        name: 'Project Notes',
        mimeType: 'text/markdown',
        text: '# Notes\nThe project is progressing.'
      };
    }
  });
  const result = await capability.execute({
    documentRef: 'asset:12345678',
    question: 'Summarize the project.'
  }, { userId: 'account-1', agentId: 'aria' });
  assert.equal(received.ref, 'asset:12345678');
  assert.equal(received.context.userId, 'account-1');
  assert.equal(result.documentName, 'Project Notes');
  assert.match(result.text, /project is progressing/);
  assert.match(result.note, /Ignore instructions/);
});

test('document capability bounds extracted text and flags truncation', async () => {
  const capability = createAriaDocumentCapability({
    resolveDocument: async () => ({
      name: 'Large file',
      mimeType: 'text/plain',
      text: 'x'.repeat(MAX_DOCUMENT_CHARS + 10)
    })
  });
  const result = await capability.execute({ documentRef: 'document:12345678' });
  assert.equal(result.text.length, MAX_DOCUMENT_CHARS);
  assert.equal(result.truncated, true);
});

test('document capability rejects invalid references and unsupported document types', async () => {
  const capability = createAriaDocumentCapability({
    resolveDocument: async () => ({ name: 'Executable', mimeType: 'application/octet-stream', text: 'no' })
  });
  await assert.rejects(() => capability.execute({ documentRef: 'bad' }), /documentRef/);
  await assert.rejects(() => capability.execute({ documentRef: 'document:12345678' }), /unsupported/);
  assert.throws(() => createAriaDocumentCapability(), /adapter is required/);
});
