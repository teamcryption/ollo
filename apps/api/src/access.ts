// Who may have which asset as vectors. The one place the Free / Pro / Lifetime rules live
// (they mirror the pricing cards in apps/web/components/Pricing.tsx):
//   Free (and signed out)  every icon in Light, Regular and Bold; illustrations marked free, in every type
//   Pro                    + Fill, Duotone and every illustration, for the icon batches released
//                          until `batchesUntil` (while the plan is paid for)
//   Lifetime               everything, forever
// Anything not open comes back as a raster preview (raster.ts): it looks the same on screen and
// recolours, but holds no paths to copy.
import type { IconStyle } from './decode';

export type Plan = 'anon' | 'free' | 'pro' | 'lifetime';
export type Access = { plan: Plan; batchesUntil?: string | null };
export const ANON: Access = { plan: 'anon' };

export const FREE_ICON_STYLES: readonly IconStyle[] = ['light', 'regular', 'bold'];
export type IllType = 'stroke' | 'fill' | 'duotone';
export const ILL_TYPES: readonly IllType[] = ['stroke', 'fill', 'duotone'];

export const isPaid = (a: Access) => a.plan === 'pro' || a.plan === 'lifetime';

/** Batch number → ISO date it was released (meta.batchDate). */
export type BatchDates = Record<string, string>;

export function iconOpen(a: Access, style: IconStyle, batch: number | null | undefined, dates: BatchDates): boolean {
  if (FREE_ICON_STYLES.includes(style) || a.plan === 'lifetime') return true;
  if (a.plan !== 'pro') return false;
  if (batch == null || !a.batchesUntil) return true;
  const released = dates[String(batch)];
  return !released || released <= a.batchesUntil;
}

/** An illustration is free in every type, or paid in every type. */
export const illustrationOpen = (a: Access, free: boolean) => isPaid(a) || free;

/** Hairline figure code (a live illustration) is the asset itself: paid plans, or a free figure. */
export const figureOpen = (a: Access, free: boolean) => isPaid(a) || free;

/** Raise when the rules above change: responses cached under the old rules are then not used. */
export const RULES = '2';

/** Responses differ only by this key, so caches never hand one plan's vectors to another. */
export function tier(a: Access): string {
  if (a.plan === 'lifetime') return 'all';
  if (a.plan === 'pro') return `pro-${a.batchesUntil ?? 'all'}`;
  return 'open';
}
