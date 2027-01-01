'use strict';

/**
 * Coordinates parallel specialist dispatch and correlated result collection.
 * It never invents a consensus: comparison is supplied by a trusted host
 * callback, and raw specialist responses remain individually attributable.
 */
function createAriaMultiAgentCoordinator({ dispatcher, compareResults = null } = {}) {
  if (!dispatcher || typeof dispatcher.dispatch !== 'function' ||
      typeof dispatcher.collectResults !== 'function') {
    throw new TypeError('task dispatcher with result collection is required');
  }
  if (compareResults !== null && typeof compareResults !== 'function') {
    throw new TypeError('compareResults must be a trusted host function');
  }

  async function dispatchRound({ to, body, subject = '' } = {}, context = {}) {
    if (!Array.isArray(to) || to.length < 1 || to.length > 12) {
      throw new TypeError('to must contain 1 to 12 specialist agent IDs');
    }
    if (new Set(to).size !== to.length) throw new TypeError('specialist agent IDs must be unique');
    if (typeof body !== 'string' || !body.trim() || body.length > 50000) {
      throw new TypeError('task body must contain 1 to 50000 characters');
    }
    const dispatches = await Promise.all(to.map(agentId =>
      dispatcher.dispatch({ to: agentId, body, subject }, context)
    ));
    return Object.freeze({
      dispatches: Object.freeze(dispatches),
      accepted: dispatches.filter(item => item.ok === true).length,
      unavailable: dispatches.filter(item => item.ok !== true).length
    });
  }

  async function collectRound(round, { limitPerAgent = 50 } = {}) {
    if (!round || !Array.isArray(round.dispatches)) {
      throw new TypeError('a dispatch round is required');
    }
    const agents = round.dispatches.map(dispatch => {
      if (!dispatch.correlationId) {
        return Object.freeze({
          agentId: dispatch.agentId || null,
          status: dispatch.status || 'not_dispatched',
          results: Object.freeze([])
        });
      }
      const results = dispatcher.collectResults(dispatch.correlationId, { limit: limitPerAgent });
      return Object.freeze({
        agentId: dispatch.agentId,
        providerId: dispatch.providerId,
        correlationId: dispatch.correlationId,
        status: results.length ? 'responded' : 'awaiting_response',
        results
      });
    });
    const responseCount = agents.filter(agent => agent.status === 'responded').length;
    let comparison = null;
    if (compareResults && responseCount > 0) {
      comparison = await compareResults(Object.freeze(agents.filter(agent => agent.status === 'responded')));
    }
    return Object.freeze({
      agents: Object.freeze(agents),
      responseCount,
      pendingCount: agents.filter(agent => agent.status === 'awaiting_response').length,
      unavailableCount: agents.filter(agent => agent.status === 'not_dispatched').length,
      comparison
    });
  }

  return Object.freeze({ dispatchRound, collectRound });
}

module.exports = { createAriaMultiAgentCoordinator };
