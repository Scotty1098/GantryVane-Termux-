function ensurePhoneContactsSchema(db, save) {
  db.run(`
    CREATE TABLE IF NOT EXISTS phone_contacts (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      device_id TEXT NOT NULL,
      encrypted_data TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (device_id) REFERENCES phone_devices(id)
    );

    CREATE INDEX IF NOT EXISTS idx_phone_contacts_user
    ON phone_contacts(user_id);

    CREATE INDEX IF NOT EXISTS idx_phone_contacts_device
    ON phone_contacts(device_id);
  `);

  save();
}

module.exports = { ensurePhoneContactsSchema };
