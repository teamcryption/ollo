/**
 * Sawtooth factory: a long hall under a sawtooth roof, four slopes each
 * ending in an upright wall of glass, with windows along the side, a roller
 * door in the end and a tall banded stack behind. The pointer picks a bay:
 * its roof light swings open from the top, and the others open less the
 * farther they are, staggered from it. At rest one stands ajar, bright. The
 * slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), dynamic lean.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, STEP = 29, DEEP = 56, WALL = 27, RISE = 21, BASE = 3, FAV = 2, REST = [3, 7, 26, 4], OPEN = [78, 50, 30, 18];
const LEN = N * STEP, SX = 12, SY = -13, STACK = 82;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-6, -24, 0], [LEN + 20, DEEP + 8, 0], [LEN + 20, -24, 0], [-6, DEEP + 8, 0], [SX, SY, STACK + 3]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.6, b = 1.2) => {
    const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(par);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const disc = (r) => circ(r, 36).map((q) => ({ ...q, u: q.u + SX, v: q.v + SY }));
  const quad = (f, u0, z0, u1, z1) => poly(fillet([[u0, z0], [u1, z0], [u1, z1], [u0, z1]], [0.8, 0.8, 0.8, 0.8], 3).map(([u, z]) => f(u, z)));
  const onY = (u, z) => P(u, DEEP, z), onX = (u, z) => P(LEN, u, z);

  box(g, -6, -24, LEN + 20, DEEP + 8, 0, BASE, 4, 2);
  // the stack: a tapered shaft, two bands, a lip and its mouth
  const st = mk("g", {}, g);
  mk("path", { class: "sil", d: poly(hull(ringAt(P, disc(8), BASE).concat(ringAt(P, disc(5), STACK)))) }, st);
  for (const z of [62, 67]) put(solid(st), prism(P, front, disc(6.4), disc(5.6), z, z + 2));
  put(solid(st), prism(P, front, disc(6.6), disc(4), STACK - 2, STACK + 2));

  // the hall, its side windows and the roller door in the end
  const hall = box(g, 0, 0, LEN, DEEP, BASE, WALL);
  let d = quad(onX, 12, BASE, 44, 22);
  for (const z of [7, 11, 15, 19]) d += seg(onX(13, z), onX(43, z));
  for (let k = 0; k < N; k++) d += quad(onY, k * STEP + 4, 10, k * STEP + 25, 21) + seg(onY(k * STEP + 11, 10), onY(k * STEP + 11, 21)) + seg(onY(k * STEP + 18, 10), onY(k * STEP + 18, 21));
  mk("path", { class: "nf lo", d }, hall.g);

  // the teeth, far to near; a light hangs over the next tooth, so it is
  // painted after that one and before the one beyond
  const bays = [], layers = [];
  for (let k = 0; k < N; k++) layers.push({ tooth: mk("g", {}, g), prev: mk("g", {}, g) });
  const lastLight = mk("g", {}, g);
  for (let k = 0; k < N; k++) {
    const x0 = k * STEP, x1 = x0 + STEP, T = layers[k].tooth, zt = WALL + RISE;
    const tri = (y) => fillet([[x0, WALL], [x1, WALL], [x1, zt]], [0.5, 0.5, 1.2], 4).map(([x, z]) => P(x, y, z));
    mk("path", { class: "sil", d: poly(hull(tri(0).concat(tri(DEEP)))) }, T);
    // the edge under the glass, and the opening behind the light
    mk("path", { class: "nf lo", d: seg(P(x1, DEEP, WALL + 1), P(x1, DEEP, zt - 1)) + quad((u, z) => P(x1, u, z), 3, WALL + 2.5, DEEP - 3, zt - 2) }, T);
    const L = k + 1 < N ? layers[k + 1].prev : lastLight;
    bays.push({ k, x1, zt: zt - 1, stay: mk("path", { class: "nf lo" }, L), pane: mk("path", { class: "sil" }, L), bars: mk("path", { class: "nf lo" }, L), a: tween(REST[k]), last: NaN });
  }
  function draw(b, deg) {
    if (deg === b.last) return;
    b.last = deg;
    const s = Math.sin(rad(deg)), c = Math.cos(rad(deg)), H = RISE - 2.5, at = (y, t) => P(b.x1 + 0.4 + t * s, y, b.zt - t * c);
    b.pane.setAttribute("d", poly(fillet([[2, 0], [DEEP - 2, 0], [DEEP - 2, H], [2, H]], [1, 1, 1.6, 1.6], 4).map(([y, t]) => at(y, t))));
    let m = seg(at(3, H * 0.5), at(DEEP - 3, H * 0.5));
    for (let i = 1; i < 5; i++) m += seg(at(2 + (i * (DEEP - 4)) / 5, 1), at(2 + (i * (DEEP - 4)) / 5, H - 1));
    b.bars.setAttribute("d", m);
    b.stay.setAttribute("d", seg(P(b.x1, DEEP - 4, WALL + 4), at(DEEP - 4, H * 0.8)) + seg(P(b.x1, 4, WALL + 4), at(4, H * 0.8)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of bays) { draw(b, tval(b.a, now)); if (!tdone(b.a, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the closed light whose middle is nearest the pointer's screen x
  const mids = bays.map((b) => P(b.x1, DEEP / 2, WALL + RISE / 2));
  function hit([sx, sy]) {
    let best = 0;
    mids.forEach((m, k) => { if (Math.abs(m[0] - sx) < Math.abs(mids[best][0] - sx)) best = k; });
    return Math.abs(mids[best][0] - sx) < 130 && Math.abs(mids[best][1] - sy) < 90 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    bays.forEach((b, k) => {
      tset(b.a, a < 0 ? REST[k] : OPEN[Math.abs(k - a)], now, from < 0 ? 0 : Math.abs(k - from) * stag);
      b.pane.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : a + 1 + " · " + OPEN[0] + "°";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "factorybuilding",
  means: "A sawtooth factory with a tall stack: the roof light under the pointer swings open, and the others open less with distance.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[181, 160], [215, 180], [265, 200], null],
  mount,
});
