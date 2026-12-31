import { headers } from "next/headers";
import { getRedisClient } from "@repo/db/redis";

/**
 * Best-effort client IP from proxy headers (Vercel sets `x-forwarded-for`).
 * Returns "unknown" when unavailable so requests without an IP share one bucket.
 */
export async function getClientIp(): Promise<string> {
  try {
    const headerList = await headers();
    const forwarded = headerList.get("x-forwarded-for");
    if (forwarded) {
      return forwarded.split(",")[0]?.trim() || "unknown";
    }
    return headerList.get("x-real-ip") ?? "unknown";
  } catch {
    // headers() throws outside a request scope (e.g. unit tests) — treat as unknown.
    return "unknown";
  }
}

/**
 * Fixed-window per-key rate limit backed by Redis (SET NX EX + INCR). Fails OPEN
 * (allows the request) when Redis is unavailable, so a cache outage never blocks
 * legitimate users — the limiter is an anti-abuse guard, not a correctness gate.
 */
export async function checkRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<{ allowed: boolean; remaining: number }> {
  try {
    const redis = getRedisClient();
    const redisKey = `ratelimit:${key}`;
    // Together, so that a key can never be left without its expiry.
    const results = await redis
      .multi()
      .set(redisKey, 0, "EX", windowSeconds, "NX")
      .incr(redisKey)
      .exec();
    const count = Number(results?.[1]?.[1]);
    if (!Number.isFinite(count)) throw new Error("No count from Redis");
    return { allowed: count <= limit, remaining: Math.max(0, limit - count) };
  } catch (error) {
    // eslint-disable-next-line no-console -- surface rate-limiter Redis failures; we still allow the request
    console.error("Rate limit check failed (failing open):", error);
    return { allowed: true, remaining: limit };
  }
}
