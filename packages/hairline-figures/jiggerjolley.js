/**
 * Jigger jolley: a potter's machine, a column with a wheel head carrying a
 * plaster mould, and behind it a post with a pivoting arm whose profile blade
 * hangs over the mould. As the pointer nears the mould the arm lowers, on a
 * spring, and the mould turns under it: a mark on its rim goes round. At rest
 * the arm is raised, the blade bright. The read-out is the gap between blade
 * and mould. The slider is how stiffly the arm follows.
 *
 * The pattern: a continuous approach; the hit is the distance on a fixed plane.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, lerp, poly, prism, proj, rings, ringAt, unproj, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const WZ = 35, MZ = 54, PX = -36, PZ = 74, REST = 24, AL = 54;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const BLADE = fillet([[30, -2], [52, -2], [52, -9], [46, -17], [36, -18], [30, -11]], [1, 1, 2, 4, 3, 2], 3);
const rot = (u, w, y, a) => { const c = Math.cos(a), s = Math.sin(a); return [PX + u * c - w * s, y, PZ + u * s + w * c]; };
const gap = (deg) => Math.round(Math.min(...BLADE.map(([u, w]) => rot(u, w, 0, (deg * Math.PI) / 180)[2])) - MZ);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-40, -20, 0], [20, 20, 0], [20, -20, 0], [-40, 20, 0], [PX, 0, 100], [16, 0, 100]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the post at the back, then the column, wheel head and mould
  const [pr, pi] = rings(PX - 4, -4, PX + 4, 4, 3, 1.2);
  put(solid(g), prism(P, front, pr, pi, 0, PZ + 3));
  put(solid(g), prism(P, front, disc(0, 0, 11), disc(0, 0, 9.6), 0, WZ - 3));
  put(solid(g), prism(P, front, disc(0, 0, 19), disc(0, 0, 17.6), WZ - 3, WZ));
  const mould = mk("g", {}, g);
  mk("path", { class: "sil", d: poly(hull(ringAt(P, disc(0, 0, 15), WZ).concat(ringAt(P, disc(0, 0, 19), MZ)))) }, mould);
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(0, 0, 16.5), MZ)) }, mould);
  const mark = mk("circle", { class: "dot m", r: 2 }, mould);

  // the arm and its profile blade
  const arm = mk("path", { class: "sil" }, g), blade = mk("path", { class: "sil hi" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    const a = (sp.x * Math.PI) / 180, ap = [], bp = [];
    for (const [u, w] of [[-4, -2.5], [AL, -2.5], [AL, 2.5], [-4, 2.5]]) for (const y of [-2.5, 2.5]) ap.push(P(...rot(u, w, y, a)));
    arm.setAttribute("d", poly(hull(ap)));
    for (const [u, w] of BLADE) for (const y of [-0.8, 0.8]) bp.push(P(...rot(u, w, y, a)));
    blade.setAttribute("d", poly(hull(bp)));
    const th = 0.6 + (REST - sp.x) * 0.16;
    place(mark, P(17.6 * Math.cos(th), 17.6 * Math.sin(th), MZ));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    const [x, y] = unproj(C, p[0], p[1], MZ), d = Math.hypot(x, y);
    const over = d < 70;
    sp.t = over ? lerp(REST, 0, clamp((62 - d) / 46, 0, 1)) : REST;
    read.textContent = over ? gap(sp.t) + " mm" : "rest";
    B.wake();
  }
  read.textContent = "rest";
  bag.add(pointer(stage, { move: aim, leave: () => { sp.t = REST; read.textContent = "rest"; B.wake(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "jiggerjolley",
  means: "A pottery jigger jolley: the profile arm lowers onto the turning plaster mould as the pointer nears it.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.6],
  tour: [[218, 253], [218, 200], [218, 155], null],
  mount,
});
