'use client';
// Real URLs for every screen (the Worker serves the same page for each and adds that page's data
// and meta tags: worker/pages.ts). History API navigation, so links and the back button never reload.
//
//   /                      landing                 /pricing                 plans
//   /icons                 icon library            /icons/animated          animated icons
//   /icons/<name>          library, that icon      /illustrations           illustration library
//   /icons/category/<id>   one category         /illustrations/category/<id>, /illustrations/animated
//   /illustrations/<name>  that illustration open  /signin /signup …        account screens
//   /licence /terms /privacy /refunds              legal pages
// Old #hash links (#library, #signin …) are moved to their path on load.
import { useEffect, useState } from 'react';
import { FIGMA_SITE, IN_FIGMA, figmaOpen } from './figma';

export type Route = { path: string; params: URLSearchParams };

const EVENT = 'ollo:navigate';
/** In the Figma plugin these open on the site in the browser: plans, payment, the account, legal pages. */
const BROWSER_ONLY = /^\/(pricing|checkout|account|licence|terms|privacy|refunds)(?:[/?#]|$)/;
const trim = (p: string) => p.replace(/\/+$/, '') || '/';

/** The Figma plugin and the published preview page are single files: their route lives in the hash. */
function hashMode() {
  if (typeof window === 'undefined') return false;
  const o = (window as unknown as { __OLLO__?: { figma?: boolean; preview?: boolean } }).__OLLO__;
  return !!(o?.figma || o?.preview);
}

export function readRoute(): Route {
  if (typeof location === 'undefined') return { path: '/', params: new URLSearchParams() };
  if (hashMode()) {
    const h = location.hash.slice(1);
    // "#home" opens the landing here (these single-file pages start on the library at "/").
    const u = new URL(h === 'home' ? '/home' : h.startsWith('/') ? h : (legacyHash(h) ?? '/icons'), 'https://ollo.local');
    return { path: trim(u.pathname), params: u.searchParams };
  }
  return { path: trim(location.pathname), params: new URLSearchParams(location.search) };
}

/** Go to a path (with its query); `replace` swaps the history entry instead of adding one. */
export function navigate(to: string, replace = false) {
  if (IN_FIGMA && BROWSER_ONLY.test(to)) return figmaOpen(new URL(to, FIGMA_SITE + '/').href);
  if (hashMode()) return void (location.hash = to);
  const url = new URL(to, location.href);
  if (url.origin !== location.origin) return void location.assign(url.href);
  const next = url.pathname + url.search + url.hash;
  if (next === location.pathname + location.search + location.hash) return;
  history[replace ? 'replaceState' : 'pushState'](null, '', next);
  window.dispatchEvent(new Event(EVENT));
}

/** Rewrites one query parameter in place (the search box), without a new history entry. */
export function setParam(key: string, value: string | null) {
  if (hashMode()) return;
  const u = new URL(location.href);
  if (value) u.searchParams.set(key, value);
  else u.searchParams.delete(key);
  const next = u.pathname + u.search + u.hash;
  if (next !== location.pathname + location.search + location.hash) history.replaceState(null, '', next);
}

export function useRoute(): Route {
  const [r, setR] = useState<Route>(readRoute);
  useEffect(() => {
    const on = () => setR(readRoute());
    window.addEventListener(EVENT, on);
    window.addEventListener('popstate', on);
    window.addEventListener('hashchange', on);
    return () => {
      window.removeEventListener(EVENT, on);
      window.removeEventListener('popstate', on);
      window.removeEventListener('hashchange', on);
    };
  }, []);
  return r;
}

/** Old hash routes → paths, kept so bookmarks and emailed links from before still land. */
export function legacyHash(hash: string): string | null {
  const [h, qs] = hash.replace(/^#/, '').split('?');
  if (!h) return null;
  const q = new URLSearchParams(qs ?? '');
  if (h === 'home') return '/';
  // sections of the landing page (/#faq), not screens
  if (/^(faq|anywhere)$/.test(h) && location.pathname === '/') return null;
  if (h === 'subscribe' || h === 'pro') return '/pricing';
  if (h === 'library') {
    const m = q.get('mode');
    q.delete('mode');
    const base = m === 'illustrations' ? '/illustrations' : m === 'animated' ? '/icons/animated' : '/icons';
    const rest = q.toString();
    return rest ? `${base}?${rest}` : base;
  }
  if (/^[a-z-]+$/.test(h)) return `/${h}${qs ? `?${qs}` : ''}`;
  return null;
}

/** Same-origin <a href="/…"> clicks become history navigation (no full reload). */
export function interceptLinks(): () => void {
  if (hashMode()) {
    // The plugin / preview page is one file (its own URL may be data: or about:): a path link
    // becomes a hash route, or opens on the site in the browser (navigate, BROWSER_ONLY).
    const onHashClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a');
      const href = a?.getAttribute('href');
      if (!a || !href || !href.startsWith('/') || href.startsWith('//') || href.startsWith('/api/') || a.hasAttribute('download')) return;
      e.preventDefault();
      navigate(href);
    };
    document.addEventListener('click', onHashClick);
    return () => document.removeEventListener('click', onHashClick);
  }
  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.('a');
    if (!a || a.target || a.hasAttribute('download')) return;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('mailto:') || href.startsWith('tel:')) return;
    const url = new URL(href, location.href);
    if (url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
    if (href.startsWith('#')) {
      // in-page anchors stay anchors; old route hashes become paths
      const to = legacyHash(href);
      if (!to || document.getElementById(href.slice(1))) return;
      e.preventDefault();
      return navigate(to);
    }
    e.preventDefault();
    navigate(url.pathname + url.search + url.hash);
  };
  document.addEventListener('click', onClick);
  return () => document.removeEventListener('click', onClick);
}
