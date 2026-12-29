const crypto = require("crypto");

function registerMessagingRoutes(app, options) {
  const { db, save, queryOne, authenticate, rateLimit } = options;

  const sendLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30
  });

  function queryAll(sql, params = []) {
    const statement = db.prepare(sql);
    const rows = [];
    try {
      statement.bind(params);
      while (statement.step()) rows.push(statement.getAsObject());
      return rows;
    } finally {
      statement.free();
    }
  }

  function isMember(conversationId, userId) {
    return !!queryOne(
      `SELECT 1 FROM message_members
       WHERE conversation_id = ? AND user_id = ?`,
      [conversationId, userId]
    );
  }

  function activeUser(userId) {
    return queryOne(
      "SELECT id FROM users WHERE id = ? AND status = 'active'",
      [userId]
    );
  }

  app.post("/api/messages/conversations", authenticate, sendLimiter, (req, res) => {
    const type = req.body.type;
    const title = typeof req.body.title === "string"
      ? req.body.title.trim().slice(0, 100) : "";

    if (!["direct", "group"].includes(type)) {
      return res.status(400).json({
        success: false,
        error: "Conversation type must be direct or group"
      });
    }

    let ids = Array.isArray(req.body.participantIds)
      ? req.body.participantIds : [];

    ids = [...new Set(ids.map(Number))].filter(
      id => Number.isSafeInteger(id) && id > 0 && id !== req.user.id
    );

    if (
      ids.length < 1 ||
      (type === "direct" && ids.length !== 1) ||
      (type === "group" && ids.length > 49)
    ) {
      return res.status(400).json({
        success: false,
        error: "Invalid participant list"
      });
    }

    for (const id of ids) {
      if (!activeUser(id)) {
        return res.status(400).json({
          success: false,
          error: "One or more participants are not active"
        });
      }
    }

    const conversationId = crypto.randomUUID();

    try {
      db.run(
        `INSERT INTO message_conversations
         (id, conversation_type, title, created_by)
         VALUES (?, ?, ?, ?)`,
        [conversationId, type, title || null, req.user.id]
      );

      db.run(
        `INSERT INTO message_members (conversation_id, user_id)
         VALUES (?, ?)`,
        [conversationId, req.user.id]
      );

      for (const id of ids) {
        db.run(
          `INSERT INTO message_members (conversation_id, user_id)
           VALUES (?, ?)`,
          [conversationId, id]
        );
      }

      save();

      res.status(201).json({
        success: true,
        conversation: {
          id: conversationId,
          type,
          title: title || null
        }
      });
    } catch (error) {
      console.error("Conversation creation failed:", error.message);
      res.status(500).json({
        success: false,
        error: "Could not create conversation"
      });
    }
  });

  app.get("/api/messages/conversations", authenticate, (req, res) => {
    const conversations = queryAll(
      `SELECT c.id, c.conversation_type AS type, c.title,
              c.created_at,
              (SELECT COUNT(*) FROM message_members m
               WHERE m.conversation_id = c.id) AS member_count,
              (SELECT content FROM messages x
               WHERE x.conversation_id = c.id
               ORDER BY x.id DESC LIMIT 1) AS last_message,
              (SELECT created_at FROM messages x
               WHERE x.conversation_id = c.id
               ORDER BY x.id DESC LIMIT 1) AS last_message_at
       FROM message_conversations c
       JOIN message_members mine ON mine.conversation_id = c.id
       WHERE mine.user_id = ?
       ORDER BY COALESCE(last_message_at, c.created_at) DESC`,
      [req.user.id]
    );

    res.json({ success: true, conversations });
  });

  app.get("/api/messages/conversations/:id", authenticate, (req, res) => {
    const id = req.params.id;

    if (!isMember(id, req.user.id)) {
      return res.status(404).json({
        success: false,
        error: "Conversation not found"
      });
    }

    const messages = queryAll(
      `SELECT id, sender_id, recipient_id, content, created_at
       FROM messages
       WHERE conversation_id = ?
       ORDER BY id ASC
       LIMIT 200`,
      [id]
    );

    res.json({ success: true, messages });
  });

  app.post(
    "/api/messages/conversations/:id",
    authenticate,
    sendLimiter,
    (req, res) => {
      const id = req.params.id;
      const content = typeof req.body.content === "string"
        ? req.body.content.trim() : "";

      if (!content || content.length > 4000) {
        return res.status(400).json({
          success: false,
          error: "Message must contain 1 to 4000 characters"
        });
      }

      if (!isMember(id, req.user.id)) {
        return res.status(404).json({
          success: false,
          error: "Conversation not found"
        });
      }

      const conversation = queryOne(
        `SELECT conversation_type FROM message_conversations
         WHERE id = ?`,
        [id]
      );

      if (!conversation) {
        return res.status(404).json({
          success: false,
          error: "Conversation not found"
        });
      }

      const recipient = conversation.conversation_type === "direct"
        ? queryOne(
            `SELECT user_id FROM message_members
             WHERE conversation_id = ? AND user_id != ?`,
            [id, req.user.id]
          )
        : null;

      db.run(
        `INSERT INTO messages
         (sender_id, recipient_id, conversation_id, message_type, content)
         VALUES (?, ?, ?, ?, ?)`,
        [
          req.user.id,
          recipient ? recipient.user_id : null,
          id,
          conversation.conversation_type,
          content
        ]
      );

      save();

      res.status(201).json({
        success: true,
        message: {
          id: db.exec("SELECT last_insert_rowid()")[0].values[0][0],
          conversationId: id,
          senderId: req.user.id,
          content
        }
      });
    }
  );
}

module.exports = { registerMessagingRoutes };
