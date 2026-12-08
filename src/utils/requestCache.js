// Lightweight in-memory TTL response cache & concurrent GET request deduplicator.
// Eliminates redundant network round-trips when switching views/tabs while preserving
// instant freshness by automatically invalidating affected prefixes after mutations.

const responseCache = new Map();
const inflightRequests = new Map();

/**
 * Execute an async GET request with in-flight deduplication and short-lived TTL caching.
 * @param {string} key Unique cache key (include endpoint + query + tenant/role context)
 * @param {() => Promise<any>} fetcher Async function returning the resolved payload
 * @param {{ ttlMs?: number, force?: boolean }} options
 */
export async function cachedGet(key, fetcher, { ttlMs = 15000, force = false } = {}) {
  const now = Date.now();
  if (!force && ttlMs > 0) {
    const entry = responseCache.get(key);
    if (entry && entry.expiresAt > now) {
      return entry.value;
    }
  }

  if (inflightRequests.has(key)) {
    return inflightRequests.get(key);
  }

  const promise = Promise.resolve()
    .then(() => fetcher())
    .then((result) => {
      if (ttlMs > 0) {
        responseCache.set(key, {
          value: result,
          expiresAt: Date.now() + ttlMs
        });
      }
      return result;
    })
    .finally(() => {
      inflightRequests.delete(key);
    });

  inflightRequests.set(key, promise);
  return promise;
}

/**
 * Invalidate all cached GET entries whose key starts with any of the given prefixes
 * (or clear the entire cache when no prefixes are passed).
 * @param {...string} prefixes
 */
export function invalidateCache(...prefixes) {
  if (!prefixes || prefixes.length === 0) {
    responseCache.clear();
    return;
  }
  for (const key of responseCache.keys()) {
    if (prefixes.some((prefix) => key.startsWith(prefix))) {
      responseCache.delete(key);
    }
  }
}
