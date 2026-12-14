import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
);

export const CONSENT_TEXT =
  "Yes, email me news and updates from Nixon Signature Estates. I can unsubscribe at any time.";

interface SubscribeInput {
  email: string;
  firstName?: string;
  source: string;
}

export async function subscribe({ email, firstName, source }: SubscribeInput) {
  const { error } = await supabase.from("crm_subscribers").insert({
    email: email.trim().toLowerCase(),
    first_name: firstName?.trim() || null,
    source,
    consent_text: CONSENT_TEXT,
  });
  // 23505 = already subscribed; treat it as success.
  if (error && error.code !== "23505") throw error;
}

const UNLOCK_KEY = "nse_gate_unlocked";
const UNLOCK_EVENT = "nse-gate-unlocked";

export function isGateUnlocked() {
  try {
    return localStorage.getItem(UNLOCK_KEY) === "1";
  } catch {
    return false;
  }
}

export function unlockGate() {
  try {
    localStorage.setItem(UNLOCK_KEY, "1");
  } catch {
    // Storage blocked: the content still unlocks for this page view.
  }
  window.dispatchEvent(new Event(UNLOCK_EVENT));
}

export function onGateUnlocked(callback: () => void) {
  window.addEventListener(UNLOCK_EVENT, callback);
  return () => window.removeEventListener(UNLOCK_EVENT, callback);
}
