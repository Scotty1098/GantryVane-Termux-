function ensureInvitationSchema(db, save) {
  db.run(`
    CREATE TABLE IF NOT EXISTS personal_invitations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference TEXT NOT NULL UNIQUE,
      invite_type TEXT NOT NULL
        CHECK (invite_type IN (
          'personal_ai',
          'level5',
          'founder_black_label'
        )),
      contact_type TEXT NOT NULL
        CHECK (contact_type IN ('email', 'phone')),
      contact_value TEXT NOT NULL,
      invite_token_hash TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN (
          'pending',
          'accepted',
          'expired',
          'revoked'
        )),
      created_by INTEGER NOT NULL,
      accepted_user_id INTEGER,
      expires_at TEXT NOT NULL,
      accepted_at TEXT,
      revoked_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id),
      FOREIGN KEY (accepted_user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS invitation_approvals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invitation_id INTEGER NOT NULL UNIQUE,
      applicant_user_id INTEGER NOT NULL,
      approval_type TEXT NOT NULL
        CHECK (approval_type IN ('level5', 'founder_black_label')),
      status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'declined')),
      reviewed_by INTEGER,
      reviewed_at TEXT,
      decision_notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (invitation_id) REFERENCES personal_invitations(id),
      FOREIGN KEY (applicant_user_id) REFERENCES users(id),
      FOREIGN KEY (reviewed_by) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_personal_invitations_status
      ON personal_invitations(status);

    CREATE INDEX IF NOT EXISTS idx_personal_invitations_creator
      ON personal_invitations(created_by);

    CREATE INDEX IF NOT EXISTS idx_personal_invitations_contact
      ON personal_invitations(contact_value);

    CREATE INDEX IF NOT EXISTS idx_invitation_approvals_status
      ON invitation_approvals(status);
  `);

  save();
}

module.exports = { ensureInvitationSchema };
