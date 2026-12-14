// Turns a Jotform webhook submission into an inquiry.
//
// Jotform posts form fields plus `rawRequest`, a JSON string keyed by question
// id and name, e.g. {"q3_fullName": {"first": "A", "last": "B"},
// "q4_phoneNumber": {"full": "(713) 555-0100"}, "q5_emailAddress": "a@b.com",
// "q6_message": "...", "q7_howDid": "Facebook"}. Question ids change if the
// form is edited, so fields are matched by name, with the human-readable
// `pretty` string as a fallback.

export interface Inquiry {
  submissionId: string;
  formId: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  message: string;
  howHeard: string;
}

export type ParseResult = { ok: true; inquiry: Inquiry } | { ok: false; reason: string };

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Collapse whitespace, drop lone surrogates (Postgres JSON rejects them), and cut by code point. */
const clean = (value: unknown, max: number): string => {
  if (typeof value !== "string") return "";
  const s = value.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "");
  return Array.from(s.replace(/\s+/g, " ").trim()).slice(0, max).join("").trim();
};

/** Field name without Jotform's "q12_" prefix, lowercased. */
const fieldName = (key: string) => key.replace(/^q\d+_/, "").toLowerCase();

function pick(raw: Record<string, unknown>, test: (name: string) => boolean): unknown {
  for (const [key, value] of Object.entries(raw)) {
    if (/^q\d+_/.test(key) && test(fieldName(key))) return value;
  }
  return undefined;
}

function textOf(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") {
    const v = value as Record<string, unknown>;
    if (typeof v.full === "string") return v.full; // phone widget
    if ("area" in v || "phone" in v) return [v.area, v.phone].filter(Boolean).join(" ");
    return Object.values(v).filter((x) => typeof x === "string").join(" ");
  }
  return "";
}

/** "Full Name:Ann Lee, Phone Number:(713) 555-0100, ..." -> { "full name": "Ann Lee", ... } */
function parsePretty(pretty: string): Record<string, string> {
  const out: Record<string, string> = {};
  const labels = /(?:^|,\s*)([A-Za-z][A-Za-z ?']{1,80}):/g;
  const marks: { label: string; start: number; valueStart: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = labels.exec(pretty))) {
    marks.push({ label: m[1].trim().toLowerCase(), start: m.index, valueStart: m.index + m[0].length });
  }
  marks.forEach((mark, i) => {
    const end = i + 1 < marks.length ? marks[i + 1].start : pretty.length;
    out[mark.label] = pretty.slice(mark.valueStart, end).trim();
  });
  return out;
}

export function parseSubmission(fields: Record<string, string>, expectedFormId: string): ParseResult {
  const formId = clean(fields.formID, 40);
  if (formId !== expectedFormId) return { ok: false, reason: `unexpected form ${formId || "(none)"}` };

  const submissionId = clean(fields.submissionID, 40);
  if (!/^\d{5,30}$/.test(submissionId)) return { ok: false, reason: "missing submission id" };

  let raw: Record<string, unknown> = {};
  try {
    const parsed = JSON.parse(fields.rawRequest ?? "{}");
    if (parsed && typeof parsed === "object") raw = parsed as Record<string, unknown>;
  } catch {
    // fall back to `pretty`
  }
  const pretty = parsePretty(fields.pretty ?? "");
  const fromPretty = (test: (label: string) => boolean) =>
    Object.entries(pretty).find(([label]) => test(label))?.[1] ?? "";

  const nameValue = pick(raw, (n) => n.includes("name") && !n.includes("user"));
  let firstName = "";
  let lastName = "";
  if (nameValue && typeof nameValue === "object") {
    const n = nameValue as Record<string, unknown>;
    firstName = clean(n.first, 100);
    lastName = clean(n.last, 100);
  } else {
    const full = clean(textOf(nameValue) || fromPretty((l) => l.includes("name")), 200);
    const parts = full.split(" ");
    firstName = clean(parts.shift(), 100);
    lastName = clean(parts.join(" "), 100);
  }

  const email = clean(
    textOf(pick(raw, (n) => n.includes("email"))) || fromPretty((l) => l.includes("email")),
    1000,
  );
  // Reject rather than truncate: a cut address could match someone else's contact.
  if (email.length > 254 || !EMAIL_RE.test(email)) return { ok: false, reason: "no valid email address" };

  const phone = clean(textOf(pick(raw, (n) => n.includes("phone"))) || fromPretty((l) => l.includes("phone")), 40);
  const message = clean(
    textOf(pick(raw, (n) => n.includes("message") || n.includes("comment") || n.includes("question"))) ||
      fromPretty((l) => l.includes("message")),
    5000,
  );
  const howHeard = clean(
    textOf(pick(raw, (n) => n.startsWith("how") || n.includes("hear") || n.includes("find") || n.includes("source"))) ||
      fromPretty((l) => l.startsWith("how")),
    200,
  );

  return { ok: true, inquiry: { submissionId, formId, email, firstName, lastName, phone, message, howHeard } };
}
