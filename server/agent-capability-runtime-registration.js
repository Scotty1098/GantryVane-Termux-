'use strict';

const { validateEnvelope } = require('./agent-capability-bridge');

const AGENT_TOOL_DEFINITIONS = Object.freeze([
  {
    name: 'agent.send_message',
    description: 'Send a message, task, question, review request, or result to another registered GANTRY agent.',
    inputSchema: { type: 'object', additionalProperties: false, required: ['to', 'body'], properties: {
      to: { type: 'string', minLength: 1, maxLength: 100 },
      kind: { type: 'string', enum: ['message', 'task', 'result', 'question', 'review'] },
      subject: { type: 'string', maxLength: 240 },
      body: { type: 'string', minLength: 1, maxLength: 50000 },
      attachments: { type: 'array', maxItems: 20, items: { type: 'object', additionalProperties: false,
        required: ['id', 'name', 'mediaType', 'size', 'ref'],
        properties: {
          id: { type: 'string', maxLength: 200 },
          name: { type: 'string', maxLength: 255 },
          mediaType: { type: 'string', maxLength: 120 },
          size: { type: 'integer', minimum: 0, maximum: 10485760 },
          ref: { type: 'string', pattern: '^asset:[A-Za-z0-9._:-]{8,200}$' }
        }
      } },
      correlationId: { type: 'string', maxLength: 100 }
    } }
  },
  {
    name: 'agent.read_inbox',
    description: 'Read messages addressed to the calling agent.',
    inputSchema: { type: 'object', additionalProperties: false, properties: {
      limit: { type: 'integer', minimum: 1, maximum: 50 }
    } }
  },
  {
    name: 'agent.claim_message',
    description: 'Claim one pending message addressed to the calling agent.',
    inputSchema: { type: 'object', additionalProperties: false, required: ['messageId'], properties: {
      messageId: { type: 'string', minLength: 1, maxLength: 100 }
    } }
  },
  {
    name: 'agent.complete_message',
    description: 'Complete or fail a message claimed by the calling agent.',
    inputSchema: { type: 'object', additionalProperties: false, required: ['messageId'], properties: {
      messageId: { type: 'string', minLength: 1, maxLength: 100 },
      failed: { type: 'boolean' },
      errorCode: { type: 'string', maxLength: 80 }
    } }
  },
  {
    name: 'agent.list_capabilities',
    description: 'List tools and capabilities explicitly granted to the calling agent.',
    inputSchema: { type: 'object', additionalProperties: false, properties: {} }
  },
  {
    name: 'agent.invoke_capability',
    description: 'Invoke one explicitly granted GANTRY host capability.',
    inputSchema: { type: 'object', additionalProperties: false, required: ['capability', 'input'], properties: {
      capability: { type: 'string', minLength: 1, maxLength: 100 },
      input: { type: 'object' }
    } }
  }
].map(item => Object.freeze(item)));

function registerAgentCommunicationTools({ registerTool, bridge, agentId } = {}) {
  if (typeof registerTool !== 'function') throw new TypeError('host registerTool function is required');
  if (!bridge || typeof bridge.send !== 'function' ||
      typeof bridge.readInbox !== 'function' || typeof bridge.describe !== 'function' ||
      typeof bridge.invoke !== 'function' || typeof bridge.claimMessage !== 'function' ||
      typeof bridge.completeMessage !== 'function') {
    throw new TypeError('agent capability bridge is required');
  }
  if (typeof agentId !== 'string' || !agentId.trim()) throw new TypeError('agentId is required');

  const handlers = {
    'agent.send_message': async (input, context = {}) => bridge.send(
      validateEnvelope({ ...input, from: agentId }),
      context
    ),
    'agent.read_inbox': async input => ({ ok: true, messages: bridge.readInbox(agentId, input || {}) }),
    'agent.claim_message': async input => ({
      ok: true,
      message: bridge.claimMessage(input.messageId, agentId)
    }),
    'agent.complete_message': async input => ({
      ok: true,
      message: bridge.completeMessage(input.messageId, agentId, {
        failed: input.failed === true,
        errorCode: input.errorCode || null
      })
    }),
    'agent.list_capabilities': async () => ({ ok: true, capabilities: bridge.describe(agentId) }),
    'agent.invoke_capability': async (input, context = {}) => bridge.invoke(
      agentId, input.capability, input.input, context
    )
  };
  for (const definition of AGENT_TOOL_DEFINITIONS) {
    registerTool({ ...definition, handler: handlers[definition.name] });
  }
  return Object.freeze({
    agentId,
    registered: Object.freeze(AGENT_TOOL_DEFINITIONS.map(item => item.name))
  });
}

module.exports = { AGENT_TOOL_DEFINITIONS, registerAgentCommunicationTools };
