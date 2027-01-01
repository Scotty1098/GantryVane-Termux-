'use strict';

function ensureAgentBridgeSchema(db, save) {
  db.run(`
    CREATE TABLE IF NOT EXISTS agent_bridge_messages (
      id TEXT PRIMARY KEY,
      sender_agent TEXT NOT NULL,
      recipient_agent TEXT NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('message', 'task', 'result', 'question', 'review')),
      subject TEXT NOT NULL DEFAULT '',
      body TEXT NOT NULL,
      attachments_json TEXT NOT NULL DEFAULT '[]',
      correlation_id TEXT,
      status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'claimed', 'completed', 'failed')),
      created_at TEXT NOT NULL,
      claimed_at TEXT,
      completed_at TEXT,
      error_code TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_agent_bridge_inbox
      ON agent_bridge_messages(recipient_agent, status, created_at);

    CREATE INDEX IF NOT EXISTS idx_agent_bridge_correlation
      ON agent_bridge_messages(correlation_id);
  `);
  save();
}

module.exports = { ensureAgentBridgeSchema };
