/**
 * Contour site model: cut sheets stacked on a board, each contour smaller
 * than the one under it, making a hill with a small gabled house at its top
 * and a few trees on its shelves. The pointer picks a sheet: the stack opens
 * above and below it, and the gaps close with distance, staggered from it.
 * At rest the stack is slightly open at one contour, bright. The slider is
 * how far the sheets part.
 *
 * The pattern: a stack that opens at one place; the hit is on the sheets'
 * outlines at rest.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 108, Z0 = 4, TH = 4.2, N = 6, S = 1.8;
const RAD = [57, 48.5, 40, 31.5, 23, 15.5], REST = [0, 1, 1, 8, 1.5, 1], FAV = 3;
const mid = (k) => [54 - k * 2.6, 54 - k * 2.2];
const radius = (k, t) => RAD[k] * (1 + 0.08 * Math.cos(2 * t + 0.7 + k * 0.12) + 0.045 * Math.cos(3 * t - 0.6 - k * 0.2));
const outline = (k, inset) => Array.from({ length: 72 }, (_, i) => {
  const t = (i / 72) * Math.PI * 2, r = radius(k, t) - inset, [cx, cy] = mid(k), e = 1.5 + inset;
  return [clamp(cx + r * Math.cos(t), e, W - e), clamp(cy + r * Math.sin(t), e, W - e)];
});

function inside(pts, x, y) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gap = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, 0, 0], [W, W, 0], [W, 0, 0], [0, W, 0], [40, 40, Z0 + N * TH + 44]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, W, W, 4, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, Z0));

  // a tree on a near shelf stands in front of every smaller sheet above it, so it is painted after them
  const sheets = [], stack = mk("g", {}, g), near = mk("g", {}, g);
  for (let k = 0; k < N; k++) {
    const el = solid(stack), it = { k, el, ring: outline(k, 0), inner: outline(k, 1.5), lift: tween(0), last: NaN, trees: [] };
    // trees stand on the shelf between this contour and the next
    for (const [sk, t, r] of [[1, 0.95, 3.6], [1, 1.25, 3], [2, 0.1, 3.2], [0, 2.5, 3.4]]) if (sk === k) {
      const R = (radius(k, t) + radius(k + 1, t)) / 2 - 0.6, [cx, cy] = mid(k);
      it.trees.push({ x: cx + R * Math.cos(t), y: cy + R * Math.sin(t), r, el: mk("path", {}, sk ? near : el.g) });
    }
    sheets.push(it);
  }
  const top = sheets[N - 1], house = mk("path", { class: "sil" }, top.el.g), hl = mk("path", { class: "nf lo" }, top.el.g);
  const [hx, hy] = mid(N - 1), X0 = hx - 8, X1 = hx + 7, Y0 = hy - 6, Y1 = hy + 5, YM = (Y0 + Y1) / 2, EA = 8, RI = 14;

  const outlineAt = (it, z) => hull(it.ring.flatMap(([x, y]) => [P(x, y, z), P(x, y, z + TH)]));
  function draw(it, lift) {
    const z = Z0 + it.k * TH + lift, zt = z + TH;
    it.el.sil.setAttribute("d", poly(outlineAt(it, z)));
    // the crease: the near run of the top's edge, from its left end to its right
    const pts = it.inner.map(([x, y]) => P(x, y, zt));
    let l = 0, r = 0;
    pts.forEach((p, i) => { if (p[0] < pts[l][0]) l = i; if (p[0] > pts[r][0]) r = i; });
    const runPts = [];
    for (let i = r; ; i = (i + 1) % pts.length) { runPts.push(pts[i]); if (i === l) break; }
    it.el.cr.setAttribute("d", open(runPts));
    for (const t of it.trees) {
      const [cx, cy] = P(t.x, t.y, zt + t.r + 2.5), c = [];
      for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; c.push([cx + t.r * S * Math.cos(a), cy + t.r * S * Math.sin(a)]); }
      t.el.setAttribute("d", poly(c) + seg([cx, cy + t.r * S], P(t.x, t.y, zt)));
    }
    if (it !== top) return;
    const q = (x, y, h) => P(x, y, zt + h), gable = (x) => [q(x, Y0, 0), q(x, Y1, 0), q(x, Y1, EA), q(x, YM, RI), q(x, Y0, EA)];
    house.setAttribute("d", poly(hull(gable(X0).concat(gable(X1)))));
    hl.setAttribute("d", seg(q(X0, Y1, EA), q(X1, Y1, EA)) + seg(q(X1, Y1, EA), q(X1, YM, RI)) + seg(q(X1, YM, RI), q(X1, Y0, EA)) +
      open([q(X1, YM + 1.6, 0), q(X1, YM + 1.6, 5.5), q(X1, YM - 1.6, 5.5), q(X1, YM - 1.6, 0)]) +
      poly([q(X0 + 4, Y1, 3), q(X0 + 10, Y1, 3), q(X0 + 10, Y1, 6), q(X0 + 4, Y1, 6)]));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of sheets) {
      const l = tval(it.lift, now);
      if (l !== it.last) { draw(it, l); it.last = l; }
      if (!tdone(it.lift, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the sheets' outlines in the rest pose, the top one first
  let sum = 0;
  const restLift = REST.map((r) => (sum += r));
  const outs = sheets.map((it, k) => outlineAt(it, Z0 + k * TH + restLift[k]));
  function hit([sx, sy]) {
    for (let k = N - 1; k >= 0; k--) if (inside(outs[k], sx, sy)) return k;
    return -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    let up = 0;
    sheets.forEach((it, k) => {
      const d = Math.abs(k - 0.5 - a);
      up += a < 0 ? REST[k] : gap * (d < 1 ? 1 : d < 2 ? 0.4 : 0.12);
      tset(it.lift, up, now, from < 0 ? 0 : Math.abs(k - from) * 35);
      it.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "+" + (a + 1) * 2 + " m";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { gap = v; }, destroy: bag.dispose };
}

hairline({
  name: "contourmodel",
  means: "A contour site model, a hill of cut sheets with a house on top: the stack opens at the sheet under the pointer.",
  rules: [1, 2, 3, 5],
  range: [7, 13, 16],
  tour: [[197, 120], [200, 191], [238, 212], null],
  mount,
});
