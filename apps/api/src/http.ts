// Response helpers: JSON, errors, CORS and cache headers.

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const CORS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  // '*' does not cover Authorization (the Figma plugin's sign-in token), so it is listed too
  'Access-Control-Allow-Headers': 'Authorization, *',
  'Access-Control-Expose-Headers': 'ETag',
  'Access-Control-Max-Age': '86400',
};

export const JSON_TYPE = 'application/json; charset=utf-8';

export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': JSON_TYPE, ...headers } });
}

export function withCors(res: Response): Response {
  for (const [k, v] of Object.entries(CORS)) res.headers.set(k, v);
  res.headers.set('Vary', 'Accept-Encoding');
  return res;
}

export function errorResponse(status: number, message: string): Response {
  return withCors(json({ error: message }, status, { 'Cache-Control': 'no-store' }));
}

export const NAME_RE = /^[a-z0-9-]{1,80}$/;

/** Comma-separated, validated, de-duplicated (first occurrence order) asset names. */
export function parseNames(url: URL, max: number): string[] {
  const raw = url.searchParams.get('names');
  if (raw === null || raw.trim() === '') throw new HttpError(400, 'names is required (comma-separated)');
  const seen = new Set<string>();
  for (const part of raw.split(',')) {
    const n = part.trim();
    if (!n) continue;
    if (!NAME_RE.test(n)) throw new HttpError(400, `invalid name: ${JSON.stringify(n.slice(0, 100))} (allowed: [a-z0-9-], 1-80 chars)`);
    seen.add(n);
    if (seen.size > max) throw new HttpError(400, `too many names (max ${max})`);
  }
  if (!seen.size) throw new HttpError(400, 'names is required (comma-separated)');
  return [...seen];
}

/** Integer query param within [min, max]; 400 when malformed or out of range. */
export function intParam(url: URL, key: string, def: number, min: number, max: number): number {
  const raw = url.searchParams.get(key);
  if (raw === null || raw === '') return def;
  if (!/^\d+$/.test(raw)) throw new HttpError(400, `${key} must be an integer`);
  const n = Number(raw);
  if (n < min || n > max) throw new HttpError(400, `${key} must be between ${min} and ${max}`);
  return n;
}
