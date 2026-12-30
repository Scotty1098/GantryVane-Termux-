const BLOCKED = /\b(weapon|firearm|gun|ammo|ammunition|suppressor|silencer|explosive|bomb|grenade|ghost gun|auto sear)\b/i;

export function printSafetyProblem(text) {
  if (BLOCKED.test(String(text || ""))) {
    return "That print is blocked. Weapons, firearm parts, ammunition, and suppressors cannot be printed.";
  }
  return null;
}

export function lanHostProblem(host) {
  const value = String(host || "").trim().toLowerCase();
  if (!value) return "Enter a printer address on your local network.";
  if (value === "localhost" || value === "127.0.0.1") return null;
  if (/^10\.\d+\.\d+\.\d+$/.test(value)) return null;
  if (/^192\.168\.\d+\.\d+$/.test(value)) return null;
  if (/^172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+$/.test(value)) return null;
  if (/^[a-z0-9-]+\.local$/.test(value)) return null;
  return "Printer connections are limited to local network addresses.";
}
