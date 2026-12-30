const crypto = require("crypto");
const { promisify } = require("util");

const scrypt = promisify(crypto.scrypt);

async function hashPassword(password) {
  if (typeof password !== "string" ||
      password.length < 12 ||
      password.length > 128) {
    throw new Error("Password must be 12-128 characters.");
  }

  const salt = crypto.randomBytes(16);
  const hash = await scrypt(password, salt, 64);

  return [
    "scrypt",
    salt.toString("hex"),
    hash.toString("hex")
  ].join("$");
}

async function verifyPassword(password, stored) {
  if (typeof password !== "string" ||
      typeof stored !== "string") {
    return false;
  }

  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }

  try {
    const salt = Buffer.from(parts[1], "hex");
    const expected = Buffer.from(parts[2], "hex");

    if (salt.length !== 16 || expected.length !== 64) {
      return false;
    }

    const actual = await scrypt(password, salt, 64);

    return crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

function createSessionToken() {
  return crypto.randomBytes(32).toString("hex");
}

function hashSessionToken(token) {
  const secret = typeof process.env.SESSION_SECRET === "string" && process.env.SESSION_SECRET.trim()
    ? process.env.SESSION_SECRET.trim()
    : "";
  try {
    const stored = require("./session-secret").getSessionSecret();
    const key = stored || secret;
    if (key) {
      return crypto.createHmac("sha256", key).update(String(token)).digest("hex");
    }
  } catch {
    // Fall through to the legacy hash if the secret helper is unavailable.
  }
  return crypto.createHash("sha256")
    .update(token)
    .digest("hex");
}

function legacyHashSessionToken(token) {
  return crypto.createHash("sha256")
    .update(token)
    .digest("hex");
}

module.exports = {
  hashPassword,
  verifyPassword,
  createSessionToken,
  hashSessionToken,
  legacyHashSessionToken
};
