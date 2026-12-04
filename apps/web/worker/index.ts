// ollo-web Worker: the static site (assets in ../out) plus the account API on the same origin.
//   /api/auth/*                Better Auth (worker/auth.ts)
//   /api/me, /api/favourites   account data (worker/account.ts)
// Icon/illustration data stays on the separate ollo-api Worker.
import './auth-runtime';
import { handleAccount } from './account';
import { authErrorResponse, handleAuthRequest, type AuthEnv } from './auth';

type Env = AuthEnv & { ASSETS: Fetcher };

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (/^\/api\/auth(?:\/|$)/.test(pathname)) return handleAuthRequest(request, env);
    if (pathname.startsWith('/api/')) {
      try {
        return await handleAccount(request, env);
      } catch (e) {
        return authErrorResponse(e);
      }
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
