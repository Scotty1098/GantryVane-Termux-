const crypto = require("crypto");

function registerAgencyInvitationRoutes(app, options) {
  const { db, save, queryOne, authenticate, rateLimit } = options;

  const invitationLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10
  });

  function getAgencyAdmin(userId, agencyId) {
    return queryOne(`
      SELECT aa.id, aa.agency_id, a.name
      FROM agency_administrators aa
      JOIN agencies a ON a.id = aa.agency_id
      WHERE aa.user_id = ?
        AND aa.agency_id = ?
        AND aa.status = 'active'
        AND a.status = 'active'
    `, [userId, agencyId]);
  }

  function validEmail(email) {
    return typeof email === "string" &&
      email.length <= 254 &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function audit(userId, action, details) {
    db.run(
      "INSERT INTO audit_log (user_id, action, details) VALUES (?, ?, ?)",
      [userId, action, details]
    );
  }

  // Agency administrator creates a one-time invitation.
  app.post(
    "/api/agency/:agencyId/invitations",
    authenticate,
    invitationLimiter,
    (req, res) => {
      const agencyId = Number(req.params.agencyId);
      const email = typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase() : "";
      const days = req.body.expiresInDays === undefined
        ? 7 : Number(req.body.expiresInDays);

      if (!Number.isSafeInteger(agencyId) || agencyId < 1 ||
          !validEmail(email) ||
          !Number.isInteger(days) || days < 1 || days > 30) {
        return res.status(400).json({
          success: false,
          error: "Valid agency ID, email, and expiry of 1–30 days are required"
        });
      }

      const admin = getAgencyAdmin(req.user.id, agencyId);
      if (!admin) {
        return res.status(403).json({
          success: false,
          error: "Active administrator access to this agency is required"
        });
      }

      const user = queryOne(
        "SELECT id, status FROM users WHERE lower(email) = lower(?)",
        [email]
      );

      if (user && user.status !== "active") {
        return res.status(403).json({
          success: false,
          error: "The invited account is not active"
        });
      }

      if (user) {
        const membership = queryOne(
          "SELECT id FROM agency_memberships WHERE agency_id = ? AND user_id = ?",
          [agencyId, user.id]
        );

        if (membership) {
          return res.status(409).json({
            success: false,
            error: "This account already has an agency membership"
          });
        }
      }

      const pending = queryOne(`
        SELECT id FROM agency_invitations
        WHERE agency_id = ?
          AND lower(email) = lower(?)
          AND status = 'pending'
          AND expires_at > ?
      `, [agencyId, email, new Date().toISOString()]);

      if (pending) {
        return res.status(409).json({
          success: false,
          error: "A pending invitation already exists for this email"
        });
      }

      const token = crypto.randomBytes(32).toString("hex");
      const tokenHash = crypto.createHash("sha256")
        .update(token)
        .digest("hex");
      const expiresAt = new Date(
        Date.now() + days * 24 * 60 * 60 * 1000
      ).toISOString();

      try {
        db.run(`
          INSERT INTO agency_invitations
            (agency_id, email, invite_token_hash, invited_by, expires_at)
          VALUES (?, ?, ?, ?, ?)
        `, [agencyId, email, tokenHash, req.user.id, expiresAt]);

        audit(
          req.user.id,
          "agency_invitation_created",
          "Invitation for " + email + " to " + admin.name
        );

        save();

        const response = {
          success: true,
          status: "pending",
          agencyId,
          expiresAt,
          deliveryStatus: "not_sent",
          message: "Invitation created. No email or text message has been sent."
        };

        if (process.env.NODE_ENV !== "production") {
          response.developmentActivationToken = token;
        }

        res.status(201).json(response);
      } catch (error) {
        console.error("Agency invitation creation error:", error.message);
        res.status(500).json({
          success: false,
          error: "Could not create agency invitation"
        });
      }
    }
  );

  // Existing signed-in user accepts an invitation.
  app.post(
    "/api/agency/invitations/accept",
    authenticate,
    invitationLimiter,
    (req, res) => {
      const token = typeof req.body.token === "string"
        ? req.body.token.trim() : "";

      if (!/^[a-f0-9]{64}$/i.test(token)) {
        return res.status(400).json({
          success: false,
          error: "Invalid invitation token"
        });
      }

      const tokenHash = crypto.createHash("sha256")
        .update(token)
        .digest("hex");

      const invitation = queryOne(`
        SELECT ai.id, ai.agency_id, ai.email, ai.status, ai.expires_at,
               a.name AS agency_name, a.status AS agency_status
        FROM agency_invitations ai
        JOIN agencies a ON a.id = ai.agency_id
        WHERE ai.invite_token_hash = ?
      `, [tokenHash]);

      if (!invitation || invitation.status !== "pending" ||
          new Date(invitation.expires_at).getTime() <= Date.now()) {
        return res.status(400).json({
          success: false,
          error: "Invitation is invalid, expired, or already used"
        });
      }

      if (invitation.agency_status !== "active") {
        return res.status(403).json({
          success: false,
          error: "This agency is not currently active"
        });
      }

      if (String(invitation.email).toLowerCase() !==
          String(req.user.email).toLowerCase()) {
        return res.status(403).json({
          success: false,
          error: "Sign in with the account email that received this invitation"
        });
      }

      const existing = queryOne(
        "SELECT id FROM agency_memberships WHERE agency_id = ? AND user_id = ?",
        [invitation.agency_id, req.user.id]
      );

      if (existing) {
        return res.status(409).json({
          success: false,
          error: "This account already has an agency membership"
        });
      }

      try {
        db.run("BEGIN TRANSACTION");

        db.run(`
          UPDATE agency_invitations
          SET status = 'accepted',
              accepted_user_id = ?,
              accepted_at = ?
          WHERE id = ? AND status = 'pending'
        `, [req.user.id, new Date().toISOString(), invitation.id]);

        if (db.getRowsModified() !== 1) {
          db.run("ROLLBACK");
          return res.status(409).json({
            success: false,
            error: "This invitation has already been used or revoked"
          });
        }

        db.run(`
          INSERT INTO agency_memberships
            (agency_id, user_id, access_role, status)
          VALUES (?, ?, 'agency_member', 'active')
        `, [invitation.agency_id, req.user.id]);

        audit(
          req.user.id,
          "agency_invitation_accepted",
          "Joined agency " + invitation.agency_name
        );

        db.run("COMMIT");
        save();

        res.json({
          success: true,
          agencyId: invitation.agency_id,
          agencyName: invitation.agency_name,
          accessRole: "agency_member",
          status: "active"
        });
      } catch (error) {
        try { db.run("ROLLBACK"); } catch {}
        console.error("Agency invitation acceptance error:", error.message);
        res.status(500).json({
          success: false,
          error: "Could not accept agency invitation"
        });
      }
    }
  );

  // Agency administrator lists invitations without exposing token hashes.
  app.get("/api/agency/:agencyId/invitations", authenticate, (req, res) => {
    const agencyId = Number(req.params.agencyId);

    if (!Number.isSafeInteger(agencyId) || agencyId < 1) {
      return res.status(400).json({
        success: false,
        error: "Invalid agency ID"
      });
    }

    if (!getAgencyAdmin(req.user.id, agencyId)) {
      return res.status(403).json({
        success: false,
        error: "Active administrator access to this agency is required"
      });
    }

    const result = db.exec(`
      SELECT id, email, status, invited_by, expires_at,
             accepted_at, revoked_at, created_at
      FROM agency_invitations
      WHERE agency_id = ?
      ORDER BY created_at DESC
    `, [agencyId]);

    const invitations = result.length
      ? result[0].values.map(row =>
          Object.fromEntries(
            result[0].columns.map((column, i) => [column, row[i]])
          ))
      : [];

    res.json({ success: true, invitations });
  });

  // Agency administrator revokes a pending invitation.
  app.post(
    "/api/agency/:agencyId/invitations/:invitationId/revoke",
    authenticate,
    (req, res) => {
      const agencyId = Number(req.params.agencyId);
      const invitationId = Number(req.params.invitationId);

      if (!Number.isSafeInteger(agencyId) || agencyId < 1 ||
          !Number.isSafeInteger(invitationId) || invitationId < 1) {
        return res.status(400).json({
          success: false,
          error: "Invalid agency or invitation ID"
        });
      }

      const admin = getAgencyAdmin(req.user.id, agencyId);
      if (!admin) {
        return res.status(403).json({
          success: false,
          error: "Active administrator access to this agency is required"
        });
      }

      const invitation = queryOne(`
        SELECT id, email
        FROM agency_invitations
        WHERE id = ? AND agency_id = ? AND status = 'pending'
      `, [invitationId, agencyId]);

      if (!invitation) {
        return res.status(404).json({
          success: false,
          error: "Pending invitation not found"
        });
      }

      try {
        db.run(`
          UPDATE agency_invitations
          SET status = 'revoked', revoked_at = ?
          WHERE id = ? AND agency_id = ? AND status = 'pending'
        `, [new Date().toISOString(), invitationId, agencyId]);

        audit(
          req.user.id,
          "agency_invitation_revoked",
          "Invitation for " + invitation.email + " revoked in " + admin.name
        );

        save();
        res.json({ success: true, status: "revoked" });
      } catch (error) {
        console.error("Agency invitation revocation error:", error.message);
        res.status(500).json({
          success: false,
          error: "Could not revoke agency invitation"
        });
      }
    }
  );

}

module.exports = { registerAgencyInvitationRoutes };
