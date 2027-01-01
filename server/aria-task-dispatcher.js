'use strict';

/**
 * Routes Aria tasks to explicitly registered specialist agents.
 * This is message dispatch, not a claim that a provider is online or connected.
 * The trusted host remains responsible for agent execution and credentials.
 */
function createAriaTaskDispatcher({
  bridge,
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
    if (!item || typeof item.agentId !== 'string' ||
        typeof item.providerId !== 'string' || item.enabled !== true) {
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
    const route = routes.get(to);
    const provider = providers.get(route.providerId);
    if (!provider || provider.status !== 'configured') {
      return Object.freeze({
        ok: false,
        status: 'provider_unavailable',
        agentId: route.agentId,
        providerId: route.providerId
      });
    }

    const result = await bridge.send({
      from: 'aria',
      to: route.agentId,
      kind: 'task',
      subject: typeof subject === 'string' ? subject.slice(0, 240) : '',
      body,
      attachments: [],
      correlationId
    }, Object.freeze({
      ...context,
      dispatchSource: 'aria_task_dispatcher',
      providerId: route.providerId
    }));

    return Object.freeze({
      ...result,
      agentId: route.agentId,
      providerId: route.providerId,
      role: route.role
    });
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

  return Object.freeze({ dispatch, listRoutes });
}

module.exports = { createAriaTaskDispatcher };
