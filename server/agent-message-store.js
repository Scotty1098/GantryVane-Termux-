'use strict';

const crypto = require('crypto');

function createSqlAgentMessageStore({ db, save, claimLeaseMs = 300000 } = {}) {
  if (!db || typeof db.run !== 'function' || typeof db.prepare !== 'function' ||
      typeof save !== 'function') {
    throw new TypeError('database, prepare/run methods, and save callback are required');
  }

  if (!Number.isInteger(claimLeaseMs) || claimLeaseMs < 1000 || claimLeaseMs > 86400000) {
    throw new TypeError('claimLeaseMs must be between 1000 and 86400000');
  }

  function queryAll(sql, params = []) {
    const statement = db.prepare(sql);
    try {
      statement.bind(params);
      const rows = [];
      while (statement.step()) rows.push(statement.getAsObject());
      return rows;
    } finally {
      statement.free();
    }
  }

  function mapRow(row) {
    let attachments = [];
    try { attachments = JSON.parse(row.attachments_json || '[]'); } catch {}
    return {
      id: row.id,
      from: row.sender_agent,
      to: row.recipient_agent,
      kind: row.kind,
      subject: row.subject || '',
      body: row.body,
      attachments,
      correlationId: row.correlation_id || null,
      status: row.status,
      createdAt: row.created_at,
      claimedAt: row.claimed_at || null,
      completedAt: row.completed_at || null,
      errorCode: row.error_code || null
    };
  }

  function enqueue(envelope) {
    const id = envelope.id || 'msg-' + crypto.randomUUID();
    const createdAt = envelope.createdAt || new Date().toISOString();
    db.run(
      `INSERT INTO agent_bridge_messages
       (id, sender_agent, recipient_agent, kind, subject, body,
        attachments_json, correlation_id, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
      [id, envelope.from, envelope.to, envelope.kind, envelope.subject || '',
       envelope.body, JSON.stringify(envelope.attachments || []),
       envelope.correlationId || null, createdAt]
    );
    save();
    return { id, createdAt, status: 'pending' };
  }

  function listInbox(agentId, { status = 'pending', limit = 20 } = {}) {
    if (!['pending', 'claimed', 'completed', 'failed', 'all'].includes(status)) {
      throw new TypeError('invalid message status');
    }
    const count = Number.isInteger(limit) ? Math.min(Math.max(limit, 1), 100) : 20;
    const staleBefore = new Date(Date.now() - claimLeaseMs).toISOString();
    const where = status === 'all'
      ? 'recipient_agent = ?'
      : status === 'pending'
        ? "recipient_agent = ? AND (status = 'pending' OR (status = 'claimed' AND claimed_at <= ?))"
        : 'recipient_agent = ? AND status = ?';
    const params = status === 'all' ? [agentId, count]
      : status === 'pending' ? [agentId, staleBefore, count] : [agentId, status, count];
    const rows = queryAll(
      `SELECT * FROM agent_bridge_messages WHERE ${where}
       ORDER BY created_at ASC LIMIT ?`, params
    );
    return rows.map(mapRow);
  }

  function claim(messageId, recipientAgent) {
    const now = new Date().toISOString();
    const staleBefore = new Date(Date.now() - claimLeaseMs).toISOString();
    db.run(
      `UPDATE agent_bridge_messages
       SET status = 'claimed', claimed_at = ?
       WHERE id = ? AND recipient_agent = ?
         AND (status = 'pending' OR (status = 'claimed' AND claimed_at <= ?))`,
      [now, messageId, recipientAgent, staleBefore]
    );
    // sql.js exposes getRowsModified(); use it to distinguish a successful
    // lease acquisition from a concurrent worker's already-claimed row.
    if (typeof db.getRowsModified === 'function' && db.getRowsModified() === 0) return null;
    save();
    return queryAll(
      'SELECT * FROM agent_bridge_messages WHERE id = ? AND recipient_agent = ? AND status = ?',
      [messageId, recipientAgent, 'claimed']
    ).map(mapRow)[0] || null;
  }

  function complete(messageId, recipientAgent, { failed = false, errorCode = null } = {}) {
    const status = failed ? 'failed' : 'completed';
    const now = new Date().toISOString();
    db.run(
      `UPDATE agent_bridge_messages
       SET status = ?, completed_at = ?, error_code = ?
       WHERE id = ? AND recipient_agent = ? AND status = 'claimed'`,
      [status, now, errorCode ? String(errorCode).slice(0, 80) : null, messageId, recipientAgent]
    );
    save();
    return queryAll(
      'SELECT * FROM agent_bridge_messages WHERE id = ? AND recipient_agent = ? AND status = ?',
      [messageId, recipientAgent, status]
    ).map(mapRow)[0] || null;
  }

  return Object.freeze({ enqueue, listInbox, claim, complete, claimLeaseMs });
}

module.exports = { createSqlAgentMessageStore };
