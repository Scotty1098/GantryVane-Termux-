function ensureMessagingSchema(db, save) {
  db.run(`
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sender_id INTEGER NOT NULL,
      recipient_id INTEGER,
      conversation_id TEXT NOT NULL,
      message_type TEXT NOT NULL DEFAULT 'direct'
        CHECK (message_type IN ('direct', 'group', 'ai_world')),
      content TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (sender_id) REFERENCES users(id),
      FOREIGN KEY (recipient_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS message_conversations (
      id TEXT PRIMARY KEY,
      conversation_type TEXT NOT NULL
        CHECK (conversation_type IN ('direct', 'group', 'ai_world')),
      title TEXT,
      created_by INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS message_members (
      conversation_id TEXT NOT NULL,
      user_id INTEGER NOT NULL,
      joined_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (conversation_id, user_id),
      FOREIGN KEY (conversation_id)
        REFERENCES message_conversations(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_messages_conversation
      ON messages(conversation_id, id);

    CREATE INDEX IF NOT EXISTS idx_message_members_user
      ON message_members(user_id);
  `);

  save();
}

module.exports = { ensureMessagingSchema };
