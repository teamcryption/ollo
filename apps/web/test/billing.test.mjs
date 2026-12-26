// Payments end to end: the real Worker bundle, real sign-up and the real D1 migrations, run locally in
// Miniflare against a small stand-in for Stripe (no network, no keys).
//   pnpm --filter @library/web test
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHmac } from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { Miniflare, Response: MfResponse, convertV4MiniflareOptions } = createRequire(require.resolve('wrangler/package.json'))('miniflare');
const ORIGIN = 'https://ollo.test';
const WHSEC = 'whsec_test_secret';
const now = () => Math.floor(Date.now() / 1000);
const DAY = 86_400;

/* ------------------------------------------------------------------ stand-in Stripe */

class FakeStripe {
  customers = [];
  products = new Map();
  prices = [];
  sessions = [];
  subscriptions = [];
  invoices = [];
  charges = [];
  disputes = [];
  configurations = [];
  calls = [];
  n = 0;
  down = false;
  id = (p) => `${p}_${++this.n}`;

  async handle(request) {
    const url = new URL(request.url);
    if (url.host !== 'api.stripe.com') return new MfResponse('blocked', { status: 599 });
    const route = url.pathname.replace('/v1/', '');
    const q = request.method === 'GET' ? url.searchParams : new URLSearchParams(await request.text());
    this.calls.push({ method: request.method, route, q: Object.fromEntries(q), version: request.headers.get('Stripe-Version') });
    const reply = (v, status = 200) => MfResponse.json(v, { status });
    const list = (data) => reply({ object: 'list', data });
    const mine = (xs) => xs.filter((x) => x.customer === q.get('customer')).reverse(); // newest first, like Stripe
    if (this.down) return reply({ error: { message: 'down' } }, 500);
    const [m, r] = [request.method, route];
    if (q.get('customer') && !this.customers.some((c) => c.id === q.get('customer')))
      return reply({ error: { code: 'resource_missing', message: `No such customer: '${q.get('customer')}'` } }, 400);

    if (m === 'POST' && r === 'customers') {
      const c = { id: this.id('cus'), email: q.get('email') };
      this.customers.push(c);
      return reply(c);
    }
    if (r === 'products' && m === 'POST') {
      if (this.products.has(q.get('id'))) return reply({ error: { code: 'resource_already_exists', message: 'exists' } }, 400);
      this.products.set(q.get('id'), q.get('name'));
      return reply({ id: q.get('id') });
    }
    if (r === 'prices' && m === 'GET') return list(this.prices.filter((p) => p.lookup_key === q.get('lookup_keys[]')));
    if (r === 'prices') {
      for (const p of this.prices) if (p.lookup_key === q.get('lookup_key')) p.lookup_key = null;
      const p = { id: this.id('price'), product: q.get('product'), unit_amount: +q.get('unit_amount'), lookup_key: q.get('lookup_key'), interval: q.get('recurring[interval]'), metadata: { app: 'ollo' } };
      this.prices.push(p);
      return reply(p);
    }
    if (r === 'checkout/sessions' && m === 'GET') return list(mine(this.sessions).filter((s) => !q.get('status') || s.status === q.get('status')));
    if (r === 'checkout/sessions') {
      const price = this.prices.find((p) => p.id === q.get('line_items[0][price]'));
      const id = this.id('cs');
      const s = {
        id, client_secret: `${id}_secret`, customer: q.get('customer'), mode: q.get('mode'), status: 'open', payment_status: 'unpaid', created: now(), payment_intent: null,
        amount_total: price?.unit_amount ?? +q.get('line_items[0][price_data][unit_amount]'), price,
        metadata: { app: q.get('metadata[app]'), plan: q.get('metadata[plan]') },
        params: Object.fromEntries(q),
      };
      this.sessions.push(s);
      return reply(s);
    }
    const expire = /^checkout\/sessions\/(\w+)\/expire$/.exec(r);
    if (expire) {
      const s = this.sessions.find((x) => x.id === expire[1]);
      if (s.status !== 'open') return reply({ error: { message: 'not open' } }, 400);
      s.status = 'expired';
      return reply(s);
    }
    if (r === 'subscriptions') return list(mine(this.subscriptions));
    if (m === 'DELETE' && r.startsWith('subscriptions/')) {
      const s = this.subscriptions.find((x) => x.id === r.split('/')[1]);
      if (s.status === 'canceled') return reply({ error: { code: 'resource_missing', message: 'No such subscription' } }, 404);
      s.status = 'canceled';
      s.ended_at = now();
      return reply(s);
    }
    if (r === 'invoices') return list(mine(this.invoices));
    if (r === 'charges') return list(mine(this.charges));
    if (r.startsWith('charges/')) return reply(this.charges.find((c) => c.id === r.split('/')[1]));
    if (r === 'disputes') return list(this.disputes.filter((d) => d.charge === q.get('charge')));
    if (r.startsWith('invoices/')) return reply({ hosted_invoice_url: `https://invoice.stripe.com/i/${r.split('/')[1]}` });
    if (r.startsWith('payment_intents/')) return reply({ latest_charge: { receipt_url: `https://pay.stripe.com/receipts/${r.split('/')[1]}` } });
    if (r === 'billing_portal/configurations' && m === 'GET') return list(this.configurations);
    if (r === 'billing_portal/configurations') {
      const c = { id: this.id('bpc'), metadata: { app: q.get('metadata[app]'), version: q.get('metadata[version]') }, params: Object.fromEntries(q) };
      this.configurations.push(c);
      return reply(c);
    }
    if (r === 'billing_portal/sessions') return reply({ url: `https://billing.stripe.com/p/session/${q.get('customer')}` });
    return reply({ error: { message: `unexpected ${m} ${r}` } }, 400);
  }

  charge(customer, amount) {
    const pi = this.id('pi');
    this.charges.push({ id: this.id('ch'), customer, payment_intent: pi, amount, refunded: false, disputed: false });
    return pi;
  }
  invoice(sub, amount, created = now()) {
    const inv = { id: this.id('in'), customer: sub.customer, status: 'paid', amount_paid: amount, created, parent: { subscription_details: { subscription: sub.id } }, payments: { data: [{ payment: { payment_intent: this.charge(sub.customer, amount) } }] } };
    this.invoices.push(inv);
    return inv;
  }
  /** The buyer finishes Stripe's page. */
  pay(session) {
    session.status = 'complete';
    session.payment_status = 'paid';
    if (session.mode === 'payment') session.payment_intent = { id: this.charge(session.customer, session.amount_total), status: 'succeeded' };
    else {
      const start = now();
      const sub = {
        id: this.id('sub'), customer: session.customer, status: 'active', start_date: start, cancel_at_period_end: false, cancel_at: null,
        metadata: { app: session.params['subscription_data[metadata][app]'] },
        items: { data: [{ price: session.price, current_period_start: start, current_period_end: start + 365 * DAY }] },
      };
      this.subscriptions.push(sub);
      this.invoice(sub, session.amount_total);
    }
  }
}

/* ------------------------------------------------------------------ harness */

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ollo-billing-'));
const running = [];
let stripe;

before(() => {
  // the same bundle `wrangler deploy` uploads
  const bin = require.resolve('wrangler/package.json').replace(/package\.json$/, 'bin/wrangler.js');
  const assets = path.join(tmp, 'assets'); // stands in for ./out, so the site need not be built
  fs.mkdirSync(assets);
  const r = spawnSync(process.execPath, [bin, 'deploy', '--dry-run', '--assets', assets, '--outdir', tmp], { cwd: web, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr || r.stdout);
});
after(async () => {
  await Promise.all(running.map((m) => m.dispose()));
  fs.rmSync(tmp, { recursive: true, force: true });
});
beforeEach(() => {
  stripe = new FakeStripe();
});

const migrations = fs
  .readdirSync(path.join(web, 'migrations/auth'))
  .sort()
  .map((f) => fs.readFileSync(path.join(web, 'migrations/auth', f), 'utf8').replace(/^\s*--.*$/gm, ''));

async function site(bindings = {}) {
  const fake = stripe;
  const mf = new Miniflare(convertV4MiniflareOptions({
    modules: fs.readdirSync(tmp).filter((f) => /\.(js|wasm)$/.test(f)).sort().reverse()
      .sort((a, b) => (b === 'index.js') - (a === 'index.js'))
      .map((f) => ({ type: f.endsWith('.wasm') ? 'CompiledWasm' : 'ESModule', path: path.join(tmp, f) })),
    modulesRoot: tmp,
    compatibilityDate: '2026-11-01',
    compatibilityFlags: ['nodejs_compat'],
    d1Databases: ['OLLO_AUTH_DB', 'OLLO_DB'],
    r2Buckets: ['OLLO_R2'],
    bindings: { BETTER_AUTH_URL: ORIGIN, BETTER_AUTH_SECRET: 'x'.repeat(40), STRIPE_SECRET_KEY: 'sk_live_abc', STRIPE_PUBLISHABLE_KEY: 'pk_live_abc', STRIPE_WEBHOOK_SECRET: WHSEC, ...bindings },
    outboundService: (req) => fake.handle(req),
  }));
  running.push(mf);
  const db = await mf.getD1Database('OLLO_AUTH_DB');
  for (const sql of migrations) for (const s of sql.split(';')) if (s.trim()) await db.prepare(s).run();

  async function signUp(email) {
    let cookie = '';
    let id = '';
    const call = async (p, { method = 'GET', body, headers = {} } = {}) => {
      const res = await mf.dispatchFetch(ORIGIN + p, {
        method,
        redirect: 'manual',
        headers: { Cookie: cookie, Origin: ORIGIN, 'CF-Connecting-IP': '203.0.113.7', ...(id ? { 'X-Ollo-Account': id } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
        body: body && JSON.stringify(body),
      });
      const text = await res.text();
      let data = null;
      try { data = JSON.parse(text); } catch {}
      return { status: res.status, data, headers: res.headers, cookies: res.headers.getSetCookie() };
    };
    const r = await call('/api/auth/sign-up/email', { method: 'POST', body: { name: 'Test Person', email, password: 'a-long-password-1' } });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    cookie = r.cookies.map((c) => c.split(';')[0]).join('; ');
    const me = async () => (await call('/api/me')).data;
    id = (await me()).user.id;
    return { id, call, me, post: (p, body = {}) => call(p, { method: 'POST', body }) };
  }
  async function event(type, object, { livemode = true, secret = WHSEC, at = now() } = {}) {
    const payload = JSON.stringify({ type, livemode, data: { object } });
    const v1 = createHmac('sha256', secret).update(`${at}.${payload}`).digest('hex');
    const res = await mf.dispatchFetch(`${ORIGIN}/api/billing/webhook`, { method: 'POST', body: payload, headers: { 'Stripe-Signature': `t=${at},v1=${v1}` } });
    await res.text();
    return res.status;
  }
  return { mf, db, signUp, event };
}
const buy = async (s, user, plan) => {
  const r = await user.post('/api/billing/checkout', { plan });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  const session = stripe.sessions.at(-1);
  assert.deepEqual(r.data, { clientSecret: session.client_secret, publishableKey: 'pk_live_abc' });
  stripe.pay(session);
  assert.equal(await s.event('checkout.session.completed', { customer: session.customer }), 200);
  return session;
};

/* ------------------------------------------------------------------ tests */

test('Lifetime: pay, webhook switches the plan on, receipt works, cannot be bought twice', async () => {
  const s = await site();
  const u = await s.signUp('life@example.com');
  assert.equal((await u.me()).billing.open, true);
  const session = await buy(s, u, 'lifetime');
  assert.equal(session.mode, 'payment');
  assert.equal(session.amount_total, 9900);
  assert.equal(session.params['payment_intent_data[receipt_email]'], 'life@example.com');
  // the card form is on ollo's own page: no success/cancel address, only a return for bank pages
  assert.equal(session.params.ui_mode, 'elements');
  assert.equal(session.params.return_url, `${ORIGIN}/done?session_id={CHECKOUT_SESSION_ID}`);
  for (const k of ['success_url', 'cancel_url', 'custom_text[submit][message]']) assert.equal(session.params[k], undefined);
  const release = (v) => v.split('.')[1];
  const script = /js\.stripe\.com\/(\w+)\//.exec(fs.readFileSync(path.join(web, 'lib/stripe.ts'), 'utf8'))[1];
  assert.equal(release(stripe.calls.find((c) => c.method === 'POST' && c.route === 'checkout/sessions').version), script, 'server and browser use the same Stripe release');
  assert.ok(!Object.keys(session.params).some((k) => k.startsWith('payment_method_types')));
  const me = await u.me();
  assert.equal(me.profile.plan, 'lifetime');
  assert.equal(me.profile.batches_until, null);
  assert.deepEqual(me.invoices.map((i) => [i.label, i.amount, i.refunded]), [['Lifetime', 99, 0]]);
  const receipt = await u.call(`/api/billing/receipt?id=${me.invoices[0].id}`);
  assert.equal(receipt.status, 302);
  assert.match(receipt.headers.get('Location'), /^https:\/\/pay\.stripe\.com\/receipts\/pi_/);
  assert.equal((await u.post('/api/billing/checkout', { plan: 'pro' })).status, 409);
  // the same event again changes nothing
  await s.event('checkout.session.completed', { customer: session.customer });
  assert.equal((await u.me()).invoices.length, 1);
});

test('someone else’s receipt is not reachable', async () => {
  const s = await site();
  const a = await s.signUp('a@example.com');
  await buy(s, a, 'lifetime');
  const id = (await a.me()).invoices[0].id;
  const b = await s.signUp('b@example.com');
  assert.equal((await b.call(`/api/billing/receipt?id=${id}`)).headers.get('Location'), `${ORIGIN}/account`);
  assert.equal((await b.me()).profile.plan, 'free');
});

test('Pro: yearly subscription, renewal brings 12 more batches, cancel at year end, then Free', async () => {
  const s = await site();
  const u = await s.signUp('pro@example.com');
  const session = await buy(s, u, 'pro');
  assert.equal(session.mode, 'subscription');
  assert.equal(session.price.interval, 'year');
  assert.equal(session.amount_total, 1900);
  const day = (t) => new Date(t * 1000).toISOString().slice(0, 10);
  let me = await u.me();
  assert.equal(me.profile.plan, 'pro');
  assert.equal(me.profile.batches_until, day(now() + 365 * DAY));
  assert.equal(me.billing.renews, day(now() + 365 * DAY));
  assert.equal((await u.post('/api/billing/checkout', { plan: 'pro' })).status, 409);

  const sub = stripe.subscriptions[0];
  const item = sub.items.data[0];
  item.current_period_start = now() + 365 * DAY;
  item.current_period_end = now() + 730 * DAY;
  stripe.invoice(sub, 1900, item.current_period_start);
  await s.event('invoice.paid', { customer: sub.customer });
  me = await u.me();
  assert.equal(me.profile.batches_until, day(now() + 730 * DAY));
  assert.equal(me.invoices.length, 2);

  sub.cancel_at_period_end = true;
  await s.event('customer.subscription.updated', { customer: sub.customer });
  me = await u.me();
  assert.equal(me.profile.plan, 'pro');
  assert.equal(me.billing.ending, true);
  sub.status = 'past_due';
  await s.event('invoice.payment_failed', { customer: sub.customer });
  me = await u.me();
  assert.deepEqual([me.profile.plan, me.billing.pastDue], ['pro', true]);
  sub.status = 'canceled';
  await s.event('customer.subscription.deleted', { customer: sub.customer });
  assert.equal((await u.me()).profile.plan, 'free');
  assert.equal((await u.post('/api/billing/checkout', { plan: 'pro' })).status, 200, 'can buy again');
});

test('Pro to Lifetime: what was paid for Pro comes off, and the renewal stops', async () => {
  const s = await site();
  const u = await s.signUp('up@example.com');
  await buy(s, u, 'pro');
  assert.equal((await u.me()).billing.credit, 19);
  const session = await buy(s, u, 'lifetime');
  assert.equal(session.amount_total, 9900 - 1900);
  assert.equal(session.params.allow_promotion_codes, undefined);
  assert.equal(stripe.subscriptions[0].status, 'canceled');
  // the cancellation's own event arrives afterwards
  await s.event('customer.subscription.deleted', { customer: session.customer });
  const me = await u.me();
  assert.equal(me.profile.plan, 'lifetime');
});

test('a refunded upgrade goes back to the Pro year already paid for', async () => {
  const s = await site();
  const nextYear = new Date(); nextYear.setUTCFullYear(nextYear.getUTCFullYear() + 1);
  const u = await s.signUp('back@example.com');
  await buy(s, u, 'pro');
  const proCharge = stripe.charges[0];
  await buy(s, u, 'lifetime');
  const upgrade = stripe.charges.at(-1);
  assert.equal(upgrade.amount, 8000);
  upgrade.refunded = true;
  await s.event('charge.refunded', upgrade);
  let me = await u.me();
  assert.equal(me.profile.plan, 'pro');
  assert.equal(me.profile.batches_until, nextYear.toISOString().slice(0, 10));
  assert.deepEqual([me.billing.ending, me.billing.credit, me.billing.renews], [true, 19, me.profile.batches_until]);
  assert.deepEqual(me.invoices.map((i) => [i.label, i.refunded]).sort(), [['Lifetime', 1], ['Pro, yearly', 0]]);
  assert.equal((await u.post('/api/billing/checkout', { plan: 'pro' })).status, 409, 'not charged for Pro twice');

  // upgrading again takes the Pro money off again; refunded again, it is still Pro
  assert.equal((await buy(s, u, 'lifetime')).amount_total, 8000);
  assert.equal((await u.me()).profile.plan, 'lifetime');
  const again = stripe.charges.at(-1);
  again.refunded = true;
  await s.event('charge.refunded', again);
  assert.equal((await u.me()).profile.plan, 'pro');

  // the paid year runs out: the daily check ends it
  stripe.invoices[0].created = now() - 367 * DAY;
  await s.db.prepare('UPDATE billing_customer SET period_end = ?').bind(now() - 2 * DAY).run();
  await (await s.mf.getWorker()).scheduled({ cron: '17 4 * * *' });
  assert.equal((await u.me()).profile.plan, 'free');

  // Pro refunded as well: nothing left
  stripe.invoices[0].created = now();
  proCharge.refunded = true;
  await s.event('charge.refunded', proCharge);
  assert.equal((await u.me()).profile.plan, 'free');

  // a Pro that ended for another reason does not come back
  const v = await s.signUp('other@example.com');
  await buy(s, v, 'lifetime');
  const life = stripe.charges.at(-1);
  life.refunded = true;
  await s.event('charge.refunded', life);
  stripe.sessions.at(-1).created = now() - 60;
  await buy(s, v, 'pro');
  const sub = stripe.subscriptions.at(-1);
  Object.assign(sub, { status: 'canceled', ended_at: now() });
  await s.event('customer.subscription.deleted', { customer: sub.customer });
  assert.equal((await v.me()).profile.plan, 'free');
});

test('full refunds and lost disputes end the plan; a partial refund does not', async () => {
  const s = await site();
  const u = await s.signUp('refund@example.com');
  await buy(s, u, 'lifetime');
  const charge = stripe.charges[0];
  charge.amount_refunded = 500;
  await s.event('charge.refunded', charge);
  assert.equal((await u.me()).profile.plan, 'lifetime');
  charge.refunded = true;
  await s.event('charge.refunded', charge);
  const me = await u.me();
  assert.deepEqual([me.profile.plan, me.invoices[0].refunded], ['free', 1]);

  const p = await s.signUp('refund-pro@example.com');
  await buy(s, p, 'pro');
  const c2 = stripe.charges.at(-1);
  c2.refunded = true;
  await s.event('charge.refunded', c2);
  assert.equal((await p.me()).profile.plan, 'free');
  assert.equal(stripe.subscriptions.at(-1).status, 'canceled', 'a refunded Pro is not charged again next year');

  const d = await s.signUp('dispute@example.com');
  await buy(s, d, 'lifetime');
  const c3 = stripe.charges.at(-1);
  c3.disputed = true;
  stripe.disputes.push({ charge: c3.id, status: 'won' });
  await s.event('charge.dispute.closed', { charge: c3.id });
  assert.equal((await d.me()).profile.plan, 'lifetime');
  stripe.disputes[0].status = 'lost';
  await s.event('charge.dispute.closed', { charge: c3.id });
  assert.equal((await d.me()).profile.plan, 'free');
});

test('the return page works without the webhook, and waits for slow bank payments', async () => {
  const s = await site();
  const u = await s.signUp('sync@example.com');
  await u.post('/api/billing/checkout', { plan: 'lifetime' });
  assert.deepEqual((await u.post('/api/billing/sync')).data, { plan: 'free', pending: false });
  const session = stripe.sessions[0];
  session.status = 'complete';
  session.payment_intent = { id: 'pi_slow', status: 'processing' };
  assert.deepEqual((await u.post('/api/billing/sync')).data, { plan: 'free', pending: true });
  assert.equal((await u.post('/api/billing/checkout', { plan: 'lifetime' })).data.code, 'PAYMENT_PENDING');
  stripe.pay(session);
  assert.deepEqual((await u.post('/api/billing/sync')).data, { plan: 'lifetime', pending: false });
});

test('a second checkout closes the first one, and a payment made in another tab is noticed', async () => {
  const s = await site();
  const u = await s.signUp('tabs@example.com');
  await u.post('/api/billing/checkout', { plan: 'pro' });
  await u.post('/api/billing/checkout', { plan: 'lifetime' });
  assert.deepEqual(stripe.sessions.map((x) => x.status), ['expired', 'open']);
  stripe.pay(stripe.sessions[1]); // no webhook yet
  const again = await u.post('/api/billing/checkout', { plan: 'lifetime' });
  assert.equal(again.data.code, 'ALREADY_OWNED');
  assert.equal(stripe.sessions.length, 2);
});

test('webhook: rejects bad signatures, ignores other products and the other mode, asks for a retry when Stripe is down', async () => {
  const s = await site();
  const u = await s.signUp('hook@example.com');
  const session = await buy(s, u, 'lifetime');
  const object = { customer: session.customer };
  assert.equal(await s.event('invoice.paid', object, { secret: 'whsec_wrong' }), 400);
  assert.equal(await s.event('invoice.paid', object, { at: now() - 3600 }), 400);
  const before = stripe.calls.length;
  assert.equal(await s.event('invoice.paid', { customer: 'cus_of_another_product' }), 200);
  assert.equal(await s.event('invoice.paid', object, { livemode: false }), 200);
  assert.equal(await s.event('payout.paid', object), 200);
  assert.equal(stripe.calls.length, before);
  stripe.down = true;
  assert.equal(await s.event('invoice.paid', object), 500);
  assert.equal((await u.me()).profile.plan, 'lifetime', 'an outage takes nothing away');
});

test('another product’s payments on the same Stripe account never count', async () => {
  const s = await site();
  const u = await s.signUp('shared@example.com');
  await u.post('/api/billing/checkout', { plan: 'pro' });
  const customer = stripe.customers[0].id;
  stripe.subscriptions.push({ id: 'sub_other', customer, status: 'active', start_date: now(), metadata: {}, items: { data: [{ price: { metadata: {} } }] } });
  assert.deepEqual((await u.post('/api/billing/sync')).data, { plan: 'free', pending: false });
  assert.equal(stripe.subscriptions[0].status, 'active');
});

test('plans given by hand stay, and are not replaced by a smaller purchase', async () => {
  const s = await site();
  const u = await s.signUp('gift@example.com');
  await u.post('/api/billing/checkout', { plan: 'pro' });
  await s.db.prepare(`UPDATE profile SET plan = 'lifetime', plan_source = NULL WHERE user_id = ?`).bind(u.id).run();
  await u.post('/api/billing/sync');
  assert.equal((await u.me()).profile.plan, 'lifetime');
  stripe.pay(stripe.sessions[0]);
  await u.post('/api/billing/sync');
  assert.equal((await u.me()).profile.plan, 'lifetime');
  assert.equal((await u.post('/api/billing/checkout', { plan: 'lifetime' })).status, 409);
});

test('who may pay: nobody without all three keys, only testers with a test key, only signed-in same-site requests', async () => {
  const off = await site({ STRIPE_WEBHOOK_SECRET: '' });
  const a = await off.signUp('off@example.com');
  assert.equal((await a.me()).billing.open, false);
  assert.equal((await a.post('/api/billing/checkout', { plan: 'pro' })).data.code, 'PAYMENTS_CLOSED');

  for (const pk of ['', 'pk_test_abc']) {
    const s = await site({ STRIPE_PUBLISHABLE_KEY: pk });
    assert.equal((await (await s.signUp('mixed@example.com')).me()).billing.open, false, 'missing key, or keys from different modes');
  }

  const t = await site({ STRIPE_SECRET_KEY: 'sk_test_abc', STRIPE_PUBLISHABLE_KEY: 'pk_test_abc', STRIPE_TESTERS: 'Tester@example.com' });
  const other = await t.signUp('visitor@example.com');
  assert.equal((await other.me()).billing.open, false);
  assert.equal((await other.post('/api/billing/checkout', { plan: 'pro' })).data.code, 'PAYMENTS_CLOSED');
  const tester = await t.signUp('tester@example.com');
  assert.deepEqual((await tester.me()).billing, { open: true, test: true });
  assert.equal((await tester.post('/api/billing/checkout', { plan: 'pro' })).status, 200);
  assert.equal((await tester.post('/api/billing/checkout', { plan: 'team' })).status, 400);
  assert.equal((await tester.call('/api/billing/checkout', { method: 'POST', body: { plan: 'pro' }, headers: { Origin: 'https://evil.test' } })).status, 403);
  assert.equal((await tester.call('/api/billing/checkout', { method: 'POST', body: { plan: 'pro' }, headers: { Cookie: '' } })).status, 401);
  assert.equal((await tester.call('/api/billing/checkout', { method: 'POST', body: { plan: 'pro' }, headers: { 'X-Ollo-Account': 'someone-else' } })).status, 409);
});

test('billing page, outages and a customer deleted in Stripe', async () => {
  const s = await site();
  const u = await s.signUp('portal@example.com');
  assert.equal((await u.post('/api/billing/portal')).status, 404);
  await buy(s, u, 'pro');
  for (let i = 0; i < 2; i++) assert.match((await u.post('/api/billing/portal')).data.url, /^https:\/\/billing\.stripe\.com\//);
  assert.equal(stripe.configurations.length, 1, 'one portal configuration, reused');
  const params = stripe.configurations[0].params;
  assert.ok(!Object.keys(params).some((k) => k.includes('[products]')), 'one Pro price: nothing to switch to');
  stripe.down = true;
  const r = await u.post('/api/billing/portal');
  assert.deepEqual([r.status, r.data.code], [502, 'STRIPE_UNAVAILABLE']);

  stripe.down = false;
  const v = await s.signUp('deleted@example.com');
  await v.post('/api/billing/checkout', { plan: 'pro' });
  stripe.customers = stripe.customers.filter((c) => c.email !== 'deleted@example.com');
  assert.equal((await v.post('/api/billing/checkout', { plan: 'pro' })).status, 200, 'a new customer is made');
});

test('daily check: a missed event is caught, and test purchases end on the live key', async () => {
  const s = await site();
  const u = await s.signUp('missed@example.com');
  await buy(s, u, 'pro');
  stripe.subscriptions[0].status = 'canceled'; // its event never arrived
  await s.db.prepare('UPDATE billing_customer SET period_end = ?').bind(now() - 2 * DAY).run();
  const t = await s.signUp('test-buyer@example.com');
  await s.db.prepare(`UPDATE profile SET plan = 'lifetime', plan_source = 'stripe_test' WHERE user_id = ?`).bind(t.id).run();
  await (await s.mf.getWorker()).scheduled({ cron: '17 4 * * *' });
  assert.equal((await u.me()).profile.plan, 'free');
  assert.equal((await t.me()).profile.plan, 'free');
});

test('a custom domain added in Cloudflare works at once: sign-up and checkout use its own address', async () => {
  const s = await site({ BETTER_AUTH_URL: 'https://ollo-web.example.workers.dev' });
  const u = await s.signUp('domain@example.com');
  const session = await buy(s, u, 'lifetime');
  assert.equal(session.params.return_url, `${ORIGIN}/done?session_id={CHECKOUT_SESSION_ID}`);
  assert.equal((await u.me()).profile.plan, 'lifetime');
  // another site still cannot act for a signed-in visitor
  const foreign = await u.call('/api/billing/checkout', { method: 'POST', body: { plan: 'pro' }, headers: { Origin: 'https://evil.example' } });
  assert.equal(foreign.status, 403);
});

test('who gets which files: Free is locked, Pro and Lifetime open, a refund locks again (site and plugin)', async () => {
  const s = await site();
  const api = path.resolve(web, '../api');
  const lib = await s.mf.getD1Database('OLLO_DB');
  for (const f of fs.readdirSync(path.join(api, 'migrations')).sort()) {
    for (const q of fs.readFileSync(path.join(api, 'migrations', f), 'utf8').replace(/^\s*--.*$/gm, '').split(';')) if (q.trim()) await lib.prepare(q).run();
  }
  await lib.exec(fs.readFileSync(path.join(api, 'test/fixture.sql'), 'utf8').trim().replace(/\r\n/g, '\n'));
  await lib.prepare("UPDATE illustrations SET free = 1 WHERE n = 'envelopemoist'").run();
  const r2 = await s.mf.getR2Bucket('OLLO_R2');
  await r2.put('current.json', fs.readFileSync(path.join(api, 'test/fixture/r2/current.json')));

  const preview = (svg) => /<image|data:image/.test(svg);
  /** What this caller gets as real files. */
  const open = async (call) => {
    const get = async (p) => {
      const r = await call(p);
      assert.equal(r.status, 200, p);
      return r.data;
    };
    const styles = [];
    for (const st of ['light', 'regular', 'bold', 'duotone', 'fill']) {
      const svg = (await get(`/api/v1/icons/svg?style=${st}&names=home`)).home;
      assert.ok(svg.startsWith('<svg'));
      if (!preview(svg)) styles.push(st);
    }
    const detail = (await get('/api/v1/icons/home')).svg;
    assert.deepEqual(Object.keys(detail).filter((k) => !preview(detail[k])).sort(), [...styles].sort(), 'icon page agrees');
    const t = await get('/api/v1/illustrations/templates?names=envelopemoist,cajon');
    const ills = Object.entries(t).flatMap(([n, o]) => Object.keys(o).filter((k) => !preview(o[k])).map((k) => `${n}:${k}`)).sort();
    return { styles, ills, figures: Object.keys(await get('/api/v1/hairline/figures?names=petscale,magnet')).sort() };
  };
  const LOCKED = { styles: ['light', 'regular', 'bold'], ills: ['envelopemoist:duotone', 'envelopemoist:fill', 'envelopemoist:stroke'], figures: [] };
  const OPEN = {
    styles: ['light', 'regular', 'bold', 'duotone', 'fill'],
    ills: ['cajon:duotone', 'cajon:fill', 'cajon:stroke', 'envelopemoist:duotone', 'envelopemoist:fill', 'envelopemoist:stroke'],
    figures: ['magnet', 'petscale'],
  };
  /** Signs the Figma plugin in to this account; its calls carry only the token. */
  const plugin = async (u) => {
    const raw = async (p, init) => {
      const r = await s.mf.dispatchFetch(ORIGIN + p, init);
      return { status: r.status, data: JSON.parse(await r.text()) };
    };
    const post = (p, body) => raw(p, { method: 'POST', body: JSON.stringify(body) });
    const { code, secret } = (await post('/api/plugin/start', {})).data;
    assert.equal((await u.post('/api/plugin/approve', { code })).status, 200);
    const { token } = (await post('/api/plugin/claim', { code, secret })).data;
    return (p) => raw(p, { headers: { Authorization: `Bearer ${token}` } });
  };

  const anon = async (p) => {
    const r = await s.mf.dispatchFetch(ORIGIN + p);
    return { status: r.status, data: JSON.parse(await r.text()) };
  };
  const free = await s.signUp('free@example.com');
  const pro = await s.signUp('paid@example.com');
  const life = await s.signUp('forever@example.com');
  const proPlugin = await plugin(pro);
  assert.deepEqual(await open(pro.call), LOCKED, 'before paying');
  await buy(s, pro, 'pro');
  await buy(s, life, 'lifetime');

  // paid answers first, so a shared cache would show up as a leak to the others
  assert.deepEqual(await open(pro.call), OPEN, 'Pro');
  assert.deepEqual(await open(life.call), OPEN, 'Lifetime');
  assert.deepEqual(await open(proPlugin), OPEN, 'Pro in the plugin');
  assert.deepEqual(await open(anon), LOCKED, 'signed out');
  assert.deepEqual(await open(free.call), LOCKED, 'Free');
  assert.deepEqual(await open(await plugin(free)), LOCKED, 'Free in the plugin');

  // a Free account cannot make itself Pro
  for (const p of ['/api/me', '/api/profile', '/api/auth/update-user']) await free.post(p, { plan: 'lifetime', batches_until: null });
  assert.equal((await free.me()).profile.plan, 'free');
  assert.deepEqual(await open(free.call), LOCKED, 'Free after trying');

  // an icon batch released after the Pro window stays locked for Pro, open for Lifetime
  await lib.prepare("UPDATE icons SET b = 1 WHERE n = 'home'").run();
  await s.db.prepare("UPDATE profile SET batches_until = '2000-01-01' WHERE user_id = ?").bind(pro.id).run();
  assert.deepEqual((await open(pro.call)).styles, ['light', 'regular', 'bold'], 'a later batch');

  // the money goes back: locked again, on the site and in the plugin
  const charge = stripe.charges[0];
  charge.refunded = true;
  charge.amount_refunded = charge.amount;
  stripe.subscriptions[0].status = 'canceled';
  await s.event('charge.refunded', { customer: charge.customer });
  await s.event('customer.subscription.deleted', { customer: charge.customer });
  assert.equal((await pro.me()).profile.plan, 'free');
  assert.deepEqual(await open(pro.call), LOCKED, 'after the refund');
  assert.deepEqual(await open(proPlugin), LOCKED, 'plugin after the refund');
});
