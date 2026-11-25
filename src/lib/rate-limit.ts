interface Counter {
  count: number;
  resetAt: number;
}

export interface RateLimitVerdict {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Fixed-window counter. In-memory by design for MVP and local dev: on
 * serverless it applies per instance. Swap the Map for a KV/Redis store before
 * relying on it as a hard cost guard.
 */
const counters = new Map<string, Counter>();
const MAX_COUNTERS = 10_000;

export function consume(
  key: string,
  limit: number,
  windowMs: number,
  now: number = Date.now(),
): RateLimitVerdict {
  pruneExpired(now);

  const current = counters.get(key);
  if (!current || current.resetAt <= now) {
    counters.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, retryAfterSeconds: 0 };
  }

  if (current.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }

  current.count += 1;
  return { allowed: true, remaining: limit - current.count, retryAfterSeconds: 0 };
}

export function resetRateLimits(): void {
  counters.clear();
}

function pruneExpired(now: number): void {
  if (counters.size < MAX_COUNTERS) return;
  for (const [key, counter] of counters) {
    if (counter.resetAt <= now) counters.delete(key);
  }
}