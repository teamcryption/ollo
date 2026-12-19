// Figma plugin sign-in. The plugin panel runs in Figma's sandboxed iframe (no ollo cookies), so it
// gets its own token through a short pairing, like signing in a TV:
//   POST /api/plugin/start    (plugin)            -> { code, secret, url }   10-minute pairing
//   POST /api/plugin/approve  (site, signed in)   { code }                   ties the pairing to the account
//   POST /api/plugin/claim    (plugin)            { code, secret } -> { token } | { pending: true }
//   GET  /api/plugin/me       (plugin, Bearer)    -> { user, plan, batches_until }
//   POST /api/plugin/signout  (plugin, Bearer)    forgets this token
// The plugin then sends "Authorization: Bearer <token>" to /api/v1, which applies the account's plan
// (accessFor in worker/assets.ts). Only SHA-256 hashes of secrets and tokens are stored.
import { createD1AuthRateLimitStorage } from './auth-rate-limit';
import { AuthAccessError, createAuth, readSession, validateRequestOrigin, type AuthEnv } from './auth';
import { hasSessionCookie } from './assets';

const PAIR_TTL = 10 * 60 * 1000;
// No 0/O, 1/I/L: the code is read off one screen and checked on another.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_RE = /^[A-HJKMNP-Z2-9]{6}$/;

/** The plugin's iframe has an opaque origin and sends no cookies: answer any origin. */
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Max-Age': '86400',
};
const json = (v: unknown, status = 200, cors = true) =>
  Response.json(v, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...(cors ? CORS : {}) } });
// same shape as the site's other account errors (authErrorResponse)
const fail = (status: number, code: string, message: string) => json({ error: message, code }, status);

const bytes = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const b64url = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export async function sha256(s: string): Promise<string> {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  return [...d].map((x) => x.toString(16).padStart(2, '0')).join('');
}
function newCode(): string {
  const r = bytes(6);
  return [...r].map((x) => ALPHABET[x % ALPHABET.length]).join('');
}

async function readJson(req: Request): Promise<Record<string, unknown>> {
  const text = await req.text();
  if (text.length > 2_000) throw new AuthAccessError(400, 'BAD_REQUEST', 'Too large');
  try {
    const v = JSON.parse(text || '{}');
    if (v && typeof v === 'object' && !Array.isArray(v)) return v as Record<string, unknown>;
  } catch {}
  throw new AuthAccessError(400, 'BAD_REQUEST', 'Invalid JSON');
}

export async function limit(env: AuthEnv, key: string, max: number, window = 600) {
  const r = await createD1AuthRateLimitStorage(env.OLLO_AUTH_DB!, window).consume(key, { window, max });
  if (!r.allowed) throw new AuthAccessError(429, 'RATE_LIMITED', 'Too many tries. Wait a few minutes and try again.');
}
const ip = (req: Request) => req.headers.get('CF-Connecting-IP') ?? 'unknown';

/** The bearer token's account, or null. Used by the plugin routes and by accessFor (worker/assets.ts). */
export async function pluginUser(req: Request, env: AuthEnv): Promise<string | null> {
  const m = /^Bearer\s+([\w-]{20,200})$/.exec(req.headers.get('Authorization') ?? '');
  if (!m || !env.OLLO_AUTH_DB) return null;
  const hash = await sha256(m[1]);
  const row = await env.OLLO_AUTH_DB.prepare('SELECT user_id, last_used FROM plugin_token WHERE hash = ?').bind(hash).first<{ user_id: string; last_used: number }>();
  if (!row) return null;
  // last_used at most once an hour, so browsing doesn't write on every request
  if (Date.now() - row.last_used > 3_600_000) {
    await env.OLLO_AUTH_DB.prepare('UPDATE plugin_token SET last_used = ? WHERE hash = ?').bind(Date.now(), hash).run();
  }
  return row.user_id;
}

export async function handlePlugin(req: Request, env: AuthEnv): Promise<Response> {
  const path = new URL(req.url).pathname.replace(/\/+$/, '');
  const db = env.OLLO_AUTH_DB;
  try {
    if (!db) throw new AuthAccessError(503, 'AUTH_UNAVAILABLE', 'Sign-in is not available right now.');

    // approve runs on the ollo site itself: same-origin, session cookie, no CORS
    if (path === '/api/plugin/approve') {
      if (req.method !== 'POST') throw new AuthAccessError(405, 'METHOD', 'Use POST');
      validateRequestOrigin(req, env);
      const session = hasSessionCookie(req) ? await readSession(req, createAuth(env)) : null;
      if (!session) throw new AuthAccessError(401, 'AUTH_SIGN_IN_REQUIRED', 'Sign in to connect Figma.');
      await limit(env, `plugin-approve:${session.user.id}`, 20);
      const code = String((await readJson(req)).code ?? '').toUpperCase();
      if (!CODE_RE.test(code)) throw new AuthAccessError(400, 'BAD_CODE', 'That code is not valid.');
      const r = await db
        .prepare('UPDATE plugin_pair SET user_id = ? WHERE code = ? AND user_id IS NULL AND created_at > ?')
        .bind(session.user.id, code, Date.now() - PAIR_TTL)
        .run();
      if (!r.meta.changes) throw new AuthAccessError(410, 'CODE_EXPIRED', 'This code has expired or was used. Start again from the plugin.');
      await db.prepare('UPDATE profile SET figma_connected = ?, updated_at = ? WHERE user_id = ?').bind(new Date().toISOString().slice(0, 10), Date.now(), session.user.id).run();
      return json({ ok: true }, 200, false);
    }

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

    if (path === '/api/plugin/start' && req.method === 'POST') {
      await limit(env, `plugin-start:${ip(req)}`, 20);
      const secret = b64url(bytes(32));
      let code = '';
      for (let i = 0; i < 5 && !code; i++) {
        const c = newCode();
        const r = await db
          .prepare('INSERT OR IGNORE INTO plugin_pair (code, secret_hash, created_at) VALUES (?, ?, ?)')
          .bind(c, await sha256(secret), Date.now())
          .run();
        if (r.meta.changes) code = c;
      }
      if (!code) throw new AuthAccessError(503, 'BUSY', 'Try again.');
      // tidy expired pairings now and then
      await db.prepare('DELETE FROM plugin_pair WHERE created_at < ?').bind(Date.now() - PAIR_TTL).run();
      const origin = new URL(req.url).origin;
      return json({ code, secret, url: `${origin}/connect-figma?code=${code}`, expiresIn: PAIR_TTL / 1000 });
    }

    if (path === '/api/plugin/claim' && req.method === 'POST') {
      await limit(env, `plugin-claim:${ip(req)}`, 400);
      const b = await readJson(req);
      const code = String(b.code ?? '').toUpperCase();
      const secret = String(b.secret ?? '');
      if (!CODE_RE.test(code) || secret.length < 20) throw new AuthAccessError(400, 'BAD_CODE', 'That code is not valid.');
      const row = await db
        .prepare('SELECT secret_hash, user_id, created_at FROM plugin_pair WHERE code = ?')
        .bind(code)
        .first<{ secret_hash: string; user_id: string | null; created_at: number }>();
      if (!row || row.secret_hash !== (await sha256(secret)) || row.created_at < Date.now() - PAIR_TTL) {
        throw new AuthAccessError(410, 'CODE_EXPIRED', 'This sign-in has expired. Start again.');
      }
      if (!row.user_id) return json({ pending: true });
      const token = b64url(bytes(32));
      const now = Date.now();
      await db.batch([
        db.prepare('DELETE FROM plugin_pair WHERE code = ?').bind(code),
        db.prepare('INSERT INTO plugin_token (hash, user_id, created_at, last_used) VALUES (?, ?, ?, ?)').bind(await sha256(token), row.user_id, now, now),
      ]);
      return json({ token });
    }

    if (path === '/api/plugin/me' && req.method === 'GET') {
      const uid = await pluginUser(req, env);
      if (!uid) return json({ user: null });
      const [u, p] = await db.batch([
        db.prepare('SELECT name, email FROM "user" WHERE id = ?').bind(uid),
        db.prepare('SELECT plan, batches_until FROM profile WHERE user_id = ?').bind(uid),
      ]);
      const user = u!.results[0] as { name: string; email: string } | undefined;
      if (!user) return json({ user: null });
      const prof = p!.results[0] as { plan: string; batches_until: string | null } | undefined;
      return json({ user, plan: prof?.plan ?? 'free', batches_until: prof?.batches_until ?? null });
    }

    if (path === '/api/plugin/signout' && req.method === 'POST') {
      const m = /^Bearer\s+([\w-]{20,200})$/.exec(req.headers.get('Authorization') ?? '');
      if (m) await db.prepare('DELETE FROM plugin_token WHERE hash = ?').bind(await sha256(m[1])).run();
      return json({ ok: true });
    }

    throw new AuthAccessError(404, 'NOT_FOUND', 'Not found');
  } catch (e) {
    if (e instanceof AuthAccessError) return fail(e.status, e.code, e.message);
    console.error('plugin', e);
    return fail(500, 'INTERNAL', 'Something went wrong. Try again.');
  }
}
