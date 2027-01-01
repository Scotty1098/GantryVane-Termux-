'use strict';

const crypto = require('crypto');

/**
 * Routes Aria tasks to explicitly registered specialist agents.
 * This is message dispatch, not a claim that a provider is online or connected.
 * The trusted host remains responsible for agent execution and credentials.
 */
function createAriaTaskDispatcher({
  bridge,
  messageStore = null,
  agentDirectory = [],
  providerStatuses = []
} = {}) {
  if (!bridge || typeof bridge.send !== 'function') {
    throw new TypeError('permission-scoped agent bridge is required');
  }
  if (!Array.isArray(agentDirectory) || !Array.isArray(providerStatuses)) {
    throw new TypeError('agent directory and provider statuses must be arrays');
  }

  const providers = new Map(providerStatuses.map(item => [item.id, item]));
  const routes = new Map();
  for (const item of agentDirectory) {
    if (!item || item.enabled !== true) continue;
    if (typeof item.agentId !== 'string' || typeof item.providerId !== 'string') {
      throw new TypeError('enabled agent route requires agentId and providerId');
    }
    if (routes.has(item.agentId)) throw new Error('duplicate agent route');
    routes.set(item.agentId, Object.freeze({
      agentId: item.agentId,
      providerId: item.providerId,
      role: typeof item.role === 'string' ? item.role.slice(0, 80) : 'specialist'
    }));
  }

  async function dispatch({ to, body, subject = '', correlationId = null } = {}, context = {}) {
    if (typeof to !== 'string' || !routes.has(to)) {
      return Object.freeze({ ok: false, status: 'agent_unavailable' });
    }
    if (typeof body !== 'string' || !body.trim() || body.length > 50000) {
      throw new TypeError('task body must contain 1 to 50000 characters');
    }
    if (correlationId !== null &&
        (typeof correlationId !== 'string' || !/^[a-z][a-z0-9]*(?:[._-][a-z0-9]+)*$/.test(correlationId) || correlationId.length > 100)) {
      throw new TypeError('correlationId has an invalid format');
    }
    const taskCorrelationId = correlationId || 'task-' + crypto.randomUUID();
    const route = routes.get(to);
    const provider = providers.get(route.providerId);
    if (!provider || provider.status !== 'configured') {
      return Object.freeze({
        ok: false,
        status: 'provider_unavailable',
        agentId: route.agentId,
        providerId: route.providerId,
        correlationId: taskCorrelationId
      });
    }

    const result = await bridge.send({
      from: 'aria',
      to: route.agentId,
      kind: 'task',
      subject: typeof subject === 'string' ? subject.slice(0, 240) : '',
      body,
      attachments: [],
      correlationId: taskCorrelationId
    }, Object.freeze({
      ...context,
      dispatchSource: 'aria_task_dispatcher',
      providerId: route.providerId
    }));

    return Object.freeze({
      ...result,
      agentId: route.agentId,
      providerId: route.providerId,
      role: route.role,
      correlationId: taskCorrelationId
    });
  }

  function collectResults(correlationId, { limit = 50 } = {}) {
    if (typeof correlationId !== 'string' ||
        !/^[a-z][a-z0-9]*(?:[._-][a-z0-9]+)*$/.test(correlationId) ||
        correlationId.length > 100) {
      throw new TypeError('correlationId has an invalid format');
    }
    if (!messageStore || typeof messageStore.listInbox !== 'function') {
      return Object.freeze([]);
    }
    const count = Number.isInteger(limit) ? Math.min(Math.max(limit, 1), 100) : 50;
    const messages = messageStore.listInbox('aria', { status: 'all', limit: count });
    return Object.freeze(messages
      .filter(message => message.kind === 'result' && message.correlationId === correlationId)
      .map(message => Object.freeze({
        id: message.id,
        from: message.from,
        kind: message.kind,
        subject: message.subject || '',
        body: message.body,
        correlationId: message.correlationId,
        status: message.status,
        createdAt: message.createdAt
      })));
  }

  function listRoutes() {
    return Object.freeze([...routes.values()].map(route => {
      const provider = providers.get(route.providerId);
      return Object.freeze({
        ...route,
        providerStatus: provider ? provider.status : 'unavailable'
      });
    }));
  }

  return Object.freeze({ dispatch, collectResults, listRoutes });
}

module.exports = { createAriaTaskDispatcher };
