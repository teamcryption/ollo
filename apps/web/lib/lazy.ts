'use client';
// On-demand loading for heavy per-item data: illustration templates arrive when a tile nears the
// viewport (or a panel shows the item); the API serves them per name (lib/data.ts).
import { useEffect, useRef, useState, type RefObject } from 'react';
import { hasTemplates, loadIllustrationTemplates, type Illustration, type IllustrationType } from './data';

/**
 * Loads the templates (`item.types`) of the given illustrations; true once they are all in.
 * `enabled = false` waits (e.g. until the tile is near the viewport). `types`: only these (default all three).
 */
export function useIllustrationTemplates(
  items: (Illustration | null | undefined)[] | null | undefined,
  enabled = true,
  types?: IllustrationType[],
): boolean {
  const list = (items ?? []).filter(Boolean) as Illustration[];
  const key = list.map((i) => i.n).join(',') + '|' + (types ?? []).join(',');
  const ready = list.every((i) => hasTemplates(i, types));
  const [, bump] = useState(0);
  useEffect(() => {
    if (!enabled || ready || !list.length) return;
    let live = true;
    loadIllustrationTemplates(list.map((i) => i.n), types).then(
      () => live && bump((x) => x + 1),
      () => {},
    );
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled, ready]);
  return ready;
}

/* One shared IntersectionObserver per margin: thousands of grid tiles watch cheaply. */
const observers = new Map<string, { io: IntersectionObserver; cbs: Map<Element, () => void> }>();
function watch(el: Element, margin: string, cb: () => void) {
  let o = observers.get(margin);
  if (!o) {
    const cbs = new Map<Element, () => void>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const f = cbs.get(e.target);
          cbs.delete(e.target);
          io.unobserve(e.target);
          f?.();
        }
      },
      { rootMargin: margin },
    );
    o = { io, cbs };
    observers.set(margin, o);
  }
  o.cbs.set(el, cb);
  o.io.observe(el);
  return () => {
    o!.cbs.delete(el);
    o!.io.unobserve(el);
  };
}

/** True once the element has come within `margin` of the viewport (stays true). */
export function useNearViewport<T extends Element>(margin = '600px 0px'): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (near || !ref.current) return;
    if (typeof IntersectionObserver === 'undefined') return setNear(true);
    return watch(ref.current, margin, () => setNear(true));
  }, [near, margin]);
  return [ref, near];
}
