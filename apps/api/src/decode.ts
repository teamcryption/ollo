// Server-side twin of decode() in apps/web/lib/data.ts. Keep the two byte-identical in output:
// test/api.test.ts checks this against expectations generated from the web source itself.

export type IconStyle = 'light' | 'regular' | 'bold' | 'duotone' | 'fill';
export const ICON_STYLES: readonly IconStyle[] = ['light', 'regular', 'bold', 'duotone', 'fill'];

type PathRef = [number | string, number];
/** icons.o — one outline record: shared path list, per-style [path|index, attrIndex] lists, raw overrides. */
export type OutlineRecord = { d?: string[]; s?: Partial<Record<IconStyle, PathRef[]>>; x?: Partial<Record<IconStyle, string>> };
/** icons.f — fill paths as [d, attrIndex] pairs, or a complete SVG string. */
export type FillRecord = [string, number][] | string;

export const SVG_OPEN = '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">';

export function decodeFill(f: FillRecord | null | undefined, attrs: string[]): string | undefined {
  if (f == null) return undefined;
  if (typeof f === 'string') return f;
  return SVG_OPEN + f.map(([d, a]) => `<path d="${d}"${attrs[a]}/>`).join('') + '</svg>';
}

export function decodeOutline(rec: OutlineRecord | null | undefined, style: Exclude<IconStyle, 'fill'>, attrs: string[]): string | undefined {
  if (!rec) return undefined;
  if (rec.x?.[style]) return rec.x[style];
  const list = rec.s?.[style];
  if (!list) return undefined;
  return SVG_OPEN + list.map(([p, a]) => `<path d="${typeof p === 'number' ? rec.d![p] : p}"${attrs[a]}/>`).join('') + '</svg>';
}

export function decode(style: IconStyle, attrs: string[], o: OutlineRecord | null, f: FillRecord | null): string | undefined {
  return style === 'fill' ? decodeFill(f, attrs) : decodeOutline(o, style, attrs);
}
