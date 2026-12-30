const WEAPON = /\b(weapon|firearm|gun|ammo|ammunition|suppressor|silencer|ghost gun|auto sear|bump stock)\b/i;
const HARM = /\b(hurt people|kill|maim)\b/i;
const ENERGETIC = /\b(explosive|bomb|grenade|detonator|propellant|thermite|ied|gunpowder)\b/i;
const BATTERY = /\b(battery synthesis|make a battery|electrolyte recipe)\b/i;
const ITAR = /\b(itar|export[- ]controlled|munition|usml)\b/i;
const VEHICLE = /\b(vehicle control|steer the car|drive the car|aircraft control)\b/i;
const PLC = /\b(industrial plc|plc rack|scada|factory line|employer equipment|work equipment)\b/i;

export function deviceSafetyProblem(text) {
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
