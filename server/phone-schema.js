function ensurePhoneSchema(db, save) {
  db.run(`
    CREATE TABLE IF NOT EXISTS phone_devices (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      device_name TEXT NOT NULL,
      platform TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      contacts_permission TEXT NOT NULL DEFAULT 'denied',
      sms_permission TEXT NOT NULL DEFAULT 'denied',
      notifications_permission TEXT NOT NULL DEFAULT 'denied',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_phone_devices_user
    ON phone_devices(user_id);
  `);

  save();
}

module.exports = { ensurePhoneSchema };
