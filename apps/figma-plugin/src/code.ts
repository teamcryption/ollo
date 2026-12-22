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
  size: number;
  kind: 'icon' | 'illustration';
};
/** moves: [t s, x, y, rotate° (clockwise), skewX°, scale x, scale y] about the shape's centre; fades: [t s, opacity] */
type ShapeMotion = { moves?: number[][]; fades?: number[][] };
type Msg =
  | InsertMsg
  | { type: 'get-plan' }
  | { type: 'set-plan'; pro: boolean }
  | { type: 'notify'; text: string }
  | { type: 'get-token' }
  | { type: 'set-token'; token: string | null }
  | { type: 'open-url'; url: string }
  | { type: 'resize'; width: number; height: number };

const LIBRARY_PAGE = 'ollo icons';
const TOKEN_KEY = 'ollo-token';
// The panel is the website's tablet layout (834 px wide, Figma frame 38:10171): logo, Icons/Illustrations,
// search, category chips, Filters and a 6-column grid.
// Opens at the size the user last dragged it to (resize corner in the panel), else 834 x 800.
const DEFAULT_SIZE = { width: 834, height: 800 };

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

/** Writes each shape's keyframes onto the matching layer (the SVG import names layers by id).
 *  Returns the layers it animated. Shapes Figma can't take (no motion API) stay still. */
function animate(root: ComponentNode, motion: Record<string, ShapeMotion>): MotionNode[] {
  const done: MotionNode[] = [];
  const byName = new Map<string, MotionNode>();
  for (const n of root.findAll(() => true)) if (n.name in motion && !byName.has(n.name)) byName.set(n.name, n as MotionNode);
  for (const [id, m] of Object.entries(motion)) {
    const node = byName.get(id);
    if (!node?.applyManualKeyframeTrack) continue;
    const track = (name: string, rows: number[][], col: number, map: (v: number) => number = (v) => v) => {
      const vals = rows.map((r) => map(r[col]));
      const rest = name.startsWith('SCALE') ? 1 : 0;
      if (name !== 'OPACITY' && vals.every((v) => Math.abs(v - rest) < 1e-4)) return;
      node.applyManualKeyframeTrack!(
        { type: 'PROPERTY', name },
        { keyframes: rows.map((r, i) => ({ timelinePosition: r[0], value: { type: 'FLOAT', value: vals[i] }, easing: { type: 'LINEAR' } })) },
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
      const done = animate(comp, v.motion);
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
  const saved = (await figma.clientStorage.getAsync('ollo-size')) as { width: number; height: number } | undefined;
  figma.showUI(__html__, { ...(saved ?? DEFAULT_SIZE), themeColors: true });
  figma.ui.onmessage = onMessage;
}

let saveTimer = 0;
async function onMessage(msg: Msg) {
  try {
    if (msg.type === 'resize') {
      const size = { width: Math.max(360, Math.min(1600, msg.width)), height: Math.max(420, Math.min(1200, msg.height)) };
      figma.ui.resize(size.width, size.height);
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => figma.clientStorage.setAsync('ollo-size', size), 300) as unknown as number;
    } else if (msg.type === 'insert') await insert(msg);
    else if (msg.type === 'get-plan') {
      // Private owner build: Pro is on unless switched off with the test switch. Real plans come with sign-in.
      const saved = await figma.clientStorage.getAsync('ollo-pro');
      figma.ui.postMessage({ type: 'plan', pro: saved === undefined ? true : saved === true });
    }
    else if (msg.type === 'set-plan') await figma.clientStorage.setAsync('ollo-pro', msg.pro);
    else if (msg.type === 'notify') figma.notify(msg.text);
    // ollo sign-in: the panel can't store anything, so its token lives here (per Figma user)
    else if (msg.type === 'get-token') {
      const token = await figma.clientStorage.getAsync(TOKEN_KEY);
      figma.ui.postMessage({ type: 'token', token: typeof token === 'string' ? token : null });
    } else if (msg.type === 'set-token') {
      if (msg.token) await figma.clientStorage.setAsync(TOKEN_KEY, msg.token);
      else await figma.clientStorage.deleteAsync(TOKEN_KEY);
    } else if (msg.type === 'open-url') {
      // only ollo's own sign-in page
      if (/^https:\/\/[a-z0-9.-]+\/connect-figma\?code=[A-Z0-9]{6}$/.test(msg.url) || /^http:\/\/localhost:\d+\/connect-figma\?code=[A-Z0-9]{6}$/.test(msg.url)) figma.openExternal(msg.url);
    }
  } catch (e) {
    figma.notify(`ollo: ${(e as Error).message}`, { error: true });
  }
}

start();
