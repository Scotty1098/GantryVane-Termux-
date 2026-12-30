const { queryAll } = require("./query");

function founderEmails() {
  const raw = typeof process.env.FOUNDER_EMAILS === "string"
    ? process.env.FOUNDER_EMAILS
    : "";
  return new Set(
    raw
      .split(",")
      .map(email => email.trim().toLowerCase())
      .filter(Boolean)
  );
}

function isFounderEmail(email) {
  if (typeof email !== "string") return false;
  return founderEmails().has(email.trim().toLowerCase());
}

function promoteUserIfFounder(db, save, user) {
  if (!user || user.status !== "active") return user;
  if (user.role === "founder") return user;
  if (!isFounderEmail(user.email)) return user;

  db.run(
    "UPDATE users SET role = 'founder' WHERE id = ? AND status = 'active' AND role <> 'founder'",
    [user.id]
  );
  save();
  console.log("Promoted user id " + user.id + " to founder.");
  return { ...user, role: "founder" };
}

function promoteFoundersOnBoot(db, save) {
  const emails = founderEmails();
  if (!emails.size) return 0;

  const users = queryAll(
    db,
    "SELECT id, email, role, status FROM users WHERE status = 'active'"
  );

  let promoted = 0;
  for (const user of users) {
    if (user.role === "founder") continue;
    if (!isFounderEmail(user.email)) continue;
    db.run(
      "UPDATE users SET role = 'founder' WHERE id = ? AND status = 'active' AND role <> 'founder'",
      [user.id]
    );
    console.log("Promoted user id " + user.id + " to founder.");
    promoted += 1;
  }

  if (promoted) save();
  return promoted;
}

module.exports = {
  founderEmails,
  isFounderEmail,
  promoteUserIfFounder,
  promoteFoundersOnBoot
};
