#!/usr/bin/env node
// Plans live only on the server (D1 "ollo-auth", table profile). Payments set them (worker/billing.ts);
// set one by hand here, for example as a gift. A hand-set plan is not ended by Stripe.
//
//   node tools/admin/plan.mjs set <email> <free|pro|lifetime> [YYYY-MM-DD] [--local]
//       Pro with a date: Pro styles of icon batches released up to that date (a year of updates).
//       Pro without a date, or Lifetime: everything, including future batches.
//   node tools/admin/plan.mjs show <email> [--local]
//   node tools/admin/plan.mjs waitlist [--local]      who asked for Pro / Lifetime
//
// The user sees the change on their next page load (their plan is read on every /api/v1 request).
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../apps/web');
const args = process.argv.slice(2).filter((a) => a !== '--local');
const where = process.argv.includes('--local') ? '--local' : '--remote';
const [cmd, email, plan, until] = args;
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;

function d1(sql) {
  // node + wrangler's own script, no shell: the SQL's quotes reach wrangler unchanged on every OS
  const wrangler = path.join(WEB, 'node_modules/wrangler/bin/wrangler.js');
  const r = spawnSync(process.execPath, [wrangler, 'd1', 'execute', 'ollo-auth', where, '--command', sql], { cwd: WEB, stdio: 'inherit' });
  if (r.status !== 0) process.exit(r.status ?? 1);
}
function usage(msg) {
  if (msg) console.error(msg);
  console.error('Usage: node tools/admin/plan.mjs set <email> <free|pro|lifetime> [YYYY-MM-DD] [--local]');
  console.error('       node tools/admin/plan.mjs show <email> [--local]');
  console.error('       node tools/admin/plan.mjs waitlist [--local]');
  process.exit(2);
}

if (cmd === 'waitlist') {
  d1('SELECT email, plan, datetime(created_at / 1000, \'unixepoch\') AS asked FROM waitlist ORDER BY created_at');
} else if (cmd === 'show') {
  if (!email) usage();
  d1(`SELECT u.email, u.emailVerified, p.plan, p.plan_source, p.batches_until, p.purchased FROM "user" u LEFT JOIN profile p ON p.user_id = u.id WHERE lower(u.email) = lower(${q(email)})`);
} else if (cmd === 'set') {
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) usage('Give the account email.');
  if (!['free', 'pro', 'lifetime'].includes(plan)) usage('Plan must be free, pro or lifetime.');
  if (until && (plan !== 'pro' || !/^\d{4}-\d{2}-\d{2}$/.test(until))) usage('The date is for Pro only, as YYYY-MM-DD.');
  const now = Date.now();
  const purchased = plan === 'free' ? 'NULL' : q(new Date(now).toISOString());
  const batches = until ? q(until) : 'NULL';
  // one statement: creates the profile row if the user never finished onboarding
  d1(
    `INSERT INTO profile (user_id, plan, purchased, batches_until, updated_at) ` +
      `SELECT id, ${q(plan)}, ${purchased}, ${batches}, ${now} FROM "user" WHERE lower(email) = lower(${q(email)}) ` +
      `ON CONFLICT(user_id) DO UPDATE SET plan = excluded.plan, purchased = excluded.purchased, ` +
      `batches_until = excluded.batches_until, plan_source = NULL, updated_at = excluded.updated_at`,
  );
  d1(`SELECT u.email, p.plan, p.batches_until FROM "user" u JOIN profile p ON p.user_id = u.id WHERE lower(u.email) = lower(${q(email)})`);
  console.log('If no row is shown above, there is no account with that email yet: ask them to sign up first.');
} else usage();
