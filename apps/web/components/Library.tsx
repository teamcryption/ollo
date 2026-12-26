'use client';

import { memo, useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ICON_SIZES,
  ICON_STYLES,
  animatedIconSvg,
  exportIconSvg,
  fmt,
  loadIndex,
  loadMotion,
  loadIcons,
  loadIllustrationTemplates,
  loadSummary,
  searchIcons,
  svgDataUrl,
  type IconEntry,
  type IconStyle,
  type Index,
  type MotionSpec,
  type Summary,
  isPreviewSvg,
  ssrCategoryTitle,
  ssrIcons,
  ssrTitle,
} from '@/lib/data';
import { allow, isPaidPlan } from '@/lib/gate';
import { isFreeAnimated } from '@/lib/free-animated';
import { useFavourites, useLocalList, useTheme } from '@/lib/hooks';
import { warmSearch } from '@/lib/search';
import { useAssetEpoch } from '@/lib/libraryIcons';
import { Logo } from './Logo';
import { UiIcon } from './ui-icons';
import { IllustrationFilters, IllustrationSidebar, Illustrations, useIllustrationState } from './Illustrations';
import { DownloadModal, type DownloadTarget } from './DownloadModal';
import { Landing } from './Landing';
import { PricingBlock } from './Pricing';
import { AccountScreens, isAccountView, type AccountView } from './Account';
import { LEGAL_TITLE, LegalPage, NotFound, isLegalView, type LegalView } from './Legal';
import { ACCOUNT_TITLE } from '@/lib/views';
import { META, iconCategoryName } from '@/lib/seo';
import { GateDialog } from './GateDialog';
import { interceptLinks, legacyHash, navigate, setParam, useRoute } from '@/lib/router';
import { initials, useAccount } from '@/lib/account';
import { IN_FIGMA, figmaInsert } from '@/lib/figma';
import { industryTitle } from '@/lib/industries';
import { ANIM_FORMATS, SWATCHES, Select, copyText, type AnimFormat } from './shared';

type Mode = 'icons' | 'illustrations';
type TileSize = 'S' | 'M' | 'L';
type Sort = 'popular' | 'az';
type MotionKind = 'all' | 'pop' | 'draw' | 'wiggle' | 'pulse';

const MOTION_KINDS: { id: MotionKind; label: string }[] = [
  { id: 'all', label: 'All motion' },
  { id: 'pop', label: 'Pop-in' },
  { id: 'draw', label: 'Draw-on' },
  { id: 'wiggle', label: 'Wiggle' },
  { id: 'pulse', label: 'Pulse' },
];


type View = 'home' | 'library' | 'subscribe' | 'notfound' | LegalView | AccountView;
type Routed = { view: View; mode: Mode; animated: boolean; item: string | null; category: string | null };
const NAME = /^[a-z0-9-]{1,80}$/;
/** Path → screen. Unknown paths are a real 404 (the Worker also answers them with status 404). */
function routeOf(path: string): Routed {
  const seg = path.split('/').filter(Boolean);
  const r: Routed = { view: 'library', mode: 'icons', animated: false, item: null, category: null };
  const [a, b] = seg;
  if (!a) {
    const o = typeof window === 'undefined' ? undefined : (window as unknown as { __OLLO__?: { preview?: boolean; figma?: boolean } }).__OLLO__;
    return o?.preview || o?.figma ? r : { ...r, view: 'home' };
  }
  // The preview page and the plugin open on the library at "/", so the landing also answers at /home.
  if (a === 'home' && seg.length === 1) return { ...r, view: 'home' };
  if (a === 'pricing' && seg.length === 1) return { ...r, view: 'subscribe' };
  if ((a === 'icons' || a === 'illustrations') && b === 'category' && seg.length === 3 && NAME.test(seg[2])) return { ...r, mode: a, category: seg[2] };
  if (a === 'illustrations' && b === 'animated' && seg.length === 2) return { ...r, mode: 'illustrations', animated: true };
  if (a === 'icons' && seg.length <= 2) {
    if (b === 'animated') return { ...r, animated: true };
    if (!b || NAME.test(b)) return { ...r, item: b ?? null };
  }
  if (a === 'illustrations' && seg.length <= 2 && (!b || NAME.test(b))) return { ...r, mode: 'illustrations', item: b ?? null };
  if (seg.length === 1 && isLegalView(a)) return { ...r, view: a };
  if (seg.length === 1 && isAccountView(a)) return { ...r, view: a };
  return { ...r, view: 'notfound' };
}
const cap = (s: string) => s.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());
function titleOf(r: Routed): string {
  const base = 'ollo';
  if (r.view === 'home') return META.home.title;
  if (r.view === 'subscribe') return META.pricing.title;
  if (r.view === 'notfound') return `Page not found · ${base}`;
  if (r.view === 'library') {
    if (r.category) return `${r.mode === 'illustrations' ? `${industryTitle(r.category)} illustrations` : iconCategoryName(cap(r.category))} · ${base}`;
    if (r.mode === 'illustrations') return r.item ? `${cap(r.item)} illustration · ${base}` : (r.animated ? META.animatedIllustrations : META.illustrations).title;
    if (r.animated) return META.animatedIcons.title;
    return r.item ? `${cap(r.item)} icon · ${base}` : META.icons.title;
  }
  return `${LEGAL_TITLE[r.view as LegalView] ?? ACCOUNT_TITLE[r.view] ?? cap(r.view)} · ${base}`;
}

// Free plan: Light, Regular and Bold. Fill and Duotone are Pro (marked in the style chips).
const PRO_STYLES = new Set<IconStyle>(['fill', 'duotone']);
// Icon motion pops outlines in and draws lines on, so it only exists for the line styles.
const STILL_STYLES = new Set<IconStyle>(['fill', 'duotone']);

const TILE_ICON: Record<TileSize, number> = { S: 24, M: 32, L: 40 };
const PAGE = 36; // fallback before the grid has measured itself
/** How far below the viewport the next page starts loading, so tiles are ready before they show. */
const PRELOAD_MARGIN = '0px 0px 1200px 0px';

export function Library({ initial = '/' }: { initial?: string }) {
  const [userTheme, toggleTheme] = useTheme();
  const [mode, setMode] = useState<Mode>(() => routeOf(initial).mode);
  const [index, setIndex] = useState<Index | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  // false until the URL hash has been read, so the landing page doesn't start the library's index download
  const [routed, setRouted] = useState(false);
  // true right after hydration: data the Worker put in the page may be used from here on
  const [hydrated, setHydrated] = useState(false);
  useLayoutEffect(() => setHydrated(true), []);
  const [svgs, setSvgs] = useState<Record<string, string> | null>(null);
  const [motion, setMotion] = useState<Record<string, MotionSpec> | null>(null);
  // The library always opens on All icons.
  const [collection, setCollection] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [style, setStyle] = useState<IconStyle>('regular');
  const [animated, setAnimated] = useState(false);
  // /illustrations/animated: the same library under its own title
  const [animatedIlls, setAnimatedIlls] = useState(false);
  const [motionKind, setMotionKind] = useState<MotionKind>('all');
  // Animated tiles always play (no Autoplay toggle, per Abdur).
  const autoplay = true;
  const [format, setFormat] = useState<AnimFormat>('svg');
  const [colour, setColour] = useState('ink');
  const [custom, setCustom] = useState('#3A57FF');
  const [size, setSize] = useState<number>(24);
  const [tile, setTile] = useState<TileSize>('M');
  const [sort, setSort] = useState<Sort>('popular');
  const [shown, setShown] = useState(PAGE);
  // the visible page could not be fetched, even after a few tries
  const [stuck, setStuck] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const gridWrap = useRef<HTMLDivElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const page = useRef({ size: PAGE, cols: 1 });
  const [copied, setCopied] = useState<string | null>(null);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [sheet, setSheet] = useState<null | 'filters' | 'menu'>(null);
  const [download, setDownload] = useState<DownloadTarget | null>(null);
  const recent = useLocalList('ollo-recent', 60);
  const favourites = useFavourites('ollo-favourites', 500);
  const deferredQuery = useDeferredValue(query);
  // Every screen has its own URL (lib/router.ts). Each page file prerenders its own screen
  // (`initial`), then the real address decides: /icons/animated, /illustrations/<name>, ?q=…
  const [view, setView] = useState<View>(() => routeOf(initial).view);
  // Dark mode lives inside the product only (the library, the account page and the Figma plugin page); the landing page
  // and every other page (pricing, sign-in, checkout, legal) are always light.
  const darkOk = view === 'library' || view === 'account' || view === 'connect-figma';
  const theme = darkOk ? userTheme : 'light';
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  const acct = useAccount();
  const route = useRoute();
  const [openIll, setOpenIll] = useState<string | null>(null);
  // the category in the address (/icons/category/<id>), so leaving it for /icons shows everything again
  const urlCategory = useRef<Mode | null>(null);
  useEffect(() => interceptLinks(), []);
  useEffect(() => {
    // bookmarks and emailed links from the #hash days land on their page
    const old = legacyHash(location.hash);
    if (old && !/^#\/?$/.test(location.hash)) navigate(old, true);
  }, []);
  useEffect(() => {
    const r = routeOf(route.path);
    setView((v) => {
      if (v !== r.view || r.view !== 'library') window.scrollTo(0, 0);
      return r.view;
    });
    setRouted(true);
    setSheet(null);
    if (r.view === 'library') {
      setMode(r.mode);
      setAnimated(r.mode === 'icons' && r.animated);
      setAnimatedIlls(r.mode === 'illustrations' && r.animated);
      const show = (m: Mode, id: string) => (m === 'illustrations' ? ill.setCollection : setCollection)(id);
      if (r.category) show(r.mode, r.category);
      else if (urlCategory.current && !r.animated) show(urlCategory.current, 'all');
      urlCategory.current = r.category ? r.mode : null;
      setOpenIll(r.mode === 'illustrations' ? r.item : null);
      const q = route.params.get('q') ?? (r.mode === 'icons' && r.item ? r.item.replace(/-/g, ' ') : null);
      setQuery(q ?? '');
    }
    // set again after hydration: the prerendered page's own <title> (one per route file) is restored by React
    const title = ssrTitle(route.path) ?? titleOf(r);
    document.title = title;
    const keep = new MutationObserver(() => document.title !== title && (document.title = title));
    keep.observe(document.head, { subtree: true, childList: true, characterData: true });
    return () => keep.disconnect();
  }, [route]);
  const libraryPath = (m: Mode, anim = false) => (m === 'illustrations' ? '/illustrations' : anim ? '/icons/animated' : '/icons');
  /** Shows a collection. A real category also gets its own address, to share and for search engines. */
  const openCollection = (m: Mode, id: string) => {
    (m === 'illustrations' ? ill.setCollection : setCollection)(id);
    if (IN_FIGMA || (m === 'icons' && animated) || route.path.startsWith('/home')) return;
    const own = id === 'favourites' || id === 'recent' || id === 'latest' || id === 'last5';
    if (!own) navigate(`/${m}${id === 'all' ? '' : `/category/${id}`}${query ? `?q=${encodeURIComponent(query)}` : ''}`);
  };
  const toLibrary = (m: Mode) => navigate(libraryPath(m));
  const ill = useIllustrationState();
  // /illustrations/<name> opens that illustration's details once the list is in
  useEffect(() => {
    const item = openIll && ill.items?.find((i) => i.n === openIll);
    if (!item) return;
    let live = true;
    loadIllustrationTemplates([item.n])
      .catch(() => {})
      .then(() => live && setDownload({ kind: 'illustration', item, list: ill.items ?? [], categories: ill.categories }));
    return () => {
      live = false;
    };
  }, [openIll, ill.items, ill.categories]);

  // The landing page needs only a few numbers (/v1/summary); the full index (~1.3 MB) loads for the
  // library, or in the background once the landing page has settled so "Browse" opens instantly.
  const onHome = view === 'home';
  // the illustrations page doesn't need it either: it waits until the page is idle
  const later = onHome || (view === 'library' && mode === 'illustrations');
  useEffect(() => {
    if (!routed || index) return;
    if (!later) {
      loadIndex().then(setIndex);
      return;
    }
    if (onHome) loadSummary().then(setSummary, () => {});
    let idle = 0;
    const timer = window.setTimeout(() => {
      const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
      idle = ric ? ric(() => void loadIndex().then(setIndex), { timeout: 4000 }) : window.setTimeout(() => void loadIndex().then(setIndex), 0);
    }, 5000);
    return () => {
      window.clearTimeout(timer);
      const cic = (window as unknown as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
      if (idle) (cic ?? window.clearTimeout)(idle);
    };
  }, [routed, onHome, later, index]);
  useEffect(() => {
    if (animated && !motion) loadMotion().then(setMotion);
  }, [animated, motion]);
  // One "page" = enough whole rows to fill the screen below the grid's top, plus two.
  const measure = useCallback(() => {
    const grid = gridWrap.current?.querySelector<HTMLElement>('.icon-grid');
    if (!grid) return page.current;
    const cols = Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(' ').length);
    const gap = parseFloat(getComputedStyle(grid).rowGap) || 12;
    const tileH = (grid.clientWidth - gap * (cols - 1)) / cols;
    const top = Math.max(0, grid.getBoundingClientRect().top);
    const rows = Math.max(3, Math.ceil((window.innerHeight - top) / (tileH + gap)) + 2);
    page.current = { size: cols * rows, cols };
    return page.current;
  }, []);
  const roundRows = (n: number) => Math.ceil(n / page.current.cols) * page.current.cols;
  // Reset to one page in the same render the filter changes, so the new list never draws the old
  // (possibly thousands of tiles long) length first.
  const filterKey = `${collection}|${deferredQuery}|${sort}|${mode}|${animated}|${motionKind}|${index ? 1 : 0}`;
  const [lastFilterKey, setLastFilterKey] = useState(filterKey);
  if (lastFilterKey !== filterKey) {
    setLastFilterKey(filterKey);
    setShown(page.current.size);
  }
  useEffect(() => {
    // New results start at the top. Jump there instantly: a smooth scroll back up would pass the
    // load-more sentinel on the way and pile up pages of the new list.
    const grid = gridWrap.current?.querySelector<HTMLElement>('.icon-grid');
    if (grid && grid.getBoundingClientRect().top < 0) window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    setShown(measure().size);
  }, [collection, deferredQuery, sort, mode, animated, motionKind, index, measure]);
  useEffect(() => {
    const onResize = () => {
      const p = measure();
      setShown((v) => Math.max(roundRows(v), p.size));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measure]);

  // "/" focuses the visible search field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey) return;
      const t = e.target as HTMLElement;
      if (t.closest('input,textarea,select,[contenteditable]')) return;
      const field = [...document.querySelectorAll<HTMLInputElement>('input[data-search]')].find(
        (el) => el.offsetParent !== null,
      );
      if (field) {
        e.preventDefault();
        field.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const catTitles = useMemo(() => new Map(index?.categories.map((c) => [c.id, c.title]) ?? []), [index]);
  // Build the search words in idle time once the index is here, so the first search is instant.
  useEffect(() => (index ? warmSearch(index.icons, catTitles) : undefined), [index, catTitles]);

  // A search runs in the selected collection first. When nothing there matches, it falls back to the
  // whole library (each result keeps its real category); otherwise it reports matches elsewhere.
  const searched = useMemo(() => {
    const none = { items: [] as IconEntry[], fallback: false, elsewhere: [] as IconEntry[] };
    if (!index) {
      // before the index arrives, the default view paints from the page's own first screen
      const first = hydrated ? ssrIcons(collection) : null;
      const plain = !deferredQuery.trim() && !animated && sort === 'popular';
      return first && plain ? { ...none, items: first } : none;
    }
    const scoped = collection !== 'all' && collection !== 'favourites' && collection !== 'recent';
    const q = deferredQuery.trim();
    let items = index.icons;
    if (collection === 'favourites') {
      const set = new Set(favourites.items);
      items = items.filter((i) => set.has(i.n));
    } else if (collection === 'recent') {
      const byName = new Map(items.map((i) => [i.n, i]));
      items = recent.items.map((n) => byName.get(n)).filter(Boolean) as IconEntry[];
    } else if (collection === 'latest') {
      items = items.filter((i) => i.b === index.latest);
    } else if (collection === 'last5') {
      items = items.filter((i) => i.b && i.b > index.latest - 5).sort((a, b) => (b.b ?? 0) - (a.b ?? 0));
    } else if (collection !== 'all') {
      items = items.filter((i) => i.c === collection);
    }
    if (animated) items = items.filter((i) => i.a && (motionKind === 'all' || i.m === motionKind));
    items = searchIcons(items, deferredQuery, catTitles);
    // A search keeps its relevance order; the sort menu applies to browsing.
    if (sort === 'az' && !q) items = [...items].sort((a, b) => a.t.localeCompare(b.t));
    if (!q || !scoped) return { items, fallback: false, elsewhere: [] };
    let all = index.icons;
    if (animated) all = all.filter((i) => i.a && (motionKind === 'all' || i.m === motionKind));
    const global = searchIcons(all, deferredQuery, catTitles);
    if (!items.length) return { items: global, fallback: global.length > 0, elsewhere: [] };
    const here = new Set(items.map((i) => i.n));
    return { items, fallback: false, elsewhere: global.filter((i) => !here.has(i.n)) };
  }, [index, hydrated, collection, deferredQuery, catTitles, sort, animated, motionKind, favourites.items, recent.items]);
  const list = searched.items;
  // Category counts for a search note: "Brands & Platforms (3), Social (1)".
  const topCats = (items: IconEntry[]) => {
    const m = new Map<string, number>();
    for (const i of items) m.set(i.c, (m.get(i.c) ?? 0) + 1);
    return [...m].sort((a, b) => b[1] - a[1]).slice(0, 4);
  };

  const inkHex = theme === 'dark' ? '#F4F4F5' : '#171729';
  const colourHex = colour === 'ink' ? inkHex : colour === 'custom' ? custom : SWATCHES.find((s) => s.id === colour)!.hex;
  const copyHex = colour === 'ink' ? '#171729' : colourHex;

  const showToast = useCallback((text: string) => setToast({ id: Date.now(), text }), []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(null), 2400);
    return () => clearTimeout(t);
  }, [copied]);

  // Inside the Figma plugin a click inserts a component. Same rule as the site: an account to insert,
  // and only the styles the plan opens (the API sends the others as previews).
  const insertIntoFigma = async (icon: IconEntry) => {
    if (!index || !svgs) return;
    if (!allow(isPreviewSvg(svgs[icon.n]), `insert ${icon.t}`)) return;
    const variants = [];
    for (const s of ICON_STYLES) {
      const svg = (await loadIcons([icon], s.id))[icon.n];
      if (svg && !isPreviewSvg(svg)) variants.push({ label: s.label, svg: exportIconSvg(svg, size, copyHex, index.tokens.icon.opticalStroke, icon.n) });
    }
    if (!variants.length) return;
    const pick = ICON_STYLES.find((s) => s.id === style)?.label ?? 'Regular';
    figmaInsert({ name: icon.n, title: icon.t, prop: 'Style', variants, pick, size, kind: 'icon' });
    setCopied(icon.n);
    recent.push(icon.n);
    showToast(`${icon.t} added to Figma`);
  };

  const onTile = async (icon: IconEntry) => {
    if (!svgs) return;
    if (IN_FIGMA) return insertIntoFigma(icon);
    if (animated && motion?.[icon.n]) {
      setDownload({ kind: 'icon', icon, list, format });
      return;
    }
    if (!allow(isPreviewSvg(svgs[icon.n]), `copy ${icon.t}`)) return;
    const out = exportIconSvg(svgs[icon.n], size, copyHex, index?.tokens.icon.opticalStroke ?? {}, icon.n);
    if (await copyText(out)) {
      setCopied(icon.n);
      recent.push(icon.n);
      showToast('SVG copied to clipboard');
    } else {
      showToast('Copy failed: clipboard is blocked in this browser');
    }
  };

  const total = index?.total ?? 0;
  const current =
    collection === 'all'
      ? animated
        ? 'Animated icons'
        : 'All icons'
      : collection === 'latest'
        ? 'Latest batch'
        : collection === 'last5'
          ? 'Last 5 batches'
          : collection === 'favourites'
            ? 'Favourites'
            : collection === 'recent'
              ? 'Recently used'
              : iconCategoryName(catTitles.get(collection) ?? ssrCategoryTitle(collection) ?? cap(collection));
  const visible = useMemo(() => list.slice(0, shown), [list, shown]);
  // SVGs only for the icons on screen; their chunk files load on demand.
  // Style of the SVGs currently in `svgs`. A style switch keeps the old drawings on screen until the
  // new ones arrive (no skeleton flash), then replaces them in one go.
  useEffect(() => {
    if (animated && STILL_STYLES.has(style)) setStyle('regular');
  }, [animated, style]);
  const svgStyle = useRef(style);
  // The `visible` list whose SVGs have been answered (gates the next page).
  const [drawnFor, setDrawnFor] = useState<IconEntry[] | null>(null);
  const epoch = useAssetEpoch();
  const svgEpoch = useRef(epoch);
  useEffect(() => {
    let live = true;
    // A dropped request must not end the scrolling: ask again after 0.6 s, 1.8 s and 5.4 s, then offer a button.
    const ask = async () => {
      for (let wait = 600; ; wait *= 3) {
        try {
          return await loadIcons(visible, style);
        } catch (e) {
          if (!live || wait > 5400) throw e;
          await new Promise((r) => setTimeout(r, wait));
          if (!live) throw e;
        }
      }
    };
    setStuck(false);
    ask().then((d) => {
      if (!live) return;
      const switched = svgStyle.current !== style || svgEpoch.current !== epoch;
      svgStyle.current = style;
      svgEpoch.current = epoch;
      setSvgs((prev) => (switched ? d : { ...(prev ?? {}), ...d }));
      setDrawnFor(visible);
      // Warm the next page in the background so scrolling never waits on the network.
      const next = list.slice(visible.length, visible.length + page.current.size);
      if (next.length) loadIcons(next, style).catch(() => {});
    }, () => live && setStuck(true));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, style, epoch, attempt]);
  // back online: carry on by itself
  useEffect(() => {
    if (!stuck) return;
    const again = () => setAttempt((a) => a + 1);
    window.addEventListener('online', again);
    return () => window.removeEventListener('online', again);
  }, [stuck]);
  const more = visible.length < list.length;
  // Scrolling near the end adds a page; "Load more" does the same by hand.
  // Only add a page once the grid is really drawn (index + this page's SVGs in). While the grid shows
  // its skeleton the sentinel sits right under it and would otherwise keep firing without end.
  const pageDrawn = !!index && !!svgs && drawnFor === visible;
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !more || !pageDrawn) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect(); // one page per observation; the effect re-arms after it renders
        setShown((v) => roundRows(v + page.current.size));
      },
      { rootMargin: PRELOAD_MARGIN },
    );
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [more, pageDrawn, shown]);
  const searchPlaceholder =
    mode === 'icons' ? `Search ${total ? fmt(total) : ''} icons` : `Search ${fmt(ill.items?.length ?? 0)} illustrations`;

  const modeSwitch = (cls: string) => (
    <div className={`mode-switch ${cls}`} role="tablist" aria-label="Library">
      {(['icons', 'illustrations'] as Mode[]).map((m) => (
        <button
          key={m}
          role="tab"
          aria-selected={view === 'library' && mode === m}
          className="seg seg-md"
          onClick={() => toLibrary(m)}
        >
          <UiIcon name={m === 'icons' ? 'shapes' : 'image'} size={18} />
          <span>{m === 'icons' ? 'Icons' : 'Illustrations'}</span>
        </button>
      ))}
    </div>
  );

  const searchField = (cls: string) => (
    <label className={`search ${cls}`}>
      <UiIcon name="search" size={20} className="search-icon" />
      <input
        data-search
        type="search"
        value={query}
        onChange={(e) => (setQuery(e.target.value), setParam('q', e.target.value.trim() || null))}
        placeholder={searchPlaceholder}
        aria-label={mode === 'icons' ? 'Search icons' : 'Search illustrations'}
      />
      {query ? (
        <button className="search-clear" aria-label="Clear search" onClick={() => (setQuery(''), setParam('q', null))}>
          <UiIcon name="close" size={16} />
        </button>
      ) : (
        <kbd>/</kbd>
      )}
    </label>
  );

  const styleChips = (
    <div className="chip-group" role="radiogroup" aria-label="Style">
      {ICON_STYLES.map((s) => (
        <button
          key={s.id}
          role="radio"
          aria-checked={style === s.id}
          className="chip"
          onClick={() => {
            setStyle(s.id);
          }}
        >
          {style === s.id && <UiIcon name="check" size={16} />}
          {s.label}
          {PRO_STYLES.has(s.id) && <span className="badge-pro">PRO</span>}
        </button>
      ))}
    </div>
  );

  // The toggle names where it takes you: "Animated" on the static grid, "Flat icons" on the
  // animated grid. The switch itself is on (blue) while animated icons show, off for flat icons.
  // Fill and Duotone have no motion: the switch is off and disabled while one of them is picked.
  const noMotion = !animated && STILL_STYLES.has(style);
  const animatedSwitch = (
    <button
      className="switch"
      role="switch"
      aria-checked={animated}
      disabled={noMotion}
      onClick={() => navigate(libraryPath('icons', !animated))}
      title={noMotion ? 'Animated icons come in Light, Regular and Bold' : animated ? 'Back to flat (static) icons' : 'Show animated icons'}
    >
      <span className="track" aria-hidden="true">
        <span className="thumb" />
      </span>
      {animated ? 'Flat icons' : 'Animated'}
    </button>
  );

  const motionChips = (
    <div className="chip-group" role="radiogroup" aria-label="Motion">
      {MOTION_KINDS.map((k) => (
        <button
          key={k.id}
          role="radio"
          aria-checked={motionKind === k.id}
          className="chip"
          onClick={() => setMotionKind(k.id)}
        >
          {motionKind === k.id && <UiIcon name="check" size={16} />}
          {k.label}
        </button>
      ))}
    </div>
  );


  const formatSelect = (
    <Select label="Format" small value={format} onChange={(v) => setFormat(v as AnimFormat)}>
      {ANIM_FORMATS.map((f) => (
        <option key={f.id} value={f.id}>
          {f.label}
        </option>
      ))}
    </Select>
  );

  const swatches = (
    <div className="swatches" role="radiogroup" aria-label="Colour">
      {SWATCHES.map((s) => (
        <button
          key={s.id}
          role="radio"
          aria-checked={colour === s.id}
          aria-label={s.label}
          className="swatch"
          style={{ ['--sw' as string]: s.id === 'ink' ? 'var(--color-asset-ink)' : s.hex }}
          onClick={() => setColour(s.id)}
        />
      ))}
      <label
        className={`swatch-custom icon-btn icon-btn-sm${colour === 'custom' ? ' is-on' : ''}`}
        aria-label="Custom colour"
        style={{ ['--sw' as string]: custom }}
      >
        <UiIcon name="plus" size={16} />
        <input
          type="color"
          value={custom}
          onChange={(e) => {
            setCustom(e.target.value.toUpperCase());
            setColour('custom');
          }}
        />
      </label>
    </div>
  );

  const sizeSelect = (
    <Select label="Size" small value={String(size)} onChange={(v) => setSize(Number(v))}>
      {ICON_SIZES.map((s) => (
        <option key={s} value={s}>
          {s} px
        </option>
      ))}
    </Select>
  );

  const sortSelect = (cls = '') => (
    <Select label="Sort" className={cls} value={sort} onChange={(v) => setSort(v as Sort)}>
      <option value="popular">Most popular</option>
      <option value="az">Name A–Z</option>
    </Select>
  );

  const latest = index?.latest ?? 0;
  const batchNote =
    collection === 'latest'
      ? `Batch ${latest}${index?.batchDate[latest] ? ` · ${index.batchDate[latest]}` : ''} · `
      : collection === 'last5'
        ? `Batches ${latest - 4}–${latest} · `
        : '';

  const collectionRow = (id: string, label: string, count: number | null, icon?: Parameters<typeof UiIcon>[0]['name'], badge?: string) => (
    <button
      key={id}
      className="coll"
      aria-current={collection === id ? 'true' : undefined}
      onClick={() => {
        openCollection('icons', id);
        setSheet(null);
      }}
    >
      {icon && <UiIcon name={icon} size={18} />}
      <span className="coll-label">{label}</span>
      {badge && <span className="badge-new">{badge}</span>}
      {count !== null && <span className="coll-count">{fmt(count)}</span>}
    </button>
  );

  return (
    <div className="app">
      {view === 'home' && (
        <Landing
          theme={theme}
          toggleTheme={toggleTheme}
          summary={summary ?? (index && { total: index.total, latest: index.latest, latestCount: index.icons.filter((i) => i.b === index.latest).length })}
          illustrations={ill.items}
          industries={ill.categories}
          onToast={showToast}
          onSearch={(q, m) => navigate(`${m === 'illustrations' ? '/illustrations' : m === 'animated' ? '/icons/animated' : '/icons'}${q ? `?q=${encodeURIComponent(q)}` : ''}`)}
        />
      )}
      {view !== 'home' && !isLegalView(view) && (!isAccountView(view) || view === 'account') && (
      <header className="header">
        <div className="header-left">
          <a href="/" className="logo-link" aria-label="ollo home">
            <Logo />
          </a>
          {modeSwitch('only-wide')}
        </div>
        <div className="header-center only-desktop">{searchField('search-header')}</div>
        <div className="header-spacer only-compact" />
        <nav className="header-right">
          <a className="btn btn-ghost btn-sm only-desktop" href="/pricing" aria-current={view === 'subscribe' ? 'page' : undefined}>
            Pricing
          </a>
          {!IN_FIGMA && (
            <a className="btn btn-ghost btn-sm only-desktop" href="/connect-figma">
              Figma plugin
            </a>
          )}
          {darkOk && (
          <button
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            <UiIcon name={theme === 'dark' ? 'sun' : 'moon'} size={20} />
          </button>
          )}
          <span className="header-gap only-desktop" />
          {acct ? (
            <a className="avatar header-avatar" href="/account" aria-label={`Account: ${acct.name}`} title={acct.name}>
              {initials(acct.name)}
            </a>
          ) : (
            <a className="btn btn-outline btn-md only-desktop" href="/signin">
              Sign in
            </a>
          )}
          {acct?.plan !== 'lifetime' && (
            <a className="btn btn-primary btn-md only-wide" href="/pricing" aria-current={view === 'subscribe' ? 'page' : undefined}>
              <UiIcon name="sparkle" size={20} />
              {acct?.plan === 'pro' ? 'Get Lifetime' : 'Get Pro'}
            </a>
          )}
          <button className="icon-btn only-compact" aria-label="Menu" onClick={() => setSheet('menu')}>
            <UiIcon name="menu" size={20} />
          </button>
        </nav>
      </header>
      )}

      {view === 'home' ? null : isAccountView(view) ? (
        <AccountScreens
          view={view}
          theme={theme}
          iconCount={total}
          illustrationCount={ill.items?.length ?? 0}
          onToast={showToast}
        />
      ) : view === 'notfound' ? (
        <NotFound />
      ) : isLegalView(view) ? (
        <LegalPage view={view} />
      ) : view !== 'library' ? (
        <main className="pricing-page" id="main">
          <PricingBlock
            as="h1"
            actions={{
              free: { onClick: () => navigate('/icons'), current: acct?.plan === 'free' },
              pro: { onClick: () => navigate('/checkout?plan=pro'), current: acct?.plan === 'pro', included: acct?.plan === 'lifetime' },
              lifetime: { onClick: () => navigate('/checkout?plan=lifetime'), current: acct?.plan === 'lifetime' },
            }}
          />
        </main>
      ) : (
      <>
      <div className="top-controls only-phone">
        {modeSwitch('mode-switch-full')}
        {searchField('search-phone')}
      </div>

      <div className="body">
        <aside className="sidebar only-desktop" aria-label="Collections">
          <div className="side-scroll">
          {mode === 'icons' ? (
            <>
              <p className="side-label">COLLECTIONS</p>
              {collectionRow('all', 'All icons', total, 'grid')}
              {index?.categories.map((c) => collectionRow(c.id, c.title, c.count))}
              <p className="side-label">YOUR LIBRARY</p>
              {collectionRow('favourites', 'Favourites', favourites.items.length, 'heart')}
              {collectionRow('recent', 'Recently used', recent.items.length, 'star')}
            </>
          ) : (
            <>
              <IllustrationSidebar s={ill} onPick={(id) => openCollection('illustrations', id)} />
              <p className="side-label">YOUR LIBRARY</p>
              {collectionRow('favourites', 'Favourites', favourites.items.length, 'heart')}
              {collectionRow('recent', 'Recently used', recent.items.length, 'star')}
            </>
          )}
          </div>
          {!IN_FIGMA && (
          <div className="promo">
            <div>
              <p className="promo-title">Use it inside Figma</p>
              <p className="promo-text">Drag any icon or illustration straight onto your canvas.</p>
            </div>
            <a className="btn btn-primary btn-sm" href="/connect-figma">
              <UiIcon name="arrow-up-right" size={16} />
              Coming soon
            </a>
          </div>
          )}
        </aside>

        <main className="main" id="main">
          {mode === 'icons' ? (
            <>
              <div className="compact-controls only-compact">
                {searchField('search-tablet only-tablet')}
                <div className="chip-scroll" role="group" aria-label="Collections">
                  <button className="chip" aria-pressed={collection === 'all'} onClick={() => openCollection('icons', 'all')}>
                    All icons · {fmt(total)}
                  </button>
                  {index?.categories.map((c) => (
                    <button
                      key={c.id}
                      className="chip"
                      aria-pressed={collection === c.id}
                      onClick={() => openCollection('icons', c.id)}
                    >
                      {c.title}
                    </button>
                  ))}
                </div>
              </div>

              <div className="title-row">
                <div className="title">
                  <h1>{current}</h1>
                  <p className="only-desktop">
                    {animated
                      ? `${batchNote}${fmt(list.length)} icons with motion. Download as Lottie, .lottie, GIF or animated SVG`
                      : `${batchNote}${index || list.length ? `${fmt(list.length)} ${list.length === 1 ? 'icon' : 'icons'}` : 'Icons'}${deferredQuery ? ` for “${deferredQuery}”` : ''}, every one in Light, Regular, Bold, Fill and Duotone`}
                  </p>
                  <p className="only-tablet">{batchNote}{fmt(list.length)} icons · 5 styles each</p>
                  <p className="only-phone result-count">{fmt(list.length)} icons · 5 styles</p>
                </div>
                {!animated && (
                <div className="segmented only-desktop" aria-label="View">
                  <span className="seg seg-sm" aria-selected="true">
                    <UiIcon name="grid" size={16} />
                    Grid
                  </span>
                </div>
                )}
                {!animated && (
                <div className="segmented segmented-tight only-desktop" role="radiogroup" aria-label="Tile size">
                  {(['S', 'M', 'L'] as TileSize[]).map((t) => (
                    <button
                      key={t}
                      role="radio"
                      aria-checked={tile === t}
                      aria-selected={tile === t}
                      className="seg seg-sm"
                      onClick={() => setTile(t)}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                )}
                <button className="btn btn-outline btn-md only-tablet" onClick={() => setSheet('filters')}>
                  <UiIcon name="sliders" size={20} />
                  Filters
                </button>
                <button className="btn btn-outline btn-sm only-phone" onClick={() => setSheet('filters')}>
                  <UiIcon name="sliders" size={16} />
                  Filters
                </button>
                {sortSelect('only-wide')}
              </div>

              {animated ? (
              <div className="filter-bar only-desktop">
                {motionChips}
                <span className="divider" />
                {animatedSwitch}
                <span className="divider" />
                <span className="filter-label">Colour</span>
                {swatches}
                <span className="grow" />
                <span className="filter-label">Format</span>
                {formatSelect}
              </div>
              ) : (
              <div className="filter-bar only-desktop">
                <span className="filter-label">Style</span>
                {styleChips}
                <span className="divider" />
                {animatedSwitch}
                <span className="divider" />
                <span className="filter-label">Colour</span>
                {swatches}
                <span className="grow" />
                <span className="filter-label">Size</span>
                {sizeSelect}
              </div>
              )}

              {deferredQuery.trim() && (searched.fallback || searched.elsewhere.length > 0) && (
                <div className="search-note" role="status">
                  <UiIcon name="search" size={16} />
                  <span>
                    {searched.fallback ? (
                      <>
                        Nothing for “{deferredQuery.trim()}” in {current}. Showing {fmt(list.length)} from all categories:
                      </>
                    ) : (
                      <>
                        {fmt(searched.elsewhere.length)} more {searched.elsewhere.length === 1 ? 'match' : 'matches'} in other categories:
                      </>
                    )}
                  </span>
                  {topCats(searched.fallback ? list : searched.elsewhere).map(([c, n]) => (
                    <button key={c} className="chip chip-sm" onClick={() => setCollection(c)}>
                      {catTitles.get(c) ?? c} <span className="coll-count">{fmt(n)}</span>
                    </button>
                  ))}
                  {!searched.fallback && (
                    <button className="text-link" onClick={() => setCollection('all')}>
                      Search all icons
                    </button>
                  )}
                </div>
              )}
              <div ref={gridWrap}>
              <IconGrid
                icons={visible}
                svgs={svgs}
                motion={animated ? motion : null}
                autoplay={autoplay}
                animatedOpen={isPaidPlan(acct)}
                colourHex={colourHex}
                tile={tile}
                copied={copied}
                onTile={onTile}
                catTitle={(c) => catTitles.get(c) ?? c}
                loading={!svgs || (!index && !list.length)}
                emptyLabel={
                  collection === 'favourites'
                    ? 'No favourites yet.'
                    : collection === 'recent'
                      ? 'Icons you copy will show up here.'
                      : `No icons match “${deferredQuery}”.`
                }
              />
              </div>
              <div ref={sentinel} aria-hidden="true" />

              {list.length > 0 && (
                <div className="load-more">
                  <span>
                    Showing {fmt(visible.length)} of {fmt(list.length)} {animated ? 'animated icons' : 'icons'}
                  </span>
                  {stuck ? (
                    <button className="btn btn-outline btn-sm" onClick={() => setAttempt((a) => a + 1)}>
                      Connection dropped. Try again
                    </button>
                  ) : (
                    more && (
                      <button className="btn btn-outline btn-sm" disabled={!pageDrawn} onClick={() => setShown((v) => roundRows(v + page.current.size))}>
                        {pageDrawn ? 'Load more' : 'Loading…'}
                      </button>
                    )
                  )}
                </div>
              )}
            </>
          ) : (
            <Illustrations
              s={ill}
              heading={animatedIlls ? 'Animated illustrations' : undefined}
              query={deferredQuery}
              searchField={searchField('search-tablet only-tablet')}
              openFilters={() => setSheet('filters')}
              onOpen={(t) => setDownload(t)}
              onToast={showToast}
              theme={theme}
            />
          )}
        </main>
      </div>

      </>
      )}

      {sheet && (
        <Sheet title={sheet === 'menu' ? 'Menu' : 'Filters'} onClose={() => setSheet(null)}>
          {sheet === 'filters' && mode === 'icons' ? (
            <div className="sheet-filters">
              <div className="sheet-group">{animatedSwitch}</div>
              {animated ? (
                <>
                  <div className="sheet-group">
                    <span className="filter-label">Motion</span>
                    {motionChips}
                  </div>
                  <div className="sheet-group sheet-row">
                    <span className="filter-label">Format</span>
                    {formatSelect}
                  </div>
                </>
              ) : (
                <div className="sheet-group">
                  <span className="filter-label">Style</span>
                  {styleChips}
                </div>
              )}
              <div className="sheet-group">
                <span className="filter-label">Colour</span>
                {swatches}
              </div>
              {!animated && (
                <div className="sheet-group sheet-row">
                  <span className="filter-label">Size</span>
                  {sizeSelect}
                </div>
              )}
              <div className="sheet-group sheet-row only-phone">
                <span className="filter-label">Sort</span>
                {sortSelect()}
              </div>
            </div>
          ) : sheet === 'filters' ? (
            <IllustrationFilters s={ill} site={theme} />
          ) : (
            <div className="sheet-menu">
              <a className="btn btn-ghost btn-md" href="/pricing" aria-current={view === 'subscribe' ? 'page' : undefined}>
                Pricing
              </a>
              {!IN_FIGMA && (
                <a className="btn btn-ghost btn-md" href="/connect-figma">
                  Figma plugin
                </a>
              )}
              {mode === 'icons' && (
                <>
                  <p className="side-label">YOUR LIBRARY</p>
                  {collectionRow('favourites', 'Favourites', favourites.items.length, 'heart')}
                  {collectionRow('recent', 'Recently used', recent.items.length, 'star')}
                </>
              )}
              <div className="sheet-actions">
                <a className="btn btn-outline btn-md" href={acct ? '/account' : '/signin'}>
                  {acct ? 'Account' : 'Sign in'}
                </a>
                {acct?.plan !== 'lifetime' && (
                  <a className="btn btn-primary btn-md" href="/pricing" aria-current={view === 'subscribe' ? 'page' : undefined}>
                    <UiIcon name="sparkle" size={20} />
                    {acct?.plan === 'pro' ? 'Get Lifetime' : 'Get Pro'}
                  </a>
                )}
              </div>
            </div>
          )}
        </Sheet>
      )}

      {download && (
        <DownloadModal
          target={download}
          theme={theme}
          opticalStroke={index?.tokens.icon.opticalStroke ?? {}}
          onClose={() => {
            setDownload(null);
            if (openIll) navigate('/illustrations', true);
          }}
          onToast={showToast}
          onFavourite={(n) => favourites.toggle(n)}
          isFavourite={(n) => favourites.items.includes(n)}
        />
      )}

      <GateDialog navigate={navigate} />
      <div className="toast-region" role="status" aria-live="polite">
        {toast && (
          <div className="toast" key={toast.id}>
            <span className="toast-ok">
              <UiIcon name="check" size={16} strokeWidth={2} />
            </span>
            {toast.text}
          </div>
        )}
      </div>
    </div>
  );
}

function IconGrid({
  icons,
  svgs,
  motion,
  autoplay,
  animatedOpen,
  colourHex,
  tile,
  copied,
  onTile,
  catTitle,
  loading,
  emptyLabel,
}: {
  icons: IconEntry[];
  svgs: Record<string, string> | null;
  motion: Record<string, MotionSpec> | null;
  autoplay: boolean;
  /** the plan opens every animated icon, not only the free set */
  animatedOpen: boolean;
  colourHex: string;
  tile: TileSize;
  copied: string | null;
  onTile: (i: IconEntry) => void;
  catTitle?: (c: string) => string;
  loading: boolean;
  emptyLabel: string;
}) {
  const [hover, setHover] = useState<string | null>(null);
  // Stable click handler so memoised tiles don't re-render when the parent does.
  const onTileRef = useRef(onTile);
  onTileRef.current = onTile;
  const click = useCallback((i: IconEntry) => onTileRef.current(i), []);
  if (loading) {
    return (
      <div className={`icon-grid tile-${tile}`} aria-busy="true">
        {Array.from({ length: 36 }, (_, i) => (
          <div key={i} className="icon-tile is-skeleton" />
        ))}
      </div>
    );
  }
  if (!icons.length) return <p className="empty">{emptyLabel}</p>;
  const px = TILE_ICON[tile];
  return (
    <ul className={`icon-grid tile-${tile}`} role="list">
      {icons.map((i) => {
        const spec = motion?.[i.n];
        return (
          <IconTile
            key={i.n}
            icon={i}
            svg={svgs?.[i.n]}
            spec={spec}
            pro={!!spec && !animatedOpen && !isFreeAnimated(i.n)}
            playing={!!spec && (autoplay || hover === i.n)}
            colourHex={colourHex}
            px={px}
            copied={copied === i.n}
            title={catTitle ? `${i.t} · ${catTitle(i.c)}` : i.t}
            onTile={click}
            onHover={setHover}
          />
        );
      })}
    </ul>
  );
}

/** One grid tile. Memoised: a page load, hover or copy re-renders only the tiles whose props changed. */
const IconTile = memo(function IconTile({
  icon: i,
  svg,
  spec,
  pro,
  playing,
  colourHex,
  px,
  copied,
  title,
  onTile,
  onHover,
}: {
  icon: IconEntry;
  svg?: string;
  spec?: MotionSpec;
  pro: boolean;
  playing: boolean;
  colourHex: string;
  px: number;
  copied: boolean;
  title: string;
  onTile: (i: IconEntry) => void;
  onHover: (n: string | null) => void;
}) {
  // Building the animated SVG is costly; do it once per icon/colour/size, not on every render.
  const animated = useMemo(() => (svg && spec && playing ? svgDataUrl(animatedIconSvg(svg, spec, colourHex, px)) : null), [svg, spec, playing, colourHex, px]);
  const inner = useMemo(() => (svg ? { __html: svg } : null), [svg]);
  const locked = pro || isPreviewSvg(svg);
  return (
    <li>
      <button
        className={`icon-tile${copied ? ' is-copied' : ''}`}
        onClick={() => onTile(i)}
        title={title}
        aria-label={spec ? `${i.t}${locked ? ', Pro' : ''}, open download options` : locked ? `${i.t}, Pro` : `Copy ${i.t} SVG`}
        style={{ color: colourHex, ['--px' as string]: `${px}px` }}
        onMouseEnter={spec ? () => onHover(i.n) : undefined}
        onMouseLeave={spec ? () => onHover(null) : undefined}
      >
        {animated ? (
          // An <img> isolates each icon's keyframes from the others.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={animated} width={px} height={px} alt="" />
        ) : inner ? (
          <span className="icon-svg" dangerouslySetInnerHTML={inner} />
        ) : null}
        {locked && !copied && (
          <span className="tile-lock" aria-hidden="true">
            <UiIcon name="lock" size={12} />
          </span>
        )}
        {copied && (
          <span className="tile-check" aria-hidden="true">
            <UiIcon name="check" size={14} strokeWidth={2} />
          </span>
        )}
      </button>
    </li>
  );
});



export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    ref.current?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="scrim" onClick={onClose}>
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        ref={ref}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="icon-btn" aria-label="Close" onClick={onClose}>
            <UiIcon name="close" size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
