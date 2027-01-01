'use strict';

const MAX_SOURCE_CHARS = 1000000;
const DEFAULT_TIMEOUT_MS = 120000;

/**
 * Policy wrapper around a trusted, isolated execution service.
 * This module never spawns a shell or executes submitted code itself.
 * executeInSandbox MUST provide an ephemeral, network-disabled container/VM,
 * no production credentials, read-only base image, and strict resource limits.
 */
function createAriaProposalCheckRunner({
  executeInSandbox,
  timeoutMs = DEFAULT_TIMEOUT_MS
} = {}) {
  if (typeof executeInSandbox !== 'function') {
    throw new TypeError('trusted isolated sandbox executor is required');
  }
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1000 || timeoutMs > 600000) {
    throw new TypeError('timeoutMs must be between 1000 and 600000');
  }

  return async function runProposalChecks(proposal) {
    if (!proposal || typeof proposal !== 'object') {
      throw new TypeError('proposal context is required');
    }
    const { proposalId, branch, path, content, author } = proposal;
    if (typeof proposalId !== 'string' || typeof branch !== 'string' ||
        typeof path !== 'string' || typeof content !== 'string' ||
        typeof author !== 'string' || !content.length || content.length > MAX_SOURCE_CHARS) {
      throw new TypeError('proposal context is invalid');
    }
    if (path.startsWith('/') || path.split('/').some(part => !part || part === '.' || part === '..')) {
      throw new TypeError('proposal path is invalid');
    }
    const controller = new AbortController();
    let timeout;
    const sandboxRequest = Object.freeze({
      proposalId,
      branch,
      author,
      files: Object.freeze([Object.freeze({ path, content })]),
      network: 'disabled',
      credentials: 'none',
      filesystem: 'ephemeral',
      resourceLimits: Object.freeze({
        cpuTimeSeconds: 60,
        memoryMb: 1024,
        processCount: 32,
        fileSizeMb: 10
      }),
      signal: controller.signal
    });
    try {
      const timedOut = new Promise((_, reject) => {
        timeout = setTimeout(() => {
          controller.abort(new Error('proposal check timed out'));
          reject(new Error('proposal check timed out'));
        }, timeoutMs);
      });
      const result = await Promise.race([
        Promise.resolve().then(() => executeInSandbox(sandboxRequest)),
        timedOut
      ]);
      const passed = Boolean(result && result.passed === true);
      return Object.freeze({
        passed,
        summary: String(result && result.summary || (passed ? 'Sandbox checks passed.' : 'Sandbox checks failed.')).slice(0, 2000),
        checks: Object.freeze(Array.isArray(result && result.checks)
          ? result.checks.slice(0, 50).map(item => String(item).slice(0, 500)) : []),
        sandboxId: result && typeof result.sandboxId === 'string'
          ? result.sandboxId.slice(0, 128) : null
      });
    } finally {
      clearTimeout(timeout);
    }
  };
}

module.exports = { createAriaProposalCheckRunner, MAX_SOURCE_CHARS, DEFAULT_TIMEOUT_MS };
