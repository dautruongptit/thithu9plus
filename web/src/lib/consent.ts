/**
 * The visitor's cookie choice, kept in this browser. Sign-in cookies are needed for the site to work and
 * are not a choice; "preferences" covers what is only remembered for convenience. The site has no
 * advertising or measurement cookies.
 */
export type Consent = { preferences: boolean };

const KEY = "st9_consent";
/** Convenience values that go away when the visitor says no. */
const PREFERENCE_KEYS = ["st9_remember_email", "st9_exam_theme"];
export const OPEN_CONSENT = "st9:cookie-settings";

export function readConsent(): Consent | null {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? "null") as Consent | null;
    return value && typeof value.preferences === "boolean" ? value : null;
  } catch {
    return null;
  }
}

export function saveConsent(value: Consent) {
  try {
    localStorage.setItem(KEY, JSON.stringify(value));
    if (!value.preferences) PREFERENCE_KEYS.forEach((k) => localStorage.removeItem(k));
  } catch { /* private mode: the banner shows again next visit */ }
}

/** Until a visitor refuses, the site remembers these conveniences as it always has. */
export const remembersPreferences = () => readConsent()?.preferences !== false;

/** Reopens the choices from anywhere, such as the footer. */
export const openCookieSettings = () => dispatchEvent(new Event(OPEN_CONSENT));
