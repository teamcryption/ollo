/**
 * Outdoor kitchen: an L-shaped counter on a paved terrace with a gas grill, a
 * domed pizza oven with its flue and a sink, two stools at the counter, and a
 * louvred pergola over the long run. The higher the pointer, the further the
 * grill's hood swings open on its back hinge, and the louvres above turn open
 * with it to let the smoke out. At rest the hood is ajar, bright. The slider
 * is how quickly it follows.
 *
 * The pattern: one continuous input on one spring; the hit is the pointer's
 * height on screen, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, seg,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

/** The camera and a few builders: boxes, round things, panes and L-shaped tops. */
function kit(svg, S, ext, cy = 164) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const W3 = (pts) => pts.map((q) => P(...q));
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const pane = (pts, r = 1) => poly(fillet(W3(pts), pts.map(() => r * S), 3));
  const rod = (pts) => open(W3(pts));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8, s = solid(p)) => {
    const [a, i] = rings(x0, y0, x1, y1, r, b || 0.5);
    put(s, prism(P, front, a, b ? i : null, z0, z1));
    return s;
  };
  const at = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cyl = (p, x, y, r, z0, z1, b = 0.8, s = solid(p)) => { put(s, prism(P, front, at(x, y, r), b ? at(x, y, r - b) : null, z0, z1)); return s; };
  return { C, P, g, W3, line, pane, rod, box, at, cyl };
}
const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
const ZT = 31, REST = 16, MAX = 105, GX0 = 36, GX1 = 70, HY = 10, HZ = 35, HR = 9, PZ = 78;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, W3, line, pane, rod, box, at, cyl } = kit(svg, 1.72, [[-2, -2, PZ + 7], [118, 96, -4], [118, -2, -4], [-2, 96, -4]]);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => pane([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], r);
  const fx = (x, y0, z0, y1, z1, r = 0.8) => pane([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], r);
  const flat = (z, x0, y0, x1, y1, r = 1) => pane([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], r);
  const ell = (x0, y0, x1, y1, d, z0, z1) => poly(fillet(W3([[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x1, y0 + d, z0], [x0 + d, y0 + d, z0], [x0 + d, y1, z0], [x0, y1, z0], [x0, y1, z1]]), [0, 1, 1, 2, 2, 2, 1, 1], 3));
  const lip = (x0, y0, x1, y1, d, z, b) => rod([[x1 - b, y0 + 1, z], [x1 - b, y0 + d - b, z], [x0 + d - b, y0 + d - b, z], [x0 + d - b, y1 - b, z], [x0 + 1, y1 - b, z]]);

  // the terrace, the back posts and back beam of the pergola
  box(g, -2, -2, 118, 96, -4, 0, 2.4, 1.2);
  let j = "";
  for (let i = 1; i < 6; i++) { const v = i * 16; j += rod([[v, 2, 0], [v, 94.6, 0]]) + rod([[2, v, 0], [116.6, v, 0]]); }
  line(g, j);
  for (const [x, y] of [[4, 4], [112, 4], [4, 32]]) box(g, x - 1.8, y - 1.8, x + 1.8, y + 1.8, 0, PZ, 0.7, 0);
  box(g, 1, 2.6, 115, 5.4, PZ, PZ + 4, 0.6, 0);

  // the counter: an L of cupboards under a stone top
  line(g, ell(10, 8, 104, 88, 22, 0, ZT - 1), "sil");
  line(g, fy(30, 34, 3, 44, ZT - 4) + fy(30, 46, 3, 62, ZT - 4) + fy(30, 64, 3, 80, ZT - 4) + fy(30, 82, 3, 102, ZT - 4) + fx(32, 34, 3, 50, ZT - 4) + fx(32, 52, 3, 68, ZT - 4) + fx(32, 70, 3, 86, ZT - 4), "");
  line(g, rod([[60, 30.4, 18], [60, 30.4, 24]]) + rod([[66, 30.4, 18], [66, 30.4, 24]]) + rod([[32.4, 48, 18], [32.4, 48, 24]]) + rod([[32.4, 72, 18], [32.4, 72, 24]]), "nf");
  line(g, ell(9, 7, 105, 89, 24, ZT - 1, ZT + 1.6), "sil");
  line(g, lip(9, 7, 105, 89, 24, ZT + 1.6, 1));
  const Z = ZT + 1.6;

  // the sink and its tap; the oven on its hearth with its mouth and flue
  line(g, flat(Z, 14, 68, 28, 84, 2), ""); line(g, flat(Z, 15.6, 69.6, 26.4, 82.4, 1.6));
  line(g, open(fillet(W3([[11.6, 76, Z], [11.6, 76, Z + 9], [19, 76, Z + 9], [19, 76, Z + 6]]), [0, 4, 4, 0], 4)), "nf sil");
  box(g, 12, 38, 30, 60, Z, Z + 3, 1.2, 0.8);
  const dome = [];
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); dome.push(...ringAt(P, at(21, 49, 9 * Math.cos(a) + 0.4, 30), Z + 3 + 11 * Math.sin(a))); }
  line(g, poly(hull(dome)), "");
  line(g, poly(fillet(W3([[29.6, 44.6, Z + 3], [29.6, 44.6, Z + 8], [29.6, 49, Z + 11], [29.6, 53.4, Z + 8], [29.6, 53.4, Z + 3]]), [0.6, 2, 3, 2, 0.6], 3)), "");
  cyl(g, 19, 47, 1.8, Z + 12, Z + 24, 0);

  // the grill: firebox, grate and food, the hood on its hinge
  box(g, GX0, 10, GX1, 28, Z, HZ + 0.4, 1.2, 0.8);
  for (const x of [42, 48]) line(g, poly(circ(1.6, 16).map((q) => P(x + q.u, 28, Z + 1.8 + q.v * 0.6))), "");
  let gr = "";
  for (let x = GX0 + 3; x < GX1 - 1; x += 3) gr += rod([[x, 12, HZ + 0.4], [x, 26, HZ + 0.4]]);
  line(g, gr);
  for (const [x, y] of [[44, 15], [54, 20], [62, 14]]) box(g, x - 3.6, y - 2.2, x + 3.6, y + 2.2, HZ + 0.4, HZ + 2.4, 1.6, 0.6);
  const hood = line(g, "", "sil"), hend = line(g, ""), hbar = line(g, "", "nf sil");
  hood.classList.add("hi");
  const smoke = line(g, "", "nf");

  // the stools, the front posts, the louvres and the front beam
  for (const y of [52, 74]) {
    for (const [u, v] of [[-3.4, -3.4], [3.4, -3.4], [-3.4, 3.4], [3.4, 3.4]]) line(g, rod([[44 + u, y + v, 0], [44 + u * 0.5, y + v * 0.5, 22]]), "nf sil");
    cyl(g, 44, y, 5.4, 22, 24.4, 0.9);
  }
  box(g, 110.2, 30.2, 113.8, 33.8, 0, PZ, 0.7, 0);
  const lv = Array.from({ length: 8 }, (_, k) => ({ y: 8.4 + k * 3, el: line(g, "", "") }));
  box(g, 1, 30.6, 115, 33.4, PZ, PZ + 4, 0.6, 0);

  function draw(deg) {
    const t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
    const prof = [];
    for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI, y = HR - HR * Math.cos(a), z = HR * 0.92 * Math.sin(a); prof.push([y * c - z * s, y * s + z * c]); }
    const ends = (x) => prof.map(([u, v]) => [x, HY + u, HZ + v]);
    hood.setAttribute("d", poly(fillet(hull(W3(ends(GX0 + 0.4).concat(ends(GX1 - 0.4)))), Array(30).fill(1.4), 2)));
    hend.setAttribute("d", rod(ends(GX1 - 1.4)));
    const fy0 = HY + 2 * HR * c + 1.6 * s, fz0 = HZ + 2 * HR * s - 1.6 * c + 2;
    hbar.setAttribute("d", rod([[GX0 + 6, fy0, fz0], [GX1 - 6, fy0, fz0]]));
    const f = clamp((deg - 20) / (MAX - 20), 0, 1);
    smoke.setAttribute("d", f < 0.02 ? "" : [44, 53, 62].map((x, i) => rod(Array.from({ length: 13 }, (_, k) => [x, 19 + 3 * Math.sin(k * 0.9 + i * 2) * (k / 12), HZ + 4 + i * 2 + (k / 12) * 46 * f]))).join(""));
    const r = rad(lerp(4, 88, deg / MAX)), hw = 2.2, dy = hw * Math.cos(r), dz = hw * Math.sin(r);
    for (const l of lv) l.el.setAttribute("d", poly(hull(W3([[6, l.y - dy, PZ + 2 - dz], [6, l.y + dy, PZ + 2 + dz], [110, l.y - dy, PZ + 2 - dz], [110, l.y + dy, PZ + 2 + dz]]))));
  }
  const sp = spring(REST, opt(value));
  let last = NaN;
  const B = register(stage, (dt) => { const m = stepS(sp, dt); if (sp.x !== last) draw((last = sp.x)); return m; });
  bag.add(B.unregister);
  const low = P(GX1, 28, Z)[1] + 20;
  function aim(p) {
    sp.t = p ? clamp((low - p[1]) * 1.5, 4, MAX) : REST;
    read.textContent = p ? Math.round(sp.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => Object.assign(sp, opt(v)), destroy: bag.dispose };
}
const rad = (d) => (d * Math.PI) / 180;

hairline({
  name: "outdoorkitchen",
  means: "An outdoor kitchen under a louvred pergola: the grill's hood swings open as high as the pointer, and the louvres open with it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[228, 130], [239, 109], [200, 220], null],
  mount,
});
