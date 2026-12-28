import { type NextRequest, NextResponse } from "next/server";
import { PREVIEW_COOKIE } from "@/lib/preview";

const API = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3001";
const SETTINGS_URL = `${API}/api/settings`;
// Every page asks this, so the answer is kept for a moment instead of asking the backend each time.
const KEEP_MS = 15_000;
const WAIT_MS = 3_000;
let known = { isClosed: false, until: 0 };

const isShopClosed = async () => {
  if (Date.now() < known.until) return known.isClosed;
  // Other visitors use the old answer while this one asks for the new one.
  known = { ...known, until: Date.now() + WAIT_MS };
  try {
    const response = await fetch(SETTINGS_URL, { cache: "no-store", signal: AbortSignal.timeout(WAIT_MS) });
    const value = (await response.json())?.data?.maintenance_enabled;
    if (response.ok) known.isClosed = [true, 1, "1", "true"].includes(value);
  } catch {
    // The backend does not answer: keep what was known. A shop that was open stays open.
  }
  known.until = Date.now() + KEEP_MS;
  return known.isClosed;
};

const MOST_PASSES = 200;
const passes = new Map<string, { isValid: boolean; until: number }>();

/** The owner opened a private link in this browser. When this cannot be checked, the shop stays closed. */
const mayPreview = async (pass = "") => {
  if (!/^[\w-]{43}$/.test(pass)) return false;
  const seen = passes.get(pass);
  if (seen && Date.now() < seen.until) return seen.isValid;
  try {
    const response = await fetch(`${API}/api/preview-links/check`, {
      headers: { "X-Preview-Pass": pass }, cache: "no-store", signal: AbortSignal.timeout(WAIT_MS)
    });
    if (!response.ok) return false;
    const isValid = (await response.json())?.data?.isValid === true;
    if (passes.size >= MOST_PASSES) passes.clear();
    passes.set(pass, { isValid, until: Date.now() + KEEP_MS });
    return isValid;
  } catch {
    return false;
  }
};

export async function proxy(request: NextRequest) {
  const isOpen = !(await isShopClosed()) || (await mayPreview(request.cookies.get(PREVIEW_COOKIE)?.value));
  if (!isOpen) return NextResponse.redirect(new URL("/maintenance", request.url));
  return NextResponse.next();
}

export const config = {
  // Pages only: no files (anything with a dot), and not the maintenance page or the page that opens a private link.
  matcher: ["/((?!_next/|api/|maintenance$|preview$|.*\\..*).*)"]
};
