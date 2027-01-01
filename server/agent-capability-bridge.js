'use strict';

/**
 * Permission-scoped agent capability bridge.
 *
 * This is a host-side broker: agents receive registered capability descriptors
 * and invoke host handlers. It does not grant an agent ambient access to tools,
 * credentials, accounts, networks, or another agent's private context.
 */

const CAPABILITY_ID = /^[a-z][a-z0-9]*(?:[._-][a-z0-9]+)*$/;
const MAX_MESSAGE_CHARS = 50000;
const MAX_ATTACHMENTS = 20;
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

function boundedText(value, name, max = 5000, optional = false) {
  if (optional && (value === undefined || value === null)) return '';
  if (typeof value !== 'string' || (!optional && !value.trim()) || value.length > max) {
    throw new TypeError(name + ' must be a string of at most ' + max + ' characters');
  }
  return value;
}

function safeId(value, name) {
  const id = boundedText(value, name, 100);
  if (!CAPABILITY_ID.test(id)) throw new TypeError(name + ' has an invalid format');
  return id;
}

function validateAttachments(attachments = []) {
  if (!Array.isArray(attachments) || attachments.length > MAX_ATTACHMENTS) {
    throw new TypeError('attachments must be an array of at most ' + MAX_ATTACHMENTS + ' items');
  }
  return attachments.map((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new TypeError('attachment ' + index + ' is invalid');
    }
    const id = boundedText(item.id, 'attachment id', 200);
    const name = boundedText(item.name, 'attachment name', 255);
    const mediaType = boundedText(item.mediaType, 'attachment mediaType', 120);
    const size = item.size;
    if (!Number.isSafeInteger(size) || size < 0 || size > MAX_ATTACHMENT_BYTES) {
      throw new TypeError('attachment size is invalid');
    }
    // Only opaque host-owned references are accepted; never accept inline bytes,
    // data URLs, local paths, or arbitrary fetch URLs from an agent.
    if (typeof item.ref !== 'string' || !/^asset:[A-Za-z0-9._:-]{8,200}$/.test(item.ref)) {
      throw new TypeError('attachment must use a host-managed asset reference');
    }
    return Object.freeze({ id, name, mediaType, size, ref: item.ref });
  });
}

function validateEnvelope(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('message envelope must be an object');
  }
  const from = safeId(input.from, 'from');
  const to = safeId(input.to, 'to');
  const kind = input.kind || 'message';
  if (!['message', 'task', 'result', 'question', 'review'].includes(kind)) {
    throw new TypeError('unsupported message kind');
  }
  const body = boundedText(input.body, 'body', MAX_MESSAGE_CHARS);
  const subject = boundedText(input.subject, 'subject', 240, true);
  const correlationId = input.correlationId
    ? safeId(input.correlationId, 'correlationId')
    : null;
  return Object.freeze({
    id: input.id ? safeId(input.id, 'id') : null,
    from,
    to,
    kind,
    subject,
    body,
    attachments: Object.freeze(validateAttachments(input.attachments || [])),
    correlationId,
    createdAt: input.createdAt || new Date().toISOString()
  });
}

function createAgentCapabilityBridge({ authorizeSend, authorizeCapability, audit, messageStore } = {}) {
  const agents = new Map();
  const capabilities = new Map();
  const inboxes = new Map();

  function registerAgent({ id, displayName, capabilities: declared = [] } = {}) {
    const agentId = safeId(id, 'agent id');
    if (agents.has(agentId)) throw new Error('agent is already registered');
    if (!Array.isArray(declared)) throw new TypeError('agent capabilities must be an array');
    const allowed = new Set(declared.map(value => safeId(value, 'capability id')));
    agents.set(agentId, Object.freeze({
      id: agentId,
      displayName: boundedText(displayName || agentId, 'displayName', 120),
      capabilities: allowed
    }));
    inboxes.set(agentId, []);
    return Object.freeze({ id: agentId, capabilities: Object.freeze([...allowed]) });
  }

  function registerCapability({ id, description, inputSchema, handler, allowedAgents } = {}) {
    const capabilityId = safeId(id, 'capability id');
    if (capabilities.has(capabilityId)) throw new Error('capability is already registered');
    if (typeof handler !== 'function') throw new TypeError('capability handler is required');
    if (!inputSchema || typeof inputSchema !== 'object' || inputSchema.type !== 'object') {
      throw new TypeError('capability input schema must be an object schema');
    }
    const allowed = allowedAgents ? new Set(allowedAgents.map(value => safeId(value, 'agent id'))) : null;
    capabilities.set(capabilityId, Object.freeze({
      id: capabilityId,
      description: boundedText(description, 'description', 500),
      inputSchema,
      handler,
      allowedAgents: allowed
    }));
    return Object.freeze({ id: capabilityId, description });
  }

  async function send(input, context = {}) {
    const envelope = validateEnvelope(input);
    if (!agents.has(envelope.from) || !agents.has(envelope.to)) {
      throw new Error('sender and recipient must be registered agents');
    }
    if (typeof authorizeSend !== 'function' ||
        !(await authorizeSend({ envelope, context }))) {
      return { ok: false, status: 'not_authorized' };
    }
    const stored = Object.freeze({
      ...envelope,
      id: envelope.id || 'msg-' + require('crypto').randomUUID()
    });
    if (messageStore && typeof messageStore.enqueue === 'function') {\n      messageStore.enqueue(stored);\n    } else {\n      inboxes.get(envelope.to).push(stored);\n    }
    if (typeof audit === 'function') {
      await audit({ action: 'agent_message_sent', from: envelope.from, to: envelope.to, messageId: stored.id, kind: envelope.kind });
    }
    return { ok: true, messageId: stored.id, recipient: envelope.to };
  }

  function readInbox(agentId, { limit = 20 } = {}) {
    const id = safeId(agentId, 'agent id');
    if (!agents.has(id)) throw new Error('agent is not registered');
    const count = Number.isInteger(limit) ? Math.min(Math.max(limit, 1), 50) : 20;
    if (messageStore && typeof messageStore.listInbox === 'function') {\n      return messageStore.listInbox(id, { status: 'pending', limit: count });\n    }\n    return inboxes.get(id).slice(-count);
  }

  async function invoke(agentId, capabilityId, input, context = {}) {
    const id = safeId(agentId, 'agent id');
    const capId = safeId(capabilityId, 'capability id');
    const agent = agents.get(id);
    const capability = capabilities.get(capId);
    if (!agent || !capability) return { ok: false, status: 'unavailable' };
    if (!agent.capabilities.has(capId) ||
        (capability.allowedAgents && !capability.allowedAgents.has(id))) {
      return { ok: false, status: 'forbidden' };
    }
    if (typeof authorizeCapability !== 'function' ||
        !(await authorizeCapability({ agent: id, capability: capId, input, context }))) {
      return { ok: false, status: 'approval_required' };
    }
    const result = await capability.handler(input, Object.freeze({ agent: id, context }));
    if (typeof audit === 'function') {
      await audit({ action: 'agent_capability_invoked', agent: id, capability: capId });
    }
    return { ok: true, result };
  }

  function describe(agentId) {
    const id = safeId(agentId, 'agent id');
    const agent = agents.get(id);
    if (!agent) throw new Error('agent is not registered');
    return [...agent.capabilities].map(capId => {
      const capability = capabilities.get(capId);
      return capability ? {
        id: capability.id,
        description: capability.description,
        inputSchema: capability.inputSchema
      } : null;
    }).filter(Boolean);
  }

  const claimMessage = (messageId, recipientAgent) => {\n    if (!messageStore || typeof messageStore.claim !== 'function') return null;\n    return messageStore.claim(messageId, safeId(recipientAgent, 'recipientAgent'));\n  };\n  const completeMessage = (messageId, recipientAgent, outcome) => {\n    if (!messageStore || typeof messageStore.complete !== 'function') return null;\n    return messageStore.complete(messageId, safeId(recipientAgent, 'recipientAgent'), outcome);\n  };\n\n  return Object.freeze({ registerAgent, registerCapability, send, readInbox, claimMessage, completeMessage, invoke, describe });
}

module.exports = {
  MAX_MESSAGE_CHARS,
  MAX_ATTACHMENTS,
  MAX_ATTACHMENT_BYTES,
  validateEnvelope,
  createAgentCapabilityBridge
};
