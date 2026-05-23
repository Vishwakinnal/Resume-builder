import { config } from "./config";

// Persistent store for request timestamps per IP address
const ipRequests = new Map<string, number[]>();

const WINDOW_SIZE_MS = 60 * 60 * 1000; // 1 hour

/**
 * Checks if a request from the given IP address is rate-limited.
 * Returns true if rate-limited (blocked), false if allowed.
 */
export function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const limit = config.rateLimitPerHour;

  if (limit <= 0) {
    return false; // Rate limiting disabled
  }

  let timestamps = ipRequests.get(ip) || [];

  // Remove timestamps outside of the 1-hour window
  timestamps = timestamps.filter((t) => now - t < WINDOW_SIZE_MS);

  if (timestamps.length >= limit) {
    ipRequests.set(ip, timestamps); // Save pruned list
    return true;
  }

  // Record current request
  timestamps.push(now);
  ipRequests.set(ip, timestamps);
  return false;
}

/**
 * Helper to get the remaining requests allowed for an IP in the current window.
 */
export function getRemainingRequests(ip: string): number {
  const now = Date.now();
  const limit = config.rateLimitPerHour;
  const timestamps = ipRequests.get(ip) || [];
  const activeTimestamps = timestamps.filter((t) => now - t < WINDOW_SIZE_MS);
  return Math.max(0, limit - activeTimestamps.length);
}
