'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  ALLOWED_SCOPES,
  ensureAriaConnectorTokenSchema,
  createAriaConnectorTokenService
} = require('../server/aria-connector-tokens');

function harness() {
  const rows = [];
  let modified = 0;
  const db = {
    statements: [],
    run(sql, params = []) {
      this.statements.push(sql);
      modified = 0;
      if (sql.includes('INSERT INTO aria_connector_tokens')) {
        rows.push({
          id: params[0], user_id: params[1], token_hash: params[2],
          label: params[3], scopes_json: params[4], created_at: params[5],
          expires_at: params[6], revoked_at: null
        });
        modified = 1;
      } else if (sql.includes('UPDATE aria_connector_tokens')) {
        const row = rows.find(item => item.id === params[1] && item.user_id === params[2] && !item.revoked_at);
        if (row) { row.revoked_at = params[0]; modified = 1; }
      }
    },
    getRowsModified() { return modified; }
  };
  const save = () => {};
  const queryOne = (_sql, params) => rows.find(row =>
    row.token_hash === params[0] && !row.revoked_at && row.expires_at > params[1]
  ) || null;
  const queryAll = (_sql, params) => rows.filter(row => row.user_id === params[0]);
  return { db, rows, service: createAriaConnectorTokenService({ db, save, queryOne, queryAll }) };
}

test('creates a one-time scoped connector credential and authenticates only its hash', () => {
  const { db, rows, service } = harness();
  const issued = service.issue({ userId: 42, label: 'My ChatGPT bridge' });
  assert.match(issued.token, /^gpa_[A-Za-z0-9_-]{43}$/);
  assert.deepEqual(issued.scopes, [...ALLOWED_SCOPES]);
  assert.equal(rows[0].token_hash.includes(issued.token), false);
  assert.deepEqual(service.authenticate(issued.token), {
    id: issued.id, userId: 42, scopes: ALLOWED_SCOPES
  });
  assert.equal(service.authenticate('not-a-token'), null);
  assert.equal(db.statements.some(sql => sql.includes('token_hash')), true);
});

test('rejects unknown scopes, duplicate scopes, and excessive lifetimes', () => {
  const { service } = harness();
  assert.throws(() => service.issue({ userId: 1, scopes: ['admin'] }), /invalid connector token scopes/);
  assert.throws(() => service.issue({ userId: 1, scopes: ['aria:tasks:read', 'aria:tasks:read'] }), /invalid connector token scopes/);
  assert.throws(() => service.issue({ userId: 1, ttlDays: 31 }), /1-30 days/);
});

test('revocation immediately invalidates the credential and is account-scoped', () => {
  const { service } = harness();
  const issued = service.issue({ userId: 42 });
  assert.equal(service.revoke({ userId: 7, id: issued.id }), false);
  assert.ok(service.authenticate(issued.token));
  assert.equal(service.revoke({ userId: 42, id: issued.id }), true);
  assert.equal(service.authenticate(issued.token), null);
});

test('creates token table with account ownership, expiry, and revocation fields', () => {
  const { db } = harness();
  ensureAriaConnectorTokenSchema(db, () => {});
  const schema = db.statements.join('\n');
  assert.match(schema, /user_id INTEGER NOT NULL/);
  assert.match(schema, /expires_at TEXT NOT NULL/);
  assert.match(schema, /revoked_at TEXT/);
});


test('lists credential metadata for only the owning account without exposing token hashes', () => {
  const { service } = harness();
  const first = service.issue({ userId: 42, label: 'Primary bridge', ttlDays: 7 });
  service.issue({ userId: 7, label: 'Other account' });
  const listed = service.list({ userId: 42 });
  assert.equal(listed.length, 1);
  assert.equal(listed[0].id, first.id);
  assert.equal(listed[0].label, 'Primary bridge');
  assert.equal(listed[0].status, 'active');
  assert.equal(Object.hasOwn(listed[0], 'token'), false);
  assert.equal(Object.hasOwn(listed[0], 'token_hash'), false);
});
