import "server-only";
import { Redis } from "@upstash/redis";

/**
 * Fixed-window rate limiter keyed by client IP.
 * Limits: RATE_LIMIT_MAX messages (default 5) per RATE_LIMIT_WINDOW_HOURS (default 24).
 *
 * Backend: Upstash Redis when UPSTASH_REDIS_REST_URL/TOKEN (or Vercel's KV_REST_API_URL/TOKEN) are set,
 * which is required for a reliable limit on Vercel/serverless. Otherwise falls back to process memory
 * (fine for local dev or a single long-running server).
 */
export const LIMIT = Math.max(1, Number(process.env.RATE_LIMIT_MAX) || 5);
const WINDOW_MS = Math.max(1, Number(process.env.RATE_LIMIT_WINDOW_HOURS) || 24) * 3_600_000;
const PREFIX = "medibot:rl:";

export type LimitStatus = { allowed: boolean; limit: number; remaining: number; resetAt: number };

/** Client IP. On Vercel, x-real-ip / x-forwarded-for are set by the platform and can't be spoofed. */
export function clientKey(req: Request): string {
  const h = req.headers;
  return h.get("x-real-ip")?.trim() || h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

const toStatus = (count: number, resetAt: number, allowed: boolean): LimitStatus => ({
  allowed, limit: LIMIT, remaining: Math.max(0, LIMIT - count), resetAt,
});

interface Backend {
  peek(key: string): Promise<LimitStatus>;
  consume(key: string): Promise<LimitStatus>;
  refund(key: string): Promise<void>;
}

/* ---------- Redis (Upstash) ---------- */
function redisBackend(redis: Redis): Backend {
  return {
    async peek(key) {
      const [count, ttl] = await Promise.all([redis.get<number>(PREFIX + key), redis.pttl(PREFIX + key)]);
      const c = Number(count) || 0;
      const resetAt = Date.now() + (ttl > 0 ? ttl : WINDOW_MS);
      return toStatus(c, resetAt, c < LIMIT);
    },
    async consume(key) {
      const k = PREFIX + key;
      const count = await redis.incr(k);
      if (count === 1) await redis.pexpire(k, WINDOW_MS);
      let ttl = await redis.pttl(k);
      if (ttl < 0) { await redis.pexpire(k, WINDOW_MS); ttl = WINDOW_MS; } // self-heal a missing TTL
      const resetAt = Date.now() + ttl;
      if (count > LIMIT) return toStatus(LIMIT, resetAt, false);
      return toStatus(count, resetAt, true);
    },
    async refund(key) {
      const k = PREFIX + key;
      const count = await redis.decr(k);
      if (count < 0) await redis.set(k, 0, { keepTtl: true });
    },
  };
}

/* ---------- In-memory fallback ---------- */
function memoryBackend(): Backend {
  const store = new Map<string, { count: number; resetAt: number }>();
  let lastSweep = 0;
  const sweep = (now: number) => {
    if (now - lastSweep < 60_000) return;
    lastSweep = now;
    for (const [k, e] of store) if (e.resetAt <= now) store.delete(k);
  };
  const live = (key: string, now: number) => {
    const e = store.get(key);
    return e && e.resetAt > now ? e : undefined;
  };
  return {
    async peek(key) {
      const now = Date.now();
      sweep(now);
      const e = live(key, now);
      return e ? toStatus(e.count, e.resetAt, e.count < LIMIT) : toStatus(0, now + WINDOW_MS, true);
    },
    async consume(key) {
      const now = Date.now();
      sweep(now);
      let e = live(key, now);
      if (!e) store.set(key, (e = { count: 0, resetAt: now + WINDOW_MS }));
      if (e.count >= LIMIT) return toStatus(e.count, e.resetAt, false);
      e.count++;
      return toStatus(e.count, e.resetAt, true);
    },
    async refund(key) {
      const e = store.get(key);
      if (e && e.count > 0) e.count--;
    },
  };
}

const redisUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const backend: Backend =
  redisUrl && redisToken ? redisBackend(new Redis({ url: redisUrl, token: redisToken })) : memoryBackend();

if (!(redisUrl && redisToken) && process.env.VERCEL) {
  console.warn("[rate-limit] No Upstash Redis configured: using per-instance memory, which is NOT reliable on Vercel.");
}

export const peek = (key: string) => backend.peek(key);
export const consume = (key: string) => backend.consume(key);
export const refund = (key: string) => backend.refund(key);

export function limitHeaders(s: LimitStatus): Record<string, string> {
  return {
    "X-RateLimit-Limit": String(s.limit),
    "X-RateLimit-Remaining": String(s.remaining),
    "X-RateLimit-Reset": String(Math.ceil(s.resetAt / 1000)),
  };
}
