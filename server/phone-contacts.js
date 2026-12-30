const crypto = require("crypto");

function registerPhoneContactsRoutes(app, { db, save, authenticate }) {
  const keyHex = process.env.GANTRY_CONTACTS_ENCRYPTION_KEY;
  const encryptionReady = /^[a-f0-9]{64}$/i.test(keyHex || "");

  if (!encryptionReady) {
    console.warn(
      "Phone contacts encryption is disabled because GANTRY_CONTACTS_ENCRYPTION_KEY is missing or invalid."
    );

    const unavailable = (req, res) => {
      res.status(503).json({
        success: false,
        error: "Phone contact storage is temporarily unavailable."
      });
    };

    app.post("/api/phone/contacts", authenticate, unavailable);
    app.get("/api/phone/contacts", authenticate, unavailable);
    app.delete("/api/phone/contacts/:id", authenticate, unavailable);
    return;
  }

  const encryptionKey = Buffer.from(keyHex, "hex");

  function encryptContact(contact) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", encryptionKey, iv);

    const encrypted = Buffer.concat([
      cipher.update(JSON.stringify(contact), "utf8"),
      cipher.final()
    ]);

    return [
      "v1",
      iv.toString("hex"),
      cipher.getAuthTag().toString("hex"),
      encrypted.toString("hex")
    ].join(":");
  }

  function decryptContact(value) {
    const parts = value.split(":");

    if (parts.length !== 4 || parts[0] !== "v1") {
      throw new Error("Unsupported encrypted contact format");
    }

    const iv = Buffer.from(parts[1], "hex");
    const tag = Buffer.from(parts[2], "hex");
    const encrypted = Buffer.from(parts[3], "hex");

    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      encryptionKey,
      iv
    );

    decipher.setAuthTag(tag);

    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final()
    ]);

    return JSON.parse(decrypted.toString("utf8"));
  }

  function cleanValues(value) {
    const values = Array.isArray(value) ? value : [value];

    return values
      .filter(item => typeof item === "string")
      .map(item => item.trim().slice(0, 200))
      .filter(Boolean)
      .slice(0, 10);
  }

  app.post("/api/phone/contacts", authenticate, (req, res) => {
    const deviceId = req.body.deviceId;
    const contacts = req.body.contacts;

    if (typeof deviceId !== "string" || !Array.isArray(contacts)) {
      return res.status(400).json({
        success: false,
        error: "Device ID and selected contacts are required"
      });
    }

    if (contacts.length < 1 || contacts.length > 50) {
      return res.status(400).json({
        success: false,
        error: "Select between 1 and 50 contacts per import"
      });
    }

    const device = db.prepare(`
      SELECT id FROM phone_devices
      WHERE id = ? AND user_id = ? AND status = 'active'
    `);

    let deviceExists = false;

    try {
      device.bind([deviceId, req.user.id]);
      deviceExists = device.step();
    } finally {
      device.free();
    }

    if (!deviceExists) {
      return res.status(404).json({
        success: false,
        error: "Active phone device not found"
      });
    }

    const prepared = [];

    try {
      for (const item of contacts) {
        if (!item || typeof item !== "object") continue;

        const contact = {
          name: cleanValues(item.name),
          email: cleanValues(item.email),
          tel: cleanValues(item.tel)
        };

        if (
          contact.name.length ||
          contact.email.length ||
          contact.tel.length
        ) {
          prepared.push({
            id: crypto.randomUUID(),
            encrypted: encryptContact(contact)
          });
        }
      }

      if (!prepared.length) {
        return res.status(400).json({
          success: false,
          error: "No usable contact details were selected"
        });
      }

      for (const item of prepared) {
        db.run(`
          INSERT INTO phone_contacts
          (id, user_id, device_id, encrypted_data)
          VALUES (?, ?, ?, ?)
        `, [item.id, req.user.id, deviceId, item.encrypted]);
      }

      db.run(`
        UPDATE phone_devices
        SET contacts_permission = 'granted',
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND user_id = ?
      `, [deviceId, req.user.id]);

      save();

      res.status(201).json({
        success: true,
        imported: prepared.length
      });
    } catch (error) {
      console.error("Contact import failed:", error.message);
      res.status(500).json({
        success: false,
        error: "Contacts could not be securely stored"
      });
    }
  });

  app.get("/api/phone/contacts", authenticate, (req, res) => {
    const statement = db.prepare(`
      SELECT id, encrypted_data, created_at
      FROM phone_contacts
      WHERE user_id = ?
      ORDER BY created_at DESC
    `);

    const contacts = [];

    try {
      statement.bind([req.user.id]);

      while (statement.step()) {
        const row = statement.getAsObject();

        contacts.push({
          id: row.id,
          ...decryptContact(row.encrypted_data),
          created_at: row.created_at
        });
      }
    } catch (error) {
      console.error("Contact retrieval failed:", error.message);
      return res.status(500).json({
        success: false,
        error: "Contacts could not be decrypted"
      });
    } finally {
      statement.free();
    }

    res.json({ success: true, contacts });
  });

  app.delete("/api/phone/contacts/:id", authenticate, (req, res) => {
    db.run(`
      DELETE FROM phone_contacts
      WHERE id = ? AND user_id = ?
    `, [req.params.id, req.user.id]);

    save();

    res.json({ success: true });
  });
}

module.exports = { registerPhoneContactsRoutes };
