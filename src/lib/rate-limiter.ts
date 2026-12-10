import {
  DEFAULT_RATE_LIMIT_MAX_REQUESTS,
  DEFAULT_RATE_LIMIT_WINDOW_MS,
  RATE_LIMIT_PRUNE_THRESHOLD,
  SECONDS_PER_MS,
} from "@/lib/constants";
import type { RateLimiterOptions, RateLimitResult } from "@/types/audit";

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

function computeRetryAfterSeconds(resetAt: number, now: number): number {
  return Math.max(1, Math.ceil((resetAt - now) / SECONDS_PER_MS));
}

/**
 * Reusable in-memory fixed-window rate limiter with bounded key eviction.
 */
export class RateLimiter {
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly store = new Map<string, RateLimitEntry>();

  constructor(options: RateLimiterOptions = {}) {
    this.maxRequests = options.maxRequests ?? DEFAULT_RATE_LIMIT_MAX_REQUESTS;
    this.windowMs = options.windowMs ?? DEFAULT_RATE_LIMIT_WINDOW_MS;
  }

  /**
   * Evaluates and records a request against the configured fixed window.
   */
  check(key: string, now: number = Date.now()): RateLimitResult {
    this.pruneExpired(now);
    const existing = this.store.get(key);

    if (!existing || now >= existing.resetAt) {
      this.store.set(key, { count: 1, resetAt: now + this.windowMs });
      return {
        allowed: true,
        limit: this.maxRequests,
        remaining: Math.max(0, this.maxRequests - 1),
        retryAfterSeconds: Math.ceil(this.windowMs / SECONDS_PER_MS),
      };
    }

    if (existing.count >= this.maxRequests) {
      return {
        allowed: false,
        limit: this.maxRequests,
        remaining: 0,
        retryAfterSeconds: computeRetryAfterSeconds(existing.resetAt, now),
      };
    }

    existing.count += 1;
    return {
      allowed: true,
      limit: this.maxRequests,
      remaining: Math.max(0, this.maxRequests - existing.count),
      retryAfterSeconds: computeRetryAfterSeconds(existing.resetAt, now),
    };
  }

  /**
   * Clears all tracked keys from the rate limiter store.
   */
  reset(): void {
    this.store.clear();
  }

  private pruneExpired(now: number): void {
    if (this.store.size <= RATE_LIMIT_PRUNE_THRESHOLD) {
      return;
    }
    for (const [key, entry] of this.store.entries()) {
      if (now >= entry.resetAt) {
        this.store.delete(key);
      }
    }
    while (this.store.size > RATE_LIMIT_PRUNE_THRESHOLD) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey === undefined) {
        break;
      }
      this.store.delete(oldestKey);
    }
  }
}

/**
 * Factory helper returning a configured `RateLimiter` instance.
 */
export function createRateLimiter(
  options: RateLimiterOptions = {}
): RateLimiter {
  return new RateLimiter(options);
}

/**
 * Extracts the client IP address from standard proxy headers.
 */
export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const firstForwardedIp = forwardedFor?.split(",")[0]?.trim();
  if (firstForwardedIp) {
    return firstForwardedIp;
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}
