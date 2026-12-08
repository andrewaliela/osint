import type { FeedState } from "./feed-contract";
import { safeError } from "./feed-contract";

/**
 * Small in-memory cache: TTL + last-good + single-flight.
 *
 * On a successful refresh the value (and its upstream fetchedAt) is stored.
 * On a failed refresh a previous good value is served with state `stale` and
 * its original fetchedAt; the last-good entry is kept for subsequent failures.
 * Concurrent callers for one key share a single upstream request.
 *
 * Scope: a serverless instance. On Vercel each warm instance has its own
 * cache; that is intentional and sufficient for public, read-only feeds.
 */

type CachedBase = { fetchedAt: string };
type Entry = { value: CachedBase; storedAt: number };

const store = new Map<string, Entry>();
const inflight = new Map<string, Promise<CachedBase>>();

export type CachedValue<T extends CachedBase> = Omit<T, "state"> & {
  state: FeedState;
  reason?: string;
};

export async function getCached<T extends CachedBase>(
  key: string,
  ttlMs: number,
  produce: () => Promise<T>,
): Promise<CachedValue<T>> {
  const entry = store.get(key);
  if (entry && Date.now() - entry.storedAt < ttlMs) return entry.value as unknown as CachedValue<T>;

  let pending = inflight.get(key) as Promise<T> | undefined;
  if (!pending) {
    pending = produce();
    inflight.set(key, pending as Promise<CachedBase>);
  }

  try {
    const value = await pending;
    store.set(key, { value, storedAt: Date.now() });
    return value as unknown as CachedValue<T>;
  } catch (error) {
    if (entry) {
      return {
        ...entry.value,
        state: "stale",
        reason: `Upstream refresh failed; showing last good observation from ${entry.value.fetchedAt}. ${safeError(error)}`,
      } as unknown as CachedValue<T>;
    }
    throw error;
  } finally {
    if (inflight.get(key) === (pending as Promise<CachedBase>)) inflight.delete(key);
  }
}
