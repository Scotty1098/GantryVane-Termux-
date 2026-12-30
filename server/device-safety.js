const WEAPON = /\b(weapon|firearm|gun|ammo|ammunition|suppressor|silencer|ghost gun|auto sear|bump stock)\b/i;
const HARM = /\b(hurt people|kill|maim)\b/i;
const ENERGETIC = /\b(explosive|bomb|grenade|detonator|propellant|thermite|ied|gunpowder)\b/i;
const BATTERY = /\b(battery synthesis|make a battery|electrolyte recipe)\b/i;
const ITAR = /\b(itar|export[- ]controlled|munition|usml)\b/i;
const VEHICLE = /\b(vehicle control|steer the car|drive the car|aircraft control)\b/i;
const PLC = /\b(industrial plc|plc rack|scada|factory line|employer equipment|work equipment)\b/i;

function deviceSafetyProblem(text) {
  const value = String(text || "");
  if (WEAPON.test(value) || HARM.test(value)) {
    return "That job is blocked. Guns, gun parts, and devices meant to hurt people cannot be printed or controlled.";
  }
  if (ENERGETIC.test(value)) return "That job is blocked. Propellant, explosive, and related energetic work is not allowed.";
  if (BATTERY.test(value)) return "That job is blocked. Battery synthesis is not allowed.";
  if (ITAR.test(value)) return "That job is blocked. ITAR and export-controlled content is not allowed.";
  if (VEHICLE.test(value)) return "That job is blocked. Vehicle control is not allowed.";
  if (PLC.test(value)) return "That job is blocked. Industrial PLCs and employer or work equipment are not allowed.";
  return null;
}

function lanHostProblem(host) {
  const value = String(host || "").trim().toLowerCase();
  if (!value) return null;
  if (value === "localhost" || value === "127.0.0.1") return null;
  if (/^10\.\d+\.\d+\.\d+$/.test(value)) return null;
  if (/^192\.168\.\d+\.\d+$/.test(value)) return null;
  if (/^172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+$/.test(value)) return null;
  if (/^[a-z0-9-]+\.local$/.test(value)) return null;
  return "Device connections are limited to local network addresses.";
}

function clampNumber(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

module.exports = { deviceSafetyProblem, lanHostProblem, clampNumber };
