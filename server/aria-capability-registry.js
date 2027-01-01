'use strict';

/**
 * Host-owned capability registry for Aria.
 *
 * Capabilities are executable only when explicitly registered by trusted
 * server code and authorized for the current account/agent context. This
 * registry does not grant permissions merely because a capability is listed.
 */
function createAriaCapabilityRegistry({
  definitions = [],
  authorize = async () => false,
  audit = () => {}
} = {}) {
  if (!Array.isArray(definitions) || definitions.length > 100) {
    throw new TypeError('capability definitions must be an array of at most 100 items');
  }
  if (typeof authorize !== 'function' || typeof audit !== 'function') {
    throw new TypeError('authorize and audit must be functions');
  }

  const capabilities = new Map();
  for (const definition of definitions) {
    if (!definition || typeof definition.id !== 'string' ||
        !/^[a-z][a-z0-9]*(?:[._-][a-z0-9]+)*$/.test(definition.id) ||
        typeof definition.execute !== 'function') {
      throw new TypeError('each capability requires a valid id and trusted execute handler');
    }
    if (capabilities.has(definition.id)) throw new Error('duplicate capability id');
    capabilities.set(definition.id, Object.freeze({
      id: definition.id,
      label: typeof definition.label === 'string' ? definition.label.slice(0, 120) : definition.id,
      category: typeof definition.category === 'string' ? definition.category.slice(0, 80) : 'general',
      description: typeof definition.description === 'string' ? definition.description.slice(0, 500) : '',
      inputSchema: definition.inputSchema && typeof definition.inputSchema === 'object' && !Array.isArray(definition.inputSchema)
        ? definition.inputSchema : { type: 'object', additionalProperties: false },
      risk: ['low', 'moderate', 'high'].includes(definition.risk) ? definition.risk : 'moderate',
      execute: definition.execute
    }));
  }

  async function invoke(id, input, context = {}) {
    const capability = capabilities.get(id);
    if (!capability) return Object.freeze({ ok: false, status: 'capability_unavailable' });
    const safeContext = Object.freeze({
      userId: context.userId == null ? null : String(context.userId),
      agentId: context.agentId == null ? 'aria' : String(context.agentId),
      taskId: context.taskId == null ? null : String(context.taskId)
    });

    let permitted = false;
    try {
      permitted = await authorize(Object.freeze({
        capabilityId: id,
        risk: capability.risk,
        context: safeContext
      })) === true;
    } catch {
      permitted = false;
    }
    if (!permitted) {
      audit(Object.freeze({ event: 'capability_denied', capabilityId: id, context: safeContext }));
      return Object.freeze({ ok: false, status: 'permission_denied' });
    }

    audit(Object.freeze({ event: 'capability_started', capabilityId: id, context: safeContext }));
    try {
      const result = await capability.execute(input, safeContext);
      audit(Object.freeze({ event: 'capability_completed', capabilityId: id, context: safeContext }));
      return Object.freeze({ ok: true, status: 'completed', result });
    } catch (error) {
      audit(Object.freeze({
        event: 'capability_failed',
        capabilityId: id,
        context: safeContext,
        errorCode: error && typeof error.name === 'string'
          ? error.name.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 80) || 'CapabilityError'
          : 'CapabilityError'
      }));
      return Object.freeze({ ok: false, status: 'execution_failed' });
    }
  }

  function list() {
    return Object.freeze([...capabilities.values()].map(item => Object.freeze({
      id: item.id,
      label: item.label,
      category: item.category,
      description: item.description,
      inputSchema: item.inputSchema,
      risk: item.risk,
      status: 'registered'
    })));
  }

  return Object.freeze({ invoke, list });
}

module.exports = { createAriaCapabilityRegistry };
