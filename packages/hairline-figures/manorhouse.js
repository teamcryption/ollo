/**
 * Manor house: a long stone front between two gabled wings, a gabled porch in
 * the middle, tall chimneys along the ridge, and before it a gravel circle
 * round a fountain, closed by a clipped hedge. The nearer the pointer comes to
 * the middle of the hedge, the wider its two long leaves swing in on their
 * piers, the front door with them, and the higher the whole
 * roof rides up off its walls. At rest one leaf stands ajar, bright.
 * The slider is how far they open.
 *
 * The pattern: two springs, the leaf on the pointer's side leading; the hit is
 * on the ground's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;
/** The camera and a few builders that draw into k.to, back to front. */
function kit(svg, S, pts, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, pts, 200, cy);
  const P = proj(C), front = facing(C), k = { C, P, to: mk("g", {}, svg) };
  const soft = (v, r) => poly(fillet(v, v.map(() => r), 3)), all = (q) => q.map((a) => P(...a));
  k.group = (p) => (k.to = mk("g", {}, p));
  k.pth = (d, cls = "nf lo") => mk("path", { d, class: cls }, k.to);
  k.line = (q, cls) => k.pth(open(all(q)), cls);
  k.face = (q, cls = "", r = 1) => k.pth(soft(all(q), r), cls);
  k.block = (q, cls = "sil", r = 1.2) => k.pth(soft(hull(all(q)), r), cls);
  k.box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => {
    const s = solid(k.to), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, (x1 - x0) * 0.3, (y1 - y0) * 0.3));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  k.onY = (y, x0, z0, x1, z1, cls, r) => k.face([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], cls, r);
  k.onX = (x, y0, z0, y1, z1, cls, r) => k.face([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], cls, r);
  k.disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  k.cyl = (x, y, r, z0, z1, b = 0.8) => { const s = solid(k.to); put(s, prism(P, front, k.disc(x, y, r), r > 2 ? k.disc(x, y, r - b) : null, z0, z1)); return s; };
  // a turned solid: the hull of its rings, [radius, height] from the foot up
  k.lathe = (x, y, prof, cls = "sil") => k.pth(poly(hull(prof.flatMap(([r, z]) => k.disc(x, y, Math.max(r, 0.2), 40).map((q) => P(q.u, q.v, z))))), cls);
  return k;
}
const E = 34, R = 52, MX = 66, HY = 112, LEN = 33, LIFT = 17, REST = [30, 8];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const k = kit(svg, 1.56, [[-8, 122, -4], [140, 4, -4], [140, 122, -4], [-8, 4, -4], [2, 24, 74]], 174), { P, box, line } = k;
  const front = facing(k.C), g = k.to, roofs = [];
  box(-8, 2, 140, 122, -4, 0, 5, 1.4);
  const mull = (y, x0, z0, x1, z1) => { k.onY(y, x0, z0, x1, z1, "", 0.5); const n = Math.round((x1 - x0) / 4); for (let i = 1; i < n; i++) line([[x0 + ((x1 - x0) * i) / n, y, z0], [x0 + ((x1 - x0) * i) / n, y, z1]]); line([[x0, y, z0 + (z1 - z0) * 0.6], [x1, y, z0 + (z1 - z0) * 0.6]]); };
  const stack = (x, y, z0, z1, w = 10) => { box(x, y, x + w, y + 7, z0, z1, 0.6); box(x - 1, y - 1, x + w + 1, y + 8, z1, z1 + 2.4, 0.8); for (const i of [0.22, 0.72]) k.cyl(x + w * i + 0.4, y + 3.5, 1.7, z1 + 2.4, z1 + 8, 0.6); };
  // a wing: its walls, the slope toward the viewer, the coped gable with its ball
  const wing = (x0, x1, y0, y1, e, r, attic, cope = 1.6) => {
    const m = (x0 + x1) / 2;
    box(x0, y0, x1, y1, 0, e, 0.6);
    roofs.push(k.group(g));
    k.face([[m, y0, r], [m, y1, r], [x1 + 1, y1, e], [x1 + 1, y0, e]], "sil");
    for (const t of [0.35, 0.68]) line([[m + (x1 + 1 - m) * t, y0 + 1, r - (r - e) * t], [m + (x1 + 1 - m) * t, y1 - 1, r - (r - e) * t]]);
    k.block([[x0 - 1, y1, e - 1], [m, y1, r + 2], [x1 + 1, y1, e - 1], [x0 - 1, y1 + 1.6, e - 1], [m, y1 + 1.6, r + 2], [x1 + 1, y1 + 1.6, e - 1]], "sil");
    line([[x0 + cope, y1 + 1.6, e], [m, y1 + 1.6, r - 1], [x1 - cope, y1 + 1.6, e]]);
    k.lathe(m, y1 + 0.8, [[0.8, r + 1], [1.8, r + 3], [1.8, r + 4.6], [0.6, r + 6]]);
    if (attic) attic();
    k.to = g;
  };
  stack(-3, 22, 0, 60, 8);
  wing(0, 28, 14, 58, E, R, () => mull(59.6, 11.5, 36, 16.5, 43));
  mull(58, 7, 5, 21, 15); mull(58, 8, 21, 20, 30);
  // the long range, its chimneys behind the ridge, its roof running into both wings
  box(28, 14, 104, 44, 0, E, 0.5);
  roofs.push(k.group(g));
  for (const x of [34, 88]) stack(x, 21, 40, 68);
  k.face([[14, 29, R], [118, 29, R], [103, 46, E], [29, 46, E]], "sil");
  for (const t of [0.35, 0.68]) line([[14 + 15 * t, 29 + 17 * t, R - 18 * t], [118 - 15 * t, 29 + 17 * t, R - 18 * t]]);
  k.to = g;
  for (const x of [33, 81]) { mull(44, x, 5, x + 16, 15); mull(44, x, 20, x + 16, 30); }
  // the porch, its door in two leaves
  wing(54, 78, 40, 54, 26, 41);
  const way = [[61, 0], [61, 12], [63, 16], [66, 18], [69, 16], [71, 12], [71, 0]];
  k.face(way.map(([x, z]) => [x, 54.1, z]), "sil", 0.6);
  mull(54.1, 61, 22, 71, 28);
  const doors = [-1, 1].map((s) => ({ s, el: k.pth("", "") }));
  box(58, 55, 74, 60, 0, 1.6, 0.6);
  wing(104, 132, 14, 58, E, R, () => mull(59.6, 115.5, 36, 120.5, 43));
  mull(58, 111, 5, 125, 15); mull(58, 112, 21, 124, 30);
  for (const [z0, z1] of [[5, 15], [21, 30]]) for (const y of [20, 42]) { k.onX(132, y, z0, y + 10, z1, "", 0.5); line([[132, y + 5, z0], [132, y + 5, z1]]); }

  // the side hedges, the gravel circle, the fountain
  box(-5, 64, 1, HY + 3, 0, 9, 2.4, 1.2);
  const on = (r) => poly(circ(r, 72).map((q) => P(MX + q.u, 83 + q.v, 0)));
  k.pth(on(22.5), "nf"); k.pth(on(11.5), "nf lo");
  k.cyl(MX, 83, 8.5, 0, 3.4, 1.4);
  k.lathe(MX, 83, [[1.6, 3], [1.2, 9]]); k.cyl(MX, 83, 4.4, 9, 10.6, 1); k.lathe(MX, 83, [[1.4, 10.6], [0.4, 16]]);
  const cone = (x, y) => { k.cyl(x, y, 1, 0, 3); k.lathe(x, y, [[5, 3], [4.6, 5], [0.5, 19]]); };
  cone(44, 64); cone(88, 64); cone(18, 78); cone(114, 78);

  // the front hedge: a fixed end, a pier, the two leaves, a pier, a fixed end
  const pier = (x) => { box(x - 2.8, HY - 2.8, x + 2.8, HY + 2.8, 0, 14, 0.6); box(x - 3.6, HY - 3.6, x + 3.6, HY + 3.6, 14, 16, 0.6); k.lathe(x, HY, [[1, 16], [2.6, 18.4], [2.6, 19.6], [0.8, 22]]); };
  box(-5, HY - 3, MX - LEN - 3, HY + 3, 0, 9, 2.4, 1.2);
  const leaf = (s) => ({ s, body: solid(k.to), cap: solid(k.to), a: spring(REST[s < 0 ? 0 : 1]), last: NaN });
  const L = leaf(-1);
  pier(MX - LEN - 2);
  const Q = leaf(1);
  pier(MX + LEN + 2);
  box(131, 64, 137, HY + 3, 0, 9, 2.4, 1.2);
  box(MX + LEN + 5, HY - 3, 137, HY + 3, 0, 9, 2.4, 1.2);
  const base = [rings(1, -2.4, LEN - 0.6, 2.4, 1.8, 1), rings(LEN - 8, -2.9, LEN - 0.6, 2.9, 2, 1)];
  function draw(f) {
    if (f.a.x === f.last) return;
    f.last = f.a.x;
    const c = Math.cos(rad(f.a.x)), s = Math.sin(rad(f.a.x)), hx = MX + f.s * LEN;
    const T = (r) => r.map((q) => ({ u: hx - f.s * (q.u * c - q.v * s), v: HY - (q.u * s + q.v * c), nu: -f.s * (q.nu * c - q.nv * s), nv: -(q.nu * s + q.nv * c) }));
    const keep = (r) => (f.s < 0 ? r.reverse() : r);
    put(f.body, prism(P, front, keep(T(base[0][0])), keep(T(base[0][1])), 0.6, 10));
    put(f.cap, prism(P, front, keep(T(base[1][0])), keep(T(base[1][1])), 10, 14));
    const d = doors[f.s < 0 ? 0 : 1], b = rad(Math.max(0, f.a.x - 10) * 0.9), u = 5 * Math.cos(b), v = 5 * Math.sin(b);
    const at = (t, z) => P(MX + d.s * (5 - t * u), 54.4 + t * v, z);
    d.el.setAttribute("d", poly([at(0, 1.6), at(1, 1.6), at(1, 17.6), at(0.5, 15.8), at(0, 12)]));
  }
  // the roofs ride up together, like the lid of a box
  const up = spring(0);
  let lid = NaN;
  const raise = () => { if (up.x === lid) return; lid = up.x; for (const r of roofs) r.setAttribute("transform", `translate(0 ${(P(0, 0, lid)[1] - P(0, 0, 0)[1]).toFixed(2)})`); };
  const B = register(stage, (dt) => { let m = stepS(up, dt); raise(); for (const f of [L, Q]) { if (stepS(f.a, dt)) m = true; draw(f); } return m; });
  bag.add(B.unregister);
  draw(L); draw(Q);

  function aim(p) {
    let w = null;
    if (p) { const [x, y] = unproj(k.C, p[0], p[1], 0); w = [x - MX, y - HY]; }
    const near = w ? clamp(1.25 - Math.hypot(w[0] * 0.8, w[1] * 0.7) / 90, 0.2, 1) : 0, lead = w ? clamp(w[0] / 40, -1, 1) : 0;
    for (const f of [L, Q]) {
      f.a.t = w ? 90 * reach * near * (1 - 0.25 * Math.max(0, -f.s * lead)) : REST[f.s < 0 ? 0 : 1];
      for (const e of [f.body, f.cap]) e.sil.classList.toggle("hi", w ? f.s === (lead < 0 ? -1 : 1) : f.s < 0);
    }
    up.t = w ? (LIFT * Math.max(L.a.t, Q.a.t)) / 90 : 0;
    read.textContent = w ? Math.round(Math.max(L.a.t, Q.a.t)) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "manorhouse",
  means: "A stone manor with gabled wings and chimneys: near the hedge its two long leaves swing in and the roofs lift off.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[139, 220], [165, 232], [215, 262], null],
  mount,
});
