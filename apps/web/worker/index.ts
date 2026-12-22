// ollo-web Worker: the static site (assets in ../out) plus the APIs on the same origin.
//   /api/auth/*                Better Auth (worker/auth.ts)
//   /api/v1/*                  icon + illustration data with the visitor's plan applied (worker/assets.ts)
//   /api/plugin/*              Figma plugin sign-in (worker/plugin.ts)
//   /api/me, /api/favourites, /api/waitlist   account data (worker/account.ts)
//   /, /icons…, /illustrations…  pages with their first screen of data (worker/pages.ts)
//   everything else            static files from ./out (404.html with status 404 when missing)
import './auth-runtime';
import { handleAccount } from './account';
import { handleAssets, type AssetsEnv } from './assets';
import { authErrorResponse, handleAuthRequest } from './auth';
import { handlePage, isDataPage } from './pages';
import { handlePlugin } from './plugin';

type Env = AssetsEnv & { ASSETS: Fetcher };

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (/^\/api\/auth(?:\/|$)/.test(pathname)) return handleAuthRequest(request, env);
    if (pathname === '/api/v1' || pathname.startsWith('/api/v1/')) return handleAssets(request, env, ctx);
    if (pathname.startsWith('/api/')) {
      try {
        if (pathname.startsWith('/api/plugin/')) return await handlePlugin(request, env);
        return await handleAccount(request, env);
      } catch (e) {
        return authErrorResponse(e);
      }
    }
    if ((request.method === 'GET' || request.method === 'HEAD') && isDataPage(pathname)) return handlePage(request, env, ctx);
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
