// Figma side of the ollo plugin. The panel is the ollo website (apps/web, plugin mode): clicking an
// icon or illustration sends its variants here. Each becomes a component set named after the asset,
// with a variant property (Style for icons, Type for illustrations), kept on an "ollo icons" page;
// an instance of the chosen variant is placed where the user is looking and selected.

type InsertMsg = {
  type: 'insert';
  name: string;
  title: string;
  prop: 'Style' | 'Type';
  /** motion: keyframes per shape id (live illustrations), written with Figma's motion API */
  variants: { label: string; svg: string; motion?: Record<string, ShapeMotion>; duration?: number }[];
  pick: string;
  /** square size to scale to; 0 keeps the SVG's own size */
  size: number;
  kind: 'icon' | 'illustration';
};
/** moves: [t s, x, y, rotate° (clockwise), skewX°, scale x, scale y] about the shape's centre; fades: [t s, opacity] */
type ShapeMotion = { moves?: number[][]; fades?: number[][] };
type Msg =
  | InsertMsg
  | { type: 'get-auth' }
  | { type: 'set-auth'; token: string | null }
  | { type: 'open'; url: string }
  | { type: 'notify'; text: string }
  | { type: 'resize'; width: number; height: number };

const LIBRARY_PAGE = 'ollo icons';
// The panel is the website's desktop layout: logo, Icons/Illustrations, sidebar categories, search,
// Filters and the grid, the same features as the site. Opens at the size the user last dragged it to
// (resize corner in the panel), else 1080 x 760; never narrower than the desktop layout needs.
const DEFAULT_SIZE = { width: 1080, height: 760 };
const MIN = { width: 880, height: 520 };
const SIZE_KEY = 'ollo-size-desktop';
const AUTH_KEY = 'ollo-auth';
// The ollo site, for links the panel asks to open in the browser (sign-in, plans).
const SITE = 'https://ollo-web.resentric.workers.dev';

async function libraryPage(): Promise<PageNode> {
  let page = figma.root.children.find((p) => p.name === LIBRARY_PAGE);
  if (!page) {
    page = figma.createPage();
    page.name = LIBRARY_PAGE;
  }
  await page.loadAsync();
  return page;
}

/** Next free spot on the library page, laid out in rows of six. */
function nextSpot(page: PageNode) {
  const sets = page.children;
  if (!sets.length) return { x: 0, y: 0 };
  const last = sets[sets.length - 1];
  const row = sets.filter((n) => Math.abs(n.y - last.y) < 1);
  if (row.length < 6) return { x: Math.max(...row.map((n) => n.x + n.width)) + 40, y: last.y };
  return { x: 0, y: Math.max(...sets.map((n) => n.y + n.height)) + 40 };
}

type MotionNode = SceneNode & {
  applyManualKeyframeTrack?: (field: { type: 'PROPERTY'; name: string }, track: { keyframes: { timelinePosition: number; value: { type: 'FLOAT'; value: number }; easing?: { type: string } }[] }) => void;
  timelines?: ReadonlyArray<{ id: string; duration: number }>;
  setTimelineDuration?: (id: string, duration: number) => void;
};

/** How far a dropped keyframe may be from the line between its neighbours: too little to see. */
const TOLERANCE: Record<string, number> = { TRANSLATION_X: 0.2, TRANSLATION_Y: 0.2, ROTATION: 0.4, SCALE_X: 0.004, SCALE_Y: 0.004, OPACITY: 0.02 };

/** Keeps only the keyframes one property needs ([time, value] rows). A figure is recorded frame by
 *  frame, so most of them sit on a straight line; Figma slows down with every one it stores. */
function thin(rows: [number, number][], tolerance: number): [number, number][] {
  const keep = new Set([0, rows.length - 1]);
  const spans: [number, number][] = [[0, rows.length - 1]];
  while (spans.length) {
    const [a, b] = spans.pop()!;
    const [t0, v0] = rows[a], [t1, v1] = rows[b];
    let worst = tolerance, at = -1;
    for (let i = a + 1; i < b; i++) {
      const u = t1 === t0 ? 0 : (rows[i][0] - t0) / (t1 - t0);
      const off = Math.abs(rows[i][1] - (v0 + (v1 - v0) * u));
      if (off > worst) (worst = off), (at = i);
    }
    if (at > 0) keep.add(at), spans.push([a, at], [at, b]);
  }
  return rows.filter((_, i) => keep.has(i));
}

/** Lets Figma draw and answer clicks between chunks of work. */
const breathe = () => new Promise<void>((r) => setTimeout(r, 0));

/** Writes each shape's keyframes onto the matching layer (the SVG import names layers by id).
 *  Returns the layers it animated. Shapes Figma can't take (no motion API) stay still. */
async function animate(root: ComponentNode, motion: Record<string, ShapeMotion>): Promise<MotionNode[]> {
  let since = Date.now();
  const done: MotionNode[] = [];
  const byName = new Map<string, MotionNode>();
  for (const n of root.findAll(() => true)) if (n.name in motion && !byName.has(n.name)) byName.set(n.name, n as MotionNode);
  for (const [id, m] of Object.entries(motion)) {
    const node = byName.get(id);
    if (!node?.applyManualKeyframeTrack) continue;
    if (Date.now() - since > 60) await breathe(), (since = Date.now());
    const track = (name: string, rows: number[][], col: number, map: (v: number) => number = (v) => v) => {
      const all = rows.map((r): [number, number] => [r[0], map(r[col])]);
      const rest = name.startsWith('SCALE') ? 1 : 0;
      if (name !== 'OPACITY' && all.every(([, v]) => Math.abs(v - rest) < TOLERANCE[name])) return;
      const keys = thin(all, TOLERANCE[name]);
      node.applyManualKeyframeTrack!(
        { type: 'PROPERTY', name },
        { keyframes: keys.map(([t, v]) => ({ timelinePosition: t, value: { type: 'FLOAT', value: v }, easing: { type: 'LINEAR' } })) },
      );
    };
    try {
      if (m.moves?.length) {
        track('TRANSLATION_X', m.moves, 1);
        track('TRANSLATION_Y', m.moves, 2);
        track('ROTATION', m.moves, 3, (v) => -v); // CSS turns clockwise, Figma counter-clockwise
        track('SCALE_X', m.moves, 5);
        track('SCALE_Y', m.moves, 6);
      }
      if (m.fades?.length) track('OPACITY', m.fades, 1);
      done.push(node);
    } catch (e) {
      console.warn('ollo: motion', id, e);
    }
  }
  return done;
}

async function insert(msg: InsertMsg) {
  const page = await libraryPage();
  // Default variant first (Figma uses the first one as the default).
  const ordered = [...msg.variants].sort((a, b) => (a.label === msg.pick ? -1 : b.label === msg.pick ? 1 : 0));
  // Reuse the set if this asset was inserted before; add only the variants it does not have yet.
  let set = page.children.find((n): n is ComponentSetNode => n.type === 'COMPONENT_SET' && n.name === msg.name) ?? null;
  // A still variant from an older insert is replaced when this one moves (removed only after the
  // new variants are in, so a set whose only variant is replaced is never left empty).
  const LOOP = 'ollo-loop';
  const stale: SceneNode[] = [];
  if (set)
    for (const v of ordered) {
      const old = set.children.find((c) => c.name === `${msg.prop}=${v.label}`);
      if (v.motion && old?.type === 'COMPONENT' && !old.getPluginData(LOOP)) stale.push(old);
    }
  const have = new Set(set ? set.children.filter((c) => !stale.includes(c)).map((c) => c.name.split('=')[1]) : []);
  const fresh: ComponentNode[] = [];
  const moving: MotionNode[] = [];
  let duration = 0;
  for (const v of ordered) {
    if (have.has(v.label)) continue;
    const frame = figma.createNodeFromSvg(v.svg);
    if (msg.size) frame.resize(msg.size, msg.size); // 0 = keep the SVG's own size
    const comp = figma.createComponentFromNode(frame);
    comp.fills = []; // createNodeFromSvg leaves a hidden white fill; keep assets transparent
    comp.name = `${msg.prop}=${v.label}`;
    comp.description = `${msg.title} ${msg.kind}, ${v.label}. ollo library.`;
    if (msg.kind === 'icon') for (const n of comp.findAll((x) => x.type === 'VECTOR')) n.name = msg.name;
    if (v.motion) {
      const done = await animate(comp, v.motion);
      moving.push(...done);
      duration = Math.max(duration, v.duration ?? 0);
      if (done.length && v.duration) comp.setPluginData(LOOP, String(v.duration));
    }
    fresh.push(comp);
  }
  if (!set) {
    const spot = nextSpot(page);
    for (const c of fresh) page.appendChild(c);
    set = figma.combineAsVariants(fresh, page);
    set.name = msg.name;
    set.description = `${msg.title} from the ollo library. Switch ${msg.prop} to change the variant.`;
    set.layoutMode = 'HORIZONTAL';
    set.itemSpacing = 16;
    set.paddingLeft = set.paddingRight = set.paddingTop = set.paddingBottom = 16;
    set.primaryAxisSizingMode = 'AUTO';
    set.counterAxisSizingMode = 'AUTO';
    set.x = spot.x;
    set.y = spot.y;
  } else {
    for (const c of fresh) set.appendChild(c);
    for (const c of stale) c.remove();
  }

  // one loop of the animation: the timeline belongs to the component set (the top-level frame)
  const timed = moving.find((n) => n.timelines?.length && n.setTimelineDuration);
  if (timed && duration > 0) {
    try {
      timed.setTimelineDuration!(timed.timelines![0].id, duration);
    } catch (e) {
      console.warn('ollo: timeline', e);
    }
  }

  const variant =
    set.children.find((c): c is ComponentNode => c.type === 'COMPONENT' && c.name === `${msg.prop}=${msg.pick}`) ??
    (set.children.find((c) => c.type === 'COMPONENT') as ComponentNode);
  const instance = variant.createInstance();
  instance.name = msg.name;
  const center = figma.viewport.center;
  instance.x = Math.round(center.x - instance.width / 2);
  instance.y = Math.round(center.y - instance.height / 2);
  figma.currentPage.appendChild(instance);
  // A placed instance plays only a fixed 2 s clip of its component's motion, and a plugin can't
  // lengthen it. So an animated illustration goes on the canvas as its own frame (layers and
  // keyframes copied, all editable) with a timeline one loop long; its variants stay on the ollo page.
  const loop = Number(variant.getPluginData(LOOP)) || 0;
  let placed: SceneNode = instance;
  if (loop > 0) {
    try {
      // a frame made by detaching keeps a 2 s timeline whatever we set, so the layers move into a fresh one
      const frame = figma.createFrame() as FrameNode & MotionNode;
      frame.name = msg.name;
      frame.resize(instance.width, instance.height);
      frame.fills = [];
      frame.clipsContent = true;
      frame.x = instance.x;
      frame.y = instance.y;
      figma.currentPage.appendChild(frame);
      if (frame.timelines?.length) frame.setTimelineDuration!(frame.timelines[0].id, loop);
      const loose = instance.detachInstance();
      for (const c of [...loose.children]) frame.appendChild(c);
      loose.remove();
      placed = frame;
    } catch (e) {
      console.warn('ollo: animated frame', e);
    }
  }
  figma.currentPage.selection = [placed];
}

async function start() {
  const saved = (await figma.clientStorage.getAsync(SIZE_KEY)) as { width: number; height: number } | undefined;
  figma.showUI(__html__, { ...(saved ? clamp(saved) : DEFAULT_SIZE), themeColors: true });
  figma.ui.onmessage = onMessage;
}

const clamp = (s: { width: number; height: number }) => ({
  width: Math.round(Math.max(MIN.width, Math.min(1800, s.width))),
  height: Math.round(Math.max(MIN.height, Math.min(1400, s.height))),
});

let saveTimer = 0;
async function onMessage(msg: Msg) {
  try {
    if (msg.type === 'resize') {
      const size = clamp(msg);
      figma.ui.resize(size.width, size.height);
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => figma.clientStorage.setAsync(SIZE_KEY, size), 300) as unknown as number;
    } else if (msg.type === 'insert') await insert(msg);
    // Sign-in token (lib/figma.ts): kept per Figma user on this device, survives closing the plugin.
    else if (msg.type === 'get-auth') {
      const token = await figma.clientStorage.getAsync(AUTH_KEY);
      figma.ui.postMessage({ type: 'auth', token: typeof token === 'string' ? token : null });
    } else if (msg.type === 'set-auth') {
      if (msg.token) await figma.clientStorage.setAsync(AUTH_KEY, msg.token);
      else await figma.clientStorage.deleteAsync(AUTH_KEY);
    } else if (msg.type === 'open') {
      // only ollo pages: the panel cannot be used to open anything else
      if (typeof msg.url === 'string' && msg.url.startsWith(SITE + '/')) figma.openExternal(msg.url);
    }
    else if (msg.type === 'notify') figma.notify(msg.text);
  } catch (e) {
    figma.notify(`ollo: ${(e as Error).message}`, { error: true });
  }
}

start();
