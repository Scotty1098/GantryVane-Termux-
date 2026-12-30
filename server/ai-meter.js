const { queryAll } = require("./query");
const { completeChat } = require("./ai-provider");
const { readEntitlement } = require("./entitlements");

function today() {
  return new Date().toISOString().slice(0, 10);
}

function estimateTokens(instructions, input) {
  const text = String(instructions || "") + (input || []).map(item => item && item.content ? item.content : "").join(" ");
  return Math.max(1, Math.ceil(text.length / 4));
}

function recordUsage(db, save, userId, tier, tokens) {
  const day = today();
  const row = queryAll(
    db,
    "SELECT calls, tokens FROM ai_usage_meter WHERE user_id = ? AND day = ? AND tier = ?",
    [userId, day, tier]
  )[0];
  if (row) {
    db.run(
      "UPDATE ai_usage_meter SET calls = ?, tokens = ? WHERE user_id = ? AND day = ? AND tier = ?",
      [Number(row.calls) + 1, Number(row.tokens) + tokens, userId, day, tier]
    );
  } else {
    db.run(
      "INSERT INTO ai_usage_meter (user_id, day, tier, calls, tokens) VALUES (?, ?, ?, 1, ?)",
      [userId, day, tier, tokens]
    );
  }
  save();
}

async function meteredCompleteChat(db, save, user, payload) {
  const entitlement = readEntitlement(db, user);
  const reply = await completeChat(payload);
  const tokens = estimateTokens(payload && payload.instructions, payload && payload.input) + Math.ceil(String(reply || "").length / 4);
  if (user && user.id) recordUsage(db, save, user.id, entitlement.tier, tokens);
  return reply;
}

function readMeter(db, userId) {
  return queryAll(
    db,
    "SELECT day, tier, calls, tokens FROM ai_usage_meter WHERE user_id = ? ORDER BY day DESC",
    [userId]
  );
}

module.exports = { meteredCompleteChat, recordUsage, readMeter, estimateTokens };
