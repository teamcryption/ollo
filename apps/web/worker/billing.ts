// ollo payments on Stripe. Pro is a yearly subscription, Lifetime is paid once (prices: lib/plans.ts).
//   POST /api/billing/checkout  { plan }  -> { clientSecret, publishableKey }   for the form on /checkout
//   POST /api/billing/portal                     -> { url }   Stripe's page for card and cancelling
//   POST /api/billing/sync                       -> { plan, pending }   re-reads this account from Stripe
//   GET  /api/billing/receipt?id=<invoice id>    -> redirect to the receipt
//   POST /api/billing/webhook                    Stripe events (signed; no ollo session)
//
// How it works: Stripe is the source of truth. Every path (webhook, return from payment, daily check)
// runs the same syncCustomer(), which reads the customer's payments and subscriptions from Stripe and
// writes the resulting plan to D1. So events may arrive late, twice or out of order without harm.
// The card fields on ollo's checkout page are Stripe's own (lib/stripe.ts), so card details go from the
// browser to Stripe and never reach ollo.
//
// Products and prices are created on first use under fixed ids and lookup keys, so a new Stripe account
// needs no catalogue setup. Everything ollo makes is named ollo_*; other customers' events are ignored.
//
// Secrets (wrangler secret put): STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY (same account and mode) and
// STRIPE_WEBHOOK_SECRET. Payments stay off until all three are set. With a test key on the real site only STRIPE_TESTERS (emails) can pay, because Stripe's
// test card numbers are public. A live key opens checkout to everyone.
import { PLAN_NAME, PRICE, type PaidPlan } from '../lib/plans';
import { assertSameAccount } from './account';
import { hasSessionCookie } from './assets';
import { AuthAccessError, createAuth, readSession, validateRequestOrigin, type AuthEnv, type Session } from './auth';
import { limit } from './plugin';

export type BillingEnv = AuthEnv & {
  STRIPE_SECRET_KEY?: string;
  /** Public by design: it can only send card details to Stripe. */
  STRIPE_PUBLISHABLE_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  /** Test key only: comma-separated account emails that may pay with test cards. */
  STRIPE_TESTERS?: string;
  /** "on" adds Stripe Tax to checkout. Needs tax registrations in the Stripe Dashboard first. */
  STRIPE_TAX?: string;
};
export type Mode = 'test' | 'live';

/** Pinned so answers keep one shape whatever the Stripe account's default is (same version as clyro). */
const STRIPE_VERSION = '2025-06-30.basil';
/** Starting a checkout must use the release of the Stripe.js that shows it (SCRIPT in lib/stripe.ts). */
const CHECKOUT_VERSION = '2026-12-16.endive';
const DAY = 86_400;
const LIVE_STATUSES = ['active', 'trialing', 'past_due'];

const json = (v: unknown, status = 200) => Response.json(v, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });

/* ------------------------------------------------------------------ availability */

export function stripeMode(env: BillingEnv): Mode | null {
  if (!env.STRIPE_WEBHOOK_SECRET?.trim().startsWith('whsec_') || !env.OLLO_AUTH_DB) return null;
  const mode = /^(?:sk|rk)_(test|live)_\w+$/.exec(env.STRIPE_SECRET_KEY?.trim() ?? '')?.[1] as Mode | undefined;
  return mode && env.STRIPE_PUBLISHABLE_KEY?.trim().startsWith(`pk_${mode}_`) ? mode : null;
}
/** Whether this visitor can pay now. False keeps the waitlist. */
export function paymentsOpen(env: BillingEnv, email?: string | null): boolean {
  const mode = stripeMode(env);
  if (mode !== 'test') return mode === 'live';
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:|$)/.test(env.BETTER_AUTH_URL ?? '')) return true;
  const testers = (env.STRIPE_TESTERS ?? '').split(',').map((x) => x.trim().toLowerCase());
  return !!email && testers.includes(email.toLowerCase());
}

/* ------------------------------------------------------------------ Stripe API */

export class StripeError extends Error {
  constructor(
    readonly status: number,
    readonly code: string | undefined,
    message: string,
  ) {
    super(message);
  }
}
// Stripe answers are dynamic JSON; every field read below is checked before use.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Obj = Record<string, any>;
type Params = [string, string | number | boolean][];

async function stripe(env: BillingEnv, method: 'GET' | 'POST' | 'DELETE', path: string, params: Params = [], idempotencyKey?: string, version = STRIPE_VERSION): Promise<Obj> {
  const form = new URLSearchParams(params.map(([k, v]) => [k, String(v)]));
  const res = await fetch(`https://api.stripe.com/v1/${path}${method === 'GET' && params.length ? `?${form}` : ''}`, {
    method,
    signal: AbortSignal.timeout(20_000),
    headers: {
      Authorization: `Bearer ${env.STRIPE_SECRET_KEY?.trim()}`,
      'Stripe-Version': version,
      ...(method === 'POST' ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
      ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
    },
    body: method === 'POST' ? form.toString() : undefined,
  });
  const body = (await res.json().catch(() => ({}))) as Obj;
  if (!res.ok) throw new StripeError(res.status, body?.error?.code, String(body?.error?.message ?? `Stripe request failed (${res.status})`));
  return body;
}
const idOf = (v: unknown): string | null => (typeof v === 'string' ? v : ((v as Obj | null)?.id ?? null));

/* ------------------------------------------------------------------ catalogue */

const productId = (plan: PaidPlan) => (plan === 'pro' ? 'ollo_pro_yearly' : 'ollo_lifetime_once');
const priceCache = new Map<string, string>();

/** The Stripe price for a plan, made on first use. */
async function ensurePrice(env: BillingEnv, plan: PaidPlan): Promise<string> {
  const cents = PRICE[plan] * 100;
  const key = productId(plan);
  const cacheKey = `${stripeMode(env)}:${key}:${cents}`;
  const cached = priceCache.get(cacheKey);
  if (cached) return cached;
  const found = (await stripe(env, 'GET', 'prices', [['lookup_keys[]', key], ['active', true], ['limit', 1]])).data?.[0];
  let id: string | undefined = found?.unit_amount === cents ? found.id : undefined;
  if (!id) {
    const product = productId(plan);
    try {
      await stripe(env, 'POST', 'products', [
        ['id', product],
        ['name', `ollo ${PLAN_NAME[plan]}`],
        ['description', plan === 'pro' ? 'Every icon and illustration, with new illustrations every month while Pro is on' : 'Every icon and illustration, with new illustrations every month, forever'],
        ['statement_descriptor', 'OLLO ICONS'],
        ['metadata[app]', 'ollo'],
      ]);
    } catch (e) {
      if (!(e instanceof StripeError) || e.code !== 'resource_already_exists') throw e;
    }
    id = (
      await stripe(env, 'POST', 'prices', [
        ['product', product],
        ['currency', 'usd'],
        ['unit_amount', cents],
        ...(plan === 'pro' ? ([['recurring[interval]', 'year']] as Params) : []),
        ['lookup_key', key],
        ['transfer_lookup_key', true],
        ['metadata[app]', 'ollo'],
      ])
    ).id as string;
  }
  priceCache.set(cacheKey, id);
  return id;
}

/* ------------------------------------------------------------------ customer */

type CustomerRow = {
  user_id: string;
  mode: Mode;
  customer_id: string;
  plan: PaidPlan | null;
  status: string | null;
  period_end: number | null;
  cancel_at_period_end: number;
  credit: number;
};
const readRow = (env: BillingEnv, userId: string) =>
  env.OLLO_AUTH_DB!.prepare('SELECT * FROM billing_customer WHERE user_id = ? AND mode = ?').bind(userId, stripeMode(env)).first<CustomerRow>();

/** `replace`: a stored customer that this Stripe account no longer has (deleted, or other keys).
 *  `fresh`: made just now, so Stripe holds nothing else about them. */
async function ensureCustomer(env: BillingEnv, user: Session['user'], replace?: string): Promise<{ id: string; fresh: boolean }> {
  const row = await readRow(env, user.id);
  if (row && row.customer_id !== replace) return { id: row.customer_id, fresh: false };
  const made = await stripe(
    env,
    'POST',
    'customers',
    [['email', user.email], ...(user.name ? ([['name', user.name]] as Params) : []), ['metadata[app]', 'ollo'], ['metadata[ollo_user_id]', user.id]],
    `ollo-customer-${user.id}${replace ? `-after-${replace}` : ''}`,
  );
  const saved = await env
    .OLLO_AUTH_DB!.prepare(
      `INSERT INTO billing_customer (user_id, mode, customer_id) VALUES (?, ?, ?)
       ON CONFLICT(user_id, mode) DO UPDATE SET customer_id = excluded.customer_id, synced_at = 0 WHERE customer_id <> excluded.customer_id`,
    )
    .bind(user.id, stripeMode(env), made.id)
    .run();
  return { id: made.id as string, fresh: saved.meta.changes > 0 };
}

/* ------------------------------------------------------------------ sync */

export type InvoiceLine = { ref: string; date: string; label: string; cents: number; refunded: boolean };
export type Snapshot = {
  plan: PaidPlan | null;
  status: string | null;
  /** ISO dates */
  purchased: string | null;
  batchesUntil: string | null;
  subscriptionId: string | null;
  periodEnd: number | null;
  cancelAtPeriodEnd: boolean;
  credit: number;
  /** A bank payment that Stripe has not confirmed yet. */
  pending: boolean;
  invoices: InvoiceLine[];
  /** Checkouts started and not finished. */
  open: string[];
  /** Subscriptions to end in Stripe: replaced by Lifetime, or fully refunded. */
  end: string[];
};
const yearAfter = (unix: number) => new Date(unix * 1000).setUTCFullYear(new Date(unix * 1000).getUTCFullYear() + 1) / 1000;
const isoDate = (unix: number) => new Date(unix * 1000).toISOString().slice(0, 10);

/** What the customer owns, from what Stripe holds. `charges`: payment id -> its charge (refunded = money fully back). */
export function snapshotOf(stripeData: { sessions: Obj[]; subscriptions: Obj[]; invoices: Obj[]; refunded: Set<string> }): Snapshot {
  const { sessions, subscriptions, invoices, refunded } = stripeData;
  const snap: Snapshot = { plan: null, status: null, purchased: null, batchesUntil: null, subscriptionId: null, periodEnd: null, cancelAtPeriodEnd: false, credit: 0, pending: false, invoices: [], open: [], end: [] };

  /** When each Lifetime that was paid back had been bought. */
  const lifetimesBack: number[] = [];
  // Lifetime: one-time payments. The first one counts.
  for (const s of sessions) {
    if (s.metadata?.app === 'ollo' && s.status === 'open') snap.open.push(s.id);
    if (s.metadata?.app !== 'ollo' || s.mode !== 'payment' || s.status !== 'complete') continue;
    const payment = idOf(s.payment_intent);
    if (s.payment_status === 'unpaid') {
      if (s.payment_intent?.status === 'processing') snap.pending = true;
      continue;
    }
    const back = !!payment && refunded.has(payment);
    const created = Number(s.created) || 0;
    if (s.amount_total > 0 && payment) snap.invoices.push({ ref: payment, date: isoDate(created), label: 'Lifetime', cents: s.amount_total, refunded: back });
    if (back) lifetimesBack.push(created);
    if (back || (snap.purchased && snap.purchased <= isoDate(created))) continue;
    Object.assign(snap, { plan: 'lifetime', status: 'paid', purchased: isoDate(created) });
  }

  /** Pro years that an upgrade cut short, to go back to if that Lifetime was paid back. */
  let kept: { start: number; until: number; credit: number } | null = null;
  // Pro: the yearly subscription and what was paid for it.
  for (const sub of subscriptions) {
    if (sub.metadata?.app !== 'ollo') continue;
    const item = sub.items?.data?.[0];
    const start = Number(item?.current_period_start ?? sub.current_period_start) || Number(sub.start_date) || 0;
    const end = Number(item?.current_period_end ?? sub.current_period_end) || null;
    let credit = 0;
    let newestBack: boolean | null = null; // invoices come newest first
    let newest: { made: number; cents: number } | null = null;
    for (const inv of invoices) {
      if (idOf(inv.parent?.subscription_details?.subscription) !== sub.id || inv.status !== 'paid' || !(inv.amount_paid > 0)) continue;
      const payments: (string | null)[] = (inv.payments?.data ?? []).map((p: Obj) => idOf(p.payment?.payment_intent));
      const back = payments.some((p) => !!p && refunded.has(p));
      const made = Number(inv.created) || 0;
      snap.invoices.push({ ref: inv.id, date: isoDate(made), label: 'Pro, yearly', cents: inv.amount_paid, refunded: back });
      newestBack ??= back;
      newest ??= { made, cents: inv.amount_paid };
      if (!back && made >= start - DAY) credit += inv.amount_paid;
    }
    if (!LIVE_STATUSES.includes(sub.status)) {
      // Buying Lifetime ended this subscription. With that money returned, the Pro year still paid for counts again.
      const from = Number(sub.start_date) || start;
      const until = newest && !newestBack ? yearAfter(newest.made) : 0;
      const upgraded = sub.status === 'canceled' && lifetimesBack.some((t) => from <= t && Number(sub.ended_at) >= t);
      if (newest && upgraded && until > Date.now() / 1000 && until > (kept?.until ?? 0)) kept = { start: from, until, credit: newest.cents };
      continue;
    }
    if (newestBack || snap.plan) {
      snap.end.push(sub.id); // money returned, or Lifetime (or another live Pro) already covers it
      continue;
    }
    Object.assign(snap, {
      plan: 'pro',
      status: sub.status,
      purchased: isoDate(Number(sub.start_date) || start),
      // new illustrations keep coming until the paid year ends; a renewal moves the date on
      batchesUntil: isoDate(end ?? start + 365 * DAY),
      subscriptionId: sub.id,
      periodEnd: end,
      cancelAtPeriodEnd: !!sub.cancel_at_period_end || !!sub.cancel_at,
      credit,
    });
  }
  // The subscription itself is over in Stripe, so this Pro runs out at the end of its year instead of renewing.
  if (!snap.plan && kept)
    Object.assign(snap, { plan: 'pro', status: 'paid', purchased: isoDate(kept.start), batchesUntil: isoDate(kept.until), periodEnd: kept.until, cancelAtPeriodEnd: true, credit: kept.credit });
  return snap;
}

/** Reads one customer from Stripe and writes their plan and invoices. Safe to run any number of times. */
export async function syncCustomer(env: BillingEnv, userId: string, customer: string): Promise<Snapshot> {
  const db = env.OLLO_AUTH_DB!;
  const mode = stripeMode(env)!;
  const started = Date.now();
  const [sessions, subscriptions, invoices, charges] = await Promise.all([
    stripe(env, 'GET', 'checkout/sessions', [['customer', customer], ['limit', 100], ['expand[]', 'data.payment_intent']]),
    stripe(env, 'GET', 'subscriptions', [['customer', customer], ['status', 'all'], ['limit', 100]]),
    stripe(env, 'GET', 'invoices', [['customer', customer], ['limit', 100], ['expand[]', 'data.payments']]),
    stripe(env, 'GET', 'charges', [['customer', customer], ['limit', 100]]),
  ]);
  const refunded = new Set<string>();
  for (const c of (charges.data ?? []) as Obj[]) {
    const payment = idOf(c.payment_intent);
    if (!payment) continue;
    let back = !!c.refunded;
    // a card dispute the customer won takes the money back too
    if (!back && c.disputed) back = ((await stripe(env, 'GET', 'disputes', [['charge', c.id], ['limit', 10]])).data ?? []).some((d: Obj) => d.status === 'lost');
    if (back) refunded.add(payment);
  }
  const snap = snapshotOf({ sessions: sessions.data ?? [], subscriptions: subscriptions.data ?? [], invoices: invoices.data ?? [], refunded });

  // Only the newest sync writes: an older, slower one must not put back an outdated plan.
  const turn = await db.prepare('UPDATE billing_customer SET synced_at = ? WHERE user_id = ? AND mode = ? AND customer_id = ? AND synced_at <= ?').bind(started, userId, mode, customer, started).run();
  if (turn.meta.changes) {
    const source = mode === 'live' ? 'stripe' : 'stripe_test';
    await db.batch([
      db
        .prepare('UPDATE billing_customer SET plan = ?, status = ?, subscription_id = ?, period_end = ?, cancel_at_period_end = ?, credit = ? WHERE user_id = ? AND mode = ?')
        .bind(snap.plan, snap.status, snap.subscriptionId, snap.periodEnd, snap.cancelAtPeriodEnd ? 1 : 0, snap.credit, userId, mode),
      db.prepare('INSERT OR IGNORE INTO profile (user_id, updated_at) VALUES (?, ?)').bind(userId, started),
      snap.plan
        ? db
            // a Lifetime given by hand (plan_source null) is never replaced by Pro
            .prepare(`UPDATE profile SET plan = ?, purchased = ?, batches_until = ?, plan_source = ?, updated_at = ? WHERE user_id = ? AND NOT (plan = 'lifetime' AND plan_source IS NULL AND ? = 'pro')`)
            .bind(snap.plan, snap.purchased, snap.batchesUntil, source, started, userId, snap.plan)
        : db
            .prepare(`UPDATE profile SET plan = 'free', purchased = NULL, batches_until = NULL, plan_source = NULL, updated_at = ? WHERE user_id = ? AND plan_source = ?`)
            .bind(started, userId, source),
      ...snap.invoices.map((i) =>
        db
          .prepare('INSERT INTO invoice (user_id, date, label, amount, ref, refunded) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(ref) DO UPDATE SET refunded = excluded.refunded')
          .bind(userId, i.date, i.label, i.cents / 100, i.ref, i.refunded ? 1 : 0),
      ),
    ]);
  }
  for (const id of snap.end) {
    try {
      await stripe(env, 'DELETE', `subscriptions/${id}`);
    } catch (e) {
      // already ended by a parallel sync
      if (!(e instanceof StripeError) || e.status >= 500 || e.status === 429) throw e;
    }
  }
  return snap;
}

/* ------------------------------------------------------------------ actions */

/** Reads the customer and closes their unfinished checkouts, so nothing can be paid twice. */
async function settle(env: BillingEnv, userId: string, customer: string): Promise<Snapshot> {
  const own = await syncCustomer(env, userId, customer);
  const closed = await Promise.all(
    own.open.map((id) =>
      stripe(env, 'POST', `checkout/sessions/${id}/expire`).then(
        () => true,
        (e) => {
          if (e instanceof StripeError && e.status === 400) return false; // paid or expired since we looked
          throw e;
        },
      ),
    ),
  );
  return closed.every(Boolean) ? own : syncCustomer(env, userId, customer);
}

async function startCheckout(env: BillingEnv, origin: string, user: Session['user'], plan: PaidPlan, { id: customer, fresh }: { id: string; fresh: boolean }): Promise<{ clientSecret: string; publishableKey: string }> {
  // Ask Stripe first: a payment finished a moment ago in another tab must not be taken twice.
  // A customer made just now has nothing to look up, which makes their first checkout quicker.
  const [price, own] = await Promise.all([ensurePrice(env, plan), fresh ? null : settle(env, user.id, customer)]);
  if (own?.pending) throw new AuthAccessError(409, 'PAYMENT_PENDING', 'Your bank is still confirming an earlier payment. We’ll switch your plan on as soon as it clears.');
  const profile = await env.OLLO_AUTH_DB!.prepare('SELECT plan FROM profile WHERE user_id = ?').bind(user.id).first<{ plan: string }>();
  if (profile?.plan === 'lifetime') throw new AuthAccessError(409, 'ALREADY_OWNED', 'You already have Lifetime. Nothing was charged.');
  if (profile?.plan === 'pro' && plan === 'pro') throw new AuthAccessError(409, 'ALREADY_OWNED', 'You already have Pro. Nothing was charged.');

  const cents = PRICE[plan] * 100;
  const credit = plan === 'lifetime' && own?.plan === 'pro' ? Math.min(own.credit, cents - 100) : 0;
  const meta = (prefix: string): Params => [
    [`${prefix}[app]`, 'ollo'],
    [`${prefix}[plan]`, plan],
  ];
  const session = await stripe(env, 'POST', 'checkout/sessions', [
    ['ui_mode', 'elements'],
    ['integration_identifier', 'ollo_checkout_qhvmztrw'],
    ['mode', plan === 'pro' ? 'subscription' : 'payment'],
    ['customer', customer],
    ['client_reference_id', user.id],
    ...(credit > 0
      ? ([
          ['line_items[0][price_data][currency]', 'usd'],
          ['line_items[0][price_data][product]', productId(plan)],
          ['line_items[0][price_data][unit_amount]', cents - credit],
        ] as Params)
      : ([
          ['line_items[0][price]', price],
          ['allow_promotion_codes', true],
        ] as Params)),
    ['line_items[0][quantity]', 1],
    ...meta('metadata'),
    ...(plan === 'pro'
      ? meta('subscription_data[metadata]')
      : ([
          ...meta('payment_intent_data[metadata]'),
          ['payment_intent_data[receipt_email]', user.email],
          ['payment_intent_data[description]', 'ollo Lifetime'],
          ['payment_intent_data[statement_descriptor_suffix]', 'OLLO'],
        ] as Params)),
    ...(env.STRIPE_TAX === 'on'
      ? ([
          ['automatic_tax[enabled]', true],
          ['customer_update[address]', 'auto'],
        ] as Params)
      : []),
    // an hour is plenty, and an upgrade price must not be usable months later
    ['expires_at', Math.floor(Date.now() / 1000) + 3600],
    // used only by payment methods that open their own page (a bank, PayPal…)
    ['return_url', `${origin}/done?session_id={CHECKOUT_SESSION_ID}`],
  ], undefined, CHECKOUT_VERSION);
  return { clientSecret: String(session.client_secret), publishableKey: env.STRIPE_PUBLISHABLE_KEY!.trim() };
}

const PORTAL_VERSION = '2';
/** ollo's own portal settings (not the Stripe account's default): card, receipts, cancel at year end. */
async function portalConfiguration(env: BillingEnv, origin: string): Promise<string> {
  const found = ((await stripe(env, 'GET', 'billing_portal/configurations', [['active', true], ['limit', 100]])).data ?? []) as Obj[];
  const mine = found.find((c) => c.metadata?.app === 'ollo' && c.metadata?.version === PORTAL_VERSION);
  if (mine) return mine.id;
  const made = await stripe(env, 'POST', 'billing_portal/configurations', [
    ['business_profile[headline]', 'Your ollo plan and receipts'],
    ['business_profile[terms_of_service_url]', `${origin}/terms`],
    ['business_profile[privacy_policy_url]', `${origin}/privacy`],
    ['features[customer_update][enabled]', true],
    ['features[customer_update][allowed_updates][0]', 'address'],
    ['features[customer_update][allowed_updates][1]', 'tax_id'],
    ['features[invoice_history][enabled]', true],
    ['features[payment_method_update][enabled]', true],
    ['features[subscription_cancel][enabled]', true],
    ['features[subscription_cancel][mode]', 'at_period_end'],
    ['metadata[app]', 'ollo'],
    ['metadata[version]', PORTAL_VERSION],
  ]);
  return made.id;
}

/** The receipt page of one invoice line (Stripe's links expire, so it is looked up each time). */
async function receiptUrl(env: BillingEnv, ref: string): Promise<string | null> {
  const url = ref.startsWith('in_')
    ? (await stripe(env, 'GET', `invoices/${ref}`)).hosted_invoice_url
    : (await stripe(env, 'GET', `payment_intents/${ref}`, [['expand[]', 'latest_charge']])).latest_charge?.receipt_url;
  return typeof url === 'string' && /^https:\/\/[\w.-]+\.stripe\.com\//.test(url) ? url : null;
}

export async function handleBilling(req: Request, env: BillingEnv): Promise<Response> {
  const url = new URL(req.url);
  const action = url.pathname.slice('/api/billing/'.length).replace(/\/+$/, '');
  if (action === 'webhook') return handleWebhook(req, env);
  const method = action === 'receipt' ? 'GET' : ['checkout', 'portal', 'sync'].includes(action) ? 'POST' : null;
  if (!method) throw new AuthAccessError(404, 'NOT_FOUND', 'Not found');
  if (req.method !== method) throw new AuthAccessError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
  const origin = validateRequestOrigin(req, env);
  const session = hasSessionCookie(req) ? await readSession(req, createAuth(env)) : null;
  if (!session) throw new AuthAccessError(401, 'AUTH_SIGN_IN_REQUIRED', 'Sign in to continue.');
  const user = session.user;
  assertSameAccount(req, user.id);
  if (!stripeMode(env)) throw new AuthAccessError(503, 'PAYMENTS_CLOSED', 'Payments aren’t open yet. Nothing was charged.');
  await limit(env, `billing-${action}:${user.id}`, action === 'receipt' || action === 'portal' ? 20 : 60);

  try {
    if (action === 'receipt') {
      const row = await env.OLLO_AUTH_DB!.prepare('SELECT ref FROM invoice WHERE id = ? AND user_id = ?').bind(Number(url.searchParams.get('id')) || 0, user.id).first<{ ref: string | null }>();
      const to = row?.ref ? await receiptUrl(env, row.ref) : null;
      return new Response(null, { status: 302, headers: { Location: to ?? `${origin}/account`, 'Cache-Control': 'no-store' } });
    }
    if (action === 'checkout') {
      if (!paymentsOpen(env, user.email)) throw new AuthAccessError(503, 'PAYMENTS_CLOSED', 'Payments aren’t open yet. Nothing was charged.');
      const b = (await req.json().catch(() => null)) as { plan?: unknown } | null;
      const plan = b?.plan === 'pro' || b?.plan === 'lifetime' ? b.plan : null;
      if (!plan) throw new AuthAccessError(400, 'BAD_REQUEST', 'Choose Pro or Lifetime.');
      const has = await env.OLLO_AUTH_DB!.prepare('SELECT plan FROM profile WHERE user_id = ?').bind(user.id).first<{ plan: string }>();
      if (has?.plan === 'lifetime') throw new AuthAccessError(409, 'ALREADY_OWNED', 'You already have Lifetime. Nothing was charged.');
      const customer = await ensureCustomer(env, user);
      try {
        return json(await startCheckout(env, origin, user, plan, customer));
      } catch (e) {
        // The stored customer is gone from this Stripe account: make a new one, once.
        if (!(e instanceof StripeError) || e.code !== 'resource_missing' || !/customer/i.test(e.message)) throw e;
        return json(await startCheckout(env, origin, user, plan, await ensureCustomer(env, user, customer.id)));
      }
    }
    const row = await readRow(env, user.id);
    if (action === 'sync') {
      if (!row) return json({ plan: 'free', pending: false });
      const snap = await syncCustomer(env, user.id, row.customer_id);
      return json({ plan: snap.plan ?? 'free', pending: snap.pending });
    }
    if (!row) throw new AuthAccessError(404, 'NO_PURCHASE', 'There is nothing to manage yet: this account has no payments.');
    const portal = await stripe(env, 'POST', 'billing_portal/sessions', [
      ['customer', row.customer_id],
      ['configuration', await portalConfiguration(env, origin)],
      ['return_url', `${origin}/account?billing=updated`],
    ]);
    return json({ url: portal.url });
  } catch (e) {
    if (e instanceof AuthAccessError) throw e;
    console.error('[ollo billing]', action, e instanceof StripeError ? `${e.status} ${e.code ?? ''} ${e.message}` : e);
    if (action === 'receipt') return new Response(null, { status: 302, headers: { Location: `${origin}/account`, 'Cache-Control': 'no-store' } });
    throw new AuthAccessError(502, 'STRIPE_UNAVAILABLE', 'The payment service didn’t answer. Nothing was charged; try again in a moment.');
  }
}

/** Billing details for /api/me (account and checkout pages). */
export async function billingFor(env: BillingEnv, user: { id: string; email: string } | null) {
  const open = paymentsOpen(env, user?.email);
  const base = { open, test: open && stripeMode(env) === 'test' };
  const row = user && stripeMode(env) ? await readRow(env, user.id) : null;
  if (!row) return base;
  return {
    ...base,
    manage: true,
    plan: row.plan,
    renews: row.period_end ? isoDate(row.period_end) : null,
    ending: !!row.cancel_at_period_end,
    pastDue: row.status === 'past_due',
    credit: row.credit / 100,
  };
}

/* ------------------------------------------------------------------ webhook */

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
function sameText(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
/** Stripe-Signature: `t=<unix>,v1=<hex hmac of "t.payload">`, at most five minutes old. */
export async function verifySignature(payload: string, header: string | null, secret: string, now = Date.now()): Promise<boolean> {
  const parts = (header ?? '').split(',').map((p) => p.split('=') as [string, string]);
  const t = Number(parts.find(([k]) => k === 't')?.[1]);
  const signatures = parts.filter(([k]) => k === 'v1').map(([, v]) => v ?? '');
  if (!Number.isFinite(t) || !signatures.length || Math.abs(now / 1000 - t) > 300) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const expected = hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${t}.${payload}`)));
  return signatures.some((s) => sameText(s, expected));
}

/** Events to send to the webhook endpoint in Stripe. */
export const WEBHOOK_EVENTS = [
  'checkout.session.completed',
  'checkout.session.async_payment_succeeded',
  'checkout.session.async_payment_failed',
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'invoice.paid',
  'invoice.payment_failed',
  'charge.refunded',
  'charge.dispute.closed',
];

async function handleWebhook(req: Request, env: BillingEnv): Promise<Response> {
  if (req.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  const mode = stripeMode(env);
  if (!mode) return json({ error: 'Payments are off' }, 503);
  const payload = await req.text();
  if (!(await verifySignature(payload, req.headers.get('Stripe-Signature'), env.STRIPE_WEBHOOK_SECRET!.trim()))) return json({ error: 'Bad signature' }, 400);
  const ignored = json({ received: true });
  try {
    const event = JSON.parse(payload) as Obj;
    if (!WEBHOOK_EVENTS.includes(event.type) || event.livemode !== (mode === 'live')) return ignored;
    const object: Obj = event.data?.object ?? {};
    let customer = idOf(object.customer);
    if (event.type === 'charge.dispute.closed') customer = idOf((await stripe(env, 'GET', `charges/${idOf(object.charge)}`)).customer);
    // Customers ollo did not create (another product on the same Stripe account) have no row here.
    const row = customer ? await env.OLLO_AUTH_DB!.prepare('SELECT user_id FROM billing_customer WHERE customer_id = ? AND mode = ?').bind(customer, mode).first<{ user_id: string }>() : null;
    if (row) await syncCustomer(env, row.user_id, customer!);
    return ignored;
  } catch (e) {
    console.error('[ollo billing] webhook', e instanceof Error ? e.message : e);
    return json({ error: 'Try again' }, 500); // Stripe retries for up to three days
  }
}

/* ------------------------------------------------------------------ daily check */

/** Once a day: re-reads Pro plans whose paid year has passed, in case Stripe's events never arrived. */
export async function dailyBilling(env: BillingEnv): Promise<void> {
  const mode = stripeMode(env);
  if (!mode) return;
  const db = env.OLLO_AUTH_DB!;
  // Plans bought with test cards end when the site moves to the live key.
  if (mode === 'live') await db.prepare(`UPDATE profile SET plan = 'free', purchased = NULL, batches_until = NULL, plan_source = NULL WHERE plan_source = 'stripe_test'`).run();
  const due = await db
    .prepare(`SELECT user_id, customer_id FROM billing_customer WHERE mode = ? AND plan = 'pro' AND period_end < ? ORDER BY synced_at LIMIT 8`)
    .bind(mode, Math.floor(Date.now() / 1000) - DAY)
    .all<{ user_id: string; customer_id: string }>();
  for (const r of due.results) {
    try {
      await syncCustomer(env, r.user_id, r.customer_id);
    } catch (e) {
      console.error('[ollo billing] daily', e instanceof Error ? e.message : e);
    }
  }
}
