// Plugin mode: the site runs inside the ollo Figma plugin panel (apps/figma-plugin). There,
// clicking an icon or illustration inserts it into the Figma file as a component with variants
// instead of copying or downloading it. Messages go to the plugin's code.ts.

import { STATIC_DATA } from './data';
import { onAccountChange } from './account';
import { isPaidPlan } from './gate';

type Ollo = { figma?: boolean };
export const IN_FIGMA = typeof window !== 'undefined' && !!(window as unknown as { __OLLO__?: Ollo }).__OLLO__?.figma;
/** The local owner build reads the static files and has a Pro test switch. The published plugin
 *  reads the live API, which serves each asset by the visitor's plan, so there is no switch there. */
export const FIGMA_TEST_SWITCH = IN_FIGMA && STATIC_DATA;

/** One shape's keyframes (see ShapeMotion in live-editable.ts): moves [t, x, y, rotate°, skewX°, sx, sy], fades [t, opacity]. */
export type FigmaShapeMotion = { moves?: number[][]; fades?: number[][] };
export type FigmaVariant = { label: string; svg: string; motion?: Record<string, FigmaShapeMotion>; duration?: number };
export type FigmaInsert = {
  name: string;
  title: string;
  /** variant property name: Style for icons, Type for illustrations */
  prop: 'Style' | 'Type';
  variants: FigmaVariant[];
  /** label of the variant to place on the canvas */
  pick: string;
  /** square size to scale to; 0 keeps the SVG's own size */
  size: number;
  kind: 'icon' | 'illustration';
};

const isHairlineSheet = (s: CSSStyleSheet) => {
  try {
    return [...s.cssRules].some((r) => r.cssText.includes('hairline'));
  } catch {
    return false;
  }
};

const post = (msg: unknown) => parent.postMessage({ pluginMessage: msg }, '*');

export function figmaInsert(m: FigmaInsert) {
  post({ type: 'insert', ...m });
}

/** Pro styles and types on: the signed-in account's plan (live API), or the owner build's test switch. */
let pro = false;
const listeners = new Set<(pro: boolean) => void>();
export const figmaPro = () => pro;
export function onFigmaPlan(fn: (pro: boolean) => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
export function setFigmaPro(v: boolean) {
  if (!FIGMA_TEST_SWITCH) return;
  pro = v;
  post({ type: 'set-plan', pro: v });
  listeners.forEach((f) => f(v));
}

if (IN_FIGMA) {
  window.addEventListener('message', (e) => {
    const m = e.data?.pluginMessage;
    if (m?.type === 'plan' && FIGMA_TEST_SWITCH) {
      pro = !!m.pro;
      listeners.forEach((f) => f(pro));
    }
  });
  if (FIGMA_TEST_SWITCH) post({ type: 'get-plan' });
  else
    onAccountChange((a) => {
      const paid = isPaidPlan(a);
      if (paid === pro) return;
      pro = paid;
      listeners.forEach((f) => f(pro));
    });
  // Follow Figma's light/dark theme (themeColors adds .figma-dark to <html>).
  const sync = () => {
    document.documentElement.dataset.theme = document.documentElement.classList.contains('figma-dark') ? 'dark' : 'light';
  };
  sync();
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  // Figma injects its own panel stylesheet into Figma-hosted plugins (fig-* components). It resets
  // buttons and selects, which squashed the icon tiles and the sort menu. Keep only ollo's styles.
  const ours = (el: Element) =>
    el.hasAttribute('data-ollo') ||
    el.hasAttribute('data-hairline-style') ||
    /fonts\.googleapis|plugin\/panel\.css/.test(el.getAttribute('href') ?? '') ||
    (el.textContent ?? '').includes('#offline');
  const strip = () => {
    for (const el of document.querySelectorAll('style, link[rel="stylesheet"]')) if (!ours(el)) el.remove();
    // The live illustration engine adds its palette as a constructed sheet: keep that one, or its
    // figures lose their colours (faces fall back to black).
    try {
      const sheets = document.adoptedStyleSheets ?? [];
      const keep = sheets.filter(isHairlineSheet);
      if (keep.length !== sheets.length) document.adoptedStyleSheets = keep;
    } catch {}
  };
  strip();
  new MutationObserver(strip).observe(document.documentElement, { childList: true, subtree: true });

  // No visible scrollbars in the plugin window (scrolling still works).
  const css = document.createElement('style');
  css.setAttribute('data-ollo', '');
  css.textContent =
    'html,body,*{scrollbar-width:none}::-webkit-scrollbar{display:none;width:0;height:0}' +
    '.ollo-resize{position:fixed;right:0;bottom:0;z-index:100;width:16px;height:16px;cursor:nwse-resize;color:var(--color-text-tertiary);touch-action:none}' +
    '.ollo-resize:hover{color:var(--color-text-primary)}';
  document.head.appendChild(css);

  // Drag the bottom-right corner to resize the plugin window; code.ts applies and remembers it.
  const corner = document.createElement('div');
  corner.className = 'ollo-resize';
  corner.title = 'Drag to resize';
  corner.innerHTML =
    '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"><path d="M14 6 6 14M14 10l-4 4"/></svg>';
  const move = (e: PointerEvent) =>
    post({ type: 'resize', width: Math.max(360, Math.round(e.clientX + 6)), height: Math.max(420, Math.round(e.clientY + 6)) });
  corner.addEventListener('pointerdown', (e) => {
    corner.setPointerCapture(e.pointerId);
    corner.addEventListener('pointermove', move);
  });
  corner.addEventListener('pointerup', (e) => {
    corner.releasePointerCapture(e.pointerId);
    corner.removeEventListener('pointermove', move);
  });
  const addCorner = () => document.body.appendChild(corner);
  if (document.body) addCorner();
  else document.addEventListener('DOMContentLoaded', addCorner);
}
