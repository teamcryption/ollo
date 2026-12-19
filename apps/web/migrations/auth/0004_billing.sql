-- Stripe payments (worker/billing.ts). Stripe is the source of truth; these are the latest synced copies.

-- One row per account and Stripe mode (test / live) that has started a checkout.
create table if not exists "billing_customer" (
  "user_id" text not null references "user" ("id") on delete cascade,
  "mode" text not null check ("mode" in ('test','live')),
  "customer_id" text not null unique,
  "plan" text check ("plan" in ('pro','lifetime')),
  "seats" integer,
  "status" text,
  "subscription_id" text,
  -- Pro: when the paid year ends (unix seconds) and whether it stops there
  "period_end" integer,
  "cancel_at_period_end" integer not null default 0,
  -- Pro: cents paid for the current year, taken off a Lifetime upgrade
  "credit" integer not null default 0,
  -- start time (ms) of the newest sync, so a slow older one cannot overwrite it
  "synced_at" integer not null default 0,
  primary key ("user_id", "mode")
);

-- Where profile.plan came from: 'stripe' / 'stripe_test' (a purchase; a refund or lapse ends it) or
-- null (set by hand with tools/admin/plan.mjs; payments never take it away).
alter table "profile" add column "plan_source" text;

-- The Stripe invoice (in_…) or payment (pi_…) behind a line, for its receipt.
alter table "invoice" add column "ref" text;
alter table "invoice" add column "refunded" integer not null default 0;
create unique index if not exists "invoice_ref" on "invoice" ("ref");
