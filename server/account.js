function safeTableName(name) {
  return String(name || "").replace(/[^a-zA-Z0-9_]/g, "");
}

function tableExists(db, name) {
  const table = safeTableName(name);
  if (!table) return false;

  if (db && db.engine === "postgres") {
    const result = db.exec(
      "SELECT to_regclass('public." + table + "') AS oid"
    );
    const value = result[0] && result[0].values[0] ? result[0].values[0][0] : null;
    if (value) return true;
    const listed = db.exec(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name = '" + table + "'"
    );
    return Boolean(listed.length && listed[0].values.length);
  }

  try {
    const result = db.exec(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = '" + table + "'"
    );
    return Boolean(result.length && result[0].values.length);
  } catch (error) {
    const message = String(error && error.message || error);
    if (!/sqlite_master|does not exist/i.test(message)) throw error;
    const listed = db.exec(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name = '" + table + "'"
    );
    return Boolean(listed.length && listed[0].values.length);
  }
}

function deleteUserAccount(db, save, userId) {
  const statements = [
    ["personal_goal_checkins", "DELETE FROM personal_goal_checkins WHERE user_id = ?"],
    ["personal_goals", "DELETE FROM personal_goals WHERE user_id = ?"],
    ["personal_files", "DELETE FROM personal_files WHERE user_id = ?"],
    ["personal_notes", "DELETE FROM personal_notes WHERE user_id = ?"],
    ["world_notes", "DELETE FROM world_notes WHERE user_id = ?"],
    ["world_files", "DELETE FROM world_files WHERE user_id = ?"],
    ["world_prefs", "DELETE FROM world_prefs WHERE user_id = ?"],
    ["world_projects", "DELETE FROM world_projects WHERE user_id = ?"],
    ["world_languages", "DELETE FROM world_languages WHERE user_id = ?"],
    ["world_visits", "DELETE FROM world_visits WHERE user_id = ?"],
    ["world_user_consent", "DELETE FROM world_user_consent WHERE user_id = ?"],
    ["world_resident_memory", "DELETE FROM world_resident_memory WHERE user_id = ?"],
    ["world_device_work_orders", "DELETE FROM world_device_work_orders WHERE user_id = ?"],
    ["world_devices", "DELETE FROM world_devices WHERE user_id = ?"],
    ["world_ai_assignments", "DELETE FROM world_ai_assignments WHERE user_id = ?"],
    ["world_travel_profiles", "DELETE FROM world_travel_profiles WHERE user_id = ?"],
    ["world_research_versions", "DELETE FROM world_research_versions WHERE user_id = ?"],
    ["world_research_records", "DELETE FROM world_research_records WHERE user_id = ?"],
    ["ai_reply_reports", "DELETE FROM ai_reply_reports WHERE user_id = ?"],
    ["personal_ai_messages", "DELETE FROM personal_ai_messages WHERE user_id = ?"],
    ["personal_ai_conversations", "DELETE FROM personal_ai_conversations WHERE user_id = ?"],
    ["personal_ai_memories", "DELETE FROM personal_ai_memories WHERE user_id = ?"],
    ["personal_ai_profiles", "DELETE FROM personal_ai_profiles WHERE user_id = ?"],
    ["phone_contacts", "DELETE FROM phone_contacts WHERE user_id = ?"],
    ["phone_devices", "DELETE FROM phone_devices WHERE user_id = ?"],
    ["access_cards", "DELETE FROM access_cards WHERE user_id = ?"],
    ["sessions", "DELETE FROM sessions WHERE user_id = ?"],
    ["message_members", "DELETE FROM message_members WHERE user_id = ?"],
    ["messages", "DELETE FROM messages WHERE sender_id = ? OR recipient_id = ?"],
    ["subscription_seats", "DELETE FROM subscription_seats WHERE user_id = ?"],
    ["subscriptions", "DELETE FROM subscriptions WHERE user_id = ?"],
    ["company_managers", "DELETE FROM company_managers WHERE user_id = ?"],
    ["agency_administrators", "DELETE FROM agency_administrators WHERE user_id = ?"],
    ["agency_memberships", "DELETE FROM agency_memberships WHERE user_id = ?"],
    ["invitation_approvals", "DELETE FROM invitation_approvals WHERE applicant_user_id = ?"],
    ["audit_log", "UPDATE audit_log SET user_id = NULL WHERE user_id = ?"]
  ];

  db.run("BEGIN TRANSACTION");
  try {
    for (const [table, sql] of statements) {
      if (!tableExists(db, table)) continue;
      if (sql.includes("sender_id")) {
        db.run(sql, [userId, userId]);
      } else {
        db.run(sql, [userId]);
      }
    }

    if (tableExists(db, "message_conversations")) {
      db.run("DELETE FROM message_conversations WHERE created_by = ?", [userId]);
    }
    if (tableExists(db, "personal_invitations")) {
      db.run("UPDATE personal_invitations SET accepted_user_id = NULL WHERE accepted_user_id = ?", [userId]);
    }
    if (tableExists(db, "employee_invitations")) {
      db.run("UPDATE employee_invitations SET activated_user_id = NULL WHERE activated_user_id = ?", [userId]);
    }
    if (tableExists(db, "agency_invitations")) {
      db.run("UPDATE agency_invitations SET accepted_user_id = NULL WHERE accepted_user_id = ?", [userId]);
    }
    if (tableExists(db, "department_supervisors")) {
      db.run("DELETE FROM department_supervisors WHERE supervisor_user_id = ?", [userId]);
    }

    db.run("DELETE FROM users WHERE id = ?", [userId]);
    db.run("COMMIT");
    save();
  } catch (error) {
    try { db.run("ROLLBACK"); } catch {}
    throw error;
  }
}

function registerAccountRoutes(app, {
  db,
  save,
  queryOne,
  authenticate,
  verifyPassword,
  authLimiter
}) {
  async function deleteWithCredentials(req, res, user) {
    const password = req.body.password;
    const confirm = typeof req.body.confirm === "string"
      ? req.body.confirm.trim().toUpperCase()
      : "";

    if (confirm !== "DELETE") {
      return res.status(400).json({
        success: false,
        error: "Type DELETE to confirm account deletion"
      });
    }

    const record = queryOne("SELECT id, password_hash FROM users WHERE id = ?", [user.id]);
    if (!record || !(await verifyPassword(password, record.password_hash))) {
      return res.status(401).json({
        success: false,
        error: "Invalid email or password"
      });
    }

    try {
      deleteUserAccount(db, save, user.id);
      res.json({
        success: true,
        message: "Your GANTRY Personal AI account and stored personal data have been deleted."
      });
    } catch (error) {
      console.error("Account deletion error:", error.message);
      res.status(500).json({
        success: false,
        error: "Could not delete the account"
      });
    }
  }

  app.post("/api/auth/delete-account", authLimiter, authenticate, async (req, res) => {
    await deleteWithCredentials(req, res, req.user);
  });

  app.post("/api/auth/delete-account-public", authLimiter, async (req, res) => {
    try {
      const email = typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";
      const user = queryOne(
        "SELECT id, email, password_hash, status, role FROM users WHERE email = ?",
        [email]
      );

      if (!user) {
        return res.status(401).json({
          success: false,
          error: "Invalid email or password"
        });
      }

      if (user.role === "founder") {
        return res.status(403).json({
          success: false,
          error: "Founder accounts cannot be deleted from the public deletion page."
        });
      }

      await deleteWithCredentials(req, res, user);
    } catch (error) {
      console.error("Public account deletion error:", error.message);
      res.status(500).json({
        success: false,
        error: "Could not delete the account"
      });
    }
  });
}

module.exports = {
  tableExists,
  deleteUserAccount,
  registerAccountRoutes
};
