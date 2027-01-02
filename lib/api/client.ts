import { getAuthHeaders } from "@/lib/apiAuth";

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3001";
const GENERAL_ERROR = "Something went wrong. Please try again.";
const isServer = typeof window === "undefined";
// While the shop is being built the backend may not run yet. Pages are filled again right after.
const isBuilding = process.env.NEXT_PHASE === "phase-production-build";

/** Answers of the backend differ per route, and the pages describe the parts they use. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Data = any;

/** An answer the backend refused, with the reason in plain words. */
export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly code: string) {
    super(message);
  }
}

export const readAnswer = async (response: Response): Promise<Data> => {
  const answer = await response.json().catch(() => null);
  if (response.ok) return answer;
  throw new ApiError(answer?.error || answer?.message || GENERAL_ERROR, response.status, answer?.code || "refused");
};

const recent = new Map<string, { answer: Promise<Data>; until: number }>();

/**
 * Reads public catalogue data, which may be a little old.
 * The server keeps it for everyone. The browser keeps it in memory, so two parts of a page share one request.
 */
export const read = async (path: string, seconds = 60): Promise<Data> => {
  if (isServer) return readAnswer(await fetch(`${API_BASE_URL}${path}`, { next: { revalidate: seconds } }));
  const known = recent.get(path);
  if (known && known.until > Date.now()) return known.answer;
  const answer = fetch(`${API_BASE_URL}${path}`).then(readAnswer);
  recent.set(path, { answer, until: Date.now() + seconds * 1000 });
  answer.catch(() => recent.delete(path));
  return answer;
};

/** The next read asks the backend again. */
export const forget = (start = "") => {
  for (const path of recent.keys()) if (path.startsWith(start)) recent.delete(path);
};

/**
 * For parts a page can do without: a failure shows the page without that part.
 * On the server a failure must not be saved as an empty page, so there it is passed on and the last good page stays.
 */
export const readOr = async (fallback: Data, path: string, seconds?: number): Promise<Data> => {
  try {
    return (await read(path, seconds))?.data ?? fallback;
  } catch (error) {
    if (isServer && !isBuilding) throw error;
    return fallback;
  }
};

const own = new Map<string, { answer: Promise<Data>; until: number }>();
const OWN_MS = 30_000;

/**
 * Private data of one customer, shared by the parts of a page that need it at the same time.
 * Kept for half a minute in this tab's memory only. The key must name the customer.
 */
export const readOwn = (key: string, ask: () => Promise<Data>): Promise<Data> => {
  const known = own.get(key);
  if (known && known.until > Date.now()) return known.answer;
  const entry = { answer: ask(), until: Date.now() + OWN_MS };
  own.set(key, entry);
  entry.answer.catch(() => own.get(key) === entry && own.delete(key));
  return entry.answer;
};

/** After a change, the next read asks the backend again. */
export const forgetOwn = () => own.clear();

/** Sends something, or reads something private. Never kept anywhere. */
export const send = async (method: string, path: string, body?: object, headers?: Record<string, string>): Promise<Data> =>
  readAnswer(
    await fetch(`${API_BASE_URL}${path}`, {
      method,
      cache: "no-store",
      headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(headers ?? (await getAuthHeaders())) },
      body: body && JSON.stringify(body)
    })
  );
