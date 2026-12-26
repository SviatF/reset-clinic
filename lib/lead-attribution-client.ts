/**
 * First-party acquisition metadata, read in the browser at form submission.
 * Never generates an Analytics identifier or sets an Analytics cookie. If a
 * visitor has no GA cookie (for example, consent declined), IDs remain null.
 */
const KEYS = [
  "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term",
  "gclid", "fbclid", "ttclid",
] as const;

function sessionRead(key: string): string | null {
  try { return window.sessionStorage.getItem(key); } catch { return null; }
}
function sessionWrite(key: string, value: string) {
  try { window.sessionStorage.setItem(key, value); } catch { /* private browsing */ }
}
function cookieValue(name: string): string | null {
  const item = document.cookie.split("; ").find((pair) => pair.startsWith(`${name}=`));
  if (!item) return null;
  try { return decodeURIComponent(item.slice(name.length + 1)); } catch { return null; }
}

/** Capture the original entry path and first nonempty campaign parameters. */
export function captureLeadAttribution() {
  if (typeof window === "undefined") return;
  const path = window.location.pathname;
  if (!sessionRead("reset_entry_page")) sessionWrite("reset_entry_page", path);
  const params = new URLSearchParams(window.location.search);
  for (const key of KEYS) {
    const value = params.get(key)?.trim();
    if (value && !sessionRead(`reset_${key}`)) sessionWrite(`reset_${key}`, value.slice(0, 500));
  }
}

function gaClientId() {
  const raw = cookieValue("_ga");
  if (!raw) return null;
  const match = raw.match(/^GA\d+\.\d+\.(\d+\.\d+)$/);
  return match?.[1] ?? null;
}

function gaSessionId() {
  // A property can have multiple GA4 streams. Never arbitrarily associate a
  // session from the wrong stream. Prefer the configured Measurement ID.
  const measurement = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID?.trim();
  const suffix = measurement?.replace(/^G-/, "").replace(/[^a-zA-Z0-9]/g, "");
  const cookies = document.cookie.split("; ").map((pair) => pair.split("=", 2));
  const matches = cookies.filter(([name]) => name?.startsWith("_ga_"));
  const matching = suffix ? matches.filter(([name]) => name === `_ga_${suffix}`) : matches;
  if (matching.length !== 1) return null;
  const raw = matching[0]?.[1] ?? "";
  // GA4 cookie formats: GS1.1.<session_start>... and GS2.1.s<epoch>$o...
  const gs1 = raw.match(/^GS1\.\d+\.(\d{9,13})(?:\.|$)/);
  const gs2 = raw.match(/^GS2\.\d+\.s(\d{9,13})(?:\$|$)/);
  return gs1?.[1] ?? gs2?.[1] ?? null;
}

export function leadAttributionContext() {
  if (typeof window === "undefined") {
    return { entryPage: null, gaClientId: null, gaSessionId: null };
  }
  captureLeadAttribution();
  return {
    entryPage: sessionRead("reset_entry_page") || window.location.pathname,
    gaClientId: gaClientId(),
    gaSessionId: gaSessionId(),
  };
}
