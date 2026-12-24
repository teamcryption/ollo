# Payments (Stripe)

Code: `apps/web/worker/billing.ts` (server), `apps/web/lib/stripe.ts` (the card form inside ollo's checkout
page), `apps/web/lib/plans.ts` (prices), `apps/web/components/Account.tsx`
(checkout, done and account pages), `apps/web/migrations/auth/0004_billing.sql`.
Tests: `pnpm --filter @library/web test`.

## What is sold

| Plan | 1 / 5 / 15 seats | How |
|---|---|---|
| Pro | $9 / $39 / $79 per year | Yearly subscription. Each paid year includes the next 12 weekly batches. |
| Lifetime | $39 / $149 / $349 | Paid once. |

- Pro to Lifetime: what was paid for Pro in the current year comes off, and the Pro renewal is cancelled.
- Seat changes, card, tax ID and cancelling: **Account → Manage billing** (Stripe's customer portal). More
  seats start at once and are charged pro rata; fewer seats or cancelling take effect when the paid year ends.
- A **full** refund in the Stripe Dashboard, or a lost dispute, ends the plan by itself (and stops Pro's
  renewal). A partial refund changes nothing.
- To change a price, edit `lib/plans.ts` and deploy. Existing Pro customers keep their price.

Stripe is the source of truth: every event, and the return from payment, re-reads the customer from Stripe.
Products, prices and the portal settings are created in Stripe on first use; nothing to set up by hand.

## Switching it on

Use a Stripe account of its own for ollo (Dashboard → account menu → **Create account**; one login can hold
several). Another product's account also works, because ollo ignores customers it did not create, but the
payment page, receipts and card statements then carry that account's name.

1. **Keys.** Dashboard → Developers → API keys. Copy the **publishable key** (`pk_…`), and create a
   restricted **secret key** (`rk_…`; the standard `sk_…` also works) with **Write** for Customers,
   Products, Prices, Checkout Sessions, Subscriptions, Customer portal, and **Read** for Invoices, Charges,
   PaymentIntents, Disputes.
2. **Webhook.** Developers → Webhooks → Add destination:
   - URL: `https://ollo-web.resentric.workers.dev/api/billing/webhook` (keeps working beside ollolibrary.com, so leave it)
   - Events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
     `checkout.session.async_payment_failed`, `customer.subscription.created`,
     `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`,
     `invoice.payment_failed`, `charge.refunded`, `charge.dispute.closed`
   - Copy its signing secret (`whsec_…`).
3. **Secrets.** Cloudflare Dashboard → Workers & Pages → **ollo-web** → Settings → Variables and secrets →
   Add, type **Secret**: `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET` (the same three
   names as clyro, with ollo's values). Or in `apps/web`, where each command asks for the value:

   ```powershell
   npx wrangler secret put STRIPE_SECRET_KEY
   ```

   ```powershell
   npx wrangler secret put STRIPE_PUBLISHABLE_KEY
   ```

   ```powershell
   npx wrangler secret put STRIPE_WEBHOOK_SECRET
   ```

Checkout stays closed (waitlist) until all three are set and the two keys are from the same mode.

- **Test key** (`sk_test_…` / `rk_test_…`): only the account emails in `STRIPE_TESTERS` (add it to `vars` in `wrangler.jsonc`)
  can pay, because anyone could use Stripe's test cards. Everyone else keeps the waitlist.
- **Live key**: opens for everyone at once. Copy both keys and create the webhook again in live mode. Plans bought
  with test cards end at the next daily check.

## Before going live

- Stripe: business details and bank account filled in; Branding (logo, colour); Emails → turn on
  "Successful payments" so Pro receipts are emailed; billing reminders for renewals if wanted.
- Tax: none is added now. If you must collect VAT, GST or sales tax, add registrations in Stripe Tax, then
  set `STRIPE_TAX` to `on` in `wrangler.jsonc`.
- Try each of these once with test card `4242 4242 4242 4242`: buy Pro, change seats, upgrade to Lifetime, refund.
- People who asked to be told: `node tools/admin/plan.mjs waitlist`.

A plan can still be given by hand: `node tools/admin/plan.mjs set <email> <plan>`. Stripe never ends those.
