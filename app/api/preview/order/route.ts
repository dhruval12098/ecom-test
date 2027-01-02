import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { API_BASE_URL } from "@/lib/api/client";
import { PREVIEW_COOKIE } from "@/lib/preview";

/**
 * While the shop is closed nobody can order, except a browser that was opened with the owner's private link.
 * Scripts on the page cannot read that pass, so a refused order comes here once and is sent on with it.
 */
export async function POST(request: Request) {
  const pass = (await cookies()).get(PREVIEW_COOKIE)?.value;
  if (!pass) return NextResponse.json({ error: "The shop is closed at the moment.", code: "closed" }, { status: 503 });
  const login = request.headers.get("authorization");
  const response = await fetch(`${API_BASE_URL}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Preview-Pass": pass, ...(login ? { Authorization: login } : {}) },
    body: await request.text(),
    cache: "no-store"
  }).catch(() => null);
  const answer = await response?.json().catch(() => null);
  return NextResponse.json(answer ?? { error: "The order could not be placed. Please try again." }, { status: answer && response ? response.status : 503 });
}
