// A copy of an expensive fetch kept in this server process for `ms`, shared by
// every request.
//
// "use cache" alone isn't enough. When a page's cached copy has passed its
// `expire`, Next rebuilds it as if on demand (app-page-runtime.js: isStale === -1
// sets isOnDemandRevalidate), and in that mode it skips every "use cache" read, so
// each such rebuild would fetch the Open-Meteo snapshot, every station and every
// resort again. A few in a row ran into Open-Meteo's per-minute limit (429s, pages
// taking 30 s and answering 500). The site runs as one `next start` server on
// Railway, so a module-level copy covers every request.
//
// A fetch that fails isn't kept: the next caller tries again.
const held = new Map<string, { at: number; value: Promise<unknown> }>();

export function hold<T>(key: string, ms: number, load: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const kept = held.get(key);
  if (kept && now - kept.at < ms) return kept.value as Promise<T>;

  const value = load();
  held.set(key, { at: now, value });
  value.catch(() => {
    if (held.get(key)?.value === value) held.delete(key);
  });
  return value;
}
