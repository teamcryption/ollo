// ollo account data API (same origin as the site, signed-in only):
//   GET   /api/me          { user, profile, invoices, billing, capabilities } (user null when signed out)
//   PATCH /api/me          { name?, role?, uses?, onboarded?, figma_connected?, news? }
//   GET   /api/favourites  { names }  newest first
//   POST  /api/favourites  { add?: string[], remove?: string[] }
//   POST  /api/waitlist    { plan: 'pro' | 'lifetime' }  Pro / Lifetime waitlist while checkout is closed
// Plan / billing columns are never writable from here (worker/billing.ts writes them from Stripe).
import { hasSessionCookie } from './assets';
import { billingFor, type BillingEnv } from './billing';
import { AuthAccessError, createAuth, getAuthCapabilities, readSession, validateRequestOrigin } from './auth';

const ROLES = new Set(['designer', 'developer', 'marketing', 'founder', 'student']);
const USES = new Set(['website', 'figma', 'code', 'slides']);
const NAME_RE = /^[a-z0-9-]{1,100}$/;
const MAX_FAVOURITES = 500;

const json = (v: unknown, status = 200) =>
  Response.json(v, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
const bad = (msg: string) => new AuthAccessError(400, 'BAD_REQUEST', msg);

type ProfileRow = {
  role: string | null;
  uses: string;
  onboarded: number;
  figma_connected: string | null;
  news: number;
  plan: string;
  purchased: string | null;
  batches_until: string | null;
};

async function body(req: Request): Promise<Record<string, unknown>> {
  if (!req.headers.get('Content-Type')?.includes('application/json')) throw bad('Send JSON');
  const text = await req.text();
  if (text.length > 64_000) throw bad('Too large');
  try {
    const v = JSON.parse(text);
    if (!v || typeof v !== 'object' || Array.isArray(v)) throw 0;
    return v as Record<string, unknown>;
  } catch {
    throw bad('Invalid JSON');
  }
}

/** A stale tab must not write into the account another tab signed in to (clyro's X-Clyro-Account). */
export function assertSameAccount(req: Request, userId: string) {
  const expected = req.headers.get('X-Ollo-Account');
  if (!['GET', 'HEAD'].includes(req.method) && expected !== userId) {
    throw new AuthAccessError(409, 'ACCOUNT_SESSION_CHANGED', 'Your account changed in another tab. Reload ollo and try again.');
  }
}

export async function handleAccount(req: Request, env: BillingEnv): Promise<Response> {
  const path = new URL(req.url).pathname.replace(/\/+$/, '');
  if (path !== '/api/me' && path !== '/api/favourites' && path !== '/api/waitlist') throw new AuthAccessError(404, 'NOT_FOUND', 'Not found');
  validateRequestOrigin(req, env);
  const db = env.OLLO_AUTH_DB!;
  // No session cookie = signed out: skip Better Auth and the D1 lookup (most landing visits).
  const session = hasSessionCookie(req) ? await readSession(req, createAuth(env)) : null;

  if (path === '/api/me' && req.method === 'GET') {
    const capabilities = getAuthCapabilities(env);
    if (!session) return json({ user: null, billing: await billingFor(env, null), capabilities });
    const u = session.user;
    const [[p, inv], billing] = await Promise.all([
      db.batch([
        db.prepare('SELECT role, uses, onboarded, figma_connected, news, plan, purchased, batches_until FROM profile WHERE user_id = ?').bind(u.id),
        db.prepare('SELECT id, date, label, amount, refunded, ref IS NOT NULL AS receipt FROM invoice WHERE user_id = ? ORDER BY date DESC, id DESC LIMIT 100').bind(u.id),
      ]),
      billingFor(env, u),
    ]);
    const row = (p!.results[0] as ProfileRow | undefined) ?? null;
    let uses: string[] = [];
    try {
      uses = row ? (JSON.parse(row.uses) as string[]) : [];
    } catch {}
    return json({
      user: { id: u.id, name: u.name, email: u.email, emailVerified: !!u.emailVerified },
      profile: {
        role: row?.role ?? null,
        uses,
        onboarded: !!row?.onboarded,
        figma_connected: row?.figma_connected ?? null,
        plan: row?.plan ?? 'free',
        purchased: row?.purchased?.slice(0, 10) ?? null,
        batches_until: row?.batches_until ?? null,
      },
      invoices: inv!.results,
      billing,
      capabilities,
    });
  }

  if (path === '/api/waitlist' && req.method === 'POST') {
    // signed in only: the account's own email, so nobody can sign up someone else
    if (!session) throw new AuthAccessError(401, 'AUTH_SIGN_IN_REQUIRED', 'Sign in to join the list.');
    const b = await body(req);
    if (b.plan !== 'pro' && b.plan !== 'lifetime') throw bad('Unknown plan');
    await db
      .prepare('INSERT OR IGNORE INTO waitlist (email, plan, user_id, created_at) VALUES (?, ?, ?, ?)')
      .bind(session.user.email.toLowerCase(), b.plan, session.user.id, Date.now())
      .run();
    return json({ ok: true });
  }

  if (!session) throw new AuthAccessError(401, 'AUTH_SIGN_IN_REQUIRED', 'Sign in to continue.');
  const uid = session.user.id;
  assertSameAccount(req, uid);

  if (path === '/api/me' && req.method === 'PATCH') {
    const b = await body(req);
    const sets: string[] = [];
    const vals: unknown[] = [];
    if ('role' in b) {
      if (b.role !== null && !ROLES.has(b.role as string)) throw bad('Unknown role');
      sets.push('role = ?'), vals.push(b.role);
    }
    if ('uses' in b) {
      if (!Array.isArray(b.uses) || b.uses.length > 4 || !b.uses.every((x) => USES.has(x as string))) throw bad('Unknown use');
      sets.push('uses = ?'), vals.push(JSON.stringify([...new Set(b.uses)]));
    }
    if ('onboarded' in b) {
      if (typeof b.onboarded !== 'boolean') throw bad('onboarded must be true or false');
      sets.push('onboarded = ?'), vals.push(b.onboarded ? 1 : 0);
    }
    if ('news' in b) {
      if (typeof b.news !== 'boolean') throw bad('news must be true or false');
      sets.push('news = ?'), vals.push(b.news ? 1 : 0);
    }
    if ('figma_connected' in b) {
      if (b.figma_connected !== null && !(typeof b.figma_connected === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.figma_connected))) throw bad('Bad date');
      sets.push('figma_connected = ?'), vals.push(b.figma_connected);
    }
    // disconnecting Figma on the site signs every plugin install out
    const unplug = 'figma_connected' in b && b.figma_connected === null;
    const stmts = [db.prepare('INSERT OR IGNORE INTO profile (user_id, updated_at) VALUES (?, ?)').bind(uid, Date.now())];
    // Disconnect (Account → Figma plugin) signs every plugin on this account out (worker/plugin.ts).
    if (b.figma_connected === null) stmts.push(db.prepare('DELETE FROM plugin_token WHERE user_id = ?').bind(uid));
    if (sets.length) stmts.push(db.prepare(`UPDATE profile SET ${sets.join(', ')}, updated_at = ? WHERE user_id = ?`).bind(...vals, Date.now(), uid));
    if (unplug) stmts.push(db.prepare('DELETE FROM plugin_token WHERE user_id = ?').bind(uid));
    if ('name' in b) {
      const name = typeof b.name === 'string' ? b.name.trim() : '';
      if (!name || name.length > 100) throw bad('Enter your name');
      stmts.push(db.prepare('UPDATE "user" SET "name" = ?, "updatedAt" = ? WHERE "id" = ?').bind(name, new Date().toISOString(), uid));
    }
    await db.batch(stmts);
    return json({ ok: true });
  }

  if (path === '/api/favourites' && req.method === 'GET') {
    const r = await db.prepare('SELECT name FROM favourite WHERE user_id = ? ORDER BY created_at DESC LIMIT ?').bind(uid, MAX_FAVOURITES).all<{ name: string }>();
    return json({ names: r.results.map((x) => x.name) });
  }

  if (path === '/api/favourites' && req.method === 'POST') {
    const b = await body(req);
    const list = (v: unknown) => {
      if (v === undefined) return [];
      if (!Array.isArray(v) || v.length > MAX_FAVOURITES || !v.every((x) => typeof x === 'string' && NAME_RE.test(x))) throw bad('Bad names');
      return v as string[];
    };
    const add = list(b.add);
    const remove = list(b.remove);
    const now = Date.now();
    // add is newest first; older ones get earlier timestamps so the order survives.
    const stmts = [
      ...add.map((n, i) => db.prepare('INSERT OR IGNORE INTO favourite (user_id, name, created_at) VALUES (?, ?, ?)').bind(uid, n, now - i)),
      ...remove.map((n) => db.prepare('DELETE FROM favourite WHERE user_id = ? AND name = ?').bind(uid, n)),
    ];
    if (stmts.length) await db.batch(stmts);
    return json({ ok: true });
  }

  throw new AuthAccessError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
}
