import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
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
 * Scope: a serverless process. Each warm instance has its own cache; that is
 * intentional and sufficient for public, read-only feeds.
 *
 * Optional disk persistence (`persistName`) keeps the last-good value across
 * container restarts on a mounted cache directory. It is used only for feeds
 * whose upstream rate-limits repeated downloads (for example CelesTrak TLEs,
 * which permits one download per group every two hours). A failed refresh
 * with no in-memory entry falls back to the persisted last-good value.
 */

type CachedBase = { fetchedAt: string };
type Entry = { value: CachedBase; storedAt: number };

const store = new Map<string, Entry>();
const inflight = new Map<string, Promise<CachedBase>>();

export type CacheOptions = {
  /** File name (without extension) under the cache directory. */
  persistName?: string;
};

export type CachedValue<T extends CachedBase> = Omit<T, "state"> & {
  state: FeedState;
  reason?: string;
};

function cacheDir(): string {
  return process.env.FEED_CACHE_DIR || path.join(process.cwd(), ".cache");
}

function cacheFile(name: string): string {
  return path.join(cacheDir(), `${name.replace(/[^a-zA-Z0-9._-]/g, "_")}.json`);
}

async function writePersisted(name: string, value: CachedBase, storedAt: number): Promise<void> {
  try {
    const target = cacheFile(name);
    await mkdir(path.dirname(target), { recursive: true });
    const temp = `${target}.${process.pid}.tmp`;
    await writeFile(temp, JSON.stringify({ value, storedAt }), "utf8");
    await rename(temp, target);
  } catch {
    // A read-only or missing cache directory never fails a live feed.
  }
}

async function readPersisted<T extends CachedBase>(name: string): Promise<{ value: T; storedAt: number } | null> {
  try {
    const raw = await readFile(cacheFile(name), "utf8");
    const parsed = JSON.parse(raw) as { value?: unknown; storedAt?: unknown };
    if (!parsed || typeof parsed !== "object" || !parsed.value || typeof parsed.storedAt !== "number") return null;
    const value = parsed.value as T;
    if (typeof value.fetchedAt !== "string") return null;
    return { value, storedAt: parsed.storedAt };
  } catch {
    return null;
  }
}

export async function getCached<T extends CachedBase>(
  key: string,
  ttlMs: number,
  produce: () => Promise<T>,
  options: CacheOptions = {},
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
    const storedAt = Date.now();
    store.set(key, { value, storedAt });
    if (options.persistName) await writePersisted(options.persistName, value, storedAt);
    return value as unknown as CachedValue<T>;
  } catch (error) {
    const reason = `Upstream refresh failed; showing last good observation from `;
    if (entry) {
      return {
        ...entry.value,
        state: "stale",
        reason: `${reason}${entry.value.fetchedAt}. ${safeError(error)}`,
      } as unknown as CachedValue<T>;
    }
    if (options.persistName) {
      const saved = await readPersisted<T>(options.persistName);
      if (saved) {
        const stale = {
          ...saved.value,
          state: "stale",
          reason: `${reason}${saved.value.fetchedAt}. ${safeError(error)}`,
        } as unknown as T;
        // Keep the stale value in memory for its original TTL window so a
        // rate-limited upstream is not retried on every request.
        store.set(key, { value: stale, storedAt: saved.storedAt });
        return stale as unknown as CachedValue<T>;
      }
    }
    throw error;
  } finally {
    if (inflight.get(key) === (pending as Promise<CachedBase>)) inflight.delete(key);
  }
}
