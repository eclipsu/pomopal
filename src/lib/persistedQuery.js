/**
 * Stale-while-revalidate for React Query, backed by localStorage.
 *
 * The query starts from the last value saved on this device (so the UI is
 * right on first paint), is marked stale so it always refetches in the
 * background, and saves every fresh result. When the server agrees with the
 * cache, React Query's structural sharing keeps the same object and nothing
 * re-renders; when it differs, the new value replaces it.
 */
import { isHydrated } from "@/lib/hydration";

const PREFIX = "pomopal:q:";

export function readCached(key) {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw);
    return parsed?.d ?? undefined;
  } catch {
    return undefined;
  }
}

export function writeCached(key, data) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify({ d: data, t: Date.now() }));
  } catch {
    // quota / private mode: we just lose the instant start next time
  }
}

/**
 * Spread into useQuery options:
 *   useQuery({ queryKey, ...persisted("streak:" + userId, fetchStreak) })
 * `storageKey` must include the user id for per-user data.
 */
export function persisted(storageKey, queryFn) {
  return {
    queryFn: async (ctx) => {
      const data = await queryFn(ctx);
      if (storageKey) writeCached(storageKey, data);
      return data;
    },
    // Only after hydration: during it, match the server-rendered HTML.
    initialData: () => (storageKey && isHydrated() ? readCached(storageKey) : undefined),
    // Cached data counts as old, so a background refetch always runs.
    initialDataUpdatedAt: 0,
  };
}
