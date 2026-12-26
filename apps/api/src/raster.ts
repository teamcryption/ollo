// Raster previews of locked assets (access.ts). A locked icon or illustration still shows and
// recolours like the real one, but carries only PNG masks, never paths:
//   icon          one white-on-transparent mask filled with currentColor
//   illustration  one mask per colour token ({{ink}}, {{primary}}, {{secondary}}) over a
//                 {{background}} card, so the site's theme and recolour still apply.
import { initWasm, Resvg } from '@resvg/resvg-wasm';
// Wrangler bundles .wasm imports as a compiled WebAssembly.Module.
import wasm from '@resvg/resvg-wasm/index_bg.wasm';

let ready: Promise<void> | null = null;
export const rasterReady = () => (ready ??= initWasm(wasm as WebAssembly.Module));

export function png(svg: string, width: number): Uint8Array {
  const r = new Resvg(svg, { fitTo: { mode: 'width', value: width }, shapeRendering: 2 });
  const img = r.render();
  const out = img.asPng();
  img.free();
  r.free();
  return out;
}

function base64(u8: Uint8Array): string {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return btoa(s);
}

const dataPng = (svg: string, width: number) => `data:image/png;base64,${base64(png(svg, width))}`;

/** Icon preview: same 24×24 box, coloured by currentColor like the vector one. */
export function lockedIcon(svg: string, id: string, width = 72): string {
  const mask = dataPng(svg.replace(/currentColor/g, '#fff'), width);
  return (
    `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" data-ollo-preview="">` +
    `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">` +
    `<image href="${mask}" width="24" height="24"/></mask>` +
    `<rect width="24" height="24" fill="currentColor" mask="url(#${id})"/></svg>`
  );
}

const TOKENS = ['ink', 'primary', 'secondary'] as const;

/** Illustration preview template: keeps the {{tokens}} so the site fills colours as usual. */
export function lockedTemplate(template: string, id: string, width = 390): string {
  const size = /viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/.exec(template);
  const w = size ? +size[1]! : 260;
  const h = size ? +size[2]! : 260;
  const layers: string[] = [];
  for (const t of TOKENS) {
    if (!template.includes(`{{${t}}}`)) continue;
    // this token white, everything else black: the mask is exactly where this colour shows
    const mono = template.replace(/\{\{(\w+)\}\}/g, (_, k) => (k === t ? '#fff' : '#000'));
    layers.push(
      `<mask id="${id}-${t}" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}">` +
        `<image href="${dataPng(mono, width)}" width="${w}" height="${h}"/></mask>` +
        `<rect width="${w}" height="${h}" fill="{{${t}}}" mask="url(#${id}-${t})"/>`,
    );
  }
  return (
    `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none" xmlns="http://www.w3.org/2000/svg" data-ollo-preview="">` +
    `<rect width="${w}" height="${h}" rx="16" fill="{{background}}"/>${layers.join('')}</svg>`
  );
}
