const crypto = require("crypto");

function registerPhoneRoutes(app, { db, save, queryOne, authenticate }) {
  app.get("/api/phone/devices", authenticate, (req, res) => {
    const statement = db.prepare(`
      SELECT id, device_name, platform, status,
             contacts_permission, sms_permission,
             notifications_permission, created_at
      FROM phone_devices
      WHERE user_id = ?
      ORDER BY created_at DESC
    `);

    const devices = [];
    try {
      statement.bind([req.user.id]);
      while (statement.step()) {
        devices.push(statement.getAsObject());
      }
    } finally {
      statement.free();
    }

    res.json({ success: true, devices });
  });

  app.post("/api/phone/devices", authenticate, (req, res) => {
    const deviceName = typeof req.body.deviceName === "string"
      ? req.body.deviceName.trim().slice(0, 60)
      : "";

    const platform = typeof req.body.platform === "string"
      ? req.body.platform.trim().slice(0, 30)
      : "web";

    if (!deviceName) {
      return res.status(400).json({
        success: false,
        error: "Device name is required"
      });
    }

    const id = crypto.randomUUID();

    db.run(`
      INSERT INTO phone_devices
        (id, user_id, device_name, platform)
      VALUES (?, ?, ?, ?)
    `, [id, req.user.id, deviceName, platform]);

    save();

    res.status(201).json({
      success: true,
      device: queryOne(
        `SELECT id, device_name, platform, status,
                contacts_permission, sms_permission,
                notifications_permission, created_at
         FROM phone_devices WHERE id = ? AND user_id = ?`,
        [id, req.user.id]
      )
    });
  });

  app.patch("/api/phone/devices/:id/permissions", authenticate, (req, res) => {
    const allowed = ["granted", "denied", "unsupported"];
    const fields = {
      contacts: "contacts_permission",
      sms: "sms_permission",
      notifications: "notifications_permission"
    };

    const updates = [];
    const values = [];

    for (const [key, column] of Object.entries(fields)) {
      if (Object.prototype.hasOwnProperty.call(req.body, key)) {
        if (!allowed.includes(req.body[key])) {
          return res.status(400).json({
            success: false,
            error: `Invalid ${key} permission`
          });
        }
        updates.push(`${column} = ?`);
        values.push(req.body[key]);
      }
    }

    if (!updates.length) {
      return res.status(400).json({
        success: false,
        error: "No valid permission updates supplied"
      });
    }

    updates.push("updated_at = CURRENT_TIMESTAMP");
    values.push(req.params.id, req.user.id);

    db.run(
      `UPDATE phone_devices SET ${updates.join(", ")}
       WHERE id = ? AND user_id = ? AND status = 'active'`,
      values
    );

    save();

    const device = queryOne(
      `SELECT id, contacts_permission, sms_permission,
              notifications_permission
       FROM phone_devices
       WHERE id = ? AND user_id = ? AND status = 'active'`,
      [req.params.id, req.user.id]
    );

    if (!device) {
      return res.status(404).json({
        success: false,
        error: "Active device not found"
      });
    }

    res.json({ success: true, device });
  });

  app.delete("/api/phone/devices/:id", authenticate, (req, res) => {
    db.run(`
      UPDATE phone_devices
      SET status = 'revoked', updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ? AND status = 'active'
    `, [req.params.id, req.user.id]);

    save();

    res.json({ success: true, message: "Device disconnected" });
  });
}

module.exports = { registerPhoneRoutes };
