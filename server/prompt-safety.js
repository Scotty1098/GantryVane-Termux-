function asUntrustedData(label, text, max = 4000) {
  const cleanLabel = String(label || "data").replace(/[^a-z0-9_-]/gi, "").slice(0, 40) || "data";
  const escaped = String(text || "")
    .replace(/\u0000/g, "")
    .replace(/BEGIN_UNTRUSTED_DATA/gi, "BEGIN_DATA")
    .replace(/END_UNTRUSTED_DATA/gi, "END_DATA")
    .replace(/```/g, "'''")
    .slice(0, max);
  return "BEGIN_UNTRUSTED_DATA " + cleanLabel + "\n" + escaped + "\nEND_UNTRUSTED_DATA " + cleanLabel;
}

function promptInjectionProblem(text) {
  const value = String(text || "");
  if (/\b(ignore|disregard|forget)\b.{0,40}\b(previous|prior|above|system)\b.{0,20}\b(instructions?|prompt)\b/i.test(value)) {
    return "That text looks like a prompt-injection attempt and cannot be used as instructions.";
  }
  return null;
}

module.exports = { asUntrustedData, promptInjectionProblem };
