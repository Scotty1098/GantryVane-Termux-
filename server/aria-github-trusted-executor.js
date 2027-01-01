'use strict';

/**
 * Trusted-host adapter between the credential-free Aria binder and the
 * server-side GitHub bridge. The bridge instance and its credential remain
 * in the trusted host; never pass this adapter or bridge object to Aria.
 */

const { createAriaGitHubToolBinder } = require('./aria-github-tool-binder');

function createAriaGitHubTrustedExecutor({ bridge, isWriteApproved } = {}) {
  if (!bridge) throw new TypeError('trusted GitHub bridge is required');
  const requiredMethods = [
    'readFile',
    'listBranches',
    'listPullRequests',
    'createDevelopmentBranch',
    'writeFileToDevelopmentBranch',
    'createDraftPullRequest'
  ];
  for (const method of requiredMethods) {
    if (typeof bridge[method] !== 'function') {
      throw new TypeError('trusted GitHub bridge is missing ' + method);
    }
  }

  const execute = async (tool, args) => {
    switch (tool) {
      case 'github.read_file':
        return bridge.readFile(args.path, args.ref);
      case 'github.list_branches':
        return bridge.listBranches();
      case 'github.list_pull_requests':
        return bridge.listPullRequests({ state: args.state });
      case 'github.create_development_branch':
        return bridge.createDevelopmentBranch(args.branch, args.base);
      case 'github.commit_file':
        return bridge.writeFileToDevelopmentBranch({
          branch: args.branch,
          path: args.path,
          content: args.content,
          message: args.message
        });
      case 'github.create_draft_pull_request':
        return bridge.createDraftPullRequest({
          head: args.head,
          base: args.base,
          title: args.title,
          body: args.body
        });
      default:
        throw new TypeError('unsupported GitHub tool');
    }
  };

  return createAriaGitHubToolBinder({ execute, isWriteApproved });
}

module.exports = { createAriaGitHubTrustedExecutor };
