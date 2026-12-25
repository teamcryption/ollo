// Plans and prices: the one list that both the pages (lib/account.ts) and the server
// (worker/billing.ts) read, so what is shown is what Stripe charges. Every plan is for one person.
//   Free      $0
//   Pro       $19 a year: every style, type and animation, with each monthly illustration batch of the year
//   Lifetime  $99 once: everything in Pro, every monthly illustration batch forever
export type Plan = 'free' | 'pro' | 'lifetime';
export type PaidPlan = Exclude<Plan, 'free'>;

/** USD. Pro is billed yearly, Lifetime is paid once. Changing a price makes a new Stripe price on the
 *  next checkout; people already on Pro keep the price they signed up for. */
export const PRICE: Record<PaidPlan, number> = { pro: 19, lifetime: 99 };
export const PLAN_NAME: Record<Plan, string> = { free: 'Free', pro: 'Pro', lifetime: 'Lifetime' };
/** New illustrations arrive once a month; a paid Pro year covers this many batches. */
export const PRO_BATCHES = 12;
