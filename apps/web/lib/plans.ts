// Plans and prices: the one list that both the pages (lib/account.ts) and the server
// (worker/billing.ts) read, so what is shown is what Stripe charges.
//   Free      $0, one person
//   Pro       $9 / $39 / $79 per year for 1 / 5 / 15 seats: every style and type, plus 12 weekly batches
//   Lifetime  $39 / $149 / $349 once: everything in Pro, every weekly batch forever
export type Plan = 'free' | 'pro' | 'lifetime';
export type PaidPlan = Exclude<Plan, 'free'>;

/** Seats a paid plan is bought for (Figma "Price Card", Seats 1 / 5 / 15; more = talk to us). */
export type Seats = 1 | 5 | 15;
export const SEATS: Seats[] = [1, 5, 15];
/** USD per plan and seat count. `was` is the price after the launch offer ends. Pro is billed
 *  yearly, Lifetime is paid once. Changing `now` makes a new Stripe price on the next checkout;
 *  people already on Pro keep the price they signed up for. */
export const SEAT_PRICE: Record<PaidPlan, Record<Seats, { now: number; was: number }>> = {
  pro: { 1: { now: 9, was: 29 }, 5: { now: 39, was: 119 }, 15: { now: 79, was: 299 } },
  lifetime: { 1: { now: 39, was: 149 }, 5: { now: 149, was: 529 }, 15: { now: 349, was: 1199 } },
};
export const PLAN_NAME: Record<Plan, string> = { free: 'Free', pro: 'Pro', lifetime: 'Lifetime' };
/** Pro includes this many weekly batches, counted from each yearly payment. */
export const PRO_BATCHES = 12;
export const seatText = (s: number) => (s === 1 ? '1 seat' : `${s} seats`);
