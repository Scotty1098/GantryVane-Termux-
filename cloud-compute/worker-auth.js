"use strict";

const crypto = require("node:crypto");

const TOKEN_PREFIX = "gwrk";
const SECRET_BYTES = 32;
const ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{2,79}$/;

function digest(secret) {
  return crypto.createHash("sha256").update(secret, "utf8").digest();
}

/**
 * Creates a one-time worker credential. Persist only tokenHash and workerId.
 * The plaintext token must be delivered once over an authenticated channel
 * and must never be logged or included in worker snapshots.
 */
function issueWorkerToken(workerId) {
  if (typeof workerId !== "string" || !ID_RE.test(workerId)) throw new Error("invalid_worker_id");
  const secret = crypto.randomBytes(SECRET_BYTES).toString("base64url");
  const token = TOKEN_PREFIX + "." + workerId + "." + secret;
  return { workerId, token, tokenHash: digest(secret).toString("hex") };
}

function parseBearer(header) {
  if (typeof header !== "string") return null;
  const match = /^Bearer (gwrk\.([a-zA-Z0-9][a-zA-Z0-9._:-]{2,79})\.([A-Za-z0-9_-]{43}))$/.exec(header);
  if (!match) return null;
  return { token: match[1], workerId: match[2], secret: match[3] };
}

/**
 * expectedHashLookup(workerId) must retrieve the stored hex SHA-256 digest
 * from the dedicated compute-control database. Return null for unknown,
 * revoked, or disabled workers. Never accept a hash supplied by the caller.
 */
async function authenticateWorker(header, expectedHashLookup) {
  const parsed = parseBearer(header);
  if (!parsed || typeof expectedHashLookup !== "function") return null;
  const expectedHex = await expectedHashLookup(parsed.workerId);
  if (typeof expectedHex !== "string" || !/^[a-f0-9]{64}$/i.test(expectedHex)) return null;
  const actual = digest(parsed.secret);
  const expected = Buffer.from(expectedHex, "hex");
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null;
  return { workerId: parsed.workerId };
}

module.exports = { issueWorkerToken, parseBearer, authenticateWorker };
