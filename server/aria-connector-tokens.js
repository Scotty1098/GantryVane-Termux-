'use strict';

const crypto = require('crypto');

const ALLOWED_SCOPES = Object.freeze(['aria:tasks:submit', 'aria:tasks:read']);

function ensureAriaConnectorTokenSchema(db, save) {
  db.run(`
    CREATE TABLE IF NOT EXISTS aria_connector_tokens (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      label TEXT NOT NULL,
      scopes_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      revoked_at TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_aria_connector_tokens_user
      ON aria_connector_tokens(user_id, revoked_at, expires_at);
  `);
  save();
}

function createAriaConnectorTokenService({ db, save, queryOne, queryAll }) {
  if (!db || typeof db.run !== 'function' || typeof save !== 'function' || typeof queryOne !== 'function' || typeof queryAll !== 'function') {
    throw new TypeError('db, save, and queryOne are required');
  }

  function issue({ userId, label = 'ChatGPT bridge', scopes = ALLOWED_SCOPES, ttlDays = 30 } = {}) {
    if (!Array.isArray(scopes) || scopes.length < 1 || scopes.length > ALLOWED_SCOPES.length ||
        scopes.some(scope => !ALLOWED_SCOPES.includes(scope)) || new Set(scopes).size !== scopes.length) {
      throw new TypeError('invalid connector token scopes');
    }
    if (!Number.isInteger(ttlDays) || ttlDays < 1 || ttlDays > 30) {
      throw new TypeError('connector token lifetime must be 1-30 days');
    }
    const safeLabel = typeof label === 'string' ? label.trim().slice(0, 80) : '';
    if (!safeLabel) throw new TypeError('connector token label is required');
    const token = 'gpa_' + crypto.randomBytes(32).toString('base64url');
    const id = 'act_' + crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const expiresAt = new Date(Date.now() + ttlDays * 86400000).toISOString();
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    db.run(
      'INSERT INTO aria_connector_tokens (id, user_id, token_hash, label, scopes_json, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, userId, tokenHash, safeLabel, JSON.stringify(scopes), createdAt, expiresAt]
    );
    save();
    return Object.freeze({ id, token, label: safeLabel, scopes: [...scopes], createdAt, expiresAt });
  }

  function authenticate(token) {
    if (typeof token !== 'string' || !/^gpa_[A-Za-z0-9_-]{43}$/.test(token)) return null;
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const row = queryOne(
      'SELECT id, user_id, scopes_json, expires_at FROM aria_connector_tokens WHERE token_hash = ? AND revoked_at IS NULL AND expires_at > ?',
      [tokenHash, new Date().toISOString()]
    );
    if (!row) return null;
    let scopes;
    try { scopes = JSON.parse(row.scopes_json); } catch { return null; }
    if (!Array.isArray(scopes) || scopes.some(scope => !ALLOWED_SCOPES.includes(scope))) return null;
    return Object.freeze({ id: row.id, userId: row.user_id, scopes: Object.freeze(scopes) });
  }

  function list({ userId } = {}) {
    if (!Number.isInteger(userId)) throw new TypeError('userId is required');
    const rows = queryAll(
      'SELECT id, label, scopes_json, created_at, expires_at, revoked_at FROM aria_connector_tokens WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );
    return rows.map(row => {
      let scopes = [];
      try { scopes = JSON.parse(row.scopes_json); } catch {}
      return Object.freeze({
        id: row.id,
        label: row.label,
        scopes: Array.isArray(scopes) ? scopes.filter(scope => ALLOWED_SCOPES.includes(scope)) : [],
        createdAt: row.created_at,
        expiresAt: row.expires_at,
        revokedAt: row.revoked_at || null,
        status: row.revoked_at ? 'revoked' : (row.expires_at <= new Date().toISOString() ? 'expired' : 'active')
      });
    });
  }

  function revoke({ userId, id } = {}) {
    db.run(
      'UPDATE aria_connector_tokens SET revoked_at = ? WHERE id = ? AND user_id = ? AND revoked_at IS NULL',
      [new Date().toISOString(), id, userId]
    );
    const changed = typeof db.getRowsModified === 'function' ? db.getRowsModified() : 0;
    if (changed) save();
    return changed > 0;
  }

  return Object.freeze({ issue, authenticate, list, revoke });
}

module.exports = { ALLOWED_SCOPES, ensureAriaConnectorTokenSchema, createAriaConnectorTokenService };
