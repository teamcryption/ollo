// ollo-web Worker: the static site (assets in ../out) plus the APIs on the same origin.
//   /api/auth/*                Better Auth (worker/auth.ts)
//   /api/v1/*                  icon + illustration data with the visitor's plan applied (worker/assets.ts)
//   /api/me, /api/favourites, /api/waitlist   account data (worker/account.ts)
//   /api/plugin/*              Figma plugin sign-in (worker/plugin.ts)
//   /api/billing/*             Stripe payments and their webhook (worker/billing.ts)
//   /, /icons…, /illustrations…  pages with their first screen of data (worker/pages.ts)
//   /sitemap.xml, /sitemaps/*, /img/*   for search engines (worker/seo.ts)
//   everything else            static files from ./out (404.html with status 404 when missing)
import './auth-runtime';
import { handleAccount } from './account';
import { handleAssets, type AssetsEnv } from './assets';
import { authErrorResponse, forRequest, handleAuthRequest } from './auth';
import { dailyBilling, handleBilling, type BillingEnv } from './billing';
import { handlePage, isDataPage, regularSvg } from './pages';
import { handlePlugin } from './plugin';
import { handleSeo, isSeoPath } from './seo';

type Env = AssetsEnv & BillingEnv & { ASSETS: Fetcher };

export default {
  async fetch(request: Request, bindings: Env, ctx: ExecutionContext): Promise<Response> {
    const env = forRequest(request, bindings);
    const { pathname } = new URL(request.url);
    if (/^\/api\/auth(?:\/|$)/.test(pathname)) return handleAuthRequest(request, env);
    if (pathname === '/api/v1' || pathname.startsWith('/api/v1/')) return handleAssets(request, env, ctx);
    if (pathname.startsWith('/api/plugin/')) return handlePlugin(request, env);
    if (pathname.startsWith('/api/')) {
      try {
        return pathname.startsWith('/api/billing/') ? await handleBilling(request, env) : await handleAccount(request, env);
      } catch (e) {
        return authErrorResponse(e);
      }
    }
    if ((request.method === 'GET' || request.method === 'HEAD') && isDataPage(pathname)) return handlePage(request, env, ctx);
    if ((request.method === 'GET' || request.method === 'HEAD') && isSeoPath(pathname)) return handleSeo(request, env, ctx, (name) => regularSvg(env, ctx, new URL(request.url).origin, name));
    if (pathname.startsWith('/_next/static/')) return buildFile(request, env);
    return env.ASSETS.fetch(request);
  },
  /** Daily (wrangler.jsonc › triggers). */
  async scheduled(_event: ScheduledController, env: Env): Promise<void> {
    await dailyBilling(env);
  },
} satisfies ExportedHandler<Env>;

/** Build files have content-hashed names, so a found file is cached for a year. A missing one (a page
 *  from the previous deploy, or a request mid-deploy) must not be: cached, it would stay broken. */
async function buildFile(request: Request, env: Env): Promise<Response> {
  const res = await env.ASSETS.fetch(request);
  const out = new Response(res.body, res);
  out.headers.set('Cache-Control', res.ok || res.status === 304 ? 'public, max-age=31536000, immutable' : 'no-store');
  return out;
}
