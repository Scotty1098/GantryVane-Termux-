function ensureEmployeeSchema(db, save) {
  db.run(`
    CREATE TABLE IF NOT EXISTS organizations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      verified_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS company_managers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      organization_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'active',
      FOREIGN KEY (organization_id) REFERENCES organizations(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS department_supervisors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      organization_id INTEGER NOT NULL,
      department TEXT NOT NULL,
      supervisor_user_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      UNIQUE (organization_id, department),
      FOREIGN KEY (organization_id) REFERENCES organizations(id),
      FOREIGN KEY (supervisor_user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS employee_invitations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference TEXT NOT NULL UNIQUE,
      organization_id INTEGER NOT NULL,
      invited_by INTEGER NOT NULL,
      supervisor_user_id INTEGER NOT NULL,
      email TEXT NOT NULL,
      department TEXT NOT NULL,
      position TEXT,
      invite_token_hash TEXT NOT NULL UNIQUE,
      verification_token_hash TEXT,
      status TEXT NOT NULL DEFAULT 'pending_approval',
      expires_at TEXT NOT NULL,
      approved_at TEXT,
      email_verified_at TEXT,
      activated_user_id INTEGER,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (organization_id) REFERENCES organizations(id),
      FOREIGN KEY (invited_by) REFERENCES users(id),
      FOREIGN KEY (supervisor_user_id) REFERENCES users(id),
      FOREIGN KEY (activated_user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS employee_approval_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invitation_id INTEGER NOT NULL,
      supervisor_user_id INTEGER NOT NULL,
      decision TEXT NOT NULL,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (invitation_id) REFERENCES employee_invitations(id),
      FOREIGN KEY (supervisor_user_id) REFERENCES users(id)
    );
  `);

  save();
}

module.exports = { ensureEmployeeSchema };
