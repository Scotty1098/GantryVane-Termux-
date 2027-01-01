'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSqlAgentMessageStore } = require('../server/agent-message-store');

function createDb() {
  const rows = new Map();
  const calls = [];
  let changedRows = 0;
  return {
    rows,
    calls,
    getRowsModified() { return changedRows; },
    run(sql, params) {
      changedRows = 0;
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
        if (sql.includes("SET status = 'claimed'")) {
          const [claimedAt, id, recipient, staleBefore] = params;
          const row = rows.get(id);
          if (row && row.recipient_agent === recipient &&
              (row.status === 'pending' || (row.status === 'claimed' && row.claimed_at <= staleBefore))) {
            row.status = 'claimed'; row.claimed_at = claimedAt; changedRows = 1;
          }
        } else {
          const [status, completedAt, errorCode, id, recipient] = params;
          const row = rows.get(id);
          if (row && row.recipient_agent === recipient && row.status === 'claimed') {
            row.status = status; row.completed_at = completedAt; row.error_code = errorCode; changedRows = 1;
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
              (sql.includes("status = 'pending'")
                ? (row.status === 'pending' || (row.status === 'claimed' && row.claimed_at <= params[1]))
                : (params.length === 2 || row.status === params[1]))).slice(0, params.at(-1));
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

test('reclaims a claimed task after its lease expires', () => {
  const db = createDb();
  const store = createSqlAgentMessageStore({ db, save() {}, claimLeaseMs: 1000 });
  store.enqueue({ id: 'msg-lease-1', from: 'aria', to: 'chatgpt', kind: 'task', body: 'Recover me', attachments: [] });
  const first = store.claim('msg-lease-1', 'chatgpt');
  assert.equal(first.status, 'claimed');
  const row = db.rows.get('msg-lease-1');
  row.claimed_at = new Date(Date.now() - 5000).toISOString();
  const expiredClaimedAt = row.claimed_at;
  const pending = store.listInbox('chatgpt', { status: 'pending' });
  assert.equal(pending.length, 1);
  assert.equal(pending[0].id, 'msg-lease-1');
  const recovered = store.claim('msg-lease-1', 'chatgpt');
  assert.equal(recovered.status, 'claimed');
  assert.ok(recovered.claimedAt > expiredClaimedAt);
});

test('rejects unsafe claim lease configuration', () => {
  assert.throws(() => createSqlAgentMessageStore({ db: createDb(), save() {}, claimLeaseMs: 10 }), /claimLeaseMs/);
});
