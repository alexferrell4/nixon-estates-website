import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Lock, Phone } from "lucide-react";
import { CONSENT_TEXT, isGateUnlocked, onGateUnlocked, subscribe, unlockGate } from "@/lib/subscribe";

interface EmailGateProps {
  /** Where the signup came from, saved with the subscriber (e.g. "demo-rooms"). */
  source: string;
  title: string;
  description: string;
  /** Blurred teaser shown behind the form while locked. */
  preview: ReactNode;
  children: ReactNode;
}

/** Soft gate: shows `children` once the visitor has subscribed on this browser. */
const EmailGate = ({ source, title, description, preview, children }: EmailGateProps) => {
  const [unlocked, setUnlocked] = useState(isGateUnlocked);
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState(""); // honeypot: real visitors leave it empty
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");
  const id = useId();

  useEffect(() => onGateUnlocked(() => setUnlocked(true)), []);

  if (unlocked) return <>{children}</>;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!consent) return;
    setStatus("sending");
    try {
      if (!website) await subscribe({ email, firstName, source });
      unlockGate();
    } catch {
      setStatus("error");
    }
  };

  return (
    <div className="relative overflow-hidden rounded-2xl">
      <div aria-hidden="true" className="pointer-events-none select-none blur-md opacity-60 min-h-[680px]">
        {preview}
      </div>
      <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/70 to-background/90" />
      <div className="absolute inset-0 flex items-center justify-center p-4">
        <form
          onSubmit={handleSubmit}
          aria-labelledby={`${id}-title`}
          className="w-full max-w-md bg-card border border-border rounded-xl shadow-xl p-6 md:p-8 space-y-4"
        >
          <div className="text-center">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-accent/15 text-accent mb-3">
              <Lock className="h-5 w-5" />
            </span>
            <h3 id={`${id}-title`} className="font-heading text-2xl text-foreground mb-1">
              {title}
            </h3>
            <p className="text-sm text-muted-foreground font-body">{description}</p>
          </div>

          <div className="grid gap-3">
            <label className="grid gap-1 text-sm font-body text-foreground">
              <span>
                First name <span className="text-muted-foreground">(optional)</span>
              </span>
              <input
                type="text"
                autoComplete="given-name"
                maxLength={100}
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="rounded-lg border border-input bg-background px-3 py-2.5 text-base outline-none focus:ring-2 focus:ring-accent"
              />
            </label>
            <label className="grid gap-1 text-sm font-body text-foreground">
              Email address
              <input
                type="email"
                required
                autoComplete="email"
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded-lg border border-input bg-background px-3 py-2.5 text-base outline-none focus:ring-2 focus:ring-accent"
              />
            </label>
            <input
              type="text"
              tabIndex={-1}
              autoComplete="new-password"
              aria-hidden="true"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="absolute -left-[9999px] h-0 w-0 opacity-0"
              name="nse_hp_url"
            />
            <label className="flex items-start gap-2.5 text-sm font-body text-muted-foreground">
              <input
                type="checkbox"
                required
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[hsl(var(--accent))]"
              />
              <span>
                {CONSENT_TEXT}{" "}
                <Link to="/privacy-policy" className="underline hover:text-accent">
                  Privacy Policy
                </Link>
              </span>
            </label>
          </div>

          {status === "error" && (
            <p role="alert" className="text-sm text-destructive font-body">
              Something went wrong. Please try again, or call us at (713) 419-2653.
            </p>
          )}

          <button
            type="submit"
            disabled={status === "sending"}
            className="w-full bg-accent hover:bg-accent/90 disabled:opacity-60 text-nixon-dark font-heading text-sm tracking-wider uppercase px-6 py-3.5 rounded-lg transition-colors"
          >
            {status === "sending" ? "Unlocking…" : "Subscribe & Unlock"}
          </button>

          <p className="text-center text-xs text-muted-foreground font-body">
            Prefer to talk?{" "}
            <a href="tel:7134192653" className="inline-flex items-center gap-1 text-primary hover:text-accent">
              <Phone className="h-3 w-3" />
              (713) 419-2653
            </a>
          </p>
        </form>
      </div>
    </div>
  );
};

export default EmailGate;
