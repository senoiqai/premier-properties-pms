import { RateLimitError } from "@/server/http/errors";

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export function assertRateLimit(
  key: string,
  limit: number,
  windowMs: number
): void {
  const now = Date.now();
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }

  if (existing.count >= limit) {
    throw new RateLimitError(
      `Rate limit exceeded. Retry in ${Math.ceil((existing.resetAt - now) / 1000)}s.`
    );
  }

  existing.count += 1;
}

export function clearRateLimitStore(): void {
  buckets.clear();
}
