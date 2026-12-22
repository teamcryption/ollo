// Figma plugin sign-in, panel side. The panel can't keep the site's session cookie (it runs on
// Figma's origin) or use web storage (data: URL), so the token from /api/plugin/claim is kept by the
// plugin's code.ts in figma.clientStorage and handed over at start. data.ts sends it with every
// asset request, so the API serves the account's plan (worker/plugin.ts, worker/assets.ts).
// No imports from data.ts / account.ts: both read from here.

type Ollo = { figma?: boolean; site?: string; data?: string };
const OLLO = typeof window !== 'undefined' ? (window as unknown as { __OLLO__?: Ollo }).__OLLO__ : undefined;

/** The ollo site the plugin signs in with (its /api has /plugin/* and the plan-aware /v1). */
export const PLUGIN_SITE = OLLO?.figma && !OLLO.data ? (OLLO.site ?? '').replace(/\/+$/, '') : '';
/** Plugin panel reading the live API with sign-in available. */
export const PLUGIN_AUTH = !!PLUGIN_SITE;

let token: string | null = null;
let loaded = !PLUGIN_AUTH;
let release: () => void = () => {};
const ready = new Promise<void>((r) => (release = r));
if (loaded) release();

const post = (msg: unknown) => parent.postMessage({ pluginMessage: msg }, '*');

export const pluginToken = () => token;
/** Resolves once code.ts has said whether it holds a token (or after a short wait if it can't). */
export const pluginTokenReady = () => ready;

export function setPluginToken(t: string | null) {
  token = t;
  post({ type: 'set-token', token: t });
}

if (PLUGIN_AUTH) {
  const done = () => {
    if (!loaded) (loaded = true), release();
  };
  window.addEventListener('message', (e) => {
    const m = e.data?.pluginMessage;
    if (m?.type === 'token') {
      token = typeof m.token === 'string' && /^[a-f0-9]{64}$/.test(m.token) ? m.token : null;
      done();
    }
  });
  post({ type: 'get-token' });
  // an older plugin build doesn't answer: carry on signed out
  setTimeout(done, 1500);
}

/** Opens a page in the user's browser (the plugin asks Figma to, as a panel link can't). */
export function openInBrowser(url: string) {
  post({ type: 'open-url', url });
}
