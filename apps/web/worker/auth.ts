// ollo accounts: Better Auth on the ollo-web Worker, users in D1 `ollo-auth`. Modelled on clyro's
// server/auth.ts: same origin as the site (/api/auth/*), one Better Auth instance per request,
// HttpOnly lax cookies, strict origin checks, D1 rate limits, email through Resend.
import { betterAuth } from 'better-auth';
import { emailOTP } from 'better-auth/plugins';
import { createD1AuthRateLimitStorage } from './auth-rate-limit';

export type AuthEnv = {
  OLLO_AUTH_DB?: D1Database;
  BETTER_AUTH_SECRET?: string;
  BETTER_AUTH_URL?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  RESEND_API_KEY?: string;
  OLLO_AUTH_EMAIL_FROM?: string;
};

export class AuthAccessError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
const unavailable = () => new AuthAccessError(503, 'AUTH_UNAVAILABLE', 'Accounts are not configured on this server yet.');
const loopback = new Set(['localhost', '127.0.0.1', '[::1]']);

function configuredOrigin(env: AuthEnv): string | null {
  try {
    const url = new URL(env.BETTER_AUTH_URL ?? '');
    return url.origin === env.BETTER_AUTH_URL && !url.username && !url.password && (url.protocol === 'https:' || (url.protocol === 'http:' && loopback.has(url.hostname)))
      ? url.origin
      : null;
  } catch {
    return null;
  }
}

/**
 * The site's address for this request. A custom domain added to the Worker in Cloudflare works at
 * once: only hosts routed to this Worker reach it, so the request's own https origin is trusted.
 * On *.workers.dev and localhost the configured BETTER_AUTH_URL stays the only address.
 */
export function forRequest<E extends AuthEnv>(request: Request, env: E): E {
  const url = new URL(request.url);
  if (url.protocol !== 'https:' || url.port || url.hostname.endsWith('.workers.dev') || loopback.has(url.hostname)) return env;
  return { ...env, BETTER_AUTH_URL: url.origin };
}

/** What the site can offer. Email (verification codes, password reset) needs Resend + a sender. */
export function getAuthCapabilities(env: AuthEnv) {
  const ready = Boolean(env.OLLO_AUTH_DB && configuredOrigin(env) && env.BETTER_AUTH_SECRET && env.BETTER_AUTH_SECRET.length >= 32);
  const email = ready && Boolean(env.RESEND_API_KEY?.trim() && env.OLLO_AUTH_EMAIL_FROM?.trim());
  return {
    ready,
    emailPassword: ready,
    google: ready && Boolean(env.GOOGLE_CLIENT_ID?.trim() && env.GOOGLE_CLIENT_SECRET?.trim()),
    passwordReset: email,
    emailVerification: email,
  };
}

/** Requests must come from the site itself; external returns (Google, reset links) are GETs. */
export function validateRequestOrigin(request: Request, env: AuthEnv): string {
  const origin = configuredOrigin(env);
  if (!origin || !getAuthCapabilities(env).ready) throw unavailable();
  const url = new URL(request.url);
  const caps = getAuthCapabilities(env);
  const externalReturn =
    request.method === 'GET' &&
    ((url.pathname === '/api/auth/callback/google' && caps.google) || (/^\/api\/auth\/reset-password\//.test(url.pathname) && caps.passwordReset));
  if (
    url.origin !== origin ||
    (request.headers.has('Origin') && request.headers.get('Origin') !== origin) ||
    (request.headers.get('Sec-Fetch-Site') === 'cross-site' && !externalReturn)
  ) {
    throw new AuthAccessError(403, 'AUTH_ORIGIN_REJECTED', 'Open ollo on its own site to sign in.');
  }
  if (!['GET', 'HEAD'].includes(request.method) && request.headers.get('Origin') !== origin) {
    throw new AuthAccessError(403, 'AUTH_ORIGIN_REJECTED', 'Send account changes from the ollo site.');
  }
  return origin;
}

async function sha256(s: string) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** One email through Resend (same call as clyro). Throws when the provider does not accept it. */
async function sendMail(env: AuthEnv, to: string, subject: string, text: string, idempotency: string) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    redirect: 'manual',
    signal: AbortSignal.timeout(15_000),
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      'User-Agent': 'olloAuth/1.0',
      'Idempotency-Key': `${subject.slice(0, 20)}/${await sha256(idempotency)}`,
    },
    body: JSON.stringify({ from: env.OLLO_AUTH_EMAIL_FROM, to: [to], subject, text }),
  });
  if (!res.ok) {
    console.error('[ollo auth] email-not-accepted', res.status);
    throw new Error('Email delivery failed.');
  }
}

const RATE_RULES = {
  '/sign-in/email': { window: 60, max: 5 },
  '/sign-up/email': { window: 300, max: 5 },
  '/request-password-reset': { window: 300, max: 3 },
  '/reset-password': { window: 300, max: 5 },
  '/sign-in/social': { window: 60, max: 10 },
  '/email-otp/send-verification-otp': { window: 300, max: 3 },
  '/email-otp/verify-email': { window: 300, max: 10 },
};

/** A fresh instance per request: Better Auth keeps promises owned by the request that first used
 *  an instance, so sharing one could strand later requests after a cancelled one (clyro note). */
export function createAuth(env: AuthEnv) {
  const caps = getAuthCapabilities(env);
  if (!caps.ready) throw unavailable();
  const origin = configuredOrigin(env)!;
  return betterAuth({
    appName: 'ollo',
    baseURL: origin,
    basePath: '/api/auth',
    secret: env.BETTER_AUTH_SECRET!,
    database: env.OLLO_AUTH_DB!,
    trustedOrigins: [origin],
    logger: { disabled: true },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      requireEmailVerification: caps.emailVerification,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 1800,
      ...(caps.passwordReset
        ? {
            sendResetPassword: async ({ user, url, token }: { user: { email: string }; url: string; token: string }) => {
              if (new URL(url).origin !== origin) throw new Error('Password reset delivery failed.');
              await sendMail(
                env,
                user.email,
                'Reset your ollo password',
                `Use this link to reset your ollo password. It expires in 30 minutes.\n\n${url}\n\nIf you did not ask for this, ignore this email.`,
                `reset/${token}`,
              );
            },
          }
        : {}),
    },
    emailVerification: { autoSignInAfterVerification: true, expiresIn: 1800 },
    plugins: caps.emailVerification
      ? [
          emailOTP({
            otpLength: 6,
            expiresIn: 1800,
            allowedAttempts: 5,
            overrideDefaultEmailVerification: true,
            sendVerificationOnSignUp: true,
            disableSignUp: true,
            async sendVerificationOTP({ email, otp, type }) {
              if (type !== 'email-verification') throw new Error('Unsupported code type.');
              await sendMail(
                env,
                email,
                `${otp} is your ollo code`,
                `Your ollo verification code is ${otp}\n\nIt expires in 30 minutes. If you did not create an ollo account, ignore this email.`,
                `verify/${email}/${otp}`,
              );
            },
          }),
        ]
      : [],
    socialProviders: caps.google ? { google: { clientId: env.GOOGLE_CLIENT_ID!, clientSecret: env.GOOGLE_CLIENT_SECRET!, prompt: 'select_account' } } : {},
    // No implicit linking (as in clyro): while email isn't verified, an email/password account could
    // be registered with someone else's address, so Google never merges into it automatically.
    account: { accountLinking: { enabled: true, disableImplicitLinking: true } },
    databaseHooks: {
      user: {
        create: {
          // Every new account gets its ollo profile row.
          after: async (user) => {
            await env.OLLO_AUTH_DB!.prepare('INSERT OR IGNORE INTO "profile" ("user_id", "updated_at") VALUES (?, ?)').bind(user.id, Date.now()).run();
          },
        },
      },
    },
    session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24, cookieCache: { enabled: false } },
    advanced: {
      cookiePrefix: 'ollo',
      useSecureCookies: origin.startsWith('https:'),
      defaultCookieAttributes: { httpOnly: true, sameSite: 'lax', path: '/' },
      database: { generateId: 'uuid' },
      ipAddress: { ipAddressHeaders: loopback.has(new URL(origin).hostname) ? [] : ['cf-connecting-ip'] },
    },
    rateLimit: {
      enabled: true,
      storage: 'database',
      window: 60,
      max: 100,
      customRules: RATE_RULES,
      customStorage: createD1AuthRateLimitStorage(env.OLLO_AUTH_DB!, Math.max(60, ...Object.values(RATE_RULES).map((r) => r.window))),
    },
  });
}

export type Session = { user: { id: string; name: string; email: string; emailVerified: boolean; image?: string | null } };

export async function readSession(request: Request, auth: ReturnType<typeof createAuth>): Promise<Session | null> {
  try {
    const s = await auth.api.getSession({ headers: request.headers, query: { disableCookieCache: true, disableRefresh: true } });
    return s ? { user: s.user } : null;
  } catch {
    throw new AuthAccessError(503, 'AUTH_SESSION_UNAVAILABLE', 'Your session could not be checked. Try again shortly.');
  }
}

export function authErrorResponse(error: unknown): Response {
  const known =
    error instanceof AuthAccessError ? error : new AuthAccessError(503, 'AUTH_UNAVAILABLE', 'Account services are temporarily unavailable. Try again shortly.');
  if (!(error instanceof AuthAccessError)) console.error('[ollo auth] unexpected', error instanceof Error ? error.message : error);
  return Response.json(
    { error: known.message, code: known.code },
    { status: known.status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } },
  );
}

function removeSessionTokens(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(removeSessionTokens);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([k]) => k !== 'token')
      .map(([k, v]) => [k, removeSessionTokens(v)]),
  );
}

export async function handleAuthRequest(request: Request, env: AuthEnv): Promise<Response> {
  const pathname = new URL(request.url).pathname;
  if (pathname === '/api/auth/capabilities') {
    if (request.method !== 'GET') return new Response(null, { status: 405, headers: { Allow: 'GET' } });
    return Response.json(getAuthCapabilities(env), { headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
  }
  try {
    validateRequestOrigin(request, env);
    const caps = getAuthCapabilities(env);
    if (/^\/api\/auth\/(?:request-password-reset|reset-password)(?:\/|$)/.test(pathname) && !caps.passwordReset) {
      throw new AuthAccessError(409, 'AUTH_PASSWORD_RESET_UNAVAILABLE', 'Password reset email is not switched on yet. No email was sent.');
    }
    if (/^\/api\/auth\/(?:email-otp|verify-email|send-verification-email)/.test(pathname) && !caps.emailVerification) {
      throw new AuthAccessError(409, 'AUTH_EMAIL_VERIFICATION_UNAVAILABLE', 'Email verification is not switched on yet.');
    }
    const auth = createAuth(env);
    const signingOut = pathname === '/api/auth/sign-out';
    const before = signingOut ? await readSession(request, auth) : null;
    // Finish database initialization before the handler's per-request adapter context.
    const context = await auth.$context;
    await context.checkSchema?.();
    const response = await auth.handler(request);
    const headers = new Headers(response.headers);
    headers.set('Cache-Control', 'no-store');
    headers.set('X-Content-Type-Options', 'nosniff');
    if (response.status >= 500) return authErrorResponse(undefined);
    // The library clears cookies even when the database delete fails; don't report a fake sign-out.
    if (signingOut && before && response.ok && (await readSession(request, auth))) {
      throw new AuthAccessError(503, 'AUTH_SIGN_OUT_UNAVAILABLE', 'Your session could not be ended. Try signing out again.');
    }
    // Sessions live in HttpOnly cookies only; never hand the bearer token to page scripts.
    if (headers.get('Content-Type')?.includes('application/json') && ![204, 205].includes(response.status) && (response.status < 300 || response.status >= 400)) {
      const value: unknown = await response.json();
      return new Response(JSON.stringify(removeSessionTokens(value)), { status: response.status, headers });
    }
    return new Response(response.body, { status: response.status, headers });
  } catch (error) {
    return authErrorResponse(error);
  }
}
