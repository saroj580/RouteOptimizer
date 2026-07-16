import type { OptimizeResult, Stop } from "./types";

const TTL_MS = 5 * 60 * 1000;

// In-memory, single-process cache. Fine for a single dev/small deployment;
// move to a shared store (e.g. Redis) if this ever runs as multiple instances.
const cache = new Map<string, { result: OptimizeResult; expiresAt: number }>();

function cacheKey(stops: Stop[], startId: string, roundTrip: boolean): string {
  const sorted = [...stops].sort((a, b) => a.id.localeCompare(b.id));
  return JSON.stringify({
    startId,
    roundTrip,
    stops: sorted.map((stop) => ({ id: stop.id, lat: stop.lat, lng: stop.lng })),
  });
}

export function getCachedOptimizeResult(
  stops: Stop[],
  startId: string,
  roundTrip: boolean,
): OptimizeResult | null {
  const key = cacheKey(stops, startId, roundTrip);
  const entry = cache.get(key);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    cache.delete(key);
    return null;
  }
  return entry.result;
}

export function setCachedOptimizeResult(
  stops: Stop[],
  startId: string,
  roundTrip: boolean,
  result: OptimizeResult,
): void {
  const key = cacheKey(stops, startId, roundTrip);
  cache.set(key, { result, expiresAt: Date.now() + TTL_MS });
}
