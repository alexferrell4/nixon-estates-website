// Jotform webhook -> leasing pipeline.
//
// Configure in Jotform (Settings > Integrations > WebHooks):
//   https://heqijnbukbkylzymuhhr.supabase.co/functions/v1/crm-jotform?key=<JOTFORM_WEBHOOK_KEY>
// Secrets (Supabase dashboard > Edge Functions > Secrets):
//   JOTFORM_WEBHOOK_KEY  required; long random string, also used in the webhook URL
//   JOTFORM_FORM_ID      optional; defaults to the website contact form
//
// Deployed with JWT verification off because Jotform cannot send a Supabase
// token; the shared key in the URL authenticates the request instead.

import { createClient } from "npm:@supabase/supabase-js@2";
import { parseSubmission } from "./parse.ts";

const FORM_ID = Deno.env.get("JOTFORM_FORM_ID") ?? "261674838852067";
const MAX_BODY_BYTES = 512 * 1024;

const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

/** Constant-time string comparison. */
function safeEqual(a: string, b: string): boolean {
  const ab = new TextEncoder().encode(a);
  const bb = new TextEncoder().encode(b);
  let diff = ab.length ^ bb.length;
  for (let i = 0; i < Math.max(ab.length, bb.length); i++) diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
  return diff === 0;
}

class TooLarge extends Error {}

/** Reads the body, stopping once it exceeds MAX_BODY_BYTES (covers chunked requests with no Content-Length). */
async function readCapped(req: Request): Promise<Uint8Array> {
  const chunks: Uint8Array[] = [];
  let total = 0;
  if (req.body) {
    for await (const chunk of req.body) {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) throw new TooLarge();
      chunks.push(chunk);
    }
  }
  const buf = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    buf.set(c, offset);
    offset += c.length;
  }
  return buf;
}

async function readFields(req: Request): Promise<Record<string, string>> {
  const type = req.headers.get("content-type") ?? "";
  const buf = await readCapped(req);
  if (type.includes("application/json")) {
    const body = JSON.parse(new TextDecoder().decode(buf));
    return Object.fromEntries(Object.entries(body ?? {}).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)]));
  }
  const form = await new Response(buf, { headers: { "content-type": type } }).formData();
  const fields: Record<string, string> = {};
  for (const [k, v] of form.entries()) if (typeof v === "string") fields[k] = v;
  return fields;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json(405, { error: "method not allowed" });

  const expectedKey = Deno.env.get("JOTFORM_WEBHOOK_KEY");
  if (!expectedKey) {
    console.error("JOTFORM_WEBHOOK_KEY is not set");
    return json(503, { error: "not configured" });
  }
  if (!safeEqual(new URL(req.url).searchParams.get("key") ?? "", expectedKey)) {
    return json(401, { error: "unauthorized" });
  }

  const length = Number(req.headers.get("content-length") ?? "0");
  if (length > MAX_BODY_BYTES) return json(413, { error: "payload too large" });

  let fields: Record<string, string>;
  try {
    fields = await readFields(req);
  } catch (err) {
    if (err instanceof TooLarge) return json(413, { error: "payload too large" });
    console.warn("unreadable webhook body", err);
    return json(400, { error: "unreadable body" });
  }

  const parsed = parseSubmission(fields, FORM_ID);
  if (!parsed.ok) {
    // 200 so Jotform doesn't keep retrying a submission we will never accept.
    console.warn("inquiry ignored:", parsed.reason, "submission", fields.submissionID ?? "?");
    return json(200, { ok: true, ignored: parsed.reason });
  }

  const q = parsed.inquiry;
  const { data: leadId, error } = await supabase.rpc("crm_record_inquiry", {
    p_external_ref: `jotform:${q.submissionId}`,
    p_source: "website_form",
    p_email: q.email,
    p_first_name: q.firstName,
    p_last_name: q.lastName,
    p_phone: q.phone,
    p_message: q.message,
    p_how_heard: q.howHeard,
    p_submitted_at: null,
  });
  if (error) {
    console.error("crm_record_inquiry failed", error.message, "submission", q.submissionId);
    return json(500, { error: "could not record inquiry" });
  }

  console.log(leadId ? `lead ${leadId} created` : "duplicate submission ignored", "submission", q.submissionId);
  return json(200, { ok: true, duplicate: !leadId });
});
