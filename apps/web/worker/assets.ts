// Icon and illustration data on the site's own origin: /api/v1/* is the ollo API (apps/api) run
// inside this Worker, so the signed-in plan decides what comes back as vectors and what as a
// preview (apps/api/src/access.ts). Same origin also means no CORS preflight and one connection.
import { ANON, handleApi, type Access } from '../../api/src/index';
import { createAuth, readSession, type AuthEnv } from './auth';
import { pluginUser } from './plugin';

export type AssetsEnv = AuthEnv & { OLLO_DB: D1Database; OLLO_R2: R2Bucket };

export const hasSessionCookie = (req: Request) => /(?:^|;\s*)(?:__Secure-)?ollo\.session_token=/.test(req.headers.get('Cookie') ?? '');

/** The caller's plan: signed out, Free, Pro (with its batch window) or Lifetime. */
export async function accessFor(req: Request, env: AuthEnv): Promise<Access> {
  let userId: string | null = null;
  try {
    if (hasSessionCookie(req)) userId = (await readSession(req, createAuth(env)))?.user.id ?? null;
    // the Figma plugin has no cookies; it sends its sign-in token instead (worker/plugin.ts)
    else if (req.headers.has('Authorization')) userId = await pluginUser(req, env);
  } catch {
    return ANON; // auth hiccup: serve the open set rather than fail the page
  }
  if (!userId) return ANON;
  const row = await env.OLLO_AUTH_DB!.prepare('SELECT plan, batches_until FROM profile WHERE user_id = ?')
    .bind(userId)
    .first<{ plan: string; batches_until: string | null }>();
  if (row?.plan === 'lifetime') return { plan: 'lifetime' };
  if (row?.plan === 'pro') return { plan: 'pro', batchesUntil: row.batches_until };
  return { plan: 'free' };
}

export async function handleAssets(req: Request, env: AssetsEnv, ctx: ExecutionContext): Promise<Response> {
  const access = await accessFor(req, env);
  const res = await handleApi(req, { DB: env.OLLO_DB, ASSETS: env.OLLO_R2 }, ctx, { prefix: '/api', access });
  const out = new Response(res.body, res);
  // the same URL answers differently per plan
  out.headers.set('Vary', 'Accept-Encoding, Cookie, Authorization');
  return out;
}
