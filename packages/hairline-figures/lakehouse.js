/**
 * Boathouse: a steep gabled boathouse standing on piles over the water, a
 * slip between its two decks and a loft window in the gable. The pointer's
 * place along the slip draws the boat out from under the roof, and the wake
 * spreads behind it. At rest the bow looks out of the doorway, bright. The
 * slider is how far the boat may go.
 *
 * The pattern: one continuous value on a spring; the hit is on the water
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 86, L = 126, X0 = 10, X1 = 76, SX0 = 24, SX1 = 62, D = 54, PIER = 72, DZ = 11, EAVE = 34, RIDGE = 62, XM = 43;
const LEN = 57, REST = 13, G = 4;
// the boat's plan, stern at 0, bow at LEN
const HALF = [[11.5, 0], [13, 1.5], [14.3, 10], [14.6, 20], [13.8, 30], [11.4, 40], [7.6, 48.5], [3.4, 54.6], [1, 56.6]];
const PLAN = HALF.concat(HALF.map(([u, v]) => [-u, v]).reverse());

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.98);
  fit(C, [[0, 0, 0], [W, 0, 0], [W, L, 0], [0, L, 0], [XM, 0, RIDGE], [XM, D, RIDGE]], 200, 166);
  const P = proj(C), front = facing(C);
  const round = (pts, r) => { const h = hull(pts.map((p) => P(...p))); return poly(fillet(h, h.map(() => r), 3)); };
  const g = mk("g", {}, svg);

  // the water, a shallow slab, with its ripples
  const [wr, wi] = rings(0, 0, W, L, 7, 1.6);
  put(solid(g), prism(P, front, wr, wi, 0, G));
  const rip = (x, y, w) => open([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => P(x + (w * i) / 8, y + Math.sin((i / 8) * Math.PI * 2) * 1.1, G)));
  const swell = mk("path", { class: "nf" }, g);
  const wake = mk("path", { class: "nf lo" }, g);

  function pile(x, y) {
    const t = circ(1.8, 10), at = (z) => t.map((q) => P(x + q.u, y + q.v, z));
    mk("path", { d: poly(hull(at(G).concat(at(DZ)))) }, g);
  }
  function deck(x0, x1, y0, y1) {
    const [r, i] = rings(x0, y0, x1, y1, 1.2, 0.8);
    const s = solid(g);
    put(s, prism(P, front, r, i, DZ - 3, DZ));
    return s.g;
  }
  // the far deck, the boat inside, then the house over it
  for (const y of [D + 2, PIER - 3]) pile(SX0 - 3, y);
  for (const y of [4, 28]) pile(X1 - 3, y);
  deck(X0, SX0, 0, PIER);
  const inside = solid(g), insideSeat = mk("path", { class: "nf lo" }, inside.g), insideScreen = mk("path", {}, inside.g);

  // the facade stands round the slip's opening; the side wall and the roof run back from it
  const f = (x, z, y = D) => P(x, y, z);
  mk("path", { class: "sil", d: poly([P(X1, D, DZ), P(X1, 0, DZ), P(X1, 0, EAVE), P(X1, D, EAVE)]) }, g);
  const tA = EAVE - 3, gable = [f(X0, DZ), f(X0, EAVE), f(XM, RIDGE), f(X1, EAVE), f(X1, DZ), f(SX1, DZ), f(SX1, tA - 5), f(SX1 - 6, tA), f(SX0 + 6, tA), f(SX0, tA - 5), f(SX0, DZ)];
  mk("path", { class: "sil", d: poly(gable) }, g);
  mk("path", { class: "nf lo", d: open([f(SX1 + 2.4, DZ), f(SX1 + 2.4, tA - 4), f(SX1 - 5, tA + 2.4), f(SX0 + 5, tA + 2.4), f(SX0 - 2.4, tA - 4), f(SX0 - 2.4, DZ)]) }, g);
  // the loft window, round, with its cross
  const eye = circ(5, 20).map((q) => f(XM + q.u, 44 + q.v));
  mk("path", { class: "nf", d: poly(eye) }, g);
  mk("path", { class: "nf lo", d: seg(f(XM - 5, 44), f(XM + 5, 44)) + seg(f(XM, 39), f(XM, 49)) }, g);
  // two windows in the side wall
  let win = "", bar = "";
  for (const y of [10, 32]) {
    win += poly([P(X1, y, 18), P(X1, y + 12, 18), P(X1, y + 12, 29), P(X1, y, 29)]);
    bar += seg(P(X1, y + 6, 18), P(X1, y + 6, 29)) + seg(P(X1, y, 23.5), P(X1, y + 12, 23.5));
  }
  mk("path", { class: "nf", d: win }, g);
  mk("path", { class: "nf lo", d: bar }, g);
  // the roof: the near slope and the barge boards, with a small overhang
  const O = 4, m = (RIDGE - EAVE) / (X1 - XM), ez = EAVE - 5 * m, T = 3.4;
  const top = (x, y, z) => P(x, y, z + T), yA = -O, yB = D + O;
  mk("path", { class: "sil", d: poly(fillet([top(XM, yA, RIDGE), top(XM, yB, RIDGE), top(X1 + 5, yB, ez), top(X1 + 5, yA, ez)], [2, 2, 2, 2], 3)) }, g);
  const barge = [top(X0 - 5, yB, ez), top(XM, yB, RIDGE), top(X1 + 5, yB, ez), P(X1 + 5, yB, ez - 0.6), P(XM, yB, RIDGE - 0.6), P(X0 - 5, yB, ez - 0.6)];
  mk("path", { class: "sil", d: poly(fillet(barge, [1, 1, 1, 1, 1, 1], 3)) }, g);
  let tiles = "";
  for (const t of [0.25, 0.5, 0.75]) tiles += seg(top(XM + (X1 + 5 - XM) * t, yA + 2, RIDGE + (ez - RIDGE) * t), top(XM + (X1 + 5 - XM) * t, yB - 2, RIDGE + (ez - RIDGE) * t));
  mk("path", { class: "nf lo", d: tiles }, g);

  // the boat's part outside the doorway, then the near deck over it
  const fill = mk("path", { class: "fo" }, g), edge = mk("path", { class: "nf sil" }, g), seat = mk("path", { class: "nf lo" }, g), screen = mk("path", {}, g);
  for (const y of [D + 2, PIER - 3]) pile(SX1 + 3, y);
  for (const y of [D + 2, PIER - 3]) pile(X1 - 3, y);
  const near = deck(SX1, X1, D, PIER);
  mk("path", { class: "nf lo", d: seg(P(SX1 + 1, D + 6, DZ), P(X1 - 1, D + 6, DZ)) + seg(P(SX1 + 1, D + 12, DZ), P(X1 - 1, D + 12, DZ)) }, near);

  /** A convex plan cut to the part with y >= D. */
  function cut(pts) {
    const out = [];
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length];
      if (a[1] >= D) out.push(a);
      if ((a[1] >= D) !== (b[1] >= D)) { const t = (D - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * t, D]); }
    });
    return out;
  }
  const ring = (s, k) => PLAN.map(([u, v]) => [XM + u * k, D + s - LEN + LEN / 2 + (v - LEN / 2) * k]);
  function body(pts, s) {
    const a = cut(ring(s, 1)), b = cut(ring(s, 0.82));
    return hull(a.map((p) => P(p[0], p[1], 12)).concat(b.map((p) => P(p[0], p[1], G))));
  }
  const bars = (s, all) => {
    let d = "";
    for (const [v, w] of [[13, 12], [17, 12.2], [33, 11], [37, 10]]) { const y = D + s - LEN + v; if (all || y > D) d += seg(P(XM - w, y, 12), P(XM + w, y, 12)); }
    for (const u of [-6, 0, 6]) { const y0 = D + s - LEN + 17, y1 = y0 + 16; if (all || y1 > D) d += seg(P(XM + u, all ? y0 : Math.max(y0, D), 12), P(XM + u, y1, 12)); }
    return d;
  };
  // the windscreen, raked back over the forward thwart
  function glass(s, all) {
    const y = D + s - LEN + 37;
    if (!all && y - 5 < D) return "";
    return poly(fillet([P(XM - 11, y, 12), P(XM + 11, y, 12), P(XM + 9.4, y - 4, 20), P(XM - 9.4, y - 4, 20)], [1, 1, 2.5, 2.5], 3)) + seg(P(XM, y, 12), P(XM, y - 4, 20));
  }
  function draw(s) {
    insideScreen.setAttribute("d", glass(s, true));
    screen.setAttribute("d", glass(s, false));
    const full = ring(s, 1), low = ring(s, 0.82);
    inside.sil.setAttribute("d", poly(hull(full.map((p) => P(p[0], p[1], 12)).concat(low.map((p) => P(p[0], p[1], G))))));
    inside.cr.setAttribute("d", poly(ring(s, 0.86).map((p) => P(p[0], p[1], 12))));
    insideSeat.setAttribute("d", bars(s, true));
    const h = body(null, s), plane = (p) => { const [x, y] = unproj(C, p[0], p[1], 12), q = unproj(C, p[0], p[1], G); return Math.abs(y - D) < 0.05 && x > SX0 && x < SX1 || Math.abs(q[1] - D) < 0.05 && q[0] > SX0 && q[0] < SX1; };
    fill.setAttribute("d", poly(h));
    // the cut at the doorway is not an edge of the boat: leave it open
    const n = h.length; let e = "";
    for (let i = 0; i < n; i++) if (!(plane(h[i]) && plane(h[(i + 1) % n]))) e += seg(h[i], h[(i + 1) % n]);
    edge.setAttribute("d", e);
    const c = cut(ring(s, 0.86)), k = c.length; let r = "";
    for (let i = 0; i < k; i++) { const a = c[i], b = c[(i + 1) % k]; if (a[1] > D + 0.01 || b[1] > D + 0.01) r += seg(P(a[0], a[1], 12), P(b[0], b[1], 12)); }
    seat.setAttribute("d", r + bars(s, false));
    let w = "";
    for (const t of [2, 12, 22]) { const y = D + s - t; if (y > PIER + 4) w += seg(P(XM - 15 - t * 0.1, y, G), P(XM - 16 - t * 0.5, y - 12, G)) + seg(P(XM + 15 + t * 0.1, y, G), P(XM + 16 + t * 0.5, y - 12, G)); }
    wake.setAttribute("d", w);
    // the swell: ripples pushed aside and ahead of the hull
    const a = clamp((s - REST) / 50, -0.2, 1) * 6;
    let q = "";
    for (const [x, y, w] of [[7, 80, 14], [5, 95, 15], [8, 110, 14], [32, 84, 18], [36, 100, 17], [30, 113, 18], [63, 82, 14], [66, 97, 13], [62, 111, 14]]) {
      const side = Math.sign(x + w / 2 - XM);
      q += rip(clamp(x + side * a * 0.7, 3, W - 3 - w), Math.min(y + a, L - 6), w);
    }
    swell.setAttribute("d", q);
  }

  const out = spring(REST);
  let last = NaN;
  const B = register(stage, (dt) => {
    const moving = stepS(out, dt);
    if (out.x !== last) { last = out.x; draw(last); }
    return moving;
  });
  bag.add(B.unregister);

  let pt = null;
  function aim(p) {
    pt = p;
    const [x, y] = p ? unproj(C, p[0], p[1], G) : [-99, 0], on = p && x > -20 && x < W + 14 && y > -40 && y < L + 12;
    out.t = on ? clamp(16 + (y - 34) * 0.85, 6, reach) : REST;
    edge.classList.add("hi");
    read.textContent = on ? (out.t / 6).toFixed(1) + " m" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(pt); }, destroy: bag.dispose };
}

hairline({
  name: "lakehouse",
  means: "A gabled boathouse on piles: the boat slides out of its slip as far along the water as the pointer.",
  rules: [1, 3, 5, 6],
  range: [44, 64, 69],
  tour: [[133, 231], [185, 198], [116, 239], null],
  mount,
});
