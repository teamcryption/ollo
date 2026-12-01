'use client';
// Account state for the sign-in, onboarding, checkout and account screens (Figma "Website Screens",
// sections "Sign in, sign up and verification" … "Account, plan and billing").
//
// Backed by Supabase (project "ollo", lib/supabase.ts; schema in
// supabase/migrations/20261202000000_accounts.sql):
//   auth.users  sign up / sign in / email verification / password reset / Google
//   profiles    name, role, uses, onboarded, figma_connected (client-editable); plan, purchased,
//               batches_until (read-only here, written by the future payment webhook)
//   invoices    read-only
// No password or card detail is ever stored by this module.
//
// Pricing (Figma landing v1, "Pay once. Keep it forever."): no subscription.
//   Free      $0
//   Pro       $49 once (was $79): every style and type, plus the next 12 weekly batches (3 months)
//   Lifetime  $99 once (was $149): everything in Pro, every weekly batch forever, up to 5 people
import { useEffect, useState } from 'react';
import type { AuthError, Session, User } from '@supabase/supabase-js';
import { SUPABASE_KEY, SUPABASE_URL, supabase } from './supabase';

export type Plan = 'free' | 'pro' | 'lifetime';
export type PaidPlan = Exclude<Plan, 'free'>;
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
  invoices: { date: string; label: string; amount: number }[];
};

/** Every action resolves with a friendly error message, or none on success. */
export type Result = { error?: string };

/** USD, paid once. `was` is the price after the launch offer ends. */
export const PRICE: Record<PaidPlan, { now: number; was: number }> = {
  pro: { now: 49, was: 79 },
  lifetime: { now: 99, was: 149 },
};
export const PLAN_NAME: Record<Plan, string> = { free: 'Free', pro: 'Pro', lifetime: 'Lifetime' };
export const offPercent = (p: PaidPlan) => Math.round((1 - PRICE[p].now / PRICE[p].was) * 100);
/** Pro includes this many weekly batches after purchase. */
export const PRO_BATCHES = 12;

/* ------------------------------------------------------------------ state */

type Profile = {
  name: string;
  role: Role | null;
  uses: string[] | null;
  onboarded: boolean;
  figma_connected: string | null;
  plan: Plan;
  purchased: string | null;
  batches_until: string | null;
};
type Invoice = Account['invoices'][number];
/** Signed up, waiting for the email to be confirmed (no session yet). Kept for this tab only. */
type Pending = { name: string; email: string };
/** TODO(payments): stand-in checkout result, kept in this browser per user id until the payment
 *  provider's webhook writes profiles.plan / purchased / batches_until and invoices server-side.
 *  Clients cannot write those columns (RLS + column grants), so it is merged over the DB plan. */
type Overlay = { plan: PaidPlan; purchased: string; batchesUntil?: string; invoices: Invoice[] };

const OLD_KEY = 'ollo-account';
const PENDING_KEY = 'ollo-pending-signup';
const overlayKey = (uid: string) => `ollo-plan-overlay:${uid}`;

const listeners = new Set<(a: Account | null) => void>();
const readyListeners = new Set<(r: boolean) => void>();
const noticeListeners = new Set<(t: string) => void>();
let started = false;
let ready = false;
let user: User | null = null;
let profile: Profile | null = null;
let invoices: Invoice[] = [];
let pending: Pending | null = null;
let current: Account | null = null;
let notice: string | null = null;
/** Bumped on every user change so a slow profile load for an old user is dropped. */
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
const ls = () => (typeof window === 'undefined' ? undefined : window.localStorage);
const ss = () => (typeof window === 'undefined' ? undefined : window.sessionStorage);

const RANK: Record<Plan, number> = { free: 0, pro: 1, lifetime: 2 };
const asRole = (r: unknown): Role | undefined =>
  r === 'designer' || r === 'developer' || r === 'marketing' || r === 'founder' || r === 'student' ? r : undefined;
const asUses = (u: unknown): Use[] =>
  Array.isArray(u) ? u.filter((x): x is Use => x === 'website' || x === 'figma' || x === 'code' || x === 'slides') : [];

function compute(): Account | null {
  if (user) {
    const meta = (user.user_metadata ?? {}) as { name?: string; full_name?: string };
    const email = user.email ?? '';
    const overlay = store.get<Overlay>(ls(), overlayKey(user.id));
    const dbPlan: Plan = profile?.plan ?? 'free';
    const useOverlay = !!overlay && RANK[overlay.plan] > RANK[dbPlan];
    return {
      name: profile?.name || meta.name || meta.full_name || email.split('@')[0] || '',
      email,
      verified: !!(user.email_confirmed_at || user.confirmed_at),
      plan: useOverlay ? overlay!.plan : dbPlan,
      purchased: (useOverlay ? overlay!.purchased : profile?.purchased) ?? undefined,
      batchesUntil: (useOverlay ? overlay!.batchesUntil : profile?.batches_until) ?? undefined,
      role: asRole(profile?.role),
      uses: asUses(profile?.uses),
      onboarded: profile?.onboarded ?? false,
      figma: profile?.figma_connected ? { connected: profile.figma_connected } : undefined,
      invoices: [...(overlay?.invoices ?? []), ...invoices].sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : 0)),
    };
  }
  if (pending) return { name: pending.name, email: pending.email, verified: false, plan: 'free', uses: [], onboarded: false, invoices: [] };
  return null;
}

function emit() {
  current = compute();
  listeners.forEach((f) => f(current));
  readyListeners.forEach((f) => f(ready));
}

function setPending(p: Pending | null) {
  pending = p;
  store.set(ss(), PENDING_KEY, p);
}

function say(t: string) {
  if (noticeListeners.size) noticeListeners.forEach((f) => f(t));
  else notice = t;
}

async function loadProfile(u: User) {
  const seq = ++loadSeq;
  const sb = supabase();
  const [p, inv] = await Promise.all([
    sb.from('profiles').select('name,role,uses,onboarded,figma_connected,plan,purchased,batches_until').eq('id', u.id).maybeSingle(),
    sb.from('invoices').select('date,label,amount').order('date', { ascending: false }),
  ]);
  if (seq !== loadSeq) return;
  if (p.error) console.warn('[account] profile', p.error.message);
  if (inv.error) console.warn('[account] invoices', inv.error.message);
  profile = (p.data as Profile | null) ?? null;
  invoices = ((inv.data as Invoice[] | null) ?? []).map((i) => ({ date: i.date, label: i.label, amount: Number(i.amount) }));
}

async function onSession(event: string, session: Session | null) {
  const next = session?.user ?? null;
  const changed = next?.id !== user?.id;
  user = next;
  if (next) {
    setPending(null);
    // Profile only needs (re)loading when the user changes or their details were updated.
    if (changed || event === 'USER_UPDATED' || event === 'SIGNED_IN' || !profile) await loadProfile(next);
  } else {
    loadSeq++;
    profile = null;
    invoices = [];
  }
  if (event === 'PASSWORD_RECOVERY' && typeof location !== 'undefined' && !location.hash.startsWith('#reset')) {
    location.hash = 'reset';
  }
  if (event === 'INITIAL_SESSION') {
    ready = true;
    // The pre-Supabase stand-in kept a fake account here; it never had a real login.
    if (!next) store.set(ls(), OLD_KEY, null);
    cleanUrl(!!next);
  }
  emit();
}

/** Links from Supabase emails land on the site with ?code=… or #error=…; tidy up and explain. */
function cleanUrl(signedIn: boolean) {
  if (typeof location === 'undefined') return;
  const q = new URLSearchParams(location.search);
  const h = location.hash.slice(1);
  const hp = new URLSearchParams(h.includes('?') ? h.split('?')[1] : h);
  const desc = q.get('error_description') || hp.get('error_description');
  const code = q.get('error_code') || hp.get('error_code');
  const leftoverCode = q.get('code');
  if (!desc && !leftoverCode) return;
  const reset = h.startsWith('reset');
  let to: string;
  if (desc) {
    to = reset ? 'forgot' : 'signin';
    say(
      code === 'otp_expired'
        ? reset
          ? 'That reset link has expired or was already used. Send a new one.'
          : 'That link has expired or was already used. Sign in to get a new one.'
        : desc.replace(/\+/g, ' '),
    );
  } else if (signedIn) {
    to = h || 'library';
  } else if (reset) {
    // PKCE: the link only works in the browser that asked for it.
    to = 'forgot';
    say('Open the reset link in the browser you requested it from, or send a new one here.');
  } else {
    // The email is confirmed by the time Supabase redirects; only the session could not be made here.
    to = 'signin';
    say('Email confirmed. Sign in to continue.');
  }
  history.replaceState(history.state, '', location.pathname + '#' + to);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

function start() {
  if (started || typeof window === 'undefined') return;
  started = true;
  pending = store.get<Pending>(ss(), PENDING_KEY);
  current = compute();
  // Don't call Supabase inside the callback itself (it holds the auth lock); defer a tick.
  supabase().auth.onAuthStateChange((event, session) => {
    setTimeout(() => void onSession(event, session), 0);
  });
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

/** False until the stored session (or a link's session) has been checked. */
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

/** Signed-in user id (null when signed out or not yet confirmed). Used to sync favourites. */
export function useUserId() {
  const a = useAccount();
  return a && user ? user.id : null;
}

/** Messages about auth links (expired, other browser…). Delivered once to the first subscriber. */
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
/** Upgrade price from Pro to Lifetime: the difference. */
export const lifetimeUpgrade = () => PRICE.lifetime.now - PRICE.pro.now;

/** Supabase errors → the short sentences the screens show. */
function friendly(e: AuthError | { message: string; code?: string; status?: number } | null | undefined): string | undefined {
  if (!e) return undefined;
  const code = (e as { code?: string }).code ?? '';
  const msg = e.message ?? '';
  if (code === 'invalid_credentials' || /invalid login credentials/i.test(msg)) return 'Email or password is incorrect';
  if (code === 'email_not_confirmed' || /email not confirmed/i.test(msg)) return 'Confirm your email first';
  if (code === 'user_already_exists' || code === 'email_exists' || /already registered/i.test(msg))
    return 'An account with this email already exists. Sign in instead.';
  if (code === 'weak_password' || /password should/i.test(msg)) return 'Use at least 8 characters, with a number or symbol';
  if (code === 'same_password') return 'Choose a password you haven’t used here before';
  if (code === 'otp_expired' || /expired|invalid.*(otp|token)/i.test(msg)) return 'That code is wrong or has expired';
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || (e as { status?: number }).status === 429)
    return 'Too many tries. Wait a minute and try again.';
  if (code === 'email_address_invalid') return 'Enter a valid email';
  if (code === 'session_not_found' || code === 'session_expired' || /auth session missing/i.test(msg))
    return 'This reset link has expired. Request a new one.';
  if (/fetch|network/i.test(msg)) return 'Can’t reach ollo right now. Check your connection and try again.';
  return msg || 'Something went wrong. Try again.';
}

const origin = () => (typeof location === 'undefined' ? '' : location.origin);
const uid = () => user?.id ?? null;

/** Optimistic profile update: shows at once, rolls back if Supabase refuses. */
async function updateProfile(p: Partial<Pick<Profile, 'name' | 'role' | 'uses' | 'onboarded' | 'figma_connected'>>): Promise<Result> {
  const id = uid();
  if (!id) return { error: 'Sign in first' };
  const before = profile;
  profile = { ...(profile ?? { name: '', role: null, uses: [], onboarded: false, figma_connected: null, plan: 'free', purchased: null, batches_until: null }), ...p };
  emit();
  const { error } = await supabase().from('profiles').update(p).eq('id', id);
  if (error) {
    console.warn('[account] update', error.message);
    profile = before;
    emit();
    return { error: friendly(error) };
  }
  return {};
}

let googleEnabled: boolean | null = null;
async function providerEnabled(name: string) {
  if (googleEnabled !== null) return googleEnabled;
  try {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } });
    const s = (await r.json()) as { external?: Record<string, boolean> };
    googleEnabled = !!s.external?.[name];
  } catch {
    return false;
  }
  return googleEnabled;
}

export const account = {
  /** New account; Supabase emails a confirmation (link, plus a 6-digit code once the template has it). */
  async signUp(name: string, email: string, password: string, opts: { news?: boolean } = {}): Promise<Result> {
    const { data, error } = await supabase().auth.signUp({
      email,
      password,
      options: { data: { name, news: !!opts.news }, emailRedirectTo: `${origin()}/#welcome` },
    });
    if (error) return { error: friendly(error) };
    // With "Confirm email" on, an address that's already registered comes back with no identities.
    if (data.user && !data.session && (data.user.identities?.length ?? 0) === 0)
      return { error: 'An account with this email already exists. Sign in instead.' };
    if (!data.session) {
      setPending({ name, email });
      emit();
    }
    return {};
  },
  /** 6-digit code from the confirmation email. */
  async verify(code: string): Promise<Result> {
    const email = pending?.email ?? user?.email;
    if (!email) return { error: 'Sign up or sign in again to get a new code' };
    const token = code.replace(/\D/g, '');
    const sb = supabase();
    let r = await sb.auth.verifyOtp({ email, token, type: 'email' });
    if (r.error) {
      const again = await sb.auth.verifyOtp({ email, token, type: 'signup' });
      if (!again.error) r = again;
    }
    if (r.error) return { error: friendly(r.error) };
    if (r.data.session) await onSession('SIGNED_IN', r.data.session);
    return {};
  },
  async resend(): Promise<Result> {
    const email = pending?.email ?? user?.email;
    if (!email) return { error: 'Sign up or sign in again to get a new code' };
    const { error } = await supabase().auth.resend({ type: 'signup', email, options: { emailRedirectTo: `${origin()}/#welcome` } });
    return { error: friendly(error) };
  },
  /** `unconfirmed`: the email exists but isn't verified yet; the screen goes to #verify. */
  async signIn(email: string, password: string): Promise<Result & { unconfirmed?: boolean }> {
    const { data, error } = await supabase().auth.signInWithPassword({ email, password });
    if (error) {
      if (error.code === 'email_not_confirmed' || /email not confirmed/i.test(error.message)) {
        setPending({ name: '', email });
        emit();
        // A fresh email so "We sent a code to …" on the verify screen is true. Rate limits are fine to ignore.
        void supabase().auth.resend({ type: 'signup', email, options: { emailRedirectTo: `${origin()}/#welcome` } });
        return { error: friendly(error), unconfirmed: true };
      }
      return { error: friendly(error) };
    }
    if (data.session) await onSession('SIGNED_IN', data.session);
    return {};
  },
  /** Google OAuth (redirects away). Errors when the provider isn't switched on in Supabase yet. */
  async google(): Promise<Result> {
    if (!(await providerEnabled('google'))) return { error: 'Google sign-in switches on when accounts go live' };
    const { error } = await supabase().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: origin() } });
    return { error: error ? 'Google sign-in switches on when accounts go live' : undefined };
  },
  /** Emails a reset link that opens #reset signed in for recovery. */
  async forgot(email: string): Promise<Result> {
    const { error } = await supabase().auth.resetPasswordForEmail(email, { redirectTo: `${origin()}/#reset` });
    return { error: friendly(error) };
  },
  /** New password, from the reset link's recovery session. */
  async updatePassword(password: string): Promise<Result> {
    const sb = supabase();
    const { data } = await sb.auth.getSession();
    if (!data.session) return { error: 'This reset link has expired. Request a new one.' };
    const { error } = await sb.auth.updateUser({ password });
    return { error: friendly(error) };
  },
  async signOut(): Promise<Result> {
    setPending(null);
    const { error } = await supabase().auth.signOut();
    // Local sign-out still happens on network errors; refresh state either way.
    user = null;
    profile = null;
    invoices = [];
    emit();
    return { error: error ? friendly(error) : undefined };
  },
  answers(p: { role?: Role; uses?: Use[] }) {
    const patch: Partial<Profile> = {};
    if (p.role) patch.role = p.role;
    if (p.uses) patch.uses = p.uses;
    return updateProfile(patch);
  },
  finishOnboarding() {
    return updateProfile({ onboarded: true });
  },
  /** Paid plan after a successful checkout (pay once). Pro → Lifetime charges the difference.
   *  TODO(payments): replace with the payment provider's checkout + webhook writing profiles/invoices.
   *  Until then the result is a local overlay for this user in this browser only. */
  async buy(plan: PaidPlan): Promise<Result> {
    const a = current;
    const id = uid();
    if (!a || !id) return { error: 'Sign in first' };
    const upgrade = a.plan === 'pro' && plan === 'lifetime';
    const amount = upgrade ? lifetimeUpgrade() : PRICE[plan].now;
    const today = new Date();
    const old = store.get<Overlay>(ls(), overlayKey(id));
    const next: Overlay = {
      plan,
      purchased: iso(today),
      batchesUntil: plan === 'pro' ? iso(proBatchesEnd(today)) : undefined,
      invoices: [{ date: iso(today), label: upgrade ? 'ollo Lifetime · upgrade from Pro' : `ollo ${PLAN_NAME[plan]} · one-time`, amount }, ...(old?.invoices ?? [])],
    };
    store.set(ls(), overlayKey(id), next);
    emit();
    if (!a.onboarded) void updateProfile({ onboarded: true });
    return {};
  },
  connectFigma() {
    return updateProfile({ figma_connected: iso(new Date()) });
  },
  disconnectFigma() {
    return updateProfile({ figma_connected: null });
  },
};
