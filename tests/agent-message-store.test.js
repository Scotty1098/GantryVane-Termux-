'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSqlAgentMessageStore } = require('../server/agent-message-store');

function createDb() {
  const rows = new Map();
  const calls = [];
  return {
    rows,
    calls,
    run(sql, params) {
      calls.push({ sql, params });
      if (sql.includes('INSERT INTO agent_bridge_messages')) {
        const [id, sender, recipient, kind, subject, body, attachments, correlation, created] = params;
        const status = 'pending';
        rows.set(id, {
          id, sender_agent: sender, recipient_agent: recipient, kind, subject, body,
          attachments_json: attachments, correlation_id: correlation, status, created_at: created,
          claimed_at: null, completed_at: null, error_code: null
        });
      } else if (sql.includes('UPDATE agent_bridge_messages')) {
        const [statusOrDate, dateOrId, errorOrRecipient, idOrStatus, recipient] = params;
        if (sql.includes("SET status = 'claimed'")) {
          const row = rows.get(dateOrId);
          if (row && row.recipient_agent === errorOrRecipient && row.status === 'pending') {
            row.status = 'claimed'; row.claimed_at = statusOrDate;
          }
        } else {
          const row = rows.get(idOrStatus);
          if (row && row.recipient_agent === recipient && row.status === 'claimed') {
            row.status = statusOrDate; row.completed_at = dateOrId; row.error_code = errorOrRecipient;
          }
        }
      }
    },
    prepare(sql) {
      let result = [];
      let params = [];
      return {
        bind(values) {
          params = values;
          if (sql.includes('WHERE recipient_agent')) {
            result = [...rows.values()].filter(row => row.recipient_agent === params[0] &&
              (params.length === 2 || row.status === params[1])).slice(0, params.at(-1));
          } else if (sql.includes('WHERE id = ?')) {
            result = [...rows.values()].filter(row => row.id === params[0] &&
              row.recipient_agent === params[1] && row.status === params[2]);
          }
        },
        step() { return result.length > 0; },
        getAsObject() { const row = result.shift(); return row; },
        free() {}
      };
    }
  };
}

test('durable store enqueues and lists a pending agent message', () => {
  const db = createDb();
  let saves = 0;
  const store = createSqlAgentMessageStore({ db, save: () => saves++ });
  const result = store.enqueue({
    id: 'msg-test-123',
    from: 'aria',
    to: 'chatgpt',
    kind: 'task',
    subject: 'Review',
    body: 'Check this change',
    attachments: [{ ref: 'asset:patch-12345678' }],
    correlationId: 'task-123'
  });
  assert.equal(result.status, 'pending');
  const inbox = store.listInbox('chatgpt');
  assert.equal(inbox.length, 1);
  assert.equal(inbox[0].body, 'Check this change');
  assert.equal(inbox[0].correlationId, 'task-123');
  assert.equal(saves, 1);
});

test('message can be claimed once and completed by its recipient', () => {
  const db = createDb();
  const store = createSqlAgentMessageStore({ db, save() {} });
  store.enqueue({ id: 'msg-claim-1', from: 'aria', to: 'chatgpt', kind: 'task', body: 'Review', attachments: [] });
  const claimed = store.claim('msg-claim-1', 'chatgpt');
  assert.equal(claimed.status, 'claimed');
  assert.equal(store.claim('msg-claim-1', 'chatgpt'), null);
  const completed = store.complete('msg-claim-1', 'chatgpt');
  assert.equal(completed.status, 'completed');
});

test('only the addressed agent can claim or complete a message', () => {
  const db = createDb();
  const store = createSqlAgentMessageStore({ db, save() {} });
  store.enqueue({ id: 'msg-private-1', from: 'aria', to: 'chatgpt', kind: 'question', body: 'Question', attachments: [] });
  assert.equal(store.claim('msg-private-1', 'grok'), null);
  assert.equal(store.listInbox('grok').length, 0);
});

test('store validates database and status filters', () => {
  assert.throws(() => createSqlAgentMessageStore({}), /database/);
  const store = createSqlAgentMessageStore({ db: createDb(), save() {} });
  assert.throws(() => store.listInbox('aria', { status: 'other' }), /status/);
});
