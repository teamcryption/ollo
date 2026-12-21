/**
 * Tool library: a pegboard wall on a floor slab, with five tools hanging on
 * their hooks: a saw, a hammer, a drill, a wrench and a screwdriver. The
 * pointer picks a tool by where it hangs along the wall: it lifts off its hook
 * toward the reader, and its neighbours sway a little, staggered from it. At
 * rest the drill is half off its hook, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row; the pick is the tool whose
 * resting middle is nearest the pointer's x on screen.
 */
const { Cam, facing, fit, prism, proj, rings, tdone, tset, tval, tween, disposer, mk, place, pointer, put, register, solid } = HL;

const TOOLS = [
  { n: "saw", w: 32, b: [[0, 24, 34, 46], [24, 32, 31, 49]] },
  { n: "hammer", w: 18, b: [[7, 11, 20, 52], [0, 18, 52, 60]] },
  { n: "drill", w: 28, b: [[2, 15, 20, 26], [5, 12, 26, 44], [0, 22, 44, 55], [22, 28, 46, 53]] },
  { n: "wrench", w: 16, b: [[4, 12, 18, 25], [6, 10, 25, 52], [2, 14, 52, 60]] },
  { n: "screwdriver", w: 8, b: [[2.5, 5.5, 22, 40], [0, 8, 40, 58]] },
];
const GAP = 9, FAV = 2, X1 = 8 + TOOLS.reduce((s, t) => s + t.w + GAP, 0);
{ let x = 8; for (const t of TOOLS) { t.x = x; x += t.w + GAP; } }

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-4, -6, -4], [X1 + 4, 20, -4], [X1 + 4, -6, -4], [-4, 20, -4], [0, -4, 82], [X1, -4, 82]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (el, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.6) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); };

  box(solid(g), -4, -6, X1 + 4, 20, -4, 0, 3, 1.5);
  box(solid(g), 0, -5, X1, -1, 0, 80, 2, 1);
  // pegboard holes on the face, and a hook above each tool
  for (let x = 6; x < X1 - 2; x += 8) for (let z = 8; z < 76; z += 8) place(mk("circle", { class: "dot off", r: 0.8 }, g), P(x, -1, z));
  for (const t of TOOLS) { const top = Math.max(...t.b.map((q) => q[3])); box(solid(g), t.x + t.w / 2 - 1.2, -1, t.x + t.w / 2 + 1.2, 5, top + 3, top + 5.5, 0.8, 0.4); }

  const tools = TOOLS.map((t, k) => ({ ...t, k, g: mk("g", {}, g), parts: t.b.map(() => null), tw: tween(k === FAV ? 0.5 : 0), last: NaN }));
  tools.forEach((t) => { t.parts = t.b.map(() => solid(t.g)); });

  function draw(t, v) {
    if (v === t.last) return;
    t.last = v;
    const dy = v * 12, dz = v * 9;
    t.b.forEach((q, j) => box(t.parts[j], t.x + q[0], dy, t.x + q[1], dy + 4, q[2] + dz, q[3] + dz, 1, 0.5));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const t of tools) { draw(t, tval(t.tw, now)); if (!tdone(t.tw, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = tools.map((t) => P(t.x + t.w / 2, 2, 40));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 30 && Math.abs(mids[best][1] - sy) < 70 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    tools.forEach((t, k) => {
      const d = Math.abs(k - a), v = a < 0 ? (k === FAV ? 0.5 : 0) : d === 0 ? 1 : d === 1 ? 0.14 : 0;
      tset(t.tw, v, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      t.parts.forEach((p) => p.sil.classList.toggle("hi", k === (a < 0 ? FAV : a)));
    });
    if (a >= 0) g.appendChild(tools[a].g);
    read.textContent = a < 0 ? "rest" : tools[a].n;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "toollibrary",
  means: "A pegboard of tools to borrow: the one under the pointer lifts off its hook, and its neighbours sway in turn.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[150, 150], [200, 170], [250, 200], null],
  mount,
});
