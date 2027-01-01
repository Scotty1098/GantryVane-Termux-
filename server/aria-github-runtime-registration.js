'use strict';

/**
 * Registers Aria's credential-free GitHub tools with a host orchestration
 * runtime. The host supplies its own registration function and trusted
 * executor; no credentials or network client enter Aria's runtime.
 */

const { createAriaGitHubTrustedExecutor } = require('./aria-github-trusted-executor');

const TOOL_DEFINITIONS = Object.freeze([
  {
    name: 'github.read_file',
    description: 'Read one repository file at a branch, tag, or commit.',
    inputSchema: { type: 'object', additionalProperties: false, required: ['path'], properties: {
      path: { type: 'string', minLength: 1, maxLength: 500 },
      ref: { type: 'string', minLength: 1, maxLength: 200 }
    } }
  },
  {
    name: 'github.list_branches',
    description: 'List repository branches.',
    inputSchema: { type: 'object', additionalProperties: false, properties: {} }
  },
  {
    name: 'github.list_pull_requests',
    description: 'List pull requests by state.',
    inputSchema: { type: 'object', additionalProperties: false, properties: {
      state: { type: 'string', enum: ['open', 'closed', 'all'] }
    } }
  },
  {
    name: 'github.create_development_branch',
    description: 'Create an isolated Aria development branch. Requires founder approval.',
    inputSchema: { type: 'object', additionalProperties: false, required: ['branch'], properties: {
      branch: { type: 'string', pattern: '^(gantry|handoff)/aria-' },
      base: { type: 'string', minLength: 1, maxLength: 200 }
    } }
  },
  {
    name: 'github.commit_file',
    description: 'Commit a file to an isolated Aria branch. Requires founder approval.',
    inputSchema: { type: 'object', additionalProperties: false, required: ['branch', 'path', 'content', 'message'], properties: {
      branch: { type: 'string', pattern: '^(gantry|handoff)/aria-' },
      path: { type: 'string', minLength: 1, maxLength: 500 },
      content: { type: 'string', minLength: 1, maxLength: 1000000 },
      message: { type: 'string', minLength: 1, maxLength: 200 }
    } }
  },
  {
    name: 'github.create_draft_pull_request',
    description: 'Open a draft pull request from an isolated Aria branch. Requires founder approval.',
    inputSchema: { type: 'object', additionalProperties: false, required: ['head', 'title'], properties: {
      head: { type: 'string', pattern: '^(gantry|handoff)/aria-' },
      base: { type: 'string', minLength: 1, maxLength: 200 },
      title: { type: 'string', minLength: 1, maxLength: 180 },
      body: { type: 'string', maxLength: 20000 }
    } }
  }
].map(item => Object.freeze(item)));

function registerAriaGitHubTools({ registerTool, bridge, isWriteApproved } = {}) {
  if (typeof registerTool !== 'function') {
    throw new TypeError('host registerTool function is required');
  }
  const binder = createAriaGitHubTrustedExecutor({ bridge, isWriteApproved });
  const registered = [];
  for (const definition of TOOL_DEFINITIONS) {
    registerTool({
      ...definition,
      handler: (input, context) => binder.invoke(definition.name, input, context)
    });
    registered.push(definition.name);
  }
  return Object.freeze({ registered: Object.freeze(registered), credentialFree: true });
}

module.exports = { TOOL_DEFINITIONS, registerAriaGitHubTools };
