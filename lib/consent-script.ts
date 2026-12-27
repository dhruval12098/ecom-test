export const KEY = "tulsi_consent";
// Asked again after half a year, and when the choices themselves change.
const KEEP_MS = 180 * 24 * 60 * 60 * 1000;
export const VERSION = 1;

/** What a visitor allowed. What the shop cannot work without needs no permission. */
export interface Consent {
  /** Content from other companies, such as Google Maps. */
  external: boolean;
}
export const parseConsent = (text: string | null, now = Date.now()): Consent | null => {
  try {
    const saved = JSON.parse(text || "null");
    return saved?.version === VERSION && now - saved.at < KEEP_MS ? { external: saved.external === true } : null;
  } catch {
    return null;
  }
};

/** Runs before the page is drawn: hides the question, which is part of every page, for visitors who answered it. Same rule as parseConsent. */
export const HIDE_ANSWERED = `try{var c=JSON.parse(localStorage.getItem("${KEY}")||"null");if(c&&c.version===${VERSION}&&Date.now()-c.at<${KEEP_MS})document.documentElement.dataset.cookies="answered"}catch(e){}`;
