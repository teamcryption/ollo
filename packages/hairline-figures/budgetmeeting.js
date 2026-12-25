/**
 * Budget meeting: a round meeting table on a pedestal, two chairs pulled up
 * on the far side, papers by the edge, and a pie chart sculpture standing in
 * the middle, cut into five slices of the budget. The pointer picks a slice
 * by its angle round the pie: it lifts and slides out, its neighbours lift a
 * little, staggered from it. At rest the smallest-but-one slice is raised,
 * bright. The slider is the stagger.
 *
 * The pattern: one of many round a centre; the hit is the angle on the fixed
 * plane of the slices' resting tops.
 */
const {
  Cam, circ, facing, fillet, fit, hull, poly, prism, proj, rings, ringAt, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PCT = [34, 24, 18, 14, 10], N = 5, R = 33, TZ = 33, PZ = 35, PH = 13, FAV = 3;
const REST = [0, 2, 0, 7, 1], LIFT = 15;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const A = [-Math.PI / 2];
PCT.forEach((p, k) => A.push(A[k] + (p / 100) * Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.98);
  fit(C, [[-96, -64, 0], [64, 64, 0], [64, -96, 0], [-64, 64, 0], [-96, -10, 56], [-10, -96, 56], [0, 0, PZ + PH + LIFT + 2]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // two chairs on the far side, backs away from the table
  function chair(cx, cy, bx, by) {
    box(cx + bx * 12 - (by ? 11 : 1.5), cy + by * 12 - (bx ? 11 : 1.5), cx + bx * 12 + (by ? 11 : 1.5), cy + by * 12 + (bx ? 11 : 1.5), 22, 52, 1.4, 0.6);
    put(solid(g), prism(P, front, disc(cx, cy, 2.5, 16), disc(cx, cy, 1.6, 16), 0, 22));
    box(cx - 12, cy - 12, cx + 12, cy + 12, 22, 25.5, 4, 1.2);
  }
  chair(-82, -8, -1, 0);
  chair(-8, -82, 0, -1);

  // the table: foot, pedestal, top, papers and the pie's plinth
  put(solid(g), prism(P, front, disc(0, 0, 22), disc(0, 0, 20), 0, 3));
  put(solid(g), prism(P, front, disc(0, 0, 6, 20), disc(0, 0, 4.8, 20), 3, 30));
  put(solid(g), prism(P, front, disc(0, 0, 62, 56), disc(0, 0, 60, 56), 30, TZ));
  box(34, -34, 50, -18, TZ, TZ + 0.8, 1, 0.6);
  box(37, -14, 53, 2, TZ, TZ + 0.8, 1, 0.6);
  put(solid(g), prism(P, front, disc(0, 0, R + 4), disc(0, 0, R + 2.5), TZ, PZ));

  // the slices: wedges with rounded corners, painted from the far one to the near one
  const slices = [];
  for (let k = 0; k < N; k++) {
    const a0 = A[k], a1 = A[k + 1], m = (a0 + a1) / 2, pts = [[0, 0]];
    for (let i = 0; i <= 10; i++) { const a = a0 + ((a1 - a0) * i) / 10; pts.push([R * Math.cos(a), R * Math.sin(a)]); }
    const rad = pts.map((_, i) => (i === 0 ? 2 : i === 1 || i === 11 ? 2 : 0));
    const shape = fillet(pts, rad, 3), cx = (R / 2) * Math.cos(m), cy = (R / 2) * Math.sin(m);
    const inner = shape.map(([x, y]) => [cx + (x - cx) * 0.86, cy + (y - cy) * 0.86]);
    slices.push({ k, m, shape, inner, depth: Math.cos(m) + Math.sin(m), z: tween(REST[k]), last: NaN });
  }
  slices.slice().sort((a, b) => a.depth - b.depth).forEach((s) => { const so = solid(g); s.sil = so.sil; s.cr = so.cr; });

  function draw(s, lift) {
    if (lift === s.last) return;
    s.last = lift;
    const off = 1.2 + lift * 0.35, dx = off * Math.cos(s.m), dy = off * Math.sin(s.m), z0 = PZ + lift, z1 = z0 + PH;
    const lo = s.shape.map(([x, y]) => P(x + dx, y + dy, z0)), hi = s.shape.map(([x, y]) => P(x + dx, y + dy, z1));
    s.sil.setAttribute("d", poly(hull(lo.concat(hi))));
    s.cr.setAttribute("d", poly(s.inner.map(([x, y]) => P(x + dx, y + dy, z1))));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const s of slices) { draw(s, tval(s.z, now)); if (!tdone(s.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, PZ + PH);
    if (Math.hypot(x, y) > R + 10) return -1;
    let a = Math.atan2(y, x);
    while (a < A[0]) a += Math.PI * 2;
    for (let k = 0; k < N; k++) if (a < A[k + 1]) return k;
    return N - 1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    slices.forEach((s) => {
      const d = a < 0 ? 0 : Math.min(Math.abs(s.k - a), N - Math.abs(s.k - a));
      tset(s.z, a < 0 ? REST[s.k] : d === 0 ? LIFT : d === 1 ? 4 : 1, now, from < 0 ? 0 : d * stag);
      s.sil.classList.toggle("hi", s.k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : PCT[a] + "%";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "budgetmeeting",
  means: "A meeting table with a pie chart sculpture: the slice under the pointer lifts and slides out, its neighbours lift a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[194, 106], [222, 128], [180, 138], null],
  mount,
});
