/**
 * Ellipsograph: a trammel of Archimedes. Two crossed bars with a slot down
 * each, a slider riding in each slot, and a rod pinned to both sliders that
 * carries a pen at its far end. The pointer is where the pen should be: the
 * rod turns on a spring toward it, the sliders run along their slots, and the
 * pen traces its ellipse on the paper, the traced arc bright over the dashed
 * path. At rest the rod lies askew and the pen is bright. The slider is how
 * quickly the rod follows.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit is
 * on the paper's plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const A = 60, Bm = 40, D = A - Bm, BL = 27, BW = 5, BH = 4, REST = 2.35;
const turn = (ring, a, ox = 0, oy = 0) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: ox + q.u * c - q.v * s, v: oy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[A, 0, 0], [-A, 0, 0], [0, Bm, 0], [0, -Bm, 0], [A * 0.7, -Bm * 0.7, 18], [-A * 0.7, Bm * 0.7, 18], [0, -Bm, 18], [-A * 0.7, -Bm * 0.7, 18]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const ell = (t0, t1) => {
    const n = Math.max(2, Math.ceil(Math.abs(t1 - t0) * 20)), pts = [];
    for (let i = 0; i <= n; i++) { const t = t0 + ((t1 - t0) * i) / n; pts.push(P(A * Math.cos(t), Bm * Math.sin(t), 0)); }
    return pts;
  };
  mk("path", { class: "nf dash", d: poly(ell(0, Math.PI * 2)) }, g);
  const trace = mk("path", { class: "nf lo" }, g);
  // the crossed bars, each with its slot
  const bx = rings(-BL, -BW, BL, BW, 2.5, 1), by = rings(-BW, -BL, BW, BL, 2.5, 1);
  put(solid(g), prism(P, front, bx[0], bx[1], 0, BH));
  put(solid(g), prism(P, front, by[0], by[1], 0, BH));
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(-D - 4, -1.5, D + 4, 1.5, 1.5, 4), BH)) + poly(ringAt(P, rrect(-1.5, -D - 4, 1.5, D + 4, 1.5, 4), BH)) }, g);

  const SX = rings(-5, -3.2, 5, 3.2, 1.6, 0.8), SY = rings(-3.2, -5, 3.2, 5, 1.6, 0.8), ROD = rings(-5, -2, A + 1, 2, 1.2, 0.6);
  const sliders = [mk("g", {}, g), mk("g", {}, g)].map((gg) => ({ g: gg, s: solid(gg) }));
  const rod = solid(g), pins = [solid(g), solid(g)], penG = mk("g", {}, g);
  const pen = solid(penG), penTip = mk("path", { class: "sil" }, penG);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;
  function draw() {
    const t = sp.x;
    if (Math.abs(t - drawn) < 1e-4) return;
    drawn = t;
    const ax = D * Math.cos(t), by0 = -D * Math.sin(t), px = A * Math.cos(t), py = Bm * Math.sin(t);
    put(sliders[0].s, prism(P, front, at(SX[0], ax, 0), at(SX[1], ax, 0), BH, BH + 4));
    put(sliders[1].s, prism(P, front, at(SY[0], 0, by0), at(SY[1], 0, by0), BH, BH + 4));
    // the nearer slider (larger x + y) is painted after the other
    if (ax > by0) sliders[1].g.after(sliders[0].g); else sliders[0].g.after(sliders[1].g);
    const ang = Math.atan2(py - by0, px);
    put(rod, prism(P, front, turn(ROD[0], ang, 0, by0), turn(ROD[1], ang, 0, by0), BH + 4.5, BH + 6.5));
    put(pins[0], prism(P, front, at(circ(2, 16), ax, 0), null, BH + 6.5, BH + 8));
    put(pins[1], prism(P, front, at(circ(2, 16), 0, by0), null, BH + 6.5, BH + 8));
    put(pen, prism(P, front, at(circ(2.4, 20), px, py), at(circ(1.5, 20), px, py), 3, 20));
    penTip.setAttribute("d", poly(hull(ringAt(P, at(circ(2.4, 16), px, py), 3).concat([P(px, py, 0)]))));
    const span = t - REST;
    trace.setAttribute("d", Math.abs(span) > 0.02 ? open(ell(REST, REST + Math.max(-6.2, Math.min(6.2, span)))) : "");
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    const aim = over == null ? REST : over;
    sp.t = sp.t + wrap(aim - sp.t);
    pen.sil.classList.toggle("hi", over == null);
    penTip.classList.toggle("hi", over == null);
    trace.classList.toggle("hi", over != null);
    trace.classList.toggle("lo", over == null);
    read.textContent = over == null ? "rest" : Math.round(Math.hypot(A * Math.cos(over), Bm * Math.sin(over))) + " mm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), e = Math.hypot(x / A, y / Bm);
      over = e > 1.8 || e < 0.15 ? null : Math.atan2(y / Bm, x / A);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ellipsograph",
  means: "A trammel of Archimedes: two sliders run in crossed slots as the rod's pen traces an ellipse toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[283, 258], [110, 190], [300, 170], null],
  mount,
});
