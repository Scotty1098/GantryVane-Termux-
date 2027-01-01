'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { TOOL_DEFINITIONS, registerAriaGitHubTools } = require('../server/aria-github-runtime-registration');

function bridgeStub() {
  return {
    readFile: async (path, ref) => ({ path, ref, content: 'export const ok = true;' }),
    listBranches: async () => ['main'],
    listPullRequests: async () => [],
    createDevelopmentBranch: async (branch, base) => ({ branch, base }),
    writeFileToDevelopmentBranch: async input => input,
    createDraftPullRequest: async input => ({ ...input, draft: true })
  };
}

test('registers six bounded credential-free tools with host runtime', async () => {
  const registrations = [];
  const result = registerAriaGitHubTools({
    registerTool: definition => registrations.push(definition),
    bridge: bridgeStub(),
    isWriteApproved: async () => false
  });
  assert.equal(registrations.length, 6);
  assert.deepEqual(result.registered, TOOL_DEFINITIONS.map(item => item.name));
  assert.equal(result.credentialFree, true);
  assert.equal(registrations[0].name, 'github.read_file');
  assert.equal((await registrations[0].handler({ path: 'README.md' })).ok, true);
});

test('runtime handler refuses writes without founder approval', async () => {
  const registrations = [];
  registerAriaGitHubTools({
    registerTool: definition => registrations.push(definition),
    bridge: bridgeStub(),
    isWriteApproved: async () => false
  });
  const write = registrations.find(item => item.name === 'github.create_development_branch');
  const result = await write.handler({ branch: 'gantry/aria-test' });
  assert.equal(result.ok, false);
  assert.equal(result.status, 'approval_required');
});

test('runtime registration requires host registration and trusted bridge', () => {
  assert.throws(() => registerAriaGitHubTools({ bridge: bridgeStub() }), /registerTool/);
  assert.throws(() => registerAriaGitHubTools({ registerTool() {} }), /trusted GitHub bridge/);
});

test('tool definitions reject undeclared input properties', () => {
  for (const definition of TOOL_DEFINITIONS) {
    assert.equal(definition.inputSchema.additionalProperties, false);
  }
});
