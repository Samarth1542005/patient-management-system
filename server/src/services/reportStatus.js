// Only classify the text the user reviewed. Never supply a reference interval
// from memory or allow a model-generated status to override the source.
const number = String.raw`\d{1,9}(?:\.\d{1,9})?`;
const units = String.raw`(?:%|(?:[fpnumµμmkcdGT]?)(?:g|mol|IU|U|Eq|L|m|s|kat|cells?)(?:\/(?:[dcmuµμ]?L|mm3|mm³))?|mmHg|bpm|fL|(?:x|×)?10\^\d{1,2}\/[µμu]?L)`;
const flag = "(?:H|L|High|Low|Abnormal|Normal)";
const row = new RegExp(
  "^([A-Za-z][A-Za-z0-9 ()%./_-]{0,70}?)" +
  "(?:\\s*[:=]\\s*|\\s+)(" + number + ")" +
  "\\s*(" + flag + ")?\\s*(" + units + ")?\\s*(" + flag + ")?" +
  "(?:\\s*(?:\\(|\\[|\\s)\\s*(?:(?:ref(?:erence)?\\.?|normal)(?:\\s+(?:range|interval))?\\s*:?\\s*)?" +
  "(" + number + ")\\s*(?:-|–|—|to)\\s*(" + number + ")\\s*(" + units + ")?\\s*[\\])]?)?" +
  "\\s*(" + flag + ")?$", "i"
);

function assessLine(source) {
  const text = source.trim().replace(/\s+/g, " ").replace(/\.$/, "");
  const impression = text.replace(/^(?:(?:automated|machine|final)\s+)?(?:impression|interpretation|conclusion|result|diagnosis|overall|findings|ecg interpretation)\s*[:\-]\s*/i, "");
  const statement = impression.match(/^(?:(?:ECG|EKG|electrocardiogram|study|report)\s*(?:is\s+|:\s*)?)?(normal|abnormal|borderline|within normal limits)(?:\s+(?:ECG|EKG|electrocardiogram|study|report))?$/i);
  if (statement && (impression !== text || /ECG|EKG|electrocardiogram|study|report/i.test(text))) {
    const word = statement[1].toLowerCase();
    const status = word === "abnormal" ? "abnormal" : word === "borderline" ? "review" : "normal";
    return { status, reason: "The written conclusion says “" + impression + "”. This is the report’s wording and may be machine-generated." };
  }
  if (/^normal sinus rhythm$/i.test(impression)) {
    return { status: "review", reason: "This describes the rhythm only. It does not give an overall ECG result." };
  }
  const match = row.exec(text);
  if (!match) return null;
  const [, name, value, pre, unit, mid, low, high, refUnit, post] = match;
  if (/\b(?:age|date|reference|range|previous|prior|target|control|history|page|minimum|maximum)\b/i.test(name) ||
      /(?:\s\d+(?:\.\d+)?$|\d\s+\d|\d\s*[-–]\s*\d)/.test(name)) return null;
  const flags = [pre, mid, post].filter(Boolean);
  const uncertain = { status: "review", reason: "Check this line against the original. The units, range or flags could not be reconciled." };
  // A standalone L can also mean litres. Do not call it a low flag.
  if (flags.length > 1 || (refUnit && unit !== refUnit) || (!unit && /^[lh]$/i.test(pre))) return uncertain;
  const marked = flags[0]?.toLowerCase();
  const flagStatus = { l: "low", low: "low", h: "high", high: "high", normal: "normal", abnormal: "abnormal" }[marked];
  if (low === undefined) {
    if (flagStatus) return { test: name, status: flagStatus, reason: "The report flags this value as “" + flags[0] + "”. No numeric comparison was made." };
    return { test: name, status: "review", reason: "No matching reference range or flag was found. Use the range from the lab that performed the test." };
  }
  if (Number(low) >= Number(high)) return uncertain;
  const status = Number(value) < Number(low) ? "low" : Number(value) > Number(high) ? "high" : "normal";
  if (flagStatus && flagStatus !== status && !(flagStatus === "abnormal" && status !== "normal")) return uncertain;
  const position = { low: "below", high: "above", normal: "within" }[status];
  const suffix = unit ? " " + unit : "";
  return { test: name, status, reason: value + suffix + " is " + position + " the printed range of " + low + "–" + high + suffix + "." };
}

function buildFindings(lines, explanations) {
  const findings = [];
  for (const [index, source] of lines.entries()) {
    const line = index + 1;
    const assessment = assessLine(source);
    const explanation = explanations.get(line);
    if (!assessment && !explanation) continue;
    findings.push({ line, source, explanation, ...(assessment ?? {
      status: "review",
      reason: "No clear flag, matching reference range or explicit conclusion was found on this line.",
    }) });
  }
  const counts = { abnormal: 0, normal: 0, review: 0 };
  for (const { status } of findings) {
    counts[status === "high" || status === "low" ? "abnormal" : status]++;
  }
  const unassessed = lines.length - findings.length;
  const status = counts.abnormal ? "abnormal" : counts.review || unassessed || !counts.normal ? "review" : "normal";
  return { status, counts, unassessed, findings };
}

module.exports = { assessLine, buildFindings };
