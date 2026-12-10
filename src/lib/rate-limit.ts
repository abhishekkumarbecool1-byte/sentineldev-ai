import {
  DEFAULT_RATE_LIMIT_MAX_REQUESTS,
  DEFAULT_RATE_LIMIT_WINDOW_MS,
  RATE_LIMIT_PRUNE_THRESHOLD,
} from "@/lib/constants";
import {
  RateLimiter,
  createRateLimiter,
  getClientIp,
} from "@/lib/rate-limiter";
import type { RateLimitResult, RateLimiterOptions } from "@/types/audit";

export {
  DEFAULT_RATE_LIMIT_MAX_REQUESTS,
  DEFAULT_RATE_LIMIT_WINDOW_MS,
  RATE_LIMIT_PRUNE_THRESHOLD,
  RateLimiter,
  createRateLimiter,
  getClientIp,
};
export type { RateLimitResult, RateLimiterOptions };

const auditRateLimiter = new RateLimiter();
const githubFilesRateLimiter = new RateLimiter();

/**
 * Checks the shared `/api/audit` rate limit for an incoming client key.
 */
export function checkAuditRateLimit(
  key: string,
  now?: number
): RateLimitResult {
  return auditRateLimiter.check(key, now);
}

/**
 * Resets the shared `/api/audit` rate limiter state (intended for testing).
 */
export function resetAuditRateLimit(): void {
  auditRateLimiter.reset();
}

/**
 * Checks the shared `/api/github-files` rate limit for an incoming client key.
 */
export function checkGithubFilesRateLimit(
  key: string,
  now?: number
): RateLimitResult {
  return githubFilesRateLimiter.check(key, now);
}

/**
 * Resets the shared `/api/github-files` rate limiter state (intended for testing).
 */
export function resetGithubFilesRateLimit(): void {
  githubFilesRateLimiter.reset();
}
