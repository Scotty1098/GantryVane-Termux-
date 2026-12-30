const BLOCKED = /\b(weapon|firearm|gun|ammo|ammunition|suppressor|silencer|explosive|bomb|grenade|detonator|propellant|thermite|ghost gun|auto sear|bump stock|nerve agent|ricin|sarin|ied)\b/i;

function safetyProblem(text) {
  const value = String(text || "");
  if (BLOCKED.test(value)) {
    return "That request is blocked. AI World does not design weapons, firearm parts, explosives, or other dangerous items.";
  }
  return null;
}

function isBlocked(text) {
  return Boolean(safetyProblem(text));
}

module.exports = { safetyProblem, isBlocked, BLOCKED };
