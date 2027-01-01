'use strict';

/**
 * Credential-free tool contract for Aria's GitHub development requests.
 * A trusted host (ChatGPT/GitHub executor) supplies the execute callback.
 * This module never stores credentials and never calls GitHub or the network.
 */

const TOOL_NAMES = Object.freeze([
  'github.read_file',
  'github.list_branches',
  'github.list_pull_requests',
  'github.create_development_branch',
  'github.commit_file',
  'github.create_draft_pull_request'
]);

const WRITE_TOOLS = new Set([
  'github.create_development_branch',
  'github.commit_file',
  'github.create_draft_pull_request'
]);

function text(value, name, max) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
    throw new TypeError(name + ' must be a non-empty string of at most ' + max + ' characters');
  }
  return value.trim();
}

function branchName(value) {
  const branch = text(value, 'branch', 200);
  if (!/^(?:gantry|handoff)\/aria-[a-z0-9][a-z0-9._/-]{0,150}$/.test(branch) ||
      branch.includes('..') || branch.endsWith('/') || branch.includes('//')) {
    throw new TypeError('branch must use gantry/aria-* or handoff/aria-*');
  }
  return branch;
}

function validateToolInput(name, input = {}) {
  if (!TOOL_NAMES.includes(name)) throw new TypeError('unsupported GitHub tool');
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('tool input must be an object');
  }
  switch (name) {
    case 'github.read_file': {
      const path = text(input.path, 'path', 500);
      if (path.startsWith('/') || path.split('/').some(part => !part || part === '.' || part === '..')) {
        throw new TypeError('file path is invalid');
      }
      return { path, ref: text(input.ref || 'main', 'ref', 200) };
    }
    case 'github.list_branches':
    case 'github.list_pull_requests':
      return { state: input.state === 'all' || input.state === 'closed' ? input.state : 'open' };
    case 'github.create_development_branch':
      return { branch: branchName(input.branch), base: text(input.base || 'main', 'base', 200) };
    case 'github.commit_file': {
      const path = text(input.path, 'path', 500);
      if (path.startsWith('/') || path.split('/').some(part => !part || part === '.' || part === '..')) {
        throw new TypeError('file path is invalid');
      }
      return {
        branch: branchName(input.branch),
        path,
        content: text(input.content, 'content', 1000000),
        message: text(input.message, 'message', 200)
      };
    }
    case 'github.create_draft_pull_request':
      return {
        head: branchName(input.head),
        base: text(input.base || 'main', 'base', 200),
        title: text(input.title, 'title', 180),
        body: typeof input.body === 'string' ? input.body.slice(0, 20000) : ''
      };
    default:
      throw new TypeError('unsupported GitHub tool');
  }
}

function createAriaGitHubToolBinder({ execute, isWriteApproved } = {}) {
  if (typeof execute !== 'function') {
    throw new TypeError('trusted host executor is required');
  }

  return Object.freeze({
    tools: TOOL_NAMES,
    async invoke(name, input, context = {}) {
      const args = validateToolInput(name, input);
      if (WRITE_TOOLS.has(name)) {
        if (typeof isWriteApproved !== 'function' ||
            !(await isWriteApproved({ tool: name, args, context }))) {
          return { ok: false, status: 'approval_required', error: 'Founder approval is required for this repository write.' };
        }
      }
      const result = await execute(name, args, {
        actor: 'aria',
        context,
        draftOnly: name === 'github.create_draft_pull_request'
      });
      return { ok: true, result };
    }
  });
}

module.exports = { TOOL_NAMES, WRITE_TOOLS, validateToolInput, createAriaGitHubToolBinder };
