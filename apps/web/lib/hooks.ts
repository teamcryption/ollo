'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { IN_FIGMA } from './figma';
import { accountApi, useUserId } from './account';

export type Theme = 'light' | 'dark';

const deviceTheme = (): Theme => (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

/** Theme lives on <html data-theme>; the inline script in layout.tsx sets it before paint. It follows the
 *  device, also while the page is open. The button's choice holds until the device's setting changes. */
export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>('light');
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
    if (IN_FIGMA) return; // Figma's own theme decides there (lib/figma.ts)
    const m = window.matchMedia('(prefers-color-scheme: dark)');
    const follow = () => {
      const next = deviceTheme();
      document.documentElement.dataset.theme = next;
      setTheme(next);
    };
    m.addEventListener('change', follow);
    return () => m.removeEventListener('change', follow);
  }, []);
  const toggle = useCallback(() => {
    setTheme((t) => {
      const next = t === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem('ollo-theme', next);
        localStorage.setItem('ollo-theme-device', deviceTheme());
      } catch {}
      return next;
    });
  }, []);
  return [theme, toggle];
}

/** A small persisted list of names (recently used, favourites). Newest first. */
export function useLocalList(key: string, max: number) {
  const [items, setItems] = useState<string[]>([]);
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(key) ?? '[]');
      if (Array.isArray(v)) setItems(v.filter((x) => typeof x === 'string'));
    } catch {}
  }, [key]);
  const save = (next: string[]) => {
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {}
    return next;
  };
  const push = useCallback(
    (n: string) => setItems((cur) => save([n, ...cur.filter((x) => x !== n)].slice(0, max))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, max],
  );
  const toggle = useCallback(
    (n: string) => setItems((cur) => save(cur.includes(n) ? cur.filter((x) => x !== n) : [n, ...cur].slice(0, max))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, max],
  );
  const clear = useCallback(
    () => setItems(() => save([])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );
  return { items, push, toggle, clear };
}

/** Favourites: this browser's list while signed out; the account's list (/api/favourites, D1)
 *  while signed in. On sign-in the local list is uploaded once and then cleared, so the account
 *  list is the only copy. Toggles write through optimistically and roll back on error. */
export function useFavourites(key = 'ollo-favourites', max = 500) {
  const local = useLocalList(key, max);
  const uid = useUserId();
  const [remote, setRemote] = useState<string[] | null>(null);
  const remoteRef = useRef<string[] | null>(null);
  const set = (v: string[] | null) => {
    remoteRef.current = v;
    setRemote(v);
  };
  useEffect(() => {
    if (!uid) return set(null);
    let live = true;
    (async () => {
      let mine: string[] = [];
      try {
        const v = JSON.parse(localStorage.getItem(key) ?? '[]');
        if (Array.isArray(v)) mine = v.filter((x): x is string => typeof x === 'string' && /^[a-z0-9-]{1,100}$/.test(x)).slice(0, max);
      } catch {}
      if (mine.length) {
        // Newest first; the server keeps that order.
        const up = await accountApi('/api/favourites', { body: { add: mine } });
        if (up.error) console.warn('[favourites] upload', up.error.status, up.error.code);
        else if (live) local.clear();
      }
      const r = await accountApi<{ names: string[] }>('/api/favourites');
      if (!live) return;
      if (r.error) return console.warn('[favourites] load', r.error.status, r.error.code);
      set((r.data?.names ?? []).slice(0, max));
    })();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, key, max]);
  const toggle = useCallback(
    async (n: string) => {
      const cur = remoteRef.current;
      if (!uid || !cur) return;
      const on = cur.includes(n);
      set(on ? cur.filter((x) => x !== n) : [n, ...cur].slice(0, max));
      const { error } = await accountApi('/api/favourites', { body: on ? { remove: [n] } : { add: [n] } });
      if (error) {
        console.warn('[favourites] save', error.status, error.code);
        const now = remoteRef.current ?? [];
        set(on ? (now.includes(n) ? now : [n, ...now]) : now.filter((x) => x !== n));
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [uid, max],
  );
  const push = useCallback(
    (n: string) => {
      if (!remoteRef.current?.includes(n)) void toggle(n);
    },
    [toggle],
  );
  if (uid && remote) return { items: remote, toggle, push, clear: local.clear };
  return local;
}

/** True on phones (< 600 px, the breakpoint the CSS uses). The landing page renders the
 *  iPhone layout from Figma (156:11302) when this is true; false during server render. */
export function usePhone() {
  // the Figma plugin always shows the desktop layout (its CSS drops the phone/tablet rules too)
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia('(max-width: 599.98px)');
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => !IN_FIGMA && window.matchMedia('(max-width: 599.98px)').matches,
    () => false,
  );
}
