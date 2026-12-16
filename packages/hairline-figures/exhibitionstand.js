/**
 * Exhibition stand: a corner booth on a raised floor, with a tower in the
 * corner, a big screen on one wall, a curved counter at the front and three
 * roll-up banners along the other wall. The banner nearest the pointer runs up
 * to its full height and the others wind down into their cases with distance.
 * At rest they stand at three heights, the tallest bright. The slider is how
 * high a banner can go.
 *
 * The pattern: a discrete pick, staggered out from the pointer; the hit is on
 * the banners' fixed places.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, tdone, tset, tval, tween,
  disposer, mk, pointer, put, rad, register, solid,
} = HL;

const L = 136, S = 1.56, H = 74, BY = 22, BW = 28, CASE = 5, X = [32, 66, 100], REST = [0.98, 0.66, 0.84];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let tall = value, over = null, now = 0;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, 0, -6], [L, 0, -6], [0, L, -6], [L, L, -6], [0, 0, 100]], 200, 164);
  const P = proj(C), front = facing(C);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.5) => { const s = solid(to), [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, (x1 - x0) * 0.25, (y1 - y0) * 0.25)); put(s, prism(P, front, a, b, z0, z1)); return s; };
  const drum = (to, x, y, q, z0, z1) => { const s = solid(to), at = (c) => ({ ...c, u: c.u + x, v: c.v + y }); put(s, prism(P, front, circ(q, 48).map(at), q > 3 ? circ(q - 1, 48).map(at) : null, z0, z1)); return s; };
  const onX = (to, x, y0, z0, y1, z1, r, cls = "") => mk("path", { class: cls, d: poly(rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v))) }, to);
  const line = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((p) => P(...p))) }, to);
  const g = mk("g", {}, svg);
  box(g, 0, 0, L, L, -6, 0, 5);
  mk("path", { class: "nf lo", d: poly(rrect(14, 14, L - 6, L - 6, 4, 6).map((q) => P(q.u, q.v, 0))) }, g);

  // two walls and the corner tower with its open rings
  box(g, 0, 4, 5, L, 0, H, 1); box(g, 4, 0, L, 5, 0, H, 1);
  for (const x of [62, 100]) line(g, [[x, 5, 1], [x, 5, H - 1]]);
  box(g, 0, 0, 20, 20, 0, 98, 3);
  for (const z of [80, 86, 92]) mk("path", { class: "nf lo", d: open([P(1.5, 20, z), P(18, 20, z), P(20, 18, z), P(20, 1.5, z)]) }, g);

  // the big screen: a round dial and a rising row of bars
  box(g, 5, 38, 9, 126, 20, 66, 1);
  onX(g, 9, 41, 23, 123, 63, 1.5, "nf lo");
  mk("path", { class: "nf", d: poly(circ(10, 40).map((q) => P(9, 102 + q.u, 46 + q.v))) }, g);
  mk("path", { class: "nf", d: open(circ(10, 40).slice(0, 11).map((q) => P(9, 102 + q.u * 0.55, 46 + q.v * 0.55))) }, g);
  [12, 18, 15, 25, 31].forEach((h, i) => onX(g, 9, 80 - i * 8, 27, 85 - i * 8, 27 + h, 1));

  // the banners: case, sheet, top rail, and the print that rides up with the sheet
  const banners = X.map((x, i) => {
    const b = mk("g", {}, g);
    const foot = [4, BW - 7].map((u) => box(b, x + u, BY - 5, x + u + 3, BY + 9, 0, 1.5, 1));
    const sheet = mk("path", { class: "sil" }, b), art = mk("path", { class: "nf" }, b), text = mk("path", { class: "nf lo" }, b), rail = solid(b);
    box(b, x - 1, BY - 2, x + BW + 1, BY + 5, 1.5, CASE + 1.5, 2);
    return { x, sheet, art, text, rail, foot, tw: tween(REST[i]), last: NaN, sx: P(x + BW / 2, BY, 34)[0] };
  });

  // a plant, then a tall round table with two stools
  drum(g, 24, 118, 7, 0, 11);
  for (const [a, h] of [[150, 30], [30, 26], [100, 36], [-10, 22], [200, 24], [60, 32]]) {
    const p = P(24, 118, 11), q = P(24 + 13 * Math.cos(rad(a)), 118 + 13 * Math.sin(rad(a)), h), dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy), w = 5;
    const leaf = [0, 0.25, 0.55, 0.8, 1, 0.8, 0.55, 0.25].map((t, k) => { const s = k < 5 ? 1 : -1, n = [0, 0.7, 1, 0.65, 0][k < 5 ? k : 8 - k] * w * s; return [p[0] + dx * t - dy / d * n, p[1] + dy * t + dx / d * n]; });
    mk("path", { class: "sil", d: poly(fillet(leaf, leaf.map(() => 3))) }, g);
  }
  const stool = (x, y) => { drum(g, x, y, 5, 0, 1.5); drum(g, x, y, 1, 1.5, 17); drum(g, x, y, 6, 17, 20); };
  stool(44, 78);
  drum(g, 58, 92, 7, 0, 2); drum(g, 58, 92, 1.4, 2, 27); drum(g, 58, 92, 13, 27, 30);
  stool(66, 112);

  // the counter: a curved front under a wider top, with a tablet and leaflets
  const bow = (o) => { const out = []; for (let a = -18; a <= 108; a += 6) out.push([84 + (34 + o) * Math.cos(rad(a)), 84 + (34 + o) * Math.sin(rad(a))]); for (let a = 108; a >= -18; a -= 6) out.push([84 + (18 - o) * Math.cos(rad(a)), 84 + (18 - o) * Math.sin(rad(a))]); return fillet(out, out.map(() => 1.5), 3); };
  const slab = (o, z0, z1) => {
    const ring = bow(o), top = ring.map(([x, y]) => P(x, y, z1)), low = ring.map(([x, y]) => P(x, y, z0)), n = ring.length;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; mk("path", { class: "fo", d: poly([top[i], top[j], low[j], low[i]]) }, g); }
    const iL = top.reduce((b, p, i) => p[0] < top[b][0] ? i : b, 0), iR = top.reduce((b, p, i) => p[0] > top[b][0] ? i : b, 0), run = [];
    for (let i = iR; ; i = (i + 1) % n) { run.push(low[i]); if (i === iL) break; }
    mk("path", { class: "sil nf", d: open([top[iR], ...run, top[iL]]) }, g);
    mk("path", { class: "sil", d: poly(top) }, g);
  };
  slab(0, 0, 28); slab(2.5, 28, 31);
  for (let a = 12; a <= 78; a += 11) line(g, [[84 + 34 * Math.cos(rad(a)), 84 + 34 * Math.sin(rad(a)), 3], [84 + 34 * Math.cos(rad(a)), 84 + 34 * Math.sin(rad(a)), 26]]);
  for (const z of [31, 32.5]) box(g, 103, 76, 113, 88, z, z + 1.5, 1);
  box(g, 78, 103, 92, 112, 31, 33, 1.5);

  function draw() {
    for (const b of banners) {
      const v = tval(b.tw, now);
      if (v === b.last) continue;
      b.last = v;
      const z0 = CASE, z1 = CASE + 4 + v * tall, y = BY + 1.5, at = (u, z) => P(b.x + u, y, z), seen = (z) => z > CASE + 3;
      b.sheet.setAttribute("d", poly([at(1, z0), at(1, z1), at(BW - 1, z1), at(BW - 1, z0)]));
      const [o, n] = rings(b.x, y - 1.2, b.x + BW, y + 1.2, 1, 0.5);
      put(b.rail, prism(P, front, o, n, z1 - 1, z1 + 1.5));
      const disc = circ(8, 40).filter((q) => seen(z1 - 15 + q.v)).map((q) => at(BW / 2 + q.u, z1 - 15 + q.v));
      b.art.setAttribute("d", seen(z1 - 22) ? poly(disc) : "");
      b.text.setAttribute("d", [[30, 5], [35, 5], [40, 10], [50, 5], [55, 5], [60, 8]].filter(([d]) => seen(z1 - d)).map(([d, m]) => open([at(m, z1 - d), at(BW - m, z1 - d)])).join(""));
    }
  }
  const B = register(stage, (_, t) => { now = t; draw(); return banners.some((b) => !tdone(b.tw, now)); });
  bag.add(B.unregister);
  function roll() {
    const on = over ?? 0;
    banners.forEach((b, i) => {
      const d = Math.abs(i - on);
      tset(b.tw, over === null ? REST[i] : [1, 0.42, 0.12][d], performance.now(), d * 60);
      for (const s of [b.sheet, b.rail.sil]) s.classList.toggle("hi", i === on);
    });
    read.textContent = over === null ? "rest" : Math.round((tall + 10) * 2.6) + " cm";
    draw(); B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { over = banners.reduce((m, b, i) => Math.abs(b.sx - p[0]) < Math.abs(banners[m].sx - p[0]) ? i : m, 0); roll(); },
    leave: () => { over = null; roll(); },
  }));
  bag.add(() => svg.replaceChildren());
  roll();
  return { set: (v) => { tall = v; banners.forEach((b) => { b.last = NaN; }); roll(); }, destroy: bag.dispose };
}

hairline({
  name: "exhibitionstand",
  means: "An exhibition stand: the banner nearest the pointer rolls up to full height and the others wind down into their cases.",
  rules: [2, 3, 4, 8],
  range: [50, 66, 78],
  tour: [[300, 130], [255, 110], [210, 100], null],
  mount,
});
