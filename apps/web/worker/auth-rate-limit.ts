// D1-backed storage for Better Auth's rolling rate limits (same design as clyro's).
type RateLimitRule = { window: number; max: number };
type RateLimitRow = { count: number; lastRequest: number };

const unavailable = () => new Error('Authentication rate limit storage is unavailable.');

/** D1 runs a batch as one transaction, so the conditional update and the read that follows cannot
 *  interleave with another request's. No adapter retries, no RETURNING. */
export function createD1AuthRateLimitStorage(database: D1Database, maxWindowSeconds: number) {
  if (!Number.isSafeInteger(maxWindowSeconds) || maxWindowSeconds <= 0) throw unavailable();
  return {
    async consume(key: string, rule: RateLimitRule): Promise<{ allowed: boolean; retryAfter: number | null }> {
      if (typeof key !== 'string' || !key || !Number.isSafeInteger(rule.window) || rule.window <= 0 || rule.window > maxWindowSeconds || !Number.isSafeInteger(rule.max) || rule.max <= 0)
        throw unavailable();
      const now = Date.now();
      const windowMs = rule.window * 1000;
      let results: D1Result<RateLimitRow>[];
      try {
        results = await database.batch<RateLimitRow>([
          database.prepare('INSERT OR IGNORE INTO "rateLimit" ("id", "key", "count", "lastRequest") VALUES (?, ?, 0, ?)').bind(crypto.randomUUID(), key, now),
          database
            .prepare('UPDATE "rateLimit" SET "count" = CASE WHEN "lastRequest" <= ? THEN 1 ELSE "count" + 1 END, "lastRequest" = ? WHERE "key" = ? AND ("lastRequest" <= ? OR "count" < ?)')
            .bind(now - windowMs, now, key, now - windowMs, rule.max),
          database.prepare('SELECT "count", "lastRequest" FROM "rateLimit" WHERE "key" = ?').bind(key),
          database.prepare('DELETE FROM "rateLimit" WHERE "lastRequest" < ? AND "key" <> ?').bind(now - maxWindowSeconds * 1000, key),
        ]);
      } catch {
        throw unavailable();
      }
      if (!Array.isArray(results) || results.length !== 4 || results.some((r) => r?.success !== true)) throw unavailable();
      const changed = results[1]?.meta?.changes;
      const rows = results[2]?.results;
      const row = Array.isArray(rows) && rows.length === 1 ? rows[0] : null;
      if ((changed !== 0 && changed !== 1) || !row || !Number.isSafeInteger(row.count) || row.count < 1) throw unavailable();
      if (changed === 1) return { allowed: true, retryAfter: null };
      return { allowed: false, retryAfter: Math.max(1, Math.ceil((row.lastRequest + windowMs - now) / 1000)) };
    },
  };
}
