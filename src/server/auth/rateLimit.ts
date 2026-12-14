/**
 * Rate limiting.
 *
 * Default: in-process sliding window. Fine for one instance.
 * Set UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN for a shared limiter
 * across instances (Upstash REST, no client dependency). Falls back to memory
 * if Redis is unreachable, so a Redis outage does not lock everyone out.
 */

interface Bucket {
  hits: number[];
}

const buckets = new Map<string, Bucket>();

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  retryAfterMs: number;
  backend: "memory" | "redis";
}

function memoryRateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  const cutoff = now - windowMs;
  const bucket = buckets.get(key) ?? { hits: [] };
  bucket.hits = bucket.hits.filter((t) => t > cutoff);

  if (bucket.hits.length >= limit) {
    const oldest = bucket.hits[0] ?? now;
    buckets.set(key, bucket);
    return {
      ok: false,
      remaining: 0,
      retryAfterMs: Math.max(0, oldest + windowMs - now),
      backend: "memory",
    };
  }

  bucket.hits.push(now);
  buckets.set(key, bucket);
  return {
    ok: true,
    remaining: limit - bucket.hits.length,
    retryAfterMs: 0,
    backend: "memory",
  };
}

async function upstash(
  url: string,
  token: string,
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const call = async (command: unknown[]): Promise<{ result?: unknown }> => {
    const response = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify([command]),
      signal: AbortSignal.timeout(2_000),
    });
    if (!response.ok) throw new Error(`Redis returned ${response.status}`);
    const data = (await response.json()) as Array<{ result?: unknown; error?: string }>;
    if (data[0]?.error) throw new Error(data[0].error);
    return data[0] ?? {};
  };

  const increment = await call(["INCR", key]);
  const count = Number(increment.result ?? 0);
  if (count === 1) await call(["PEXPIRE", key, windowMs]);

  if (count <= limit) {
    return { ok: true, remaining: Math.max(0, limit - count), retryAfterMs: 0, backend: "redis" };
  }

  const ttl = await call(["PTTL", key]);
  return {
    ok: false,
    remaining: 0,
    retryAfterMs: Math.max(0, Number(ttl.result ?? 0)),
    backend: "redis",
  };
}

export async function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    try {
      return await upstash(url, token, key, limit, windowMs);
    } catch (error) {
      console.warn("rate limiter falling back to memory", error instanceof Error ? error.message : error);
    }
  }
  return memoryRateLimit(key, limit, windowMs);
}

/** Test helper. */
export function resetRateLimits(): void {
  buckets.clear();
}
