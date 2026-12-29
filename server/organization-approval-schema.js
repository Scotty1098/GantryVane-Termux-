function ensureOrganizationApprovalSchema(db, save) {
  const columns = db.exec("PRAGMA table_info(company_applications)");
  const existing = columns.length
    ? columns[0].values.map(row => row[1])
    : [];

  const additions = [
    ["reviewed_by", "INTEGER"],
    ["reviewed_at", "TEXT"],
    ["review_notes", "TEXT"],
    ["organization_id", "INTEGER"]
  ];

  for (const [name, type] of additions) {
    if (!existing.includes(name)) {
      db.run(`ALTER TABLE company_applications ADD COLUMN ${name} ${type}`);
    }
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS company_application_reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      application_id INTEGER NOT NULL,
      reviewer_user_id INTEGER NOT NULL,
      decision TEXT NOT NULL CHECK (decision IN ('approved', 'rejected')),
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (application_id) REFERENCES company_applications(id),
      FOREIGN KEY (reviewer_user_id) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_company_reviews_application
    ON company_application_reviews(application_id);
  `);

  save();
}

module.exports = { ensureOrganizationApprovalSchema };
