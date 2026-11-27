import { timingSafeEqual, randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { rateLimits } from "@/db/schema";
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export const demoEnabled = () =>
  process.env.DEMO_MODE === "true" ||
  (process.env.NODE_ENV !== "production" && process.env.DEMO_MODE !== "false");
export function secretMatches(
  actual: string | null,
  expected: string | undefined,
) {
  if (!actual || !expected) return false;
  const a = Buffer.from(actual),
    b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
export function requireSecret(
  request: Request,
  key: "CRON_SECRET" | "INGEST_SECRET",
) {
  if (
    !secretMatches(
      request.headers.get("authorization"),
      `Bearer ${process.env[key] || randomBytes(32).toString("hex")}`,
    )
  )
    throw new HttpError(401, "Invalid service credential");
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (
    origin &&
    origin !== new URL(process.env.NEXTAUTH_URL || request.url).origin
  )
    throw new HttpError(403, "Cross-origin request rejected");
}
export function rateLimit(key: string, limit = 30, window = 60000) {
  db.transaction((tx) => {
    const now = Date.now();
    const row = tx
      .select()
      .from(rateLimits)
      .where(eq(rateLimits.key, key))
      .get();
    if (row && row.resetAt > now && row.count >= limit)
      throw new HttpError(429, "Too many attempts. Please try again later.");
    tx.insert(rateLimits)
      .values({ key, count: 1, resetAt: now + window })
      .onConflictDoUpdate({
        target: rateLimits.key,
        set: {
          count: row && row.resetAt > now ? row.count + 1 : 1,
          resetAt: row && row.resetAt > now ? row.resetAt : now + window,
        },
      })
      .run();
  });
}
export function apiError(error: unknown) {
  if (error instanceof SyntaxError)
    return Response.json({ error: "Invalid JSON payload" }, { status: 400 });
  if (error instanceof HttpError)
    return Response.json({ error: error.message }, { status: error.status });
  if (error instanceof Error && error.name === "ZodError")
    return Response.json(
      {
        error: "Please check the supplied fields.",
        details: JSON.parse(error.message),
      },
      { status: 400 },
    );
  console.error(error);
  return Response.json(
    { error: "The request could not be completed. Please try again." },
    { status: 500 },
  );
}
