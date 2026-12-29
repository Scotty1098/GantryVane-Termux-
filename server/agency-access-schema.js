function ensureAgencyAccessSchema(db, save) {
  db.run(`
    CREATE TABLE IF NOT EXISTS agencies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      agency_type TEXT NOT NULL
        CHECK (agency_type IN ('government', 'military', 'law_enforcement')),
      status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'active', 'suspended')),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS agency_administrators (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      agency_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'suspended')),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (agency_id, user_id),
      FOREIGN KEY (agency_id) REFERENCES agencies(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS agency_memberships (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      agency_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      access_role TEXT NOT NULL DEFAULT 'agency_member'
        CHECK (access_role IN ('agency_admin', 'agency_member')),
      status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'active', 'suspended', 'revoked')),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (agency_id, user_id),
      FOREIGN KEY (agency_id) REFERENCES agencies(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS agency_invitations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      agency_id INTEGER NOT NULL,
      email TEXT NOT NULL,
      invite_token_hash TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'accepted', 'expired', 'revoked')),
      invited_by INTEGER NOT NULL,
      accepted_user_id INTEGER,
      expires_at TEXT NOT NULL,
      accepted_at TEXT,
      revoked_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (agency_id) REFERENCES agencies(id),
      FOREIGN KEY (invited_by) REFERENCES users(id),
      FOREIGN KEY (accepted_user_id) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_agency_memberships_user
      ON agency_memberships(user_id);

    CREATE INDEX IF NOT EXISTS idx_agency_memberships_agency
      ON agency_memberships(agency_id);

    CREATE INDEX IF NOT EXISTS idx_agency_invitations_agency_status
      ON agency_invitations(agency_id, status);

    CREATE INDEX IF NOT EXISTS idx_agency_invitations_email
      ON agency_invitations(email);
  `);

  save();
}

module.exports = { ensureAgencyAccessSchema };
