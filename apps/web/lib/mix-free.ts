/**
 * Free and paid illustrations side by side: one free, then two paid, for as long as there are free
 * ones. Keeps each group's own order. The Worker uses the same order for the first screen (worker/pages.ts).
 */
export function mixFree<T extends { f?: 1 }>(list: T[]): T[] {
  const free = list.filter((i) => i.f), paid = list.filter((i) => !i.f);
  const out: T[] = [];
  for (let i = 0, p = 0; i < free.length || p < paid.length; i++, p += 2) out.push(...free.slice(i, i + 1), ...paid.slice(p, p + 2));
  return out;
}
