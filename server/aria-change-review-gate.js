'use strict';

const crypto = require('crypto');

const MAX_PATCH_CHARS = 1000000;
const STATUSES = new Set(['pending_review', 'ready_for_approval', 'approved', 'rejected', 'applied']);

function bounded(value, name, max) {
  if (typeof value !== 'string' || !value.trim() || value.length > max) {
    throw new TypeError(name + ' must be a non-empty string of at most ' + max + ' characters');
  }
  return value;
}

/**
 * Stages proposed repository changes, records attributed specialist reviews,
 * and requires an explicit founder approval before the injected write executor
 * can run. This module does not write to GitHub by itself.
 */
function createAriaChangeReviewGate({ executeApprovedChange = null, runProposalChecks = null, audit = () => {}, authorizedAgentIds = [] } = {}) {
  if (executeApprovedChange !== null && typeof executeApprovedChange !== 'function') {
    throw new TypeError('executeApprovedChange must be a trusted host function');
  }
  if (typeof audit !== 'function') throw new TypeError('audit callback is required');
  if (runProposalChecks !== null && typeof runProposalChecks !== 'function') {
    throw new TypeError('runProposalChecks must be a trusted host function');
  }

  if (!Array.isArray(authorizedAgentIds) || authorizedAgentIds.some(id => typeof id !== 'string')) {
    throw new TypeError('authorizedAgentIds must be an array of agent IDs');
  }
  const authorizedAgents = new Set(authorizedAgentIds);
  const proposals = new Map();

  function propose({ id, branch, path, content, message, author = 'aria' } = {}) {
    const proposalId = id || 'change-' + crypto.randomUUID();
    if (typeof proposalId !== 'string' || !/^[a-z][a-z0-9-]{2,100}$/.test(proposalId)) {
      throw new TypeError('proposal id is invalid');
    }
    if (proposals.has(proposalId)) throw new Error('proposal already exists');
    bounded(branch, 'branch', 200);
    if (!/^(gantry|handoff)\/aria-[a-z0-9][a-z0-9._/-]{0,150}$/.test(branch) ||
        branch.includes('..') || branch.includes('//') || branch.endsWith('/')) {
      throw new TypeError('proposal branch must be an isolated Aria development branch');
    }
    bounded(path, 'path', 500);
    if (path.startsWith('/') || path.split('/').some(part => !part || part === '.' || part === '..')) {
      throw new TypeError('proposal path is invalid');
    }
    bounded(content, 'content', MAX_PATCH_CHARS);
    bounded(message, 'message', 200);
    bounded(author, 'author', 100);
    const proposal = {
      id: proposalId, branch, path, content, message, author,
      status: 'pending_review', reviews: [], createdAt: new Date().toISOString(),
      approval: null, appliedAt: null, checks: null
    };
    proposals.set(proposalId, proposal);
    audit({ action: 'change_proposed', proposalId, branch, path, author });
    return snapshot(proposal);
  }

  function stageAgentPatch({ agentId, branch, path, content, message, id } = {}) {
    if (!authorizedAgents.has(agentId)) {
      return Object.freeze({ ok: false, status: 'agent_not_authorized_to_propose' });
    }
    const staged = propose({ id, branch, path, content, message, author: agentId });
    audit({ action: 'agent_patch_staged', proposalId: staged.id, agentId });
    return Object.freeze({ ok: true, proposal: staged });
  }

  function snapshot(proposal) {
    return Object.freeze({
      id: proposal.id, branch: proposal.branch, path: proposal.path,
      message: proposal.message, author: proposal.author, status: proposal.status,
      reviews: Object.freeze(proposal.reviews.map(item => Object.freeze({ ...item }))),
      checks: proposal.checks ? Object.freeze({ ...proposal.checks, checks: Object.freeze([...proposal.checks.checks]) }) : null,
      createdAt: proposal.createdAt, appliedAt: proposal.appliedAt
    });
  }

  function recordReview(proposalId, { reviewer, verdict, summary, findings = [] } = {}) {
    const proposal = proposals.get(proposalId);
    if (!proposal) return Object.freeze({ ok: false, status: 'proposal_not_found' });
    if (proposal.status !== 'pending_review') {
      return Object.freeze({ ok: false, status: 'review_closed' });
    }
    bounded(reviewer, 'reviewer', 100);
    if (!['approve', 'request_changes', 'abstain'].includes(verdict)) {
      throw new TypeError('review verdict is invalid');
    }
    bounded(summary, 'summary', 5000);
    if (!Array.isArray(findings) || findings.length > 50 ||
        findings.some(item => typeof item !== 'string' || item.length > 1000)) {
      throw new TypeError('review findings are invalid');
    }
    if (proposal.reviews.some(item => item.reviewer === reviewer)) {
      throw new Error('reviewer has already reviewed this proposal');
    }
    proposal.reviews.push({ reviewer, verdict, summary, findings: [...findings], createdAt: new Date().toISOString() });
    audit({ action: 'change_review_recorded', proposalId, reviewer, verdict });
    return Object.freeze({ ok: true, proposal: snapshot(proposal) });
  }

  function detectConflicts(proposalId) {
    const proposal = proposals.get(proposalId);
    if (!proposal) return Object.freeze({ ok: false, status: 'proposal_not_found' });
    const conflicts = [...proposals.values()]
      .filter(other => other.id !== proposal.id && other.branch === proposal.branch &&
        other.path === proposal.path && other.status !== 'rejected' && other.status !== 'applied')
      .map(other => Object.freeze({
        proposalId: other.id,
        author: other.author,
        status: other.status,
        sameContent: other.content === proposal.content
      }));
    return Object.freeze({ ok: true, proposalId, conflicts: Object.freeze(conflicts),
      hasConflicts: conflicts.length > 0 });
  }

  function compareProposals(proposalIds) {
    if (!Array.isArray(proposalIds) || proposalIds.length < 2 || proposalIds.length > 12 ||
        new Set(proposalIds).size !== proposalIds.length) {
      throw new TypeError('proposalIds must contain 2 to 12 unique IDs');
    }
    const selected = proposalIds.map(id => proposals.get(id));
    if (selected.some(item => !item)) return Object.freeze({ ok: false, status: 'proposal_not_found' });
    const paths = new Set(selected.map(item => item.path));
    return Object.freeze({
      ok: true,
      sameTarget: paths.size === 1 && selected.every(item => item.branch === selected[0].branch),
      proposals: Object.freeze(selected.map(item => Object.freeze({
        id: item.id, author: item.author, branch: item.branch, path: item.path,
        status: item.status,
        contentHash: crypto.createHash('sha256').update(item.content).digest('hex'),
        content: item.content
      })))
    });
  }

  async function runChecks(proposalId) {
    const proposal = proposals.get(proposalId);
    if (!proposal) return Object.freeze({ ok: false, status: 'proposal_not_found' });
    if (!runProposalChecks) return Object.freeze({ ok: false, status: 'check_runner_unavailable' });
    const result = await runProposalChecks(Object.freeze({
      branch: proposal.branch, path: proposal.path, content: proposal.content,
      proposalId, author: proposal.author
    }));
    const passed = Boolean(result && result.passed === true);
    proposal.checks = Object.freeze({
      passed,
      summary: String(result && result.summary || '').slice(0, 2000),
      checks: Array.isArray(result && result.checks)
        ? result.checks.slice(0, 50).map(item => String(item).slice(0, 500)) : [],
      completedAt: new Date().toISOString()
    });
    audit({ action: 'change_checks_completed', proposalId, passed });
    return Object.freeze({ ok: passed, status: passed ? 'checks_passed' : 'checks_failed', checks: proposal.checks });
  }

  function prepareApproval(proposalId, { requiredReviewers = 2 } = {}) {
    const proposal = proposals.get(proposalId);
    if (!proposal) return Object.freeze({ ok: false, status: 'proposal_not_found' });
    if (!Number.isInteger(requiredReviewers) || requiredReviewers < 1 || requiredReviewers > 12) {
      throw new TypeError('requiredReviewers must be between 1 and 12');
    }
    if (runProposalChecks && (!proposal.checks || proposal.checks.passed !== true)) {
      return Object.freeze({ ok: false, status: 'checks_required_or_failed' });
    }
    const conflictReport = detectConflicts(proposalId);
    if (conflictReport.hasConflicts) {
      return Object.freeze({ ok: false, status: 'proposal_conflict', conflicts: conflictReport.conflicts });
    }
    const substantive = proposal.reviews.filter(item => item.verdict !== 'abstain');
    const changesRequested = substantive.some(item => item.verdict === 'request_changes');
    const approvals = substantive.filter(item => item.verdict === 'approve');
    if (changesRequested || approvals.length < requiredReviewers) {
      return Object.freeze({
        ok: false,
        status: changesRequested ? 'changes_requested' : 'reviews_incomplete',
        approvals: approvals.length,
        requiredReviewers
      });
    }
    proposal.status = 'ready_for_approval';
    audit({ action: 'change_ready_for_founder_approval', proposalId });
    return Object.freeze({ ok: true, proposal: snapshot(proposal) });
  }

  async function approveAndApply(proposalId, { approvedBy, explicitApproval = false } = {}) {
    const proposal = proposals.get(proposalId);
    if (!proposal) return Object.freeze({ ok: false, status: 'proposal_not_found' });
    if (proposal.status !== 'ready_for_approval') {
      return Object.freeze({ ok: false, status: 'not_ready_for_approval' });
    }
    if (explicitApproval !== true) {
      return Object.freeze({ ok: false, status: 'explicit_founder_approval_required' });
    }
    bounded(approvedBy, 'approvedBy', 100);
    if (!executeApprovedChange) {
      return Object.freeze({ ok: false, status: 'trusted_write_executor_unavailable' });
    }
    proposal.status = 'approved';
    proposal.approval = { approvedBy, approvedAt: new Date().toISOString() };
    audit({ action: 'change_founder_approved', proposalId, approvedBy });
    try {
      const result = await executeApprovedChange(Object.freeze({
        branch: proposal.branch, path: proposal.path, content: proposal.content,
        message: proposal.message, proposalId, approvedBy
      }));
      proposal.status = 'applied';
      proposal.appliedAt = new Date().toISOString();
      audit({ action: 'change_applied', proposalId, approvedBy });
      return Object.freeze({ ok: true, status: 'applied', result, proposal: snapshot(proposal) });
    } catch (error) {
      // A failed host write is not reported as applied. Require a fresh approval
      // before any retry, and expose only a bounded error message.
      proposal.status = 'ready_for_approval';
      proposal.approval = null;
      audit({ action: 'change_apply_failed', proposalId, approvedBy });
      return Object.freeze({
        ok: false, status: 'apply_failed',
        error: String(error && error.message || 'trusted executor failed').slice(0, 500),
        proposal: snapshot(proposal)
      });
    }
  }

  function reject(proposalId, { rejectedBy, reason } = {}) {
    const proposal = proposals.get(proposalId);
    if (!proposal) return Object.freeze({ ok: false, status: 'proposal_not_found' });
    if (!['pending_review', 'ready_for_approval'].includes(proposal.status)) {
      return Object.freeze({ ok: false, status: 'proposal_closed' });
    }
    bounded(rejectedBy, 'rejectedBy', 100);
    bounded(reason, 'reason', 2000);
    proposal.status = 'rejected';
    audit({ action: 'change_rejected', proposalId, rejectedBy });
    return Object.freeze({ ok: true, proposal: snapshot(proposal) });
  }

  function get(proposalId) {
    const proposal = proposals.get(proposalId);
    return proposal ? snapshot(proposal) : null;
  }

  return Object.freeze({ propose, stageAgentPatch, recordReview, detectConflicts, compareProposals, runChecks, prepareApproval, approveAndApply, reject, get });
}

module.exports = { createAriaChangeReviewGate, MAX_PATCH_CHARS, STATUSES };
