/**
 * Interior samples: a three-step presentation tray of material samples.
 * Timber boards stand on the back step, wall tiles and stone on the middle
 * one, pinked fabric squares at the front. Each sample rests on its near edge and
 * leans back; the pointer tilts the one under it up to show its face, and
 * the ones around it rise a little, staggered by distance. At rest one is
 * up, bright. The slider is how far they tilt.
 */
const {
  Cam, facing, fit, hull, lerp, open, poly, prism, proj, rad, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const COLS = 4, CW = 30, GX = 4, T = 2.6, FAV = 6, X1 = COLS * CW + GX;
// each step: its near edge y, top z, and its samples' length and material
const STEPS = [
  { y0: 0, y1: 36, z: 34, L: 31 },
  { y0: 36, y1: 70, z: 20, L: 27 },
  { y0: 70, y1: 104, z: 6, L: 27 },
];
const KIND = ["timber", "timber", "timber", "timber", "tile", "stone", "tile", "stone", "fabric", "fabric", "fabric", "fabric"];
const REST = [16, 24, 14, 20, 18, 12, 52, 16, 12, 20, 14, 10];

/** The marks on a sample's face, as lines of [u, v] points. */
function marks(kind, k, w, L) {
  const out = [], line = (f, n = 8) => out.push(Array.from({ length: n + 1 }, (_, i) => f(i / n)));
  if (kind === "timber") {
    for (let j = 1; j < 5; j++) line((t) => [w * j / 5 + Math.sin(t * 5 + k * 1.7 + j * 0.5) * 1.3, lerp(2.5, L - 2.5, t)]);
  } else if (kind === "tile") {
    const n = k % 4 ? 2 : 3;
    for (let j = 1; j < n; j++) { line((t) => [w * j / n, lerp(0.8, L - 0.8, t)], 1); line((t) => [lerp(0.8, w - 0.8, t), L * j / n], 1); }
    if (n === 2) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) line((t) => [w * (a + 0.5) / 2 + 3 * Math.cos(t * 6.2832), L * (b + 0.5) / 2 + 3 * Math.sin(t * 6.2832)], 16);
  } else if (kind === "stone") {
    const f = k % 2 ? 1 : 0.8;
    out.push([[2, L * 0.3], [w * 0.3, L * 0.42 * f], [w * 0.5, L * 0.38], [w * 0.75, L * 0.66 * f], [w - 2, L * 0.72]]);
    out.push([[w * 0.5, L * 0.38], [w * 0.62, L * 0.2], [w * 0.85, L * 0.1]], [[w * 0.12, L * 0.9], [w * 0.3, L * 0.72], [w * 0.42, L * 0.78]]);
  } else {
    const n = 3 + (k % 2);
    for (let j = 1; j <= n; j++) { const q = j / (n + 1); line((t) => [lerp(3, w - 3, q), lerp(3, L - 3, t)], 1); if (k % 3) line((t) => [lerp(3, w - 3, t), lerp(3, L - 3, q)], 1); }
  }
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amt = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-3, -3, 0], [X1 + 3, 107, 0], [X1 + 3, -3, 0], [-3, 107, 0], [0, 6, 64], [X1, 6, 64]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };

  const items = [];
  STEPS.forEach((s, r) => {
    box(-3, s.y0 - 3, X1 + 3, s.y1 + 3, 0, s.z, 4, 1.4);
    for (let c = 0; c < COLS; c++) {
      const k = r * COLS + c, w = CW - GX, kind = KIND[k];
      const grp = mk("g", {}, g);
      const it = { k, r, c, w, L: s.L, x: GX + c * CW, y: s.y1 - 2, z: s.z, kind, grp };
      it.sil = mk("path", { class: "sil" }, grp); it.cr = mk("path", { class: "nf lo" }, grp); it.mk = mk("path", { class: "nf lo" }, grp);
      it.lines = marks(kind, k, w, s.L);
      // the fabric's edge is pinked, the others are cut square
      it.edge = kind === "fabric" ? pinked(w, s.L) : rrect(0, 0, w, s.L, 1.6).map((q) => [q.u, q.v]);
      it.inner = rrect(1, 1, w - 1, s.L - 1, 1).map((q) => [q.u, q.v]);
      it.a = tween(0); it.last = NaN;
      it.mid = P(it.x + w / 2, it.y - s.L * 0.48, s.z + s.L * 0.15);
      items.push(it);
    }
  });
  function pinked(w, L) {
    const out = [], n = 7, side = (a, b, nx, ny) => { for (let i = 0; i < n; i++) { const t = i / n, h = (i + 0.5) / n; out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)], [lerp(a[0], b[0], h) + nx, lerp(a[1], b[1], h) + ny]); } };
    side([0, 0], [w, 0], 0, 1.8); side([w, 0], [w, L], -1.8, 0); side([w, L], [0, L], 0, -1.8); side([0, L], [0, 0], 1.8, 0);
    return out;
  }

  function draw(it, deg) {
    if (deg === it.last) return;
    it.last = deg;
    const c = Math.cos(rad(deg)), s = Math.sin(rad(deg)), th = it.kind === "fabric" ? 0.7 : T;
    const at = (w) => ([u, v]) => P(it.x + u, it.y - v * c + w * s, it.z + v * s + w * c);
    const top = at(th);
    if (it.kind === "fabric") { it.sil.setAttribute("d", poly(it.edge.map(top))); it.cr.setAttribute("d", ""); }
    else { it.sil.setAttribute("d", poly(hull(it.edge.map(at(0)).concat(it.edge.map(top))))); it.cr.setAttribute("d", poly(it.inner.map(top))); }
    it.mk.setAttribute("d", it.lines.map((l) => l.length === 2 ? seg(top(l[0]), top(l[1])) : open(l.map(top))).join(""));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) { draw(it, tval(it.a, now)); if (!tdone(it.a, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  /** The sample whose resting middle is nearest the pointer. */
  function hit([sx, sy]) {
    let best = -1, bd = 32;
    for (const it of items) { const d = Math.hypot(it.mid[0] - sx, (it.mid[1] - sy) * 1.3); if (d < bd) { bd = d; best = it.k; } }
    return best;
  }

  let act = -2;
  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = items[a >= 0 ? a : act >= 0 ? act : FAV];
    act = a;
    for (const it of items) {
      const d = Math.hypot(it.r - from.r, it.c - from.c);
      tset(it.a, a < 0 ? REST[it.k] : d === 0 ? amt : d < 1.1 ? amt * 0.6 : d < 1.5 ? amt * 0.4 : 8, now, d * 45);
      it.sil.classList.toggle("hi", it.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : KIND[a] + " " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amt = v; setActive(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "interiorsamples",
  means: "A stepped tray of timber, tile, stone and fabric samples: the one under the pointer tilts up, and its neighbours rise a little.",
  rules: [2, 3, 5, 9],
  range: [45, 66, 78],
  tour: [[189, 104], [138, 209], [299, 159], null],
  mount,
});
