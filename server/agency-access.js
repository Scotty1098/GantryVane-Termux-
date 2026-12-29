function registerAgencyAccessRoutes(app, { db, save, queryOne, authenticate }) {
  function isFounder(req, res) {
    if (req.user.role === "founder") return true;
    res.status(403).json({ success: false, error: "Founder authorization required" });
    return false;
  }

  function getAgencyAdmin(userId, agencyId) {
    return queryOne(`
      SELECT aa.id, aa.agency_id, a.name
      FROM agency_administrators aa
      JOIN agencies a ON a.id = aa.agency_id
      JOIN agency_memberships am
        ON am.agency_id = aa.agency_id
       AND am.user_id = aa.user_id
      WHERE aa.user_id = ?
        AND aa.agency_id = ?
        AND aa.status = 'active'
        AND a.status = 'active'
        AND am.access_role = 'agency_admin'
        AND am.status = 'active'
    `, [userId, agencyId]);
  }

  // Founder creates an agency record. It remains pending until activated.
  app.post("/api/founder/agencies", authenticate, (req, res) => {
    if (!isFounder(req, res)) return;

    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const agencyType = req.body.agencyType;

    if (!name || name.length > 150 ||
        !["government", "military", "law_enforcement"].includes(agencyType)) {
      return res.status(400).json({
        success: false,
        error: "Valid agency name and agency type are required"
      });
    }

    try {
      db.run(
        "INSERT INTO agencies (name, agency_type, status) VALUES (?, ?, 'pending')",
        [name, agencyType]
      );
      const agencyId = db.exec("SELECT last_insert_rowid()")[0].values[0][0];

      db.run(
        "INSERT INTO audit_log (user_id, action, details) VALUES (?, ?, ?)",
        [req.user.id, "agency_created_pending", "Agency " + name + " (ID " + agencyId + ")"]
      );
      save();

      res.status(201).json({
        success: true,
        agencyId,
        status: "pending",
        message: "Agency created. It has no active access until founder activation."
      });
    } catch (error) {
      console.error("Agency creation error:", error.message);
      res.status(500).json({ success: false, error: "Could not create agency" });
    }
  });

  // Founder activates an agency after independently verifying its authority.
  app.post("/api/founder/agencies/:id/activate", authenticate, (req, res) => {
    if (!isFounder(req, res)) return;

    const agencyId = Number(req.params.id);
    if (!Number.isSafeInteger(agencyId) || agencyId < 1) {
      return res.status(400).json({ success: false, error: "Invalid agency ID" });
    }

    const agency = queryOne(
      "SELECT id, name, status FROM agencies WHERE id = ?",
      [agencyId]
    );
    if (!agency || agency.status !== "pending") {
      return res.status(404).json({ success: false, error: "Pending agency not found" });
    }

    db.run("UPDATE agencies SET status = 'active' WHERE id = ?", [agencyId]);
    db.run(
      "INSERT INTO audit_log (user_id, action, details) VALUES (?, ?, ?)",
      [req.user.id, "agency_activated", "Agency " + agency.name + " (ID " + agencyId + ")"]
    );
    save();

    res.json({ success: true, agencyId, status: "active" });
  });

  // Founder appoints an existing active user as an agency administrator.
  app.post("/api/founder/agencies/:id/administrator", authenticate, (req, res) => {
    if (!isFounder(req, res)) return;

    const agencyId = Number(req.params.id);
    const email = typeof req.body.email === "string"
      ? req.body.email.trim().toLowerCase() : "";

    if (!Number.isSafeInteger(agencyId) || agencyId < 1 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return res.status(400).json({ success: false, error: "Valid agency ID and account email are required" });
    }

    const agency = queryOne(
      "SELECT id, name FROM agencies WHERE id = ? AND status = 'active'",
      [agencyId]
    );
    if (!agency) {
      return res.status(404).json({ success: false, error: "Active agency not found" });
    }

    const user = queryOne(
      "SELECT id, email, role, status FROM users WHERE lower(email) = lower(?)",
      [email]
    );
    if (!user || user.status !== "active" || user.role === "founder") {
      return res.status(404).json({ success: false, error: "Eligible active account not found" });
    }

    const existing = queryOne(
      "SELECT id FROM agency_administrators WHERE agency_id = ? AND user_id = ?",
      [agencyId, user.id]
    );
    if (existing) {
      return res.status(409).json({ success: false, error: "This user already has an agency administrator assignment" });
    }

    try {
      db.run("BEGIN TRANSACTION");
      db.run(
        "INSERT INTO agency_administrators (agency_id, user_id, status) VALUES (?, ?, 'active')",
        [agencyId, user.id]
      );
      db.run(
        `INSERT INTO agency_memberships (agency_id, user_id, access_role, status)
         VALUES (?, ?, 'agency_admin', 'active')`,
        [agencyId, user.id]
      );
      db.run(
        "INSERT INTO audit_log (user_id, action, details) VALUES (?, ?, ?)",
        [req.user.id, "agency_administrator_appointed",
         "User " + user.email + " appointed to " + agency.name]
      );
      db.run("COMMIT");
      save();

      res.status(201).json({
        success: true,
        agencyId,
        administratorEmail: user.email,
        accessRole: "agency_admin"
      });
    } catch (error) {
      try { db.run("ROLLBACK"); } catch {}
      console.error("Agency administrator appointment error:", error.message);
      res.status(500).json({ success: false, error: "Could not appoint agency administrator" });
    }
  });

  // Return only the signed-in user's active agency memberships.
app.get("/api/agency/me", authenticate, (req, res) => {
  try {
    const result = db.exec(`
      SELECT
        a.id AS agencyId,
        a.name AS agencyName,
        a.agency_type AS agencyType,
        am.access_role AS accessRole
      FROM agency_memberships am
      JOIN agencies a ON a.id = am.agency_id
      WHERE am.user_id = ?
        AND am.status = 'active'
        AND a.status = 'active'
        AND (
          am.access_role = 'agency_member'
          OR (
            am.access_role = 'agency_admin'
            AND EXISTS (
              SELECT 1
              FROM agency_administrators aa
              WHERE aa.agency_id = am.agency_id
                AND aa.user_id = am.user_id
                AND aa.status = 'active'
            )
          )
        )
      ORDER BY a.name
    `, [req.user.id]);

    const memberships = result.length
      ? result[0].values.map(row =>
          Object.fromEntries(result[0].columns.map((column, i) => [column, row[i]]))
        )
      : [];

    return res.json({ success: true, memberships });
  } catch (error) {
    console.error("Agency membership lookup error:", error.message);
    return res.status(500).json({
      success: false,
      error: "Could not retrieve agency memberships"
    });
  }
});

// Direct enrollment is disabled. Use the invitation workflow instead.
  app.post("/api/agency/:agencyId/members", authenticate, (req, res) => {
    return res.status(410).json({
      success: false,
      error: "Direct enrollment is disabled. An agency invitation is required."
    });
  });

  // Agency administrator can view their own agency's memberships.
  app.get("/api/agency/:agencyId/members", authenticate, (req, res) => {
    const agencyId = Number(req.params.agencyId);
    if (!Number.isSafeInteger(agencyId) || agencyId < 1) {
      return res.status(400).json({ success: false, error: "Invalid agency ID" });
    }

    if (!getAgencyAdmin(req.user.id, agencyId)) {
      return res.status(403).json({ success: false, error: "Active administrator access to this agency is required" });
    }

    const result = db.exec(`
      SELECT u.email, am.access_role, am.status, am.created_at
      FROM agency_memberships am
      JOIN users u ON u.id = am.user_id
      WHERE am.agency_id = ?
      ORDER BY am.created_at
    `, [agencyId]);

    const members = result.length
      ? result[0].values.map(row =>
          Object.fromEntries(result[0].columns.map((column, i) => [column, row[i]])))
      : [];

    res.json({ success: true, members });
  });
}

module.exports = { registerAgencyAccessRoutes };
