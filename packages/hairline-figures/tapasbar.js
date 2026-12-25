/**
 * Tapas bar: a tiled counter stepped in three tiers of small plates, hams
 * hanging from a rail over it, an arched door, and two barrel tables with
 * stools. The pointer runs along the counter: the plates under it rise off
 * their tiers, and the ones beside them less, staggered from it. At rest a
 * few stand raised, one column bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), picked by the column's
 * rest place on screen, which never moves.
 */
const {
  Cam, circ, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 7, STEP = 15, W = 124, D = 100, H = 72, X0 = 12, FAV = 4, RISE = [17, 9, 4, 0];
const TIERS = [[10, 22, 41], [22, 34, 34], [34, 46, 27]];
const restLift = (k) => [0, 0, 3, 6, 11, 5, 0][k];
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.78);
  fit(C, [[0, D, -5], [W, 0, -5], [W, D, -5], [0, 0, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  const drum = (x, y, r, z0, z1, b = 0.8, p = g) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r, 36), disc(x, y, r - b, 36), z0, z1)); return s; };
  const line = (d, cls = "nf", p = g) => mk("path", { d, class: cls }, p);
  const ball = (q, r, n = 18) => Array.from({ length: n }, (_, i) => [q[0] + r * Math.cos(i * 2 * Math.PI / n), q[1] + r * Math.sin(i * 2 * Math.PI / n)]);

  box(0, 0, W, D, 5, 2, -5, 0);
  line(poly(fillet([P(0, D - 3, 0), P(0, D - 3, H), P(0, 0, H), P(W - 3, 0, H), P(W - 3, 0, 0), P(W - 3, 3, 0), P(3, 3, 0), P(3, D - 3, 0)], [1, 4, 4, 4, 1, 1, 1, 1])), "sil");
  line(open([P(3, D - 4, H - 2), P(3, 3, H - 2), P(W - 4, 3, H - 2)]) + seg(P(3, 3, 0), P(3, 3, H - 2)), "nf lo");
  // the arched door in the end wall
  const arch = (y0, y1, zs) => { const c = (y0 + y1) / 2, r = (y1 - y0) / 2; return [P(3, y0, 0), ...Array.from({ length: 15 }, (_, i) => P(3, c - r * Math.cos(i * Math.PI / 14), zs + r * Math.sin(i * Math.PI / 14))), P(3, y1, 0)]; };
  line(open(arch(58, 86, 34))); line(open(arch(61, 83, 34)) + seg(P(3, 72, 0), P(3, 72, 45)), "nf lo");
  // the rail of hams
  line(seg(P(3, 12, 67), P(W - 3, 12, 67)));
  for (let i = 0; i < 6; i++) {
    const x = 15 + i * 18.5, z = 47 + (i % 2) * 2;
    line(seg(P(x, 12, 67), P(x, 12, z + 13)));
    line(poly(hull(ball(P(x, 12, z), 7.4).concat(ball(P(x + 1, 12, z + 12), 2.4)))), "");
    line(open([-1.1, -0.6, 0, 0.6, 1.1].map((t) => { const q = P(x, 12, z); return [q[0] + 7 * Math.sin(t) * 0.95, q[1] - 1.4 + 2.4 * Math.cos(t)]; })), "nf lo");
  }

  const cols = Array.from({ length: N }, (_, k) => ({ k, plates: [], lift: tween(restLift(k)), last: NaN, mid: P(X0 + 4 + k * STEP, 28, 34)[0] }));
  TIERS.forEach(([y0, y1, z], t) => {
    box(X0 - 5, y0, X0 + N * STEP - 2, y1, 1.6, 1, 0, z);
    for (const c of cols) {
      const x = X0 + 4 + c.k * STEP, y = (y0 + y1) / 2 + 0.3, p = mk("g", {}, g), s = drum(x, y, 6, z, z + 1.5, 1.4, p), kind = (c.k + t) % 3;
      if (kind === 0) line(poly(hull([[3.6, 0], [3, 2], [1.4, 3.4]].flatMap(([r, h]) => ringAt(P, disc(x, y, r, 16), z + 1.5 + h)))), "", p);
      if (kind === 1) for (const [a, b] of [[-1.8, -1], [1.8, -1.2], [0, 1.8]]) line(poly(ball(P(x + a, y + b, z + 3.2), 2.6)), "", p);
      if (kind === 2) { line(seg(P(x, y, z + 3), P(x, y, z + 10)), "nf", p); line(poly(hull(ringAt(P, disc(x, y, 3, 16), z + 1.5).concat(ringAt(P, disc(x, y, 2.6, 16), z + 4.5)))), "", p); }
      c.plates.push({ p, s });
    }
  });
  // the tiled front: two courses of diamonds, and a foot rail
  const F = (x, z) => P(x, 46, z), tw = STEP * N / 9, tx = X0 - 3.5;
  let tiles = seg(F(tx - 0.5, 24), F(tx + tw * 9 - 0.5, 24)) + seg(F(tx - 0.5, 4), F(tx + tw * 9 - 0.5, 4)), dia = "";
  for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) { const x = tx + (i + 0.5) * tw - 0.5, z = 9 + j * 10; dia += poly([F(x - tw / 2 + 0.8, z), F(x, z + 4.5), F(x + tw / 2 - 0.8, z), F(x, z - 4.5)]); }
  line(dia, "nf lo"); line(tiles, "nf lo");

  // barrel tables and their stools
  const barrel = (x, y) => {
    const prof = (t) => 8.5 + 3 * Math.sin(t * Math.PI), all = [];
    for (let i = 0; i <= 10; i++) all.push(...ringAt(P, disc(x, y, prof(i / 10), 36), 24 * i / 10));
    line(poly(hull(all)), "sil");
    for (const t of [0.22, 0.75]) line(open(disc(x, y, prof(t), 60).map((q) => [q, P(q.u, q.v, 24 * t)]).filter(([q]) => front(q)).sort((a, b) => a[1][0] - b[1][0]).map((q) => q[1])), "nf lo");
    drum(x, y, 13, 24, 26.5, 1.4);
    drum(x - 4, y + 2, 4, 26.5, 27.6, 1); drum(x + 5, y - 2, 2, 26.5, 32, 0.6);
  };
  const stool = (x, y) => { line([[-4, -4], [4, -4], [-4, 4], [4, 4]].map(([a, b]) => seg(P(x + a * 0.6, y + b * 0.6, 15), P(x + a, y + b, 0))).join("")); drum(x, y, 5.5, 15, 17.5, 1); };
  stool(13, 70); barrel(31, 78); stool(50, 84); stool(75, 72); barrel(96, 78); stool(114, 86);

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const c of cols) {
      const z = tval(c.lift, now);
      if (z !== c.last) { c.last = z; c.plates.forEach((q, t) => q.p.setAttribute("transform", `translate(0 ${((P(0, 0, z)[1] - P(0, 0, 0)[1]) * lerp(1.15, 0.85, t / 2)).toFixed(2)})`)); }
      if (!tdone(c.lift, now)) m = true;
    }
    return m;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    if (sy < 20 || sy > 300 || sx < cols[0].mid - 45 || sx > cols[N - 1].mid + 45) return -1;
    return cols.reduce((a, c) => (Math.abs(c.mid - sx) < Math.abs(cols[a].mid - sx) ? c.k : a), 0);
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const c of cols) {
      tset(c.lift, a < 0 ? restLift(c.k) : RISE[Math.min(3, Math.abs(c.k - a))], now, from < 0 ? 0 : Math.abs(c.k - from) * stag);
      for (const q of c.plates) q.s.sil.classList.toggle("hi", c.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : (a + 1) * 3 + " plates";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "tapasbar",
  means: "A tapas bar: the small plates on the counter's three tiers rise under the pointer, and the ones beside them follow.",
  rules: [1, 2, 3, 5],
  range: [0, 45, 90],
  tour: [[189, 132], [230, 150], [288, 182], null],
  mount,
});
