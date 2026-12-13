/**
 * Writing slope: a wooden lap desk shaped as a wedge, a fixed strip along its
 * back holding a pen groove and two inkwells, and in front of it the sloped
 * lid, leather inset, with a ledge along its foot to stop the paper sliding.
 * The pointer is where the lid should lift to: it opens on its hinge toward
 * the pointer, on a spring, showing the well inside. At rest the lid stands a
 * little open, bright. The slider is how far it may open, in degrees.
 *
 * The pattern: a continuous lean (shrutibox's spring, on one angle); the hit
 * is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, poly, prism, proj, rad, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 88, D = 64, HB = 28, HF = 11, Y0 = 15, T = 3, REST = 16;
const L = Math.hypot(D - Y0, HB - HF), SL = Math.atan2(HB - HF, D - Y0);
const slope = (x, y) => [x, y, HB - ((y - Y0) * (HB - HF)) / (D - Y0)];
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[0, 0, 0], [W, 0, 0], [0, D, 0], [W, D, 0], [0, Y0 - 12, HB + L + 4], [W, Y0 - 12, HB + L + 4], [W, D, HF]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the wedge: its silhouette, the crease where the strip meets the slope
  const box = solid(g);
  const corners = [];
  for (const x of [0, W]) corners.push(P(x, 0, 0), P(x, 0, HB), P(x, D, 0), P(x, D, HF), P(x, Y0, HB));
  const h = hull(corners);
  box.sil.setAttribute("d", poly(fillet(h, h.map(() => 2.2), 3)));
  box.cr.setAttribute("d", seg(P(1.6, Y0, HB), P(W - 1.6, Y0, HB)));
  // the back strip: a pen groove and two inkwells
  mk("path", { class: "nf lo", d: poly(rrect(8, 4.5, W - 34, Y0 - 4.5, 2.4, 3).map((q) => P(q.u, q.v, HB))) }, g);
  for (const x of [W - 22, W - 10]) {
    put(solid(g), prism(P, front, disc(x, Y0 / 2, 4), disc(x, Y0 / 2, 2.4), HB, HB + 1.6));
  }
  // the well under the lid
  mk("path", { class: "nf lo", d: poly(rrect(4, Y0 + 2.5, W - 4, D - 4, 2, 3).map((q) => P(...slope(q.u, q.v)))) }, g);
  mk("path", { class: "nf lo", d: seg(P(...slope(4, Y0 + 18)), P(...slope(W - 4, Y0 + 18))) }, g);

  // the lid, and the ledge along its foot
  const gl = mk("g", {}, g);
  const ledge = mk("path", {}, gl);
  const lid = solid(gl);
  lid.sil.classList.add("hi");
  const inset = mk("path", { class: "nf lo" }, gl);
  const th = spring(REST);
  let last = NaN, up = null;

  function draw() {
    const a = clamp(th.x, 0, 120);
    if (a === last) return;
    last = a;
    const f0 = rad(a) - SL, s = Math.sin(f0), c = Math.cos(f0);
    const at = (f, x, out) => P(x, Y0 + f * L * c - out * s, HB + f * L * s + out * c);
    const pts = [], lp = [];
    for (const f of [0, 1]) for (const x of [-0.6, W + 0.6]) for (const out of [0, T]) pts.push(at(f, x, out));
    for (const f of [0.9, 1]) for (const x of [3, W - 3]) for (const out of [T, T + 3.4]) lp.push(at(f, x, out));
    const hh = hull(pts), lh = hull(lp);
    lid.sil.setAttribute("d", poly(fillet(hh, hh.map(() => 1.8), 3)));
    ledge.setAttribute("d", poly(fillet(lh, lh.map(() => 0.9), 2)));
    const top = 0.5 * c - 0.61 * s > 0;
    lid.cr.setAttribute("d", seg(at(0.04, 1.6, top ? T : 0), at(0.04, W - 1.6, top ? T : 0)));
    inset.setAttribute("d", top ? poly(rrect(7, 0.08 * L, W - 7, 0.84 * L, 2, 3).map((q) => at(q.v / L, q.u, T))) : "");
    if (top !== up) { up = top; if (top) lid.g.after(ledge); else ledge.after(lid.g); }
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let t = REST, on = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (x > -22 && x < W + 22 && y > -30 && y < D + 34) { on = true; t = clamp(((D + 34 - y) / (D + 50)) * max, 4, max); }
    }
    th.t = t;
    read.textContent = on ? Math.round(t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "writingslope",
  means: "A writing slope: the sloped, ledged lid of the lap desk lifts on its hinge toward the pointer, past the inkwells.",
  rules: [1, 3, 5, 8],
  range: [70, 95, 115],
  tour: [[219, 163], [200, 222], [165, 262], null],
  mount,
});
