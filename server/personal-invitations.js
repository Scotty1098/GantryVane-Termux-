const crypto = require("crypto");

function registerPersonalInvitationRoutes(app, options) {
  const {
    db,
    save,
    queryOne,
    authenticate,
    rateLimit,
    hashPassword,
    createAccessCard,
    createLoginSession
  } = options;

  const invitationLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10
  });

  function founderOnly(req, res, next) {
    if (!req.user || req.user.role !== "founder") {
      return res.status(403).json({
        success: false,
        error: "Founder authorization required"
      });
    }
    next();
  }

  function getInvitations() {
    const result = db.exec(`
      SELECT reference, invite_type, contact_type, contact_value,
             status, created_at, expires_at, accepted_at, revoked_at
      FROM personal_invitations
      ORDER BY created_at DESC
    `);

    if (!result.length) return [];

    return result[0].values.map(row =>
      Object.fromEntries(
        result[0].columns.map((column, index) => [column, row[index]])
      )
    );
  }


  // Public validation: never expose contact details or token hashes.
  app.post("/api/invitations/validate", invitationLimiter, (req, res) => {
    const token = typeof req.body.token === "string"
      ? req.body.token.trim()
      : "";

    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return res.status(400).json({
        success: false,
        valid: false,
        error: "Invalid invitation link."
      });
    }

    const tokenHash = crypto.createHash("sha256")
      .update(token)
      .digest("hex");

    const invitation = queryOne(
      `SELECT invite_type, status, expires_at
       FROM personal_invitations
       WHERE invite_token_hash = ?`,
      [tokenHash]
    );

    if (
      !invitation ||
      invitation.status !== "pending" ||
      new Date(invitation.expires_at).getTime() <= Date.now()
    ) {
      return res.status(400).json({
        success: false,
        valid: false,
        error: "This invitation is invalid, expired, revoked, or already used."
      });
    }

    return res.json({
      success: true,
      valid: true,
      inviteType: invitation.invite_type,
      expiresAt: invitation.expires_at
    });
  });


  // Accept a valid invitation and create the applicant's account.
  app.post("/api/invitations/accept", invitationLimiter, async (req, res) => {
    const token = typeof req.body?.token === "string"
      ? req.body.token.trim()
      : "";
    const email = typeof req.body?.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";
    const password = req.body?.password;

    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return res.status(400).json({
        success: false,
        error: "Invalid invitation link."
      });
    }

    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return res.status(400).json({
        success: false,
        error: "Enter a valid email address."
      });
    }

    if (typeof password !== "string" ||
        password.length < 12 || password.length > 128) {
      return res.status(400).json({
        success: false,
        error: "Password must be 12-128 characters."
      });
    }

    const tokenHash = crypto.createHash("sha256")
      .update(token)
      .digest("hex");

    const invitation = queryOne(
      `SELECT id, invite_type, contact_type, contact_value,
              status, expires_at
       FROM personal_invitations
       WHERE invite_token_hash = ?`,
      [tokenHash]
    );

    if (
      !invitation ||
      invitation.status !== "pending" ||
      new Date(invitation.expires_at).getTime() <= Date.now()
    ) {
      return res.status(400).json({
        success: false,
        error: "This invitation is invalid, expired, revoked, or already used."
      });
    }

    if (
      invitation.contact_type === "email" &&
      invitation.contact_value.trim().toLowerCase() !== email
    ) {
      return res.status(400).json({
        success: false,
        error: "The email does not match the invitation recipient."
      });
    }

    if (invitation.contact_type === "phone") {
      const phone = typeof req.body.phone === "string" ? req.body.phone.trim() : "";
      if (phone !== invitation.contact_value.trim()) {
        return res.status(400).json({
          success: false,
          error: "The phone number does not match the invitation recipient."
        });
      }
    } else if (invitation.contact_type !== "email") {
      return res.status(400).json({
        success: false,
        error: "This invitation cannot be used to create an account."
      });
    }

    const existing = queryOne(
      "SELECT id FROM users WHERE email = ?",
      [email]
    );

    if (existing) {
      return res.status(409).json({
        success: false,
        error: "An account already exists for this email address."
      });
    }

    let passwordHash;
    try {
      passwordHash = await hashPassword(password);
    } catch (error) {
      return res.status(400).json({
        success: false,
        error: error.message || "Unable to validate password."
      });
    }

    const restricted = invitation.invite_type === "level5" ||
      invitation.invite_type === "founder_black_label";

    const accountStatus = restricted ? "pending" : "active";

    try {
      db.run("BEGIN TRANSACTION");

      db.run(
        `INSERT INTO users
          (email, password_hash, role, workspace, status)
         VALUES (?, ?, 'citizen', 'citizen', ?)`,
        [email, passwordHash, accountStatus]
      );

      const createdUser = queryOne(
        "SELECT last_insert_rowid() AS id"
      );
      if (!createdUser || !createdUser.id) {
        throw new Error("Account creation failed.");
      }

      // Create only a Level 1 card until restricted access is approved.
      const card = createAccessCard(
        db,
        () => {},
        createdUser.id,
        1
      );
      if (!card) {
        throw new Error("Initial access setup failed.");
      }

      if (restricted) {
        db.run(
          `INSERT INTO invitation_approvals
            (invitation_id, applicant_user_id, approval_type, status)
           VALUES (?, ?, ?, 'pending')`,
          [invitation.id, createdUser.id, invitation.invite_type]
        );
      }

      db.run(
        `UPDATE personal_invitations
         SET status = 'accepted',
             accepted_user_id = ?,
             accepted_at = ?
         WHERE id = ? AND status = 'pending'`,
        [createdUser.id, new Date().toISOString(), invitation.id]
      );

      db.run("COMMIT");
      save();

      let session = null;
      if (!restricted) {
        session = createLoginSession(createdUser.id);
      }

      return res.status(201).json({
        success: true,
        status: restricted ? "pending_approval" : "active",
        requiresApproval: restricted,
        notice: restricted
          ? "Your application is awaiting founder approval. Restricted access has not been granted."
          : "Your Personal AI account is active.",
        ...(session ? {
          session: {
            token: session.token,
            expires: session.expires,
            refreshToken: session.refreshToken,
            refreshExpires: session.refreshExpires
          }
        } : {})
      });
    } catch (error) {
      try {
        db.run("ROLLBACK");
        save();
      } catch (_) {}

      if (error.message && error.message.includes("UNIQUE constraint failed")) {
        return res.status(409).json({
          success: false,
          error: "An account or invitation acceptance conflict occurred."
        });
      }

      console.error("Invitation acceptance failed:", error.message);
      return res.status(500).json({
        success: false,
        error: "Invitation acceptance could not be completed."
      });
    }
  });

  // Founder invitation dashboard data.
  app.get(
    "/api/invitations",
    authenticate,
    founderOnly,
    (req, res) => {
      const now = new Date().toISOString();

      db.run(
        `UPDATE personal_invitations
         SET status = 'expired'
         WHERE status = 'pending' AND expires_at <= ?`,
        [now]
      );
      save();

      return res.json({
        success: true,
        invitations: getInvitations()
      });
    }
  );

  // Create a secure, single-use invitation.
  app.post(
    "/api/invitations",
    authenticate,
    founderOnly,
    invitationLimiter,
    (req, res) => {
      const inviteType = req.body.inviteType;
      const contactType = req.body.contactType;

      const contactValue = typeof req.body.contactValue === "string"
        ? req.body.contactValue.trim()
        : "";

      const expiresInDays = req.body.expiresInDays === undefined
        ? 7
        : Number(req.body.expiresInDays);

      const allowedTypes = [
        "personal_ai",
        "level5",
        "founder_black_label"
      ];

      if (!allowedTypes.includes(inviteType)) {
        return res.status(400).json({
          success: false,
          error: "Invalid invitation type"
        });
      }

      if (!["email", "phone"].includes(contactType)) {
        return res.status(400).json({
          success: false,
          error: "Contact type must be email or phone"
        });
      }

      if (inviteType === "level5" && contactType !== "phone") {
        return res.status(400).json({
          success: false,
          error: "Level 5 invitations must use a phone number"
        });
      }

      if (
        contactType === "email" &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactValue)
      ) {
        return res.status(400).json({
          success: false,
          error: "Enter a valid email address"
        });
      }

      if (
        contactType === "phone" &&
        !/^\+[1-9]\d{7,14}$/.test(contactValue)
      ) {
        return res.status(400).json({
          success: false,
          error: "Enter a phone number in international format, such as +15551234567"
        });
      }

      if (
        !Number.isInteger(expiresInDays) ||
        expiresInDays < 1 ||
        expiresInDays > 30
      ) {
        return res.status(400).json({
          success: false,
          error: "Expiration must be between 1 and 30 days"
        });
      }

      const existing = queryOne(
        `SELECT id FROM personal_invitations
         WHERE invite_type = ?
           AND contact_type = ?
           AND contact_value = ?
           AND status = 'pending'
           AND expires_at > ?`,
        [inviteType, contactType, contactValue, new Date().toISOString()]
      );

      if (existing) {
        return res.status(409).json({
          success: false,
          error: "An active invitation already exists for this contact"
        });
      }

      const reference = crypto.randomBytes(12).toString("hex");
      const token = crypto.randomBytes(32).toString("hex");
      const tokenHash = crypto.createHash("sha256")
        .update(token)
        .digest("hex");

      const expiresAt = new Date(
        Date.now() + expiresInDays * 24 * 60 * 60 * 1000
      ).toISOString();

      db.run(
        `INSERT INTO personal_invitations
         (reference, invite_type, contact_type, contact_value,
          invite_token_hash, created_by, expires_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          reference,
          inviteType,
          contactType,
          contactValue,
          tokenHash,
          req.user.id,
          expiresAt
        ]
      );

      save();

      return res.status(201).json({
        success: true,
        reference,
        inviteType,
        contactType,
        contactValue,
        status: "pending",
        expiresAt,
        developmentActivationToken:
          process.env.NODE_ENV === "production" ? undefined : token,
        deliveryStatus: "not_sent",
        notice: "Invitation created. No email or text message has been sent."
      });
    }
  );


  // Founder-only application review queue.
  app.get(
    "/api/invitations/approvals",
    authenticate,
    founderOnly,
    (req, res) => {
      const result = db.exec(`
        SELECT a.id, a.invitation_id, a.applicant_user_id,
               a.approval_type, a.status, a.created_at,
               u.email
        FROM invitation_approvals a
        JOIN users u ON u.id = a.applicant_user_id
        WHERE a.status = 'pending'
        ORDER BY a.created_at ASC
      `);

      const applications = result.length
        ? result[0].values.map(row =>
            Object.fromEntries(
              result[0].columns.map((column, i) => [column, row[i]])
            )
          )
        : [];

      return res.json({ success: true, applications });
    }
  );

  // Final decisions are made only by an authenticated founder.
  app.post(
    "/api/invitations/approvals/:id/decision",
    authenticate,
    founderOnly,
    invitationLimiter,
    (req, res) => {
      const approvalId = Number(req.params.id);
      const decision = req.body?.decision;
      const notes = typeof req.body?.notes === "string"
        ? req.body.notes.trim().slice(0, 1000)
        : "";

      if (!Number.isSafeInteger(approvalId) || approvalId < 1) {
        return res.status(400).json({
          success: false,
          error: "Invalid application ID."
        });
      }

      if (!["approved", "declined"].includes(decision)) {
        return res.status(400).json({
          success: false,
          error: "Decision must be approved or declined."
        });
      }

      const application = queryOne(
        `SELECT a.id, a.applicant_user_id, a.approval_type,
                a.status, u.status AS account_status
         FROM invitation_approvals a
         JOIN users u ON u.id = a.applicant_user_id
         WHERE a.id = ?`,
        [approvalId]
      );

      if (!application || application.status !== "pending") {
        return res.status(404).json({
          success: false,
          error: "Pending application not found."
        });
      }

      if (application.account_status !== "pending") {
        return res.status(409).json({
          success: false,
          error: "Applicant account is not in pending status."
        });
      }

      try {
        db.run("BEGIN TRANSACTION");

        if (decision === "approved") {
          if (application.approval_type === "level5") {
            db.run(
              `UPDATE access_cards
               SET access_level = 5, updated_at = ?
               WHERE user_id = ? AND status = 'active'`,
              [new Date().toISOString(), application.applicant_user_id]
            );
            if (db.getRowsModified() !== 1) {
              throw new Error("Active access card not found for Level 5 applicant.");
            }
          } else if (application.approval_type === "founder_black_label") {
            db.run(
              "UPDATE users SET role = 'black_label' WHERE id = ? AND status = 'pending'",
              [application.applicant_user_id]
            );
            if (db.getRowsModified() !== 1) {
              throw new Error("Black Label applicant account was not updated.");
            }
          } else {
            throw new Error("Unknown application type.");
          }

          db.run(
            "UPDATE users SET status = 'active' WHERE id = ? AND status = 'pending'",
            [application.applicant_user_id]
          );
          if (db.getRowsModified() !== 1) {
            throw new Error("Applicant account could not be activated.");
          }
        }

        db.run(
          `UPDATE invitation_approvals
           SET status = ?, reviewed_by = ?, reviewed_at = ?,
               decision_notes = ?
           WHERE id = ? AND status = 'pending'`,
          [
            decision,
            req.user.id,
            new Date().toISOString(),
            notes,
            approvalId
          ]
        );

        db.run("COMMIT");
        save();

        return res.json({
          success: true,
          applicationId: approvalId,
          decision,
          approvalType: application.approval_type,
          accessGranted: decision === "approved"
        });
      } catch (error) {
        try {
          db.run("ROLLBACK");
          save();
        } catch (_) {}

        console.error("Application decision failed:", error.message);
        return res.status(500).json({
          success: false,
          error: "Application decision could not be completed."
        });
      }
    }
  );

  // Revoke an invitation that has not been accepted.
  app.post(
    "/api/invitations/:reference/revoke",
    authenticate,
    founderOnly,
    invitationLimiter,
    (req, res) => {
      const reference = req.params.reference;

      const invitation = queryOne(
        `SELECT id, status FROM personal_invitations
         WHERE reference = ?`,
        [reference]
      );

      if (!invitation || invitation.status !== "pending") {
        return res.status(404).json({
          success: false,
          error: "Pending invitation not found"
        });
      }

      db.run(
        `UPDATE personal_invitations
         SET status = 'revoked', revoked_at = ?
         WHERE id = ? AND status = 'pending'`,
        [new Date().toISOString(), invitation.id]
      );

      save();

      return res.json({
        success: true,
        reference,
        status: "revoked"
      });
    }
  );
}

module.exports = { registerPersonalInvitationRoutes };
