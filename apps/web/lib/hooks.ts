'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useUserId } from './account';
import { supabase } from './supabase';

export type Theme = 'light' | 'dark';

/** Theme lives on <html data-theme>; the inline script in layout.tsx sets it before paint. */
export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>('light');
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  }, []);
  const toggle = useCallback(() => {
    setTheme((t) => {
      const next = t === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem('ollo-theme', next);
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

/** Favourites: this browser's list while signed out; the account's list (Supabase `favourites`)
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
    const sb = supabase();
    (async () => {
      let mine: string[] = [];
      try {
        const v = JSON.parse(localStorage.getItem(key) ?? '[]');
        if (Array.isArray(v)) mine = v.filter((x): x is string => typeof x === 'string' && x.length <= 100);
      } catch {}
      if (mine.length) {
        // Oldest first, a second apart, so the local order (newest first) survives in created_at.
        const now = Date.now();
        const rows = mine.map((name, i) => ({ user_id: uid, name, created_at: new Date(now - i * 1000).toISOString() }));
        const { error } = await sb.from('favourites').upsert(rows, { onConflict: 'user_id,name', ignoreDuplicates: true });
        if (error) console.warn('[favourites] upload', error.message);
        else if (live) local.clear();
      }
      const { data, error } = await sb
        .from('favourites')
        .select('name')
        .eq('user_id', uid)
        .order('created_at', { ascending: false })
        .limit(max);
      if (!live) return;
      if (error) return console.warn('[favourites] load', error.message);
      set((data ?? []).map((r: { name: string }) => r.name));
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
      const t = supabase().from('favourites');
      const { error } = on ? await t.delete().eq('user_id', uid).eq('name', n) : await t.insert({ user_id: uid, name: n });
      if (error) {
        console.warn('[favourites] save', error.message);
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
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia('(max-width: 599.98px)');
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => window.matchMedia('(max-width: 599.98px)').matches,
    () => false,
  );
}
