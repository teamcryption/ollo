// Plugin mode: the site runs inside the ollo Figma plugin panel (apps/figma-plugin). There,
// clicking an icon or illustration inserts it into the Figma file as a component with variants
// instead of copying or downloading it. Messages go to the plugin's code.ts.

type Ollo = { figma?: boolean; site?: string };
const OLLO = typeof window !== 'undefined' ? (window as unknown as { __OLLO__?: Ollo }).__OLLO__ : undefined;
export const IN_FIGMA = !!OLLO?.figma;
/** The ollo site the plugin talks to (its API, sign-in pages and the panel itself). */
export const FIGMA_SITE = (OLLO?.site || 'https://ollo-web.resentric.workers.dev').replace(/\/+$/, '');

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
  size: number;
  kind: 'icon' | 'illustration';
};

const post = (msg: unknown) => parent.postMessage({ pluginMessage: msg }, '*');

export function figmaInsert(m: FigmaInsert) {
  post({ type: 'insert', ...m });
}

/* Sign-in: the plugin's own token (worker/plugin.ts), kept by code.ts in figma.clientStorage so it
   survives closing the plugin. Sent as "Authorization: Bearer" to the ollo API. */
let token: string | null = null;
let tokenLoaded = !IN_FIGMA;
const tokenListeners = new Set<() => void>();
export const figmaToken = () => token;
/** Resolves once code.ts has answered with the saved token (or at once outside Figma). */
export const figmaTokenReady = new Promise<void>((resolve) => {
  if (tokenLoaded) return resolve();
  tokenListeners.add(resolve);
});
export function onFigmaToken(fn: () => void) {
  tokenListeners.add(fn);
  return () => {
    tokenListeners.delete(fn);
  };
}
function setToken(t: string | null) {
  token = t;
  tokenLoaded = true;
  tokenListeners.forEach((f) => f());
}
/** Headers for a call to the ollo API from the plugin. */
export const figmaAuthHeaders = (): Record<string, string> => (token ? { Authorization: `Bearer ${token}` } : {});

/** Opens a page in the user's browser (Figma plugin windows cannot open tabs themselves). */
export function figmaOpen(url: string) {
  post({ type: 'open', url });
}

type Pair = { code: string; secret: string; url: string };
async function pluginApi<T>(path: string, init: RequestInit = {}): Promise<T> {
  const r = await fetch(`${FIGMA_SITE}/api/plugin/${path}`, {
    ...init,
    headers: { ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...figmaAuthHeaders(), ...(init.headers ?? {}) },
  });
  const v = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((v as { error?: string }).error || 'Can’t reach ollo right now. Try again.');
  return v as T;
}
/** Step 1: get a pairing code and open the approval page in the browser. */
export async function figmaStartSignIn(): Promise<Pair> {
  const p = await pluginApi<Pair>('start', { method: 'POST', body: '{}' });
  figmaOpen(p.url);
  return p;
}
/** Step 2: poll until the site approves the code; saves the token. Resolves true when signed in. */
export async function figmaWaitForSignIn(p: Pair, cancelled: () => boolean): Promise<boolean> {
  const until = Date.now() + 10 * 60 * 1000;
  while (Date.now() < until && !cancelled()) {
    const r = await pluginApi<{ token?: string; pending?: boolean }>('claim', { method: 'POST', body: JSON.stringify({ code: p.code, secret: p.secret }) });
    if (r.token) {
      post({ type: 'set-auth', token: r.token });
      setToken(r.token);
      return true;
    }
    await new Promise((res) => setTimeout(res, 2000));
  }
  return false;
}
export type FigmaMe = { user: { name: string; email: string } | null; plan?: 'free' | 'pro' | 'lifetime'; batches_until?: string | null };
/** The signed-in account behind the token (null user when signed out or the token was revoked). */
export async function figmaMe(): Promise<FigmaMe> {
  if (!token) return { user: null };
  return pluginApi<FigmaMe>('me');
}
export async function figmaSignOut() {
  try {
    await pluginApi('signout', { method: 'POST', body: '{}' });
  } catch {}
  post({ type: 'set-auth', token: null });
  setToken(null);
}

const isHairlineSheet = (s: CSSStyleSheet) => {
  try {
    return [...s.cssRules].some((r) => r.cssText.includes('hairline'));
  } catch {
    return false;
  }
};

if (IN_FIGMA) {
  window.addEventListener('message', (e) => {
    const m = e.data?.pluginMessage;
    if (m?.type === 'auth') setToken(typeof m.token === 'string' ? m.token : null);
  });
  post({ type: 'get-auth' });
  // an older code.ts never answers get-auth: carry on signed out
  setTimeout(() => !tokenLoaded && setToken(null), 1500);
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
    // figures lose their colours (faces fall back to black on hover).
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
