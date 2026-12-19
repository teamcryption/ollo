/**
 * Pascal vases: four glass vessels of different shapes, a straight tube, a
 * funnel, a taper and a narrow pipe, standing on one hollow base so that
 * they share their water. The pointer picks a vase by where it stands and
 * draws the water up toward its height on a spring; the level stays the same
 * in every vessel, whatever its shape. At rest the funnel is bright with the
 * water half way. The slider is how high the water may reach.
 *
 * The pattern: one of many in a single row (riffle) for the pick, and a
 * continuous level (terrain's spring) for the height.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, STEP = 34, Z0 = 9, H = 54, X0 = 16, Y = 13, FAV = 1;
const PROF = [() => 7, (t) => 3 + 10 * t, (t) => 11 - 8 * t, () => 3.4];
const X1 = X0 + (N - 1) * STEP + 16;
const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[0, 0, 0], [X1, 26, 0], [X1, 0, 0], [0, 26, 0], [X0, Y, Z0 + H], [X1 - 16, Y, Z0 + H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, X1, 26, 9, 1.8);
  put(solid(g), prism(P, front, br, bi, 0, Z0));

  const REST = Z0 + H * 0.5;
  const lvl = spring(REST);
  const vases = PROF.map((f, k) => {
    const x = X0 + k * STEP, grp = mk("g", {}, g);
    const [cr, ci] = rings(x - f(0) - 2.5, Y - f(0) - 2.5, x + f(0) + 2.5, Y + f(0) + 2.5, f(0) + 2.5, 1.2);
    put(solid(grp), prism(P, front, cr, ci, Z0, Z0 + 2.5));
    const pts = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(...ringAt(P, disc(x, Y, f(t)), Z0 + 2.5 + t * (H - 2.5))); }
    const sil = mk("path", { d: poly(hull(pts)), class: "sil" }, grp);
    mk("path", { d: poly(ringAt(P, disc(x, Y, f(1) - 1.2), Z0 + H)), class: "nf lo" }, grp);
    const water = mk("path", { class: "nf" }, grp);
    return { k, x, f, sil, water };
  });

  let drawn = NaN;
  function draw() {
    const h = lvl.x;
    if (h === drawn) return;
    drawn = h;
    const t = clamp((h - Z0 - 2.5) / (H - 2.5), 0, 1);
    for (const v of vases) v.water.setAttribute("d", poly(ringAt(P, disc(v.x, Y, v.f(t) - 0.9), h)));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(lvl, dt); draw(); return m; });
  bag.add(B.unregister);

  const mids = vases.map((v) => P(v.x, Y, Z0 + H / 2));
  const zs = P(0, 0, 0)[1] - P(0, 0, 1)[1];
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 24 && Math.abs(mids[best][1] - sy) < 70 ? best : -1;
  }

  let act = -2;
  function aim(p) {
    const a = p ? hit(p) : -1;
    if (a !== act) { act = a; vases.forEach((v) => v.sil.classList.toggle("hi", v.k === (a < 0 ? FAV : a))); }
    const top = Z0 + 4 + (H - 6) * reach;
    lvl.t = a < 0 ? REST : clamp((P(vases[a].x, Y, 0)[1] - p[1]) / zs, Z0 + 4, top);
    read.textContent = a < 0 ? "rest" : Math.round((lvl.t - Z0) / 2) + " cm";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "pascalvases",
  means: "Four vessels of different shapes on one base: the water rises toward the pointer and stands level in every one.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1],
  tour: [[177, 100], [148, 80], [252, 140], null],
  mount,
});
