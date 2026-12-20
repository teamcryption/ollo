/**
 * Prairie house: a long low house under two stacked hipped roofs that run far
 * out past the walls, ribbon windows below each, a broad chimney at the
 * centre and a walled terrace in front. The pointer picks a layer by where it
 * stands at rest: the house parts under it, the joints beside it opening less
 * and later, and the open rooms show. At rest the layers are closed and the
 * upper roof is bright. The slider is how far a joint opens.
 *
 * The pattern: one of many in a stack (riffle); the hit is tested against the
 * layers' resting outlines, which never move.
 */
const {
  Cam, facing, fillet, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const FAV = 2, STEP = 70, FALL = [1, 0.5], CH = [42, 12, 60, 22];
const Z1 = 24, Z2 = 30, Z3 = 49;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amount = value;
  const C = Cam(45, 0.5, 2.08);
  fit(C, [[-18, -14, 0], [120, -14, 0], [120, 60, -4], [-18, 60, -4], [50, 17, 98]], 200, 166);
  const P = proj(C), front = facing(C), kz = P(0, 0, 0)[1] - P(0, 0, 1)[1];
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1, b = 0.9) => {
    const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const lines = (par, list) => mk("path", { class: "nf lo", d: list.map(([a, b]) => seg(P(...a), P(...b))).join("") }, par);
  const round = (pts, r = 1.2) => poly(fillet(pts.map((p) => P(...p)), pts.map(() => r)));
  // a storey with no lid: its walls, the opening at their top and the folds of the room inside
  const storey = (par, x0, y0, x1, y1, z0, z1) => {
    box(par, x0, y0, x1, y1, z0, z1, 0.8, 2);
    const t = 2, d = (z1 - z0 - 1) * 1.2247, a = [x0 + t + d, y0 + t + d];
    mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(x0 + t, y0 + t, x1 - t, y1 - t, 0.6), z1)) }, par);
    lines(par, [[[x0 + t, y0 + t, z1], [...a, z1]], [[...a, z1], [x1 - t, a[1], z1]], [[...a, z1], [a[0], y1 - t, z1]]]);
  };
  // a ribbon of tall panes on each near wall
  const ribbon = (par, x0, y0, x1, y1, z0, z1, n, m) => {
    mk("path", { class: "nf", d: round([[x0 + 4, y1, z0], [x1 - 4, y1, z0], [x1 - 4, y1, z1], [x0 + 4, y1, z1]]) + round([[x1, y0 + 3, z0], [x1, y1 - 3, z0], [x1, y1 - 3, z1], [x1, y0 + 3, z1]]) }, par);
    const l = [];
    for (let i = 1; i < n; i++) { const x = x0 + 4 + (x1 - x0 - 8) * i / n; l.push([[x, y1, z0], [x, y1, z1]]); }
    for (let i = 1; i < m; i++) { const y = y0 + 3 + (y1 - y0 - 6) * i / m; l.push([[x1, y, z0], [x1, y, z1]]); }
    lines(par, l);
  };
  // a low hipped roof: a thin eave all round, then four slopes to its crown
  const hip = (par, e, c, z, zc, t = 2.2) => {
    const ring = rrect(e[0], e[1], e[2], e[3], 1.2), top = rrect(c[0], c[1], c[2], c[3], 0.8);
    const pts = hull([...ringAt(P, ring, z), ...ringAt(P, ring, z + t), ...ringAt(P, top, zc)]);
    const sil = mk("path", { class: "sil", d: poly(pts) }, par);
    mk("path", { class: "nf lo", d: open([P(e[0] + 0.6, e[3], z + t), P(e[2], e[3], z + t), P(e[2], e[1] + 0.6, z + t)]) + poly(ringAt(P, top, zc))
      + [[0, 1], [2, 1], [2, 3], [0, 3]].map(([i, j]) => seg(P(e[i], e[j], z + t), P(c[i], c[j], zc))).join("") }, par);
    return { sil, pts };
  };
  const g = mk("g", {}, svg);
  box(g, -18, -14, 120, 60, -4, 0, 7, 1.8);
  storey(g, 6, 0, 98, 34, 0, Z1);
  ribbon(g, 6, 0, 98, 34, 5, 19, 14, 5);
  // the terrace: a low walled platform with capped piers, and its steps
  box(g, 14, 34, 66, 51, 0, 6, 0.8, 0.8);
  box(g, 12.6, 49, 67.4, 52.4, 6, 7.6, 0.8, 0.7);
  box(g, 64, 36, 67.4, 52.4, 6, 7.6, 0.8, 0.7);
  for (const x of [11, 62]) { box(g, x, 47, x + 7, 54, 0, 10, 0.8, 0.7); box(g, x - 1.2, 45.8, x + 8.2, 55.2, 10, 11.6, 1, 0.8); }
  for (let i = 0; i < 3; i++) box(g, 72, 34, 88, 46 - i * 4, i * 1.6, (i + 1) * 1.6, 0.7, 0.7);

  // under each roof the chimney's shaft shows, as tall as the joint is open
  const layers = [1, 2].map((k) => ({ k, gap: tween(0), last: NaN }));
  const bases = [Z1 - 14, Z3 - 12];
  layers.forEach((l, i) => {
    l.shaft = solid(mk("g", {}, g));
    l.g = mk("g", {}, g);
    l.base = bases[i];
  });
  const [L1, L2] = layers;
  const r1 = hip(L1.g, [-11, -9, 113, 43], [26, 5, 78, 29], Z1, Z2);
  L1.sil = r1.sil;
  storey(L1.g, 26, 5, 78, 29, Z2, Z3);
  ribbon(L1.g, 26, 5, 78, 29, Z2 + 3, Z3 - 4, 8, 4);
  const r3 = hip(L2.g, [15, -4, 89, 38], [36, 16, 68, 18], Z3, Z3 + 9);
  L2.sil = r3.sil;
  box(L2.g, ...CH, Z3 + 7, Z3 + 19, 0.8, 0.8);
  box(L2.g, CH[0] - 1.6, CH[1] - 1.6, CH[2] + 1.6, CH[3] + 1.6, Z3 + 19, Z3 + 21.4, 1, 1);

  const [sr, si] = rings(...CH, 0.8, 0.8);
  const B = register(stage, (_dt, now) => {
    let sum = 0, moving = false;
    for (const l of layers) {
      const gap = tval(l.gap, now), under = sum;
      sum += gap;
      if (!tdone(l.gap, now)) moving = true;
      if (sum + under * 1000 === l.last) continue;
      l.last = sum + under * 1000;
      l.g.setAttribute("transform", `translate(0 ${(-sum * kz).toFixed(2)})`);
      put(l.shaft, gap > 0.3 ? prism(P, front, sr, si, l.base + under, l.base + sum + 4) : { sil: "", crease: "" });
    }
    return moving;
  });
  bag.add(B.unregister);

  const inside = ([x, y], pts) => {
    let on = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [a, b] = pts[i], [c, d] = pts[j];
      if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) on = !on;
    }
    return on;
  };
  const whole = hull([...ringAt(P, rrect(-18, -14, 120, 60, 4), -4), ...r1.pts, ...r3.pts, P(50, 17, Z3 + 24)]);
  const hit = (p) => (inside(p, r3.pts) || (inside(p, whole) && p[1] < P(50, 17, Z3 + 5)[1]) ? 2 : inside(p, whole) ? 1 : 0);
  let act = -1;
  function set(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a || act;
    act = a;
    let lift = 0;
    for (const l of layers) {
      const v = a ? amount * FALL[Math.abs(l.k - a)] : 0;
      if (l.k <= a) lift += v;
      tset(l.gap, v, now, from > 0 ? Math.abs(l.k - from) * STEP : 0);
      l.sil.classList.toggle("hi", l.k === (a || FAV));
    }
    read.textContent = a ? Math.round(lift * 8) + " cm" : "rest";
    B.wake();
  }
  set(0);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(0) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amount = v; set(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "prairiehouse",
  means: "A long low prairie house: its wide roof planes lift apart at the layer under the pointer, opening less the farther they are.",
  rules: [1, 2, 3, 5],
  range: [10, 17, 21],
  tour: [[87, 139], [259, 225], [176, 131], null],
  mount,
});
