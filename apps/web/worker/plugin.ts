// Figma plugin sign-in. The plugin panel can't hold the site's session cookie (it runs on another
// origin), so it pairs with the account through the browser and then carries a bearer token:
//   POST /api/plugin/start           (plugin)  → { code, secret }  a 6-letter code, valid 10 minutes
//   POST /api/plugin/approve {code}  (site, signed in, same origin) → links the code to the account
//   POST /api/plugin/claim {code, secret}  (plugin, polls) → { token } once approved, else { pending }
//   GET  /api/plugin/me              (Bearer) → { user, plan, batches_until }
//   POST /api/plugin/sign-out        (Bearer) → forgets the token
// Only SHA-256 hashes of the secret and the token are stored. The token opens nothing but the
// plan's assets (accessFor in assets.ts) and these routes.
import { AuthAccessError, createAuth, readSession, validateRequestOrigin, type AuthEnv } from './auth';
import { hasSessionCookie } from './assets';

const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;
const LINK_TTL = 10 * 60_000;

/** The plugin panel calls from its own origin (Figma's iframe, origin "null"). */
export const PLUGIN_CORS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, POST, OPTIONS',
  // "*" never covers Authorization, so it is named
  'Access-Control-Allow-Headers': 'Authorization, Content-Type, *',
  'Access-Control-Max-Age': '86400',
};

const json = (v: unknown, status = 200, cors = true) =>
  Response.json(v, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...(cors ? PLUGIN_CORS : {}) },
  });

const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const random = (n: number) => hex(crypto.getRandomValues(new Uint8Array(n)));
export const sha256 = async (s: string) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const newCode = () => {
  const r = crypto.getRandomValues(new Uint8Array(6));
  return [...r].map((x) => CODE_ABC[x % CODE_ABC.length]).join('');
};

export const bearer = (req: Request) => /^Bearer\s+([a-f0-9]{64})$/i.exec(req.headers.get('Authorization') ?? '')?.[1] ?? null;

/** The account behind a plugin token, or null. */
export async function pluginUser(req: Request, env: AuthEnv): Promise<string | null> {
  const token = bearer(req);
  if (!token) return null;
  const row = await env.OLLO_AUTH_DB!.prepare('SELECT user_id FROM plugin_token WHERE token_hash = ?').bind(await sha256(token)).first<{ user_id: string }>();
  return row?.user_id ?? null;
}

async function body(req: Request): Promise<Record<string, unknown>> {
  const text = await req.text();
  if (text.length > 4_000) throw new AuthAccessError(400, 'BAD_REQUEST', 'Too large');
  try {
    const v = JSON.parse(text || '{}');
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  } catch {
    throw new AuthAccessError(400, 'BAD_REQUEST', 'Invalid JSON');
  }
}

const codeOf = (v: unknown) => {
  const c = typeof v === 'string' ? v.toUpperCase() : '';
  if (!CODE_RE.test(c)) throw new AuthAccessError(400, 'BAD_CODE', 'That code isn’t valid');
  return c;
};

export async function handlePlugin(req: Request, env: AuthEnv): Promise<Response> {
  const path = new URL(req.url).pathname.replace(/\/+$/, '');
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: PLUGIN_CORS });
  const db = env.OLLO_AUTH_DB!;
  const now = Date.now();

  try {
    if (path === '/api/plugin/start' && req.method === 'POST') {
      // old, unclaimed codes go first (keeps the table small)
      await db.prepare('DELETE FROM plugin_link WHERE created_at < ?').bind(now - LINK_TTL).run();
      const secret = random(32);
      for (let i = 0; i < 5; i++) {
        const code = newCode();
        const r = await db
          .prepare('INSERT OR IGNORE INTO plugin_link (code, secret_hash, created_at) VALUES (?, ?, ?)')
          .bind(code, await sha256(secret), now)
          .run();
        if (r.meta.changes) return json({ code, secret, expires_in: LINK_TTL / 1000 });
      }
      throw new AuthAccessError(503, 'BUSY', 'Try again');
    }

    if (path === '/api/plugin/claim' && req.method === 'POST') {
      const b = await body(req);
      const code = codeOf(b.code);
      const secret = typeof b.secret === 'string' ? b.secret : '';
      const link = await db
        .prepare('SELECT secret_hash, user_id, created_at FROM plugin_link WHERE code = ?')
        .bind(code)
        .first<{ secret_hash: string; user_id: string | null; created_at: number }>();
      if (!link || link.secret_hash !== (await sha256(secret)) || link.created_at < now - LINK_TTL) {
        return json({ error: 'expired', message: 'This sign-in expired. Start again from the plugin.' }, 410);
      }
      if (!link.user_id) return json({ pending: true }, 202);
      const token = random(32);
      await db.batch([
        db.prepare('INSERT INTO plugin_token (token_hash, user_id, created_at) VALUES (?, ?, ?)').bind(await sha256(token), link.user_id, now),
        db.prepare('DELETE FROM plugin_link WHERE code = ?').bind(code),
      ]);
      return json({ token });
    }

    if (path === '/api/plugin/me' && (req.method === 'GET' || req.method === 'HEAD')) {
      const uid = await pluginUser(req, env);
      if (!uid) return json({ user: null }, 401);
      const r = await db
        .prepare('SELECT u.id, u.name, u.email, p.plan, p.batches_until, p.purchased FROM "user" u LEFT JOIN profile p ON p.user_id = u.id WHERE u.id = ?')
        .bind(uid)
        .first<{ id: string; name: string; email: string; plan: string | null; batches_until: string | null; purchased: string | null }>();
      if (!r) return json({ user: null }, 401);
      return json({
        user: { id: r.id, name: r.name, email: r.email },
        profile: { plan: r.plan ?? 'free', batches_until: r.batches_until, purchased: r.purchased },
      });
    }

    if (path === '/api/plugin/sign-out' && req.method === 'POST') {
      const token = bearer(req);
      if (token) await db.prepare('DELETE FROM plugin_token WHERE token_hash = ?').bind(await sha256(token)).run();
      return json({ ok: true });
    }
  } catch (e) {
    if (e instanceof AuthAccessError) return json({ code: e.code, message: e.message }, e.status);
    throw e;
  }

  if (path === '/api/plugin/approve' && req.method === 'POST') {
    // the site, not the plugin: same origin and signed in, so another page can't approve for you
    validateRequestOrigin(req, env);
    const session = hasSessionCookie(req) ? await readSession(req, createAuth(env)) : null;
    if (!session) throw new AuthAccessError(401, 'AUTH_SIGN_IN_REQUIRED', 'Sign in to connect Figma.');
    const code = codeOf((await body(req)).code);
    const r = await db
      .prepare('UPDATE plugin_link SET user_id = ? WHERE code = ? AND user_id IS NULL AND created_at >= ?')
      .bind(session.user.id, code, now - LINK_TTL)
      .run();
    if (!r.meta.changes) throw new AuthAccessError(410, 'CODE_EXPIRED', 'This code has expired or was already used. Start again from the plugin.');
    const today = new Date().toISOString().slice(0, 10);
    await db.batch([
      db.prepare('INSERT OR IGNORE INTO profile (user_id, updated_at) VALUES (?, ?)').bind(session.user.id, now),
      db.prepare('UPDATE profile SET figma_connected = ?, updated_at = ? WHERE user_id = ?').bind(today, now, session.user.id),
    ]);
    return json({ ok: true }, 200, false);
  }

  throw new AuthAccessError(404, 'NOT_FOUND', 'Not found');
}
