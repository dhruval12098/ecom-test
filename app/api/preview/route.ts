import { NextResponse } from "next/server";
import { API_BASE_URL } from "@/lib/api/client";
import { PREVIEW_COOKIE } from "@/lib/preview";

/** Changes the one-time code of a private link into a pass that stays in this browser. */
export async function POST(request: Request) {
  const { code } = await request.json().catch(() => ({ code: "" }));
  const response = await fetch(`${API_BASE_URL}/api/preview-links/open`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
    cache: "no-store"
  }).catch(() => null);
  const answer = await response?.json().catch(() => null);
  if (!response?.ok || !answer?.data?.pass) {
    const isRefused = response?.status === 404;
    return NextResponse.json(
      { error: isRefused ? answer?.error : "The link could not be checked. Please try again." },
      { status: isRefused ? 404 : 503 }
    );
  }
  const reply = NextResponse.json({ success: true });
  reply.cookies.set(PREVIEW_COOKIE, answer.data.pass, {
    httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: answer.data.seconds
  });
  return reply;
}
