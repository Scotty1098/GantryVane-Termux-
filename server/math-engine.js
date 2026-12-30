const { create, all } = require("mathjs");
const nerdamer = require("nerdamer");

const math = create(all, { number: "number" });

function stepsFor(expression, result) {
  return [
    `Input: ${expression}`,
    `Engine result: ${result}`,
    "Calculated by the math engine, not guessed."
  ];
}

function evaluateExpression(expression) {
  const text = String(expression || "").trim();
  if (!text || text.length > 400) throw new Error("Enter a math expression up to 400 characters.");
  if (/[;{}]|import|require|process|global/i.test(text)) throw new Error("That expression is not allowed.");
  const value = math.evaluate(text);
  const result = typeof value === "object" && value && value.toString ? value.toString() : String(value);
  return { result, steps: stepsFor(text, result), latex: `${text} = ${result}` };
}

function cas(expression, action) {
  const text = String(expression || "").trim();
  if (!text || text.length > 400) throw new Error("Enter an expression up to 400 characters.");
  let result;
  if (action === "solve") result = nerdamer.solve(text, "x").toString();
  else if (action === "diff") result = nerdamer.diff(text, "x").toString();
  else if (action === "integrate") result = nerdamer.integrate(text, "x").toString();
  else result = nerdamer(text).simplify().toString();
  return { result, steps: [`CAS ${action || "simplify"}: ${text}`, `Result: ${result}`], latex: result };
}

function engineering(kind, input) {
  const n = (key) => Number(input[key]);
  if (kind === "ohm") {
    const voltage = n("voltage");
    const current = n("current");
    const resistance = n("resistance");
    if (Number.isFinite(voltage) && Number.isFinite(current) && current !== 0) {
      const result = voltage / current;
      return { result: `${result} ohm`, steps: [`R = V / I = ${voltage} / ${current} = ${result}`] };
    }
    if (Number.isFinite(voltage) && Number.isFinite(resistance) && resistance !== 0) {
      const result = voltage / resistance;
      return { result: `${result} A`, steps: [`I = V / R = ${voltage} / ${resistance} = ${result}`] };
    }
    if (Number.isFinite(current) && Number.isFinite(resistance)) {
      const result = current * resistance;
      return { result: `${result} V`, steps: [`V = I * R = ${current} * ${resistance} = ${result}`] };
    }
    throw new Error("Ohm's law needs any two of voltage, current, and resistance.");
  }
  if (kind === "gear") {
    const driver = n("driver");
    const driven = n("driven");
    if (!(driver > 0) || !(driven > 0)) throw new Error("Gear teeth must be positive.");
    const ratio = driven / driver;
    return { result: String(ratio), steps: [`Ratio = driven / driver = ${driven} / ${driver} = ${ratio}`] };
  }
  if (kind === "stress") {
    const force = n("force");
    const area = n("area");
    if (!(area > 0) || !Number.isFinite(force)) throw new Error("Stress needs force and a positive area.");
    const result = force / area;
    return { result: `${result} force/area`, steps: [`Stress = F / A = ${force} / ${area} = ${result}`] };
  }
  if (kind === "power") {
    const voltage = n("voltage");
    const current = n("current");
    if (!Number.isFinite(voltage) || !Number.isFinite(current)) throw new Error("Power needs voltage and current.");
    const result = voltage * current;
    return { result: `${result} W`, steps: [`P = V * I = ${voltage} * ${current} = ${result}`] };
  }
  if (kind === "thermal") {
    const mass = n("mass");
    const specificHeat = n("specificHeat");
    const deltaT = n("deltaT");
    if (![mass, specificHeat, deltaT].every(Number.isFinite)) throw new Error("Thermal energy needs mass, specific heat, and temperature change.");
    const result = mass * specificHeat * deltaT;
    return { result: `${result} energy units`, steps: [`Q = m c ΔT = ${mass} * ${specificHeat} * ${deltaT} = ${result}`] };
  }
  if (kind === "weight") {
    const volume = n("volume");
    const density = n("density");
    if (!(volume >= 0) || !(density >= 0)) throw new Error("Weight needs volume and density.");
    const result = volume * density;
    return { result: String(result), steps: [`Mass = volume * density = ${volume} * ${density} = ${result}`] };
  }
  if (kind === "print") {
    const volumeCm3 = n("volumeCm3");
    const infill = Math.min(1, Math.max(0.05, n("infill") || 0.2));
    const density = n("density") || 1.24;
    const grams = volumeCm3 * infill * density;
    const minutes = Math.max(1, volumeCm3 * infill * 2.2);
    return {
      result: `${grams.toFixed(1)} g, about ${minutes.toFixed(0)} min`,
      steps: [
        `Filament grams ≈ volume * infill * density = ${volumeCm3} * ${infill} * ${density} = ${grams.toFixed(1)}`,
        `Time is a rough estimate, not a slicer result: ${minutes.toFixed(0)} min`
      ]
    };
  }
  throw new Error("Unknown engineering calculator.");
}

function runMath(body) {
  const mode = String(body.mode || "evaluate");
  if (mode === "cas") return cas(body.expression, body.action);
  if (mode === "engineering") return engineering(body.calculator, body.input || {});
  return evaluateExpression(body.expression);
}

module.exports = { runMath, evaluateExpression, cas, engineering };
