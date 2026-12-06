'use client';
// Real library icons in chosen styles (home Light, bell Regular…) for marketing surfaces:
// the auth panel, welcome screen, landing page and pricing cards.
import { useEffect, useState } from 'react';
import { assetEpoch, loadIconsByName, onAssetEpoch, type IconStyle } from './data';

/** Changes when the visitor's plan changes; put it in the deps of any effect that loads assets. */
export function useAssetEpoch() {
  const [e, setE] = useState(assetEpoch);
  useEffect(() => onAssetEpoch(setE), []);
  return e;
}

export function useLibraryIcons(want: [string, IconStyle][]) {
  const key = want.map((w) => w.join(':')).join(',');
  const epoch = useAssetEpoch();
  const [svgs, setSvgs] = useState<Record<string, string>>({});
  useEffect(() => {
    let live = true;
    // One request per style, all styles in parallel; no index needed (only names).
    const styles = [...new Set(want.map((w) => w[1]))];
    Promise.all(
      styles.map(async (s) => {
        const got = await loadIconsByName(want.filter((w) => w[1] === s).map((w) => w[0]), s);
        return Object.entries(got).map(([n, svg]) => [`${n}:${s}`, svg] as const);
      }),
    ).then((parts) => {
      if (live) setSvgs(Object.fromEntries(parts.flat()));
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, epoch]);
  return svgs;
}

export const LibIcon = ({ svg, className }: { svg?: string; className?: string }) =>
  svg ? (
    <span className={`lib-icon${className ? ' ' + className : ''}`} dangerouslySetInnerHTML={{ __html: svg }} />
  ) : (
    <span className={`lib-icon${className ? ' ' + className : ''}`} />
  );
