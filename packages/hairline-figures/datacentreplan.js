/**
 * Data centre plan: an open-top data hall, four rows of server racks either
 * side of a central aisle, perforated cold aisles between them, and behind a
 * partition the plant room with two fan coolers and two water tanks. The
 * rack row under the pointer rises on its cable legs, its neighbours less the
 * farther they stand, staggered from it. At rest the rows make a low slope
 * down from one, bright. The slider is the stagger.
 *
 * The pattern: which row, a tween each; the hit is on every row's own resting
 * top, which never moves; a falloff by distance.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, lerp, open, poly, prism, proj, ringAt, rings, run, seg, tdone, tset, tval, tween, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

const W = 132, D = 88, H = 17, R = 14, XS = [[9, 47], [54, 92]], YS = [9, 29, 49, 69], KW = [38, 52, 44, 60, 36, 72, 48, 55], FAV = 5;
const ITEMS = YS.flatMap((y, j) => XS.map(([a, b], i) => ({ k: j * 2 + i, x0: a, x1: b, y0: y, y1: y + 9, cx: (a + b) / 2, cy: y + 4.5 })));
const REST = [0, 1.5, 1.5, 4, 3, 9, 1, 3];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-3, -3, H + 10], [W + 3, -3, 0], [-3, D + 3, 0], [W + 3, D + 3, -4]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  let to = g;
  const box = (x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.7) => {
    const s = solid(to), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const face = (pts, cls = "", r = 0.8) => mk("path", { class: cls, d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => r), 3)) }, to);
  const line = (pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((p) => P(...p))) }, to);
  box(-3, -3, W + 3, D + 3, -4, 0, 3, 1.4);
  // the two back walls, one L
  face([[3, 3, 0], [W, 3, 0], [W, 3, H], [3, 3, H]]);
  face([[3, 3, 0], [3, D, 0], [3, D, H], [3, 3, H]]);
  face([[0, D, 0], [3, D, 0], [3, D, H], [0, D, H]]);
  face([[W, 0, 0], [W, 3, 0], [W, 3, H], [W, 0, H]]);
  face([[0, 0, H], [W, 0, H], [W, 3, H], [3, 3, H], [3, D, H], [0, D, H]], "sil");
  // the raised floor: perforated tiles down the two cold aisles
  for (const y of [19.5, 59.5]) for (const [a, b] of XS) {
    face([[a, y, 0], [b, y, 0], [b, y + 8, 0], [a, y + 8, 0]], "nf lo");
    for (let i = 1; i < 5; i++) line([[lerp(a, b, i / 5), y, 0], [lerp(a, b, i / 5), y + 8, 0]]);
  }
  // rack rows, back to front: the legs, the cabinets over them
  const items = ITEMS.map((it) => {
    const s = solid(g), det = mk("path", { class: "nf lo" }, g), leg = mk("path", { class: "nf lo" }, g), rg = rings(it.x0, it.y0, it.x1, it.y1, 1, 0.8);
    return { ...it, s, det, leg, rg, t: tween(REST[it.k]), last: NaN };
  });
  function draw(n, v) {
    if (v === n.last) return;
    n.last = v;
    put(n.s, prism(P, front, ...n.rg, 0, v + R));
    const w = (n.x1 - n.x0) / 5, Y = (x, z) => P(x, n.y1, z + v), X = (y, z) => P(n.x1, y, z + v);
    let d = "", l = "";
    for (let i = 0; i < 5; i++) {
      const x = n.x0 + i * w;
      d += poly([Y(x + 0.9, 1.2), Y(x + w - 0.9, 1.2), Y(x + w - 0.9, R - 1.6), Y(x + 0.9, R - 1.6)]);
      for (const z of [3.8, 6.4, 9]) d += seg(Y(x + 2.1, z), Y(x + w - 2.1, z));
      if (i) d += seg(P(x, n.y0 + 1, v + R), P(x, n.y1 - 1, v + R));
      if (v > 1) for (const q of [0.3, 0.7]) l += seg(P(x + w * q, n.y1, 0.4), P(x + w * q, n.y1, v - 0.4));
    }
    if (v > 0.6) l += open([Y(n.x0 + 0.4, 0), Y(n.x1 - 0.4, 0), X(n.y0 + 0.4, 0)]);
    n.det.setAttribute("d", d);
    n.leg.setAttribute("d", l);
  }
  // the partition, with its door gap, then the plant room behind it
  box(96, 3, 99, 34, 0, 8); box(96, 48, 99, D - 3, 0, 8);
  const ring = (x, y, r) => circ(r, 24).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  for (const y of [8, 33]) {
    box(106, y, 125, y + 20, 0, 13, 1.2, 1);
    for (const v of [y + 5.4, y + 14.6]) for (const r of [4, 1.1]) mk("path", { class: r > 2 ? "nf" : "nf lo", d: poly(ringAt(P, ring(115.5, v, r), 13)) }, g);
    for (const z of [3.5, 6, 8.5]) line([[125, y + 2.5, z], [125, y + 17.5, z]]);
  }
  for (const x of [108, 121]) {
    put(solid(g), prism(P, front, ring(x, 68, 5.2), ring(x, 68, 4.2), 0, 17));
    for (const z of [5, 12]) mk("path", { class: "nf lo", d: open(ringAt(P, run(ring(x, 68, 5.2), front), z)) }, g);
  }
  // the low front walls, cut down, with the entrance left open
  box(3, D - 3, 46, D, 0, 3.4); box(56, D - 3, W, D, 0, 3.4); box(W - 3, 3, W, D - 3, 0, 3.4);

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const n of items) { draw(n, tval(n.t, now)); if (!tdone(n.t, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);
  let act = -2;
  function pick(a) {
    if (a === act) return;
    const now = performance.now(), from = items[a < 0 ? Math.max(act, 0) : a];
    act = a;
    for (const n of items) {
      const d = Math.hypot((n.cx - from.cx) * 0.7, n.cy - from.cy);
      tset(n.t, a < 0 ? REST[n.k] : 26 * clamp(1 - d / 62, 0.05, 1), now, d / 18 * stag);
      n.s.sil.classList.toggle("hi", n.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : KW[a] + " kW";
    B.wake();
  }
  pick(-1);
  bag.add(pointer(stage, {
    move: (p) => {
      const off = items.map((n) => { const [x, y] = unproj(C, p[0], p[1], R + REST[n.k]); return Math.hypot((x - n.cx) * 0.4, y - n.cy); });
      pick(off.indexOf(Math.min(...off)));
    },
    leave: () => pick(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "datacentreplan",
  means: "An open-top data centre with its plant room: the rack row under the pointer rises on its cables, and its neighbours follow.",
  rules: [1, 2, 3, 5],
  range: [0, 45, 90],
  tour: [[228, 156], [189, 106], [166, 184], null],
  mount,
});
