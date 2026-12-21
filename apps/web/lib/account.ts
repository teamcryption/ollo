'use client';
// Account state for the sign-in, onboarding, checkout and account screens (Figma "Website Screens",
// sections "Sign in, sign up and verification" … "Account, plan and billing").
//
// Backed by the ollo-web Worker on the same origin (like clyro): Better Auth at /api/auth/* and
// account data at /api/me (apps/web/worker, D1 "ollo-auth", schema in migrations/auth):
//   user / session      sign up / sign in / 6-digit email code / password reset / Google
//   profile             role, uses, onboarded, figma_connected (editable); plan, purchased,
//                       batches_until (read-only here, written from Stripe by worker/billing.ts)
//   invoice             read-only
//   billing             whether checkout is open, seats, renewal date (worker/billing.ts)
// The session is an HttpOnly cookie; no password, token or card detail is kept by this module.
//
// Plans and prices: lib/plans.ts (shared with the server).
import { useEffect, useState } from 'react';
import { clearAssetCache } from './data';
import { IN_FIGMA, figmaMe, figmaSignOut, figmaTokenReady, onFigmaToken } from './figma';
import { PLAN_NAME, PRO_BATCHES, SEAT_PRICE, SEATS, type PaidPlan, type Plan, type Seats } from './plans';
import { legacyHash, navigate } from './router';

export { PLAN_NAME, PRO_BATCHES, SEAT_PRICE, SEATS, type PaidPlan, type Plan, type Seats };
export type Role = 'designer' | 'developer' | 'marketing' | 'founder' | 'student';
export type Use = 'website' | 'figma' | 'code' | 'slides';

export type Account = {
  name: string;
  email: string;
  verified: boolean;
  plan: Plan;
  /** ISO date the plan was bought */
  purchased?: string;
  /** ISO date new weekly batches stop (Pro). Lifetime: none (forever). */
  batchesUntil?: string;
  role?: Role;
  uses: Use[];
  onboarded: boolean;
  figma?: { connected: string };
  invoices: { id: number; date: string; label: string; amount: number; refunded: boolean; receipt: boolean }[];
  /** Set once the account has started a payment. */
  billing?: Billing;
};
/** From worker/billing.ts. `credit`: dollars paid for Pro this year, taken off a Lifetime upgrade. */
export type Billing = { seats: Seats; renews?: string; ending: boolean; pastDue: boolean; credit: number };

/** Every action resolves with a friendly error message, or none on success. */
export type Result = { error?: string };

/** One-seat prices (the default card state). */
export const PRICE: Record<PaidPlan, { now: number; was: number }> = { pro: SEAT_PRICE.pro[1], lifetime: SEAT_PRICE.lifetime[1] };
export const BILLING: Record<PaidPlan, 'year' | 'once'> = { pro: 'year', lifetime: 'once' };
/** "per year" / "once", for checkout buttons and billing lines. */
export const billed = (p: PaidPlan) => (BILLING[p] === 'year' ? 'per year' : 'once');
export const asSeats = (v: unknown): Seats => (v === 5 || v === '5' ? 5 : v === 15 || v === '15' ? 15 : 1);
export const perSeat = (p: PaidPlan, s: Seats) => SEAT_PRICE[p][s].now / s;
export const offPercent = (p: PaidPlan, s: Seats = 1) => Math.round((1 - SEAT_PRICE[p][s].now / SEAT_PRICE[p][s].was) * 100);

/* ------------------------------------------------------------------ state */

type Profile = {
  role: Role | null;
  uses: string[] | null;
  onboarded: boolean;
  figma_connected: string | null;
  plan: Plan;
  purchased: string | null;
  batches_until: string | null;
};
type Invoice = Account['invoices'][number];
type User = { id: string; name: string; email: string; emailVerified: boolean };
type Capabilities = { ready: boolean; emailPassword: boolean; google: boolean; passwordReset: boolean; emailVerification: boolean };
type ServerBilling = { open: boolean; test: boolean; manage?: boolean; seats?: number | null; renews?: string | null; ending?: boolean; pastDue?: boolean; credit?: number };
type Me = { user: User | null; profile?: Profile; invoices?: Invoice[]; billing?: ServerBilling; capabilities?: Capabilities };
/** Signed up, waiting for the email code (no session yet). Kept for this tab only. */
type Pending = { name: string; email: string };

const OLD_KEY = 'ollo-account';
const PENDING_KEY = 'ollo-pending-signup';
/** A page waiting for this browser to sign in: the plugin's approval page, or a checkout. */
const RESUME_KEY = 'ollo-resume';
const RESUME_MS = 10 * 60_000;
/** The old browser-only stand-in checkout stored a fake plan here; it is wiped on load. */
const OVERLAY_PREFIX = 'ollo-plan-overlay:';

const listeners = new Set<(a: Account | null) => void>();
const readyListeners = new Set<(r: boolean) => void>();
const noticeListeners = new Set<(t: string) => void>();
let started = false;
let ready = false;
let user: User | null = null;
let profile: Profile | null = null;
let invoices: Invoice[] = [];
let billing: ServerBilling | null = null;
let caps: Capabilities | null = null;
let pending: Pending | null = null;
let current: Account | null = null;
let notice: string | null = null;
/** Password-reset token from the email link (/reset?token=…), used by updatePassword. */
let resetToken: string | null = null;
/** Bumped on every refresh so a slow answer for an older state is dropped. */
let loadSeq = 0;

const store = {
  get<T>(s: Storage | undefined, k: string): T | null {
    try {
      return JSON.parse(s?.getItem(k) ?? 'null') as T | null;
    } catch {
      return null;
    }
  },
  set(s: Storage | undefined, k: string, v: unknown) {
    try {
      if (v == null) s?.removeItem(k);
      else s?.setItem(k, JSON.stringify(v));
    } catch {}
  },
};
/** Browser storage, or undefined where the page may not use it: inside the Figma plugin (a data: page)
 *  even reading window.localStorage throws. */
const storage = (kind: 'localStorage' | 'sessionStorage'): Storage | undefined => {
  try {
    return typeof window === 'undefined' ? undefined : window[kind];
  } catch {
    return undefined;
  }
};
const ls = () => storage('localStorage');
const ss = () => storage('sessionStorage');

const RANK: Record<Plan, number> = { free: 0, pro: 1, lifetime: 2 };
const asRole = (r: unknown): Role | undefined =>
  r === 'designer' || r === 'developer' || r === 'marketing' || r === 'founder' || r === 'student' ? r : undefined;
const asUses = (u: unknown): Use[] =>
  Array.isArray(u) ? u.filter((x): x is Use => x === 'website' || x === 'figma' || x === 'code' || x === 'slides') : [];

function compute(): Account | null {
  if (user) {
    return {
      name: user.name || user.email.split('@')[0] || '',
      email: user.email,
      // Until verification emails are switched on, a signed-in account counts as verified.
      verified: user.emailVerified || !caps?.emailVerification,
      // plan, purchase and batch window come from the server only (a payment webhook or ollo admin)
      plan: profile?.plan ?? 'free',
      purchased: profile?.purchased ?? undefined,
      batchesUntil: profile?.batches_until ?? undefined,
      role: asRole(profile?.role),
      uses: asUses(profile?.uses),
      onboarded: profile?.onboarded ?? false,
      figma: profile?.figma_connected ? { connected: profile.figma_connected } : undefined,
      invoices,
      billing: billing?.manage
        ? { seats: asSeats(billing.seats), renews: billing.renews ?? undefined, ending: !!billing.ending, pastDue: !!billing.pastDue, credit: billing.credit ?? 0 }
        : undefined,
    };
  }
  if (pending) return { name: pending.name, email: pending.email, verified: false, plan: 'free', uses: [], onboarded: false, invoices: [] };
  return null;
}

/** user + plan: when it changes after the first load, plan-dependent assets are fetched again. */
let planKey: string | null = null;
function emit() {
  current = compute();
  const key = user ? `${user.id}:${current?.plan}:${current?.batchesUntil ?? ''}` : 'anon';
  if (ready) {
    if (planKey !== null && planKey !== key) clearAssetCache();
    planKey = key;
  }
  listeners.forEach((f) => f(current));
  readyListeners.forEach((f) => f(ready));
  // Back from Google: carry on where they were. The sign-in forms do this themselves (takeResume).
  if (user && !IN_FIGMA && !/^\/(signin|signup|verify)/.test(location.pathname)) {
    const to = takeResume();
    if (to && location.pathname !== to.split('?')[0]) navigate(to);
  }
}

/** On a page that needs an account, while signed out: come back here after signing in or up. */
export function rememberResume(to: string) {
  store.set(ls(), RESUME_KEY, { to, at: Date.now() });
}
/** The page to go back to, once; null when there is none or it is older than 10 minutes. */
export function takeResume(): string | null {
  const r = store.get<{ to: string; at: number }>(ls(), RESUME_KEY);
  if (!r) return null;
  store.set(ls(), RESUME_KEY, null);
  return Date.now() - r.at < RESUME_MS && /^\/(connect-figma|checkout)\?/.test(r.to) ? r.to : null;
}

function setPending(p: Pending | null) {
  pending = p;
  store.set(ss(), PENDING_KEY, p);
}

function say(t: string) {
  if (noticeListeners.size) noticeListeners.forEach((f) => f(t));
  else notice = t;
}

/* ------------------------------------------------------------------ http */

type ApiError = { status: number; code: string; message: string };
type ApiResult<T> = { data?: T; error?: ApiError };

/** Same-origin JSON call; the session cookie travels automatically. Never throws. */
async function api<T = unknown>(path: string, init: { method?: string; body?: unknown } = {}): Promise<ApiResult<T>> {
  try {
    const method = init.method ?? (init.body === undefined ? 'GET' : 'POST');
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (init.body !== undefined) headers['Content-Type'] = 'application/json';
    // Consistency check against stale tabs (the server compares it with the session's user).
    if (user && method !== 'GET' && !path.startsWith('/api/auth/')) headers['X-Ollo-Account'] = user.id;
    const res = await fetch(path, {
      method,
      headers,
      credentials: 'same-origin',
      cache: 'no-store',
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
    const text = await res.text();
    let v: unknown = null;
    try {
      v = text ? JSON.parse(text) : null;
    } catch {}
    if (!res.ok) {
      const o = (v ?? {}) as { code?: string; message?: string; error?: string };
      return { error: { status: res.status, code: o.code ?? '', message: o.message ?? o.error ?? '' } };
    }
    return { data: v as T };
  } catch (e) {
    return { error: { status: 0, code: 'NETWORK', message: e instanceof Error ? e.message : 'network' } };
  }
}

/** Server errors → the short sentences the screens show. */
function friendly(e: ApiError | undefined): string | undefined {
  if (!e) return undefined;
  const { code, message: msg, status } = e;
  if (code === 'NETWORK') return 'Can’t reach ollo right now. Check your connection and try again.';
  if (code === 'INVALID_EMAIL_OR_PASSWORD' || /invalid email or password/i.test(msg)) return 'Email or password is incorrect';
  if (code === 'EMAIL_NOT_VERIFIED') return 'Confirm your email first';
  if (/USER_ALREADY_EXISTS/.test(code) || /already exists/i.test(msg)) return 'An account with this email already exists. Sign in instead.';
  if (code === 'PASSWORD_TOO_SHORT') return 'Use at least 8 characters, with a number or symbol';
  if (code === 'PASSWORD_TOO_LONG') return 'Use at most 128 characters';
  if (code === 'INVALID_EMAIL') return 'Enter a valid email';
  if (code === 'INVALID_OTP' || code === 'OTP_EXPIRED' || code === 'TOO_MANY_ATTEMPTS') return 'That code is wrong or has expired';
  if (code === 'INVALID_TOKEN') return 'This reset link has expired. Request a new one.';
  if (status === 429) return 'Too many tries. Wait a minute and try again.';
  if (code === 'AUTH_UNAVAILABLE' || status === 503) return 'Accounts are unavailable right now. Try again shortly.';
  return msg || 'Something went wrong. Try again.';
}

/** Reload user, profile and invoices from /api/me. */
async function refresh() {
  const seq = ++loadSeq;
  if (IN_FIGMA) return refreshPlugin(seq);
  const r = await api<Me>('/api/me');
  if (seq !== loadSeq) return;
  if (r.error) {
    // Keep what we had on a network blip; a 401/503 means signed out / unavailable.
    if (r.error.code !== 'NETWORK') (user = null), (profile = null), (invoices = []);
    console.warn('[account] me', r.error.status, r.error.code);
  } else {
    const me = r.data!;
    caps = me.capabilities ?? caps;
    user = me.user;
    profile = me.user ? (me.profile ?? null) : null;
    invoices = me.user ? (me.invoices ?? []).map((i) => ({ id: i.id, date: i.date, label: i.label, amount: Number(i.amount), refunded: !!i.refunded, receipt: !!i.receipt })) : [];
    billing = me.billing ?? null;
    if (user) setPending(null);
  }
  if (!ready) {
    ready = true;
    // The pre-backend stand-in kept a fake account here; it never had a real login.
    if (!user) store.set(ls(), OLD_KEY, null);
    try {
      for (const k of Object.keys(ls() ?? {})) if (k.startsWith(OVERLAY_PREFIX)) ls()!.removeItem(k);
    } catch {}
  }
  emit();
}

/** Links that land on the site: Google's return (?auth=…), password reset (?token=… / ?error=…). */
function readUrl() {
  if (typeof location === 'undefined') return;
  const q = new URLSearchParams(location.search);
  if (![...q.keys()].some((k) => k === 'auth' || k === 'token' || k === 'error')) return;
  const path = location.pathname.replace(/\/+$/, '');
  // links sent before the move to real URLs carry the screen in the hash
  let to = path || legacyHash(location.hash) || '/icons';
  if (to.startsWith('/reset')) {
    if (q.get('token')) resetToken = q.get('token');
    else {
      to = '/forgot';
      say('That reset link has expired or was already used. Send a new one.');
    }
  } else if (q.get('auth') === 'error' || q.get('error')) {
    to = '/signin';
    const err = q.get('error') ?? '';
    say(
      /account_not_linked/i.test(err)
        ? 'This email already has an ollo password. Sign in with your email and password.'
        : 'Google sign-in didn’t finish. Try again.',
    );
  }
  // drop ?auth / ?token / ?error from the address
  history.replaceState(history.state, '', to);
  window.dispatchEvent(new Event('ollo:navigate'));
}

/** In the Figma plugin the account comes from its sign-in token (worker/plugin.ts), not a cookie. */
async function refreshPlugin(seq: number) {
  await figmaTokenReady;
  let me;
  try {
    me = await figmaMe();
  } catch {
    me = null; // network blip: keep what we had
  }
  if (seq !== loadSeq) return;
  if (me) {
    caps = { ready: true, emailPassword: true, google: true, passwordReset: true, emailVerification: false };
    user = me.user ? { id: 'figma', name: me.user.name, email: me.user.email, emailVerified: true } : null;
    profile = me.user
      ? { role: null, uses: ['figma'], onboarded: true, figma_connected: null, plan: me.plan ?? 'free', purchased: null, batches_until: me.batches_until ?? null }
      : null;
    invoices = [];
  }
  ready = true;
  emit();
}

function start() {
  if (started || typeof window === 'undefined') return;
  started = true;
  pending = store.get<Pending>(ss(), PENDING_KEY);
  current = compute();
  readUrl();
  void refresh();
  // Another tab may have signed in or out; check again when this one comes back.
  window.addEventListener('focus', () => void refresh());
  // the plugin signed in or out
  if (IN_FIGMA) onFigmaToken(() => void refresh());
}

export function useAccount() {
  const [a, setA] = useState<Account | null>(null);
  useEffect(() => {
    start();
    setA(current);
    listeners.add(setA);
    return () => {
      listeners.delete(setA);
    };
  }, []);
  return a;
}
export const getAccount = () => {
  start();
  return current;
};

/** False until the session cookie has been checked. */
export function useAuthReady() {
  const [r, setR] = useState(false);
  useEffect(() => {
    start();
    setR(ready);
    readyListeners.add(setR);
    return () => {
      readyListeners.delete(setR);
    };
  }, []);
  return r;
}

/** Whether Pro and Lifetime can be bought now. Null until the server has answered; false keeps the waitlist. */
export function useCheckoutOpen(): boolean | null {
  const isReady = useAuthReady();
  useAccount(); // re-render when the account (and with it the answer) changes
  return isReady && billing ? billing.open : null;
}
/** Stripe test mode: only test cards work. */
export const checkoutIsTest = () => !!billing?.test;

/** Signed-in user id (null when signed out or not yet confirmed). Used to sync favourites. */
export function useUserId() {
  const a = useAccount();
  return a && user ? user.id : null;
}

/** Sends a same-origin account API call (used by favourites in lib/hooks.ts). */
export const accountApi = api;

/** Messages about auth links (expired, Google errors…). Delivered once to the first subscriber. */
export function onAuthNotice(f: (t: string) => void) {
  noticeListeners.add(f);
  if (notice) {
    const t = notice;
    notice = null;
    f(t);
  }
  return () => {
    noticeListeners.delete(f);
  };
}

/* ------------------------------------------------------------------ helpers */

const iso = (d: Date) => d.toISOString().slice(0, 10);
export const longDate = (s: string) =>
  new Date(s + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
/** Date new batches stop for a Pro bought today. */
export const proBatchesEnd = (from = new Date()) => {
  const d = new Date(from);
  d.setDate(d.getDate() + PRO_BATCHES * 7);
  return d;
};
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('') || 'You';
export const firstName = (a: Account | null) => a?.name.split(/\s+/)[0] || 'there';
/** What Lifetime costs this account: the price less what they paid for Pro this year (as the server charges). */
export const lifetimeCost = (a: Account | null, seats: Seats) => {
  const price = SEAT_PRICE.lifetime[seats].now;
  return a?.plan === 'pro' ? price - Math.min(a.billing?.credit ?? 0, price - 1) : price;
};

const origin = () => (typeof location === 'undefined' ? '' : location.origin);
const uid = () => user?.id ?? null;

type ProfilePatch = Partial<Pick<Profile, 'role' | 'uses' | 'onboarded' | 'figma_connected'>>;

/** Optimistic profile update: shows at once, rolls back if the server refuses. */
async function updateProfile(p: ProfilePatch): Promise<Result> {
  if (!uid()) return { error: 'Sign in first' };
  const before = profile;
  profile = { ...(profile ?? { role: null, uses: [], onboarded: false, figma_connected: null, plan: 'free', purchased: null, batches_until: null }), ...p };
  emit();
  const r = await api('/api/me', { method: 'PATCH', body: p });
  if (r.error) {
    console.warn('[account] update', r.error.status, r.error.code);
    profile = before;
    emit();
    return { error: friendly(r.error) };
  }
  return {};
}

async function capabilities(): Promise<Capabilities | null> {
  if (caps) return caps;
  const r = await api<Capabilities>('/api/auth/capabilities');
  if (r.data) caps = r.data;
  return caps;
}

/** Leaves for a Stripe page, and only for one. */
function leaveForStripe(r: ApiResult<{ url?: string }>): Result {
  if (r.error) return { error: friendlyBilling(r.error) };
  try {
    const u = new URL(r.data?.url ?? '');
    if (u.protocol !== 'https:' || !u.hostname.endsWith('.stripe.com')) throw 0;
    location.assign(u.href);
    return {};
  } catch {
    return { error: 'The payment page didn’t open. Nothing was charged; try again.' };
  }
}
/** The billing routes already answer in plain words; 503 there is not "accounts unavailable". */
const friendlyBilling = (e: ApiError) => (e.code && e.message && e.code !== 'NETWORK' && e.status !== 429 ? e.message : friendly(e));

const sendCode = (email: string) => api('/api/auth/email-otp/send-verification-otp', { body: { email, type: 'email-verification' } });

export const account = {
  /** New account. With verification email on, a 6-digit code is emailed and the screen asks for it. */
  async signUp(name: string, email: string, password: string, _opts: { news?: boolean } = {}): Promise<Result> {
    const r = await api<{ user?: User }>('/api/auth/sign-up/email', { body: { name, email, password, callbackURL: `${origin()}/welcome` } });
    if (r.error) return { error: friendly(r.error) };
    await refresh();
    if (!user) {
      setPending({ name, email });
      emit();
    }
    return {};
  },
  /** 6-digit code from the verification email; signs in on success. */
  async verify(code: string): Promise<Result> {
    const email = pending?.email ?? user?.email;
    if (!email) return { error: 'Sign up or sign in again to get a new code' };
    const r = await api('/api/auth/email-otp/verify-email', { body: { email, otp: code.replace(/\D/g, '') } });
    if (r.error) return { error: friendly(r.error) };
    await refresh();
    return {};
  },
  async resend(): Promise<Result> {
    const email = pending?.email ?? user?.email;
    if (!email) return { error: 'Sign up or sign in again to get a new code' };
    return { error: friendly((await sendCode(email)).error) };
  },
  /** `unconfirmed`: the email exists but isn't verified yet; the screen goes to #verify. */
  async signIn(email: string, password: string): Promise<Result & { unconfirmed?: boolean }> {
    const r = await api('/api/auth/sign-in/email', { body: { email, password, rememberMe: true } });
    if (r.error) {
      if (r.error.code === 'EMAIL_NOT_VERIFIED') {
        setPending({ name: '', email });
        emit();
        // A fresh code so "We sent a code to …" on the verify screen is true.
        void sendCode(email);
        return { error: friendly(r.error), unconfirmed: true };
      }
      return { error: friendly(r.error) };
    }
    await refresh();
    return {};
  },
  /** Google OAuth: asks the server for Google's URL, checks it, then leaves the page. */
  async google(): Promise<Result> {
    const c = await capabilities();
    if (!c?.google) return { error: 'Google sign-in is not switched on yet' };
    const r = await api<{ url?: string }>('/api/auth/sign-in/social', {
      body: {
        provider: 'google',
        disableRedirect: true,
        callbackURL: `${origin()}/icons?auth=continue`,
        newUserCallbackURL: `${origin()}/welcome?auth=continue`,
        errorCallbackURL: `${origin()}/signin?auth=error`,
      },
    });
    if (r.error) return { error: friendly(r.error) };
    try {
      const u = new URL(r.data?.url ?? '');
      if (u.origin !== 'https://accounts.google.com') throw 0;
      location.assign(u.href);
      return {};
    } catch {
      return { error: 'Google sign-in didn’t start. Try again.' };
    }
  },
  /** Emails a reset link that opens /reset with a one-time token. */
  async forgot(email: string): Promise<Result> {
    const r = await api('/api/auth/request-password-reset', { body: { email, redirectTo: `${origin()}/reset` } });
    return { error: friendly(r.error) };
  },
  /** New password, using the token from the reset link. */
  async updatePassword(password: string): Promise<Result> {
    if (!resetToken) return { error: 'This reset link has expired. Request a new one.' };
    const r = await api('/api/auth/reset-password', { body: { newPassword: password, token: resetToken } });
    if (r.error) return { error: friendly(r.error) };
    resetToken = null;
    return {};
  },
  async signOut(): Promise<Result> {
    setPending(null);
    if (IN_FIGMA) {
      await figmaSignOut(); // refresh follows through onFigmaToken
      return {};
    }
    const r = await api('/api/auth/sign-out', { body: {} });
    user = null;
    profile = null;
    invoices = [];
    emit();
    void refresh();
    return { error: r.error ? friendly(r.error) : undefined };
  },
  answers(p: { role?: Role; uses?: Use[] }) {
    const patch: ProfilePatch = {};
    if (p.role) patch.role = p.role;
    if (p.uses) patch.uses = p.uses;
    return updateProfile(patch);
  },
  finishOnboarding() {
    return updateProfile({ onboarded: true });
  },
  /** Starts a payment for the form on the checkout page (lib/stripe.ts). */
  async startPayment(plan: PaidPlan, seats: Seats): Promise<{ clientSecret: string; publishableKey: string } | { error: string }> {
    const r = await api<{ clientSecret?: string; publishableKey?: string }>('/api/billing/checkout', { body: { plan, seats } });
    if (r.data?.clientSecret && r.data.publishableKey) return { clientSecret: r.data.clientSecret, publishableKey: r.data.publishableKey };
    return { error: (r.error && friendlyBilling(r.error)) || 'The payment form didn’t load. Nothing was charged; try again.' };
  },
  /** Opens Stripe's page for the card, seats and cancelling. */
  async manageBilling(): Promise<Result> {
    return leaveForStripe(await api<{ url?: string }>('/api/billing/portal', { body: {} }));
  },
  /** After paying: asks the server to read the payment from Stripe now, instead of waiting for its event. */
  async syncBilling(): Promise<{ plan: Plan; pending: boolean } | null> {
    const r = await api<{ plan: Plan; pending: boolean }>('/api/billing/sync', { body: {} });
    if (r.data) await refresh();
    return r.data ?? null;
  },
  /** Pro / Lifetime waitlist while checkout is closed (useCheckoutOpen), for the signed-in account. */
  async joinWaitlist(plan: PaidPlan): Promise<Result> {
    const r = await api('/api/waitlist', { body: { plan } });
    return { error: friendly(r.error) };
  },
  connectFigma() {
    return updateProfile({ figma_connected: iso(new Date()) });
  },
  /** On the site: approve the code the Figma plugin shows, so the plugin signs in to this account. */
  async approveFigma(code: string): Promise<Result> {
    const r = await api('/api/plugin/approve', { body: { code } });
    if (r.error) return { error: r.error.status === 410 ? 'This code has expired or was already used. Start again from the plugin.' : friendly(r.error) };
    void refresh();
    return {};
  },
  disconnectFigma() {
    return updateProfile({ figma_connected: null });
  },
};
