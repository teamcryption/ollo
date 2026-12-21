/**
 * Trade show booth: a raised corner stand with two back walls, a header
 * fascia over the back wall, a big screen on it and a reception counter. Two
 * tall wing panels are hinged at the walls' open ends. The pointer picks a
 * side: that wing swings out to square the booth off, the other folds back
 * toward its wall. At rest one wing stands half open, bright. The slider is
 * how far the chosen wing opens.
 *
 * The pattern: a discrete choice between two hinged parts, picked by screen x
 * of each hinge's rest point.
 */
const {
  Cam, facing, fit, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const W = 92, D = 72, PZ = 4, H = 62, L = 26, PH = 54;
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const R = Math.PI / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-2, -2, 0], [W + 2, D + 2, 0], [W + 2, -2, 0], [-2, D + 2, 0], [-2, -2, H + 10], [W + 2, -2, H + 10], [-2, D, H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-2, -2, W + 2, D + 2, 3, 1.4);
  put(solid(g), prism(P, front, pr, pi, 0, PZ));
  const [br, bi] = rings(0, 0, W, 3, 1, 0.6);
  put(solid(g), prism(P, front, br, bi, PZ, H));
  const [lr, li] = rings(0, 3, 3, D, 1, 0.6);
  put(solid(g), prism(P, front, lr, li, PZ, H));
  const [hr, hi] = rings(-1, -1, W + 1, 7, 2, 0.8);
  put(solid(g), prism(P, front, hr, hi, H, H + 10));
  // the screen on the back wall, its glass, and a shelf of brochures on the side wall
  const [sr, si] = rings(18, 3, 60, 5, 0.8, 0.4);
  put(solid(g), prism(P, front, sr, si, 24, 50));
  mk("path", { class: "lo", d: poly([P(20, 5, 26), P(58, 5, 26), P(58, 5, 48), P(20, 5, 48)]) }, g);
  const [kr, ki] = rings(3, 26, 9, 48, 0.8, 0.5);
  put(solid(g), prism(P, front, kr, ki, 30, 32));

  const PANEL = rings(0, -1, L, 1, 0.8, 0.4);
  const wings = [
    { hx: W - 1, hy: 4.5, dir: (t) => Math.PI - t * R },
    { hx: 4.5, hy: D - 1, dir: (t) => -Math.PI / 2 + t * R },
  ].map((w, k) => ({ ...w, k, s: solid(g), t: tween(k === 0 ? 50 : 14), last: NaN }));
  for (const w of wings) place(flatDot(g, C, 1.2, "dot off"), P(w.hx, w.hy, PZ));

  // the counter, nearest of all
  const [cr, ci] = rings(40, 40, 72, 54, 4, 1.5);
  put(solid(g), prism(P, front, cr, ci, PZ, 30));
  mk("path", { class: "nf lo", d: seg(P(44, 54, 12), P(68, 54, 12)) + seg(P(44, 54, 22), P(68, 54, 22)) }, g);
  const [ur, ui] = rings(38, 38, 74, 56, 4, 1.5);
  put(solid(g), prism(P, front, ur, ui, 30, 33));

  function draw(w, t) {
    if (t === w.last) return;
    w.last = t;
    const a = w.dir(t), Tn = (r) => turn(r, a, w.hx, w.hy);
    put(w.s, prism(P, front, Tn(PANEL[0]), Tn(PANEL[1]), PZ, PZ + PH));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const w of wings) { draw(w, tval(w.t, now)); if (!tdone(w.t, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = wings.map((w) => P(w.hx, w.hy, PZ + PH / 2)), centre = P(W / 2, D / 2, PZ);
  function hit([sx, sy]) {
    if (sy < mids[0][1] - 90 || sy > centre[1] + 80) return -1;
    const d0 = Math.abs(mids[0][0] - sx), d1 = Math.abs(mids[1][0] - sx);
    if (Math.min(d0, d1) > 60) return -1;
    return d0 < d1 ? 0 : 1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    for (const w of wings) {
      const t = a < 0 ? (w.k === 0 ? 50 : 14) : w.k === a ? 90 * reach : 8;
      tset(w.t, t, now, 0);
      w.s.sil.classList.toggle("hi", w.k === (a < 0 ? 0 : a));
    }
    read.textContent = a < 0 ? "rest" : Math.round(90 * reach) + "°";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; const a = act; act = -2; setActive(a); }, destroy: bag.dispose };
}

hairline({
  name: "tradeshowbooth",
  means: "A corner trade show booth with a header, screen and counter: the wing panel on the pointer's side swings open.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1],
  tour: [[305, 138], [110, 170], [300, 160], null],
  mount,
});
