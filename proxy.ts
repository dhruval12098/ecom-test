import { type NextRequest, NextResponse } from "next/server";

const SETTINGS_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3001"}/api/settings`;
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

export async function proxy(request: NextRequest) {
  if (await isShopClosed()) return NextResponse.redirect(new URL("/maintenance", request.url));
  return NextResponse.next();
}

export const config = {
  // Pages only: no files (anything with a dot), and not the maintenance page itself.
  matcher: ["/((?!_next/|api/|maintenance$|.*\\..*).*)"]
};
