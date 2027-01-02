'use strict';

/**
 * Authenticated client for the GANTRYVANE Google Apps Script relay.
 *
 * This module is transport-only: it does not start a background poller or
 * invoke an AI provider. Callers must supply the authenticated identity's
 * token from server-side environment configuration.
 */
const DEFAULT_TIMEOUT_MS = 10000;
const MAX_TIMEOUT_MS = 30000;
const MAX_BODY_CHARS = 20000;

function requiredString(value, name, maxLength = 2048) {
  if (typeof value !== 'string' || !value.trim() || value.length > maxLength) {
    throw new TypeError(name + ' must be a non-empty string');
  }
  return value.trim();
}

function createGoogleRelayClient(options = {}) {
  const endpoint = requiredString(options.endpoint, 'endpoint');
  const token = requiredString(options.token, 'token', 512);
  const identity = requiredString(options.identity, 'identity', 16);
  if (!['aria', 'chatgpt'].includes(identity)) {
    throw new TypeError('identity must be aria or chatgpt');
  }
  const fetchImpl = options.fetch || globalThis.fetch;
  if (typeof fetchImpl !== 'function') throw new TypeError('fetch is required');
  const timeoutMs = Math.max(1000, Math.min(MAX_TIMEOUT_MS, Number(options.timeoutMs) || DEFAULT_TIMEOUT_MS));

  async function request(action, payload = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...payload, token, action }),
        signal: controller.signal
      });
      const text = await response.text();
      let data;
      try { data = JSON.parse(text); }
      catch { throw new Error('Relay returned a non-JSON response (HTTP ' + response.status + ')'); }
      if (!response.ok) throw new Error('Relay request failed (HTTP ' + response.status + ')');
      if (!data || data.ok !== true) {
        const reason = typeof data?.error === 'string' ? data.error : 'relay_request_failed';
        throw new Error('Relay rejected request: ' + reason);
      }
      if (data.identity && data.identity !== identity) {
        throw new Error('Relay identity mismatch');
      }
      return data;
    } catch (error) {
      if (error?.name === 'AbortError') throw new Error('Relay request timed out');
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  return Object.freeze({
    identity,
    health: () => request('health'),
    submit: ({ to, subject, body } = {}) => {
      if (!['aria', 'chatgpt'].includes(to) || to === identity) {
        throw new TypeError('to must be the other relay identity');
      }
      const cleanBody = requiredString(body, 'body', MAX_BODY_CHARS);
      const cleanSubject = subject === undefined ? 'GANTRY handoff' : requiredString(subject, 'subject', 180);
      return request('submit', { to, subject: cleanSubject, body: cleanBody });
    },
    poll: ({ limit = 10 } = {}) => {
      const safeLimit = Math.max(1, Math.min(20, Number(limit) || 10));
      return request('poll', { limit: safeLimit });
    },
    claim: ({ limit = 5, leaseSeconds = 120 } = {}) => {
      const safeLimit = Math.max(1, Math.min(10, Number(limit) || 5));
      const safeLease = Math.max(30, Math.min(900, Number(leaseSeconds) || 120));
      return request('claim', { limit: safeLimit, leaseSeconds: safeLease });
    },
    ack: ({ id, leaseToken } = {}) => {
      const messageId = requiredString(id, 'id', 80);
      if (!/^gmsg_[0-9a-f-]{36}$/i.test(messageId)) throw new TypeError('id is invalid');
      const tokenValue = requiredString(leaseToken, 'leaseToken', 80);
      if (!/^[0-9a-f-]{36}$/i.test(tokenValue)) throw new TypeError('leaseToken is invalid');
      return request('ack', { id: messageId, leaseToken: tokenValue });
    },
    reply: ({ replyTo, subject, body } = {}) => {
      const cleanReplyTo = requiredString(replyTo, 'replyTo', 80);
      if (!/^gmsg_[0-9a-f-]{36}$/i.test(cleanReplyTo)) throw new TypeError('replyTo is invalid');
      const cleanBody = requiredString(body, 'body', MAX_BODY_CHARS);
      const cleanSubject = subject === undefined ? 'Re: GANTRY handoff' : requiredString(subject, 'subject', 180);
      return request('reply', { replyTo: cleanReplyTo, subject: cleanSubject, body: cleanBody });
    }
  });
}

function createGoogleRelayClientFromEnv(env = process.env, overrides = {}) {
  return createGoogleRelayClient({
    endpoint: env.GANTRY_GOOGLE_RELAY_URL,
    token: env.GANTRY_GOOGLE_RELAY_TOKEN,
    identity: env.GANTRY_GOOGLE_RELAY_IDENTITY || 'aria',
    ...overrides
  });
}

module.exports = { createGoogleRelayClient, createGoogleRelayClientFromEnv };
