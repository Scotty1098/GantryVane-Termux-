const ADDRESS = /\b\d{1,5}\s+\w+\s+(street|st|avenue|ave|road|rd)\b/i;
const PII_PATTERNS = [
  /\b\d{3}-\d{2}-\d{4}\b/,
  /\b(?:ssn|social security)\b[^.\n]{0,24}\d{9}\b/i,
  /\b(?:password|passwd|passcode)\b\s*(?:is|:|=)\s*\S+/i,
  /\b(?:routing|account)\s*(?:number|no\.?|#)?\s*(?:is|:|=)?\s*\d{6,17}\b/i,
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
  /\b(?:\+?1[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)\d{3}[-.\s]?\d{4}\b/
];

function luhnOk(digits) {
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let n = Number(digits[i]);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

function hasPaymentCard(text) {
  const matches = String(text).match(/\b(?:\d[ -]*?){13,19}\b/g) || [];
  return matches.some(sample => {
    const digits = sample.replace(/\D/g, "");
    return digits.length >= 13 && digits.length <= 19 && luhnOk(digits);
  });
}

function founderAnnouncementProblem(title, body) {
  const blob = `${title}\n${body}`;
  if (ADDRESS.test(blob) || hasPaymentCard(blob) || PII_PATTERNS.some(pattern => pattern.test(blob))) {
    return "Announcements cannot include personal data or a street address.";
  }
  return "";
}

module.exports = { founderAnnouncementProblem };
