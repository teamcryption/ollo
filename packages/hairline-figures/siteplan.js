/**
 * Site plan: a hedged plot on its slab, with a drive, a path and round trees,
 * and the house on its footprint: a gabled main range, a cross wing and a flat
 * garage. The house is drawn up out of the plan: the nearer the pointer, the
 * taller it stands, and the trees grow near it too. At rest it is part built,
 * its main range bright. The slider is the full height, as a share.
 *
 * The pattern: one continuous spring for the house, one per tree (terrain);
 * the hit is on the ground plane, which never moves.
 */
const {
  Cam, clamp, fillet, fit, hull, open, poly, proj, r2, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 142, D = 114, C0 = 2.02, REST = 0.4;
const M = { x0: 34, x1: 92, y0: 24, y1: 54 }, G = { x0: 42, x1: 64, y1: 72 }, A = { x0: 92, x1: 118, y0: 30, y1: 56 };
const TREES = [[18, 20, 8], [128, 20, 7], [18, 56, 7], [22, 92, 9], [70, 92, 6], [128, 76, 6]];
const GATE = [94, 116], WALK = [76, 84];
/** A solid on any footprint, concave or not: its outline, and the near top edge as the one crease. */
const extrude = (P, pts, z0, z1) => {
  let a = 0, b = 0;
  const sx = pts.map((p) => p[0] - p[1]), n = pts.length;
  sx.forEach((v, i) => { if (v > sx[a]) a = i; if (v < sx[b]) b = i; });
  const walk = (i, j) => { const o = [pts[i]]; while (i !== j) { i = (i + 1) % n; o.push(pts[i]); } return o; };
  const depth = (w) => Math.max(...w.map((p) => p[0] + p[1]));
  let near = walk(a, b), far = walk(b, a);
  if (depth(far) > depth(near)) [near, far] = [far.reverse(), near.reverse()];
  const at = (w, z) => w.map((p) => P(p[0], p[1], z));
  return { sil: poly(at(near, z0).concat(at(far, z1))), crease: open(at(near, z1)) };
};
const round = (pts, r) => fillet(pts, pts.map(() => r), 4);
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, C0);
  fit(C, [[0, 0, 0], [W, D, -6], [W, 0, -6], [0, D, -6], [M.x0, M.y0, 50], [M.x1, M.y0, 46]], 200, 166);
  const P = proj(C), g = mk("g", {}, svg);
  const block = (pts, r, z0, z1) => { const s = solid(g); put(s, extrude(P, round(pts, r), z0, z1)); return s; };
  const tree = (x, y, z, r, parent) => {
    const t = mk("g", {}, parent), [cx, cy] = P(x, y, z + r * 1.5), q = r * C0;
    mk("path", { class: "nf sil", d: seg(P(x, y, z), P(x, y, z + r)) }, t);
    mk("ellipse", { class: "sil", cx: r2(cx), cy: r2(cy), rx: r2(q), ry: r2(q) }, t);
    const arc = [];
    for (let i = 0; i <= 10; i++) { const a = 0.15 + i * 0.13; arc.push([cx + q * 0.68 * Math.cos(a), cy + q * 0.68 * Math.sin(a)]); }
    mk("path", { class: "nf lo", d: open(arc) }, t);
    return t;
  };

  // the slab, the drive with its joints, the path, the far hedges
  block(rect(0, 0, W, D), 3, -6, 0);
  let d = "";
  for (const x of GATE) d += seg(P(x, A.y1, 0), P(x, D, 0));
  for (let y = A.y1 + 10; y < D - 4; y += 10) d += seg(P(GATE[0], y, 0), P(GATE[1], y, 0));
  mk("path", { class: "nf lo", d }, g);
  for (let y = M.y1 + 6; y < D - 4; y += 9) mk("path", { class: "nf lo", d: poly(round(rect(WALK[0], y, WALK[1], y + 6), 1.5).map((p) => P(p[0], p[1], 0))) }, g);
  block([[4, 4], [W - 4, 4], [W - 4, 8], [8, 8], [8, D - 4], [4, D - 4]], 1.8, 0, 6);

  // far trees, the house, near trees, the near hedge with its two gaps
  const trees = TREES.map(([x, y, r], k) => ({ x, y, r, rest: 0.75 + (k % 3) * 0.1, sp: spring(0.75 + (k % 3) * 0.1, { eps: 0.002 }), drawn: NaN }));
  const plant = (t) => { t.g = tree(t.x, t.y, 0, t.r, g); t.o = P(t.x, t.y, 0); };
  trees.slice(0, 2).forEach(plant);
  const main = solid(g), mainD = mk("path", { class: "nf lo" }, main.g);
  const garage = solid(g), garD = mk("path", { class: "nf lo" }, garage.g);
  const wing = solid(g), wingD = mk("path", { class: "nf lo" }, wing.g);
  trees.slice(2).forEach(plant);
  block(rect(4, D - 8, WALK[0] - 3, D - 4), 1.8, 0, 6);
  block(rect(WALK[1] + 1, D - 8, GATE[0] - 1, D - 4), 1.8, 0, 6);
  block([[W - 8, 8], [W - 4, 8], [W - 4, D - 4], [GATE[1] + 2, D - 4], [GATE[1] + 2, D - 8], [W - 8, D - 8]], 1.8, 0, 6);

  const shell = (pts) => { const h = hull(pts.map((p) => P(...p))); return poly(fillet(h, h.map(() => 2.2), 4)); };
  const sp = spring(REST, { eps: 0.002 });
  let drawn = NaN;
  function house(t) {
    if (t === drawn) return;
    drawn = t;
    const h = 2 + 21 * t, rise = 17 * t, ym = (M.y0 + M.y1) / 2, rm = h + rise;
    const onY = (x0, x1, a, b, y) => poly([P(x0, y, h * a), P(x1, y, h * a), P(x1, y, h * b), P(x0, y, h * b)]);
    const onX = (y0, y1, a, b, x) => poly([P(x, y0, h * a), P(x, y1, h * a), P(x, y1, h * b), P(x, y0, h * b)]);
    const base = (x0, y0, x1, y1, z) => rect(x0, y0, x1, y1).flatMap(([x, y]) => [[x, y, 0], [x, y, z]]);
    // the main range: its ridge runs along x, the gable end faces right
    put(main, {
      sil: shell([...base(M.x0, M.y0, M.x1, M.y1, h), [M.x0, ym, rm], [M.x1, ym, rm]]),
      crease: open([P(M.x0, M.y1, h), P(M.x1, M.y1, h), P(M.x1, ym, rm)]),
    });
    mainD.setAttribute("d", onY(76, 84, 0, 0.72, M.y1) + onY(67, 73, 0.35, 0.75, M.y1));
    // the garage: a flat roof, and a wide door with its slats
    put(garage, extrude(P, round(rect(A.x0, A.y0, A.x1, A.y1), 1), 0, h * 0.72));
    garD.setAttribute("d", onY(95, 115, 0, 0.56, A.y1) + [0.19, 0.38].map((a) => seg(P(95, A.y1, h * a), P(115, A.y1, h * a))).join(""));
    // the cross wing: same eaves, a lower ridge that dies into the main slope
    const xm = (G.x0 + G.x1) / 2, rw = h + rise * 0.8, yb = M.y1 - (M.y1 - ym) * 0.8;
    put(wing, {
      sil: shell([...base(G.x0, M.y1, G.x1, G.y1, h), [xm, yb, rw], [xm, G.y1, rw]]),
      crease: open([P(G.x0, G.y1, h), P(xm, G.y1, rw), P(G.x1, G.y1, h), P(G.x1, M.y1, h)]),
    });
    wingD.setAttribute("d", onY(47, 59, 0.3, 0.78, G.y1) + seg(P(53, G.y1, h * 0.3), P(53, G.y1, h * 0.78)) + onX(58, 67, 0.3, 0.78, G.x1));
  }

  const B = register(stage, (dt) => {
    let m = stepS(sp, dt);
    house(clamp(sp.x, 0, 1.15));
    for (const t of trees) {
      if (stepS(t.sp, dt)) m = true;
      const s = r2(t.sp.x);
      if (s === t.drawn) continue;
      t.drawn = s;
      t.g.setAttribute("transform", `translate(${r2(t.o[0] * (1 - s))} ${r2(t.o[1] * (1 - s))}) scale(${s})`);
    }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const off = over && Math.hypot(Math.max(0, M.x0 - over[0], over[0] - A.x1), Math.max(0, M.y0 - over[1], over[1] - G.y1));
    sp.t = over ? top * (1 - 0.8 * clamp(off / 55, 0, 1)) : REST;
    for (const t of trees) t.sp.t = over ? 1.2 - 0.6 * clamp(Math.hypot(over[0] - t.x, over[1] - t.y) / 80, 0, 1) : t.rest;
    for (const s of [main, wing]) s.sil.classList.add("hi");
    read.textContent = over ? (sp.t * 8.4).toFixed(1) + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const q = unproj(C, p[0], p[1], 0); over = q[0] > -20 && q[0] < W + 14 && q[1] > -20 && q[1] < D + 14 ? q : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { top = v; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "siteplan",
  means: "A site plan with hedges, a drive and trees: the house draws up from its footprint as the pointer comes near.",
  rules: [1, 3, 5, 6],
  range: [0.8, 1, 1.15],
  tour: [[209, 178], [80, 174], [255, 238], null],
  mount,
});
