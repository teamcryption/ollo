// Icon and illustration data on the site's own origin: /api/v1/* is the ollo API (apps/api) run
// inside this Worker, so the signed-in plan decides what comes back as vectors and what as a
// preview (apps/api/src/access.ts). Same origin also means no CORS preflight and one connection.
import { ANON, handleApi, type Access } from '../../api/src/index';
import { createAuth, readSession, type AuthEnv } from './auth';
import { bearer, pluginUser, PLUGIN_CORS } from './plugin';

export type AssetsEnv = AuthEnv & { OLLO_DB: D1Database; OLLO_R2: R2Bucket };

export const hasSessionCookie = (req: Request) => /(?:^|;\s*)(?:__Secure-)?ollo\.session_token=/.test(req.headers.get('Cookie') ?? '');

/** The caller's plan: signed out, Free, Pro (with its batch window) or Lifetime. */
export async function accessFor(req: Request, env: AuthEnv): Promise<Access> {
  let uid: string | null = null;
  try {
    // the Figma plugin sends its token; the site sends its session cookie
    if (bearer(req)) uid = await pluginUser(req, env);
    else if (hasSessionCookie(req)) uid = (await readSession(req, createAuth(env)))?.user.id ?? null;
  } catch {
    return ANON; // auth hiccup: serve the open set rather than fail the page
  }
  if (!uid) return ANON;
  const row = await env.OLLO_AUTH_DB!.prepare('SELECT plan, batches_until FROM profile WHERE user_id = ?')
    .bind(uid)
    .first<{ plan: string; batches_until: string | null }>();
  if (row?.plan === 'lifetime') return { plan: 'lifetime' };
  if (row?.plan === 'pro') return { plan: 'pro', batchesUntil: row.batches_until };
  return { plan: 'free' };
}

export async function handleAssets(req: Request, env: AssetsEnv, ctx: ExecutionContext): Promise<Response> {
  // the plugin's token travels in Authorization, which a preflight must allow by name
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: PLUGIN_CORS });
  const access = await accessFor(req, env);
  const res = await handleApi(req, { DB: env.OLLO_DB, ASSETS: env.OLLO_R2 }, ctx, { prefix: '/api', access });
  const out = new Response(res.body, res);
  // the same URL answers differently per plan
  out.headers.set('Vary', 'Accept-Encoding, Cookie, Authorization');
  out.headers.set('Access-Control-Allow-Headers', PLUGIN_CORS['Access-Control-Allow-Headers']);
  return out;
}
