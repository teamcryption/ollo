'use client';
// Illustrations screen (Figma 33:4883 desktop, 38:11748 tablet, 36:8623 phone).
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { useAccount } from '@/lib/account';
import { allow, isPaidPlan } from '@/lib/gate';
import { useAssetEpoch } from '@/lib/libraryIcons';
import { fmt, isPreviewSvg, ssrIllustrations, loadIllustrations, loadIllustrationTemplates, searchIcons, svgDataUrl, type Category, type Illustration } from '@/lib/data';
import { useIllustrationTemplates, useNearViewport } from '@/lib/lazy';
import { THEME_BG, illustrationSvg, type IllTheme } from '@/lib/illustration';
import { liveFigmaParts } from '@/lib/live-export';
import type { LiveMode } from '@/lib/hairline';
import { LiveIllustration } from './LiveIllustration';
import { FIGMA_TEST_SWITCH, IN_FIGMA, figmaInsert, figmaPro, type FigmaVariant, onFigmaPlan } from '@/lib/figma';
import { nameSvg } from '@/lib/data';
import type { Theme } from '@/lib/hooks';
import { UiIcon } from './ui-icons';
import type { DownloadTarget } from './DownloadModal';
import { Select } from './shared';
import { CreateConcept } from './CreateConcept';
import { Roll } from '@/lib/motion';

type IllType = 'stroke' | 'fill' | 'duotone';
type Kind = 'all' | 'static' | 'interactive' | 'scroll';
const KINDS: { id: Kind; label: string; short?: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'static', label: 'Static' },
  { id: 'interactive', label: 'Interactive' },
  { id: 'scroll', label: 'Scroll' },
];
const COLOURS = [
  { id: 'ink', label: 'Ink', hex: '' },
  { id: 'royal', label: 'Royal blue', hex: '#3A57FF' },
  { id: 'red', label: 'Red', hex: '#E5484D' },
  { id: 'amber', label: 'Amber', hex: '#F5A524' },
  { id: 'pink', label: 'Pink', hex: '#E93D82' },
];
// Category ids from the illustration meta → industry names for the Collections panel.
const INDUSTRY: Record<string, string> = {
  technology: 'SaaS & Tech',
  business: 'Marketing & Analytics',
  commerce: 'E-commerce',
  security: 'Security',
  finance: 'Finance & Fintech',
  health: 'Healthcare',
  education: 'Education',
  travel: 'Travel',
  food: 'Food & Delivery',
  logistics: 'Logistics',
  energy: 'Energy',
  realestate: 'Real Estate',
  agriculture: 'Agriculture',
  fitness: 'Fitness',
  design: 'Design',
  media: 'Media & Events',
  science: 'Science',
  construction: 'Construction',
  automotive: 'Automotive',
  fashion: 'Fashion & Retail',
  hospitality: 'Hospitality',
  marketing: 'Marketing',
  office: 'Office & Legal',
  gaming: 'Gaming',
  government: 'Government',
  home: 'Home & Living',
  transport: 'Transport',
  manufacturing: 'Manufacturing',
  music: 'Music',
  pets: 'Pets',
  sports: 'Sports',
  kids: 'Kids & Toys',
  space: 'Space',
  outdoors: 'Outdoors',
};
/** Tiles added per page as the grid scrolls (plus their templates, in one request). */
const ILL_PAGE = 24;

/** Kinds that run the illustration live instead of showing its still. */
const isLive = (k: Kind): k is 'interactive' | 'scroll' => k === 'interactive' || k === 'scroll';

export function useIllustrationState() {
  const [items, setItems] = useState<Illustration[] | null>(null);
  const [collection, setCollection] = useState('all');
  const [kind, setKind] = useState<Kind>('all');
  const [type, setType] = useState<IllType>('stroke');
  const [colour, setColour] = useState('ink');
  const [custom, setCustom] = useState('#3A57FF');
  const [theme, setTheme] = useState<'auto' | IllTheme>('auto');
  const [sort, setSort] = useState<'popular' | 'az'>('popular');
  const [creating, setCreating] = useState(false);
  const epoch = useAssetEpoch();
  useEffect(() => {
    // the first page the server put in the page paints at once; the full list replaces it
    if (epoch === 0) setItems((cur) => cur ?? ssrIllustrations());
    loadIllustrations().then(setItems);
  }, [epoch]);
  const categories: Category[] = useMemo(() => {
    const c = new Map<string, number>();
    for (const i of items ?? []) c.set(i.c, (c.get(i.c) ?? 0) + 1);
    return [...c].map(([id, count]) => ({ id, title: INDUSTRY[id] ?? id[0].toUpperCase() + id.slice(1), count }));
  }, [items]);
  return {
    items, collection, setCollection, kind, setKind, type, setType,
    colour, setColour, custom, setCustom, theme, setTheme, sort, setSort, categories, creating, setCreating,
  };
}
export type IllState = ReturnType<typeof useIllustrationState>;

export function IllustrationSidebar({ s }: { s: IllState }) {
  const total = s.items?.length ?? 0;
  const row = (id: string, label: string, n: number, icon?: boolean) => (
    <button key={id} className="coll" aria-current={s.collection === id ? 'true' : undefined} onClick={() => s.setCollection(id)}>
      {icon && <UiIcon name="grid" size={18} />}
      <span className="coll-label">{label}</span>
      <span className="coll-count">{fmt(n)}</span>
    </button>
  );
  return (
    <>
      <p className="side-label">INDUSTRIES</p>
      {row('all', 'All illustrations', total, true)}
      {s.categories.map((c) => row(c.id, c.title, c.count))}
    </>
  );
}

function StyleChips({ s }: { s: IllState }) {
  return (
    <div className="chip-group" role="radiogroup" aria-label="Style">
      {(['stroke', 'fill', 'duotone'] as IllType[]).map((t) => (
        <button key={t} role="radio" aria-checked={s.type === t} className="chip" onClick={() => s.setType(t)}>
          {t[0].toUpperCase() + t.slice(1)}
        </button>
      ))}
    </div>
  );
}

function Colours({ s }: { s: IllState }) {
  return (
    <div className="swatches" role="radiogroup" aria-label="Colours">
      {COLOURS.map((c) => (
        <button
          key={c.id}
          role="radio"
          aria-checked={s.colour === c.id}
          aria-label={c.label}
          className="swatch"
          style={{ ['--sw' as string]: c.hex || 'var(--color-asset-ink)' }}
          onClick={() => s.setColour(c.id)}
        />
      ))}
      <label className={`swatch-custom icon-btn icon-btn-sm${s.colour === 'custom' ? ' is-on' : ''}`} aria-label="Custom colour" style={{ ['--sw' as string]: s.custom }}>
        <UiIcon name="plus" size={16} />
        <input type="color" value={s.custom} onChange={(e) => (s.setCustom(e.target.value.toUpperCase()), s.setColour('custom'))} />
      </label>
    </div>
  );
}

/** Opens the Create panel: users describe a scene the library doesn't have yet. */
function CreateButton({ s, block }: { s: IllState; block?: boolean }) {
  return (
    <button className={`btn btn-primary btn-sm create-btn${block ? ' btn-block' : ''}`} onClick={() => s.setCreating(true)}>
      <UiIcon name="sparkle" size={16} />
      <Roll text="Create your own" />
    </button>
  );
}

export function IllustrationFilters({ s, site }: { s: IllState; site: Theme }) {
  return (
    <div className="sheet-filters">
      <div className="sheet-group">
        <span className="filter-label">Style</span>
        <StyleChips s={s} />
      </div>
      <div className="sheet-group">
        <span className="filter-label">Colours</span>
        <Colours s={s} />
      </div>
      <div className="sheet-group">
        <span className="filter-label">Can’t find it?</span>
        <CreateButton s={s} block />
      </div>
    </div>
  );
}

export function Illustrations({
  s,
  query,
  searchField,
  openFilters,
  onToast,
  onOpen,
  theme,
}: {
  s: IllState;
  query: string;
  searchField: React.ReactNode;
  openFilters: () => void;
  onOpen: (t: DownloadTarget) => void;
  onToast?: (t: string) => void;
  theme: Theme;
}) {
  const [tile, setTile] = useState<'S' | 'M' | 'L'>('M');
  const all = s.items ?? [];
  const liveCount = all.filter((i) => i.live).length;
  const kindCount = (k: Kind) => (k === 'all' || k === 'static' ? all.length : isLive(k) ? liveCount : 0);
  // A search in one industry with no hits falls back to every industry, like icons do.
  const searched = useMemo(() => {
    const titles = new Map(s.categories.map((c) => [c.id, c.title]));
    const pick = (inIndustry: boolean) => {
      let l = s.items ?? [];
      if (inIndustry && s.collection !== 'all') l = l.filter((i) => i.c === s.collection);
      if (isLive(s.kind)) l = l.filter((i) => i.live);
      // Same relevance search as icons: names, titles, tags, industry, plurals and synonyms.
      if (query.trim()) l = searchIcons(l, query, titles);
      else if (s.sort === 'az') l = [...l].sort((a, b) => a.t.localeCompare(b.t));
      return l;
    };
    const here = pick(true);
    if (!query.trim() || s.collection === 'all') return { list: here, fallback: false, elsewhere: 0 };
    const everywhere = pick(false);
    if (!here.length) return { list: everywhere, fallback: everywhere.length > 0, elsewhere: 0 };
    return { list: here, fallback: false, elsewhere: everywhere.length - here.length };
  }, [s.items, s.collection, s.kind, s.sort, s.categories, query]);
  const list = searched.list;

  // Page by page: a filter change starts over at one page; scrolling near the end adds the next.
  const listKey = `${s.collection}|${s.kind}|${s.sort}|${query}|${s.items ? s.items.length : 0}`;
  const [shown, setShown] = useState(ILL_PAGE);
  const [lastKey, setLastKey] = useState(listKey);
  if (lastKey !== listKey) {
    setLastKey(listKey);
    setShown(ILL_PAGE);
  }
  const visible = useMemo(() => list.slice(0, shown), [list, shown]);
  const more = visible.length < list.length;
  // this page's templates and the next page's, in one request
  useEffect(() => {
    if (!s.items) return;
    loadIllustrationTemplates(list.slice(0, shown + ILL_PAGE).map((i) => i.n), [s.type]).catch(() => {});
  }, [list, shown, s.items, s.type]);
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !more) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        setShown((v) => v + ILL_PAGE);
      },
      { rootMargin: '0px 0px 900px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [more, shown, listKey]);
  const account = useAccount();
  const [testPro, setTestPro] = useState(figmaPro());
  useEffect(() => (FIGMA_TEST_SWITCH ? onFigmaPlan(setTestPro) : undefined), []);
  // the owner build's Pro test switch counts as a paid plan here
  const paid = isPaidPlan(account) || (FIGMA_TEST_SWITCH && testPro);

  const effTheme: IllTheme = s.theme === 'auto' ? theme : s.theme;
  const hex = s.colour === 'ink' ? null : s.colour === 'custom' ? s.custom : COLOURS.find((c) => c.id === s.colour)!.hex;
  const title = s.collection === 'all' ? 'All illustrations' : (s.categories.find((c) => c.id === s.collection)?.title ?? '');
  const total = all.length;

  return (
    <>
      <div className="compact-controls only-compact">
        {searchField}
        <div className="chip-scroll" role="group" aria-label="Kind">
          {KINDS.map((k) => (
            <button key={k.id} className="chip" aria-pressed={s.kind === k.id} onClick={() => s.setKind(k.id)}>
              {k.id === 'all' ? `All · ${fmt(total)}` : k.label}
            </button>
          ))}
        </div>
        <div className="mode-switch ill-type-seg only-phone" role="radiogroup" aria-label="Style">
          {(['stroke', 'fill', 'duotone'] as IllType[]).map((t) => (
            <button key={t} role="radio" aria-checked={s.type === t} aria-selected={s.type === t} className="seg seg-sm" onClick={() => s.setType(t)}>
              {t[0].toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="title-row">
        <div className="title">
          <h1>{title}</h1>
          <p className="only-desktop">{fmt(list.length)} isometric illustrations in Stroke, Fill and Duotone, still or animated</p>
          <p className="only-tablet">{fmt(list.length)} illustrations</p>
          <p className="only-phone result-count">{fmt(list.length)} illustrations</p>
        </div>
        <div className="segmented segmented-tight only-desktop" role="radiogroup" aria-label="Tile size">
          {(['S', 'M', 'L'] as const).map((t) => (
            <button key={t} role="radio" aria-checked={tile === t} aria-selected={tile === t} className="seg seg-sm" onClick={() => setTile(t)}>
              {t}
            </button>
          ))}
        </div>
        <button className="btn btn-outline btn-md only-tablet" onClick={openFilters}>
          <UiIcon name="sliders" size={20} />
          Filters
        </button>
        <button className="btn btn-outline btn-sm only-phone" onClick={openFilters}>
          <UiIcon name="sliders" size={16} />
          Filters
        </button>
        <Select label="Sort" className="only-wide" value={s.sort} onChange={(v) => s.setSort(v as 'popular' | 'az')}>
          <option value="popular">Most popular</option>
          <option value="az">Name A–Z</option>
        </Select>
      </div>

      <div className="kind-tabs only-desktop" role="tablist" aria-label="Kind">
        {KINDS.slice(0, 5).map((k) => (
          <button key={k.id} role="tab" aria-selected={s.kind === k.id} className="kind-tab" onClick={() => s.setKind(k.id)}>
            {k.label} <span className="mono">{fmt(kindCount(k.id))}</span>
          </button>
        ))}
      </div>

      {query.trim() && (searched.fallback || searched.elsewhere > 0) && (
        <div className="search-note" role="status">
          <UiIcon name="search" size={16} />
          <span>
            {searched.fallback
              ? `Nothing for “${query.trim()}” in ${title}. Showing ${fmt(list.length)} from all industries.`
              : `${fmt(searched.elsewhere)} more in other industries.`}
          </span>
          {!searched.fallback && (
            <button className="text-link" onClick={() => s.setCollection('all')}>
              Search all illustrations
            </button>
          )}
        </div>
      )}

      <div className="filter-bar only-desktop">
        <span className="filter-label">Style</span>
        <StyleChips s={s} />
        <span className="divider" />
        <span className="filter-label">Colours</span>
        <Colours s={s} />
        <span className="grow" />
        <CreateButton s={s} />
      </div>
      {s.creating && s.items && (
        <CreateConcept
          items={s.items}
          categories={s.categories}
          theme={effTheme}
          onClose={() => s.setCreating(false)}
          onPick={(item) => (s.setCreating(false), onOpen({ kind: 'illustration', item, list: s.items ?? [], categories: s.categories }))}
        />
      )}

      {!s.items ? (
        <div className={`ill-grid tile-${tile}`} aria-busy="true">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="ill-card">
              <div className="ill-tile is-skeleton" />
            </div>
          ))}
        </div>
      ) : list.length ? (
        <ul className={`ill-grid tile-${tile}`} role="list">
          {visible.map((item) => (
            <li key={item.n}>
              <IllCard
                item={item}
                // a live figure is the asset itself: free ones for everyone, the rest with a plan
                live={isLive(s.kind) && item.live && (paid || item.f) ? s.kind : null}
                canPlay={paid || !!item.f}
                animate={s.kind !== 'static'}
                type={s.type}
                theme={effTheme}
                colour={hex}
                onOpen={async () => {
                  if (!IN_FIGMA) return onOpen({ kind: 'illustration', item, list, categories: s.categories });
                  await loadIllustrationTemplates([item.n]).catch(() => {});
                  // Figma plugin: insert as a component with a Type variant (Free: Stroke; Pro: + Fill, Duotone).
                  // Local owner build: Stroke, plus Fill and Duotone with the Pro switch. Live API: the
                  // types the plan unlocks (a locked one comes back as a preview and is left out).
                  const types = (['stroke', 'fill', 'duotone'] as IllType[]).filter(
                    (t) => item.types[t] && !isPreviewSvg(item.types[t]) && (FIGMA_TEST_SWITCH ? figmaPro() || t === 'stroke' : true),
                  );
                  if (!allow(!types.length, `insert ${item.t}`)) return;
                  const label = (t: IllType) => t[0].toUpperCase() + t.slice(1);
                  onToast?.(`Adding ${item.t} to Figma…`);
                  // Animated, in the library's own (light) colours whatever the panel's theme: the same
                  // Figma-safe SVG as Copy (live-editable.ts), so it plays and recolours in Figma.
                  // A figure that can't be recorded goes in as its still drawing.
                  const variantFor = async (t: IllType): Promise<FigmaVariant> => {
                    if (item.live) {
                      try {
                        const p = await liveFigmaParts({ name: item.n, title: item.t, mode: 'animated', style: t, theme: 'light', colour: hex, ground: THEME_BG.light });
                        return { label: label(t), svg: p.svg, motion: p.motion, duration: p.duration };
                      } catch (e) {
                        console.warn('ollo: animated insert', item.n, e);
                      }
                    }
                    return { label: label(t), svg: nameSvg(illustrationSvg(item, { type: t, theme: 'light', colour: hex }), item.n) };
                  };
                  const variants: FigmaVariant[] = [];
                  for (const t of types) variants.push(await variantFor(t));
                  figmaInsert({
                    name: item.n,
                    title: item.t,
                    prop: 'Type',
                    variants,
                    pick: label(types.includes(s.type) ? s.type : types[0]),
                    size: 0, // keep the drawing's own size (400 × 320 animated, 260 × 260 still)
                    kind: 'illustration',
                  });
                  onToast?.(`${item.t} added to Figma`);
                }}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty">No illustrations match.</p>
      )}

      {list.length > 0 && (
        <div className="load-more" ref={sentinel}>
          <span>
            Showing {fmt(visible.length)} of {fmt(list.length)} illustrations
          </span>
          {more && (
            <button className="btn btn-outline btn-sm" onClick={() => setShown((v) => v + ILL_PAGE)}>
              Load more
            </button>
          )}
        </div>
      )}
    </>
  );
}

/** A live tile (Interactive, Scroll): the figure itself, answering the pointer or the page's scroll. */
const IllCard = memo(function IllCard({
  item,
  live,
  canPlay,
  animate,
  type,
  theme,
  colour,
  onOpen,
}: {
  item: Illustration;
  live: LiveMode | null;
  canPlay: boolean;
  animate: boolean;
  type: IllType;
  theme: IllTheme;
  colour: string | null;
  onOpen: () => void;
}) {
  if (live) return <LiveCard item={item} live={live} type={type} theme={theme} colour={colour} onOpen={onOpen} />;
  return <StillCard item={item} animate={animate} canPlay={canPlay} type={type} theme={theme} colour={colour} onOpen={onOpen} />;
});

/** The figure (and its code) loads once the tile nears the viewport. */
function LiveCard({ item, live, type, theme, colour, onOpen }: { item: Illustration; live: LiveMode; type: IllType; theme: IllTheme; colour: string | null; onOpen: () => void }) {
  const [ref, near] = useNearViewport<HTMLDivElement>();
  return (
    <div className="ill-card" ref={ref}>
      <span className="ill-tile is-live" onClick={onOpen}>
        {near && <LiveIllustration name={item.n} mode={live} style={type} theme={theme} colour={colour} />}
      </span>
      <button className="ill-name ill-name-btn" onClick={onOpen} aria-label={`${item.t}, open download options`}>
        {item.t}
      </button>
    </div>
  );
}

const TYPE_ONLY: Record<IllType, IllType[]> = { stroke: ['stroke'], fill: ['fill'], duotone: ['duotone'] };

/** A still tile; a live illustration plays its animation while the pointer is over it. */
function StillCard({ item, animate, canPlay, type, theme, colour, onOpen }: { item: Illustration; animate: boolean; canPlay: boolean; type: IllType; theme: IllTheme; colour: string | null; onOpen: () => void }) {
  const [hover, setHover] = useState(false);
  // the template loads as the tile nears the viewport; until then the tile shows its loading state
  const [ref, near] = useNearViewport<HTMLButtonElement>();
  const ready = useIllustrationTemplates([item], near, TYPE_ONLY[type]);
  const still = useMemo(() => (ready ? illustrationSvg(item, { type, theme, colour }) : ''), [ready, item, type, theme, colour]);
  const moving = useMemo(
    () => (ready && animate && hover && item.motion ? illustrationSvg(item, { type, theme, colour, motion: 'float' }) : null),
    [ready, animate, hover, item, type, theme, colour],
  );
  const playing = animate && hover && !!item.live && canPlay;
  const locked = ready && isPreviewSvg(item.types[type]);
  return (
    <button
      ref={ref}
      className="ill-card"
      onClick={onOpen}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
      aria-label={`${item.t}, open download options`}
    >
      <span className={`ill-tile theme-${theme}${playing ? ' is-live' : ''}${!ready && !playing ? ' is-skeleton' : ''}`}>
        {playing ? (
          <LiveIllustration name={item.n} mode="animated" style={type} theme={theme} colour={colour} />
        ) : ready ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={svgDataUrl(moving ?? still)} alt="" />
        ) : null}
        {locked && (
          <span className="tile-lock" title="Pro">
            <UiIcon name="lock" size={12} />
          </span>
        )}
      </span>
      <span className="ill-name">{item.t}</span>
    </button>
  );
}
