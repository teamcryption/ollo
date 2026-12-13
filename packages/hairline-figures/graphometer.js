/**
 * Graphometer: a surveyor's half circle on a staff. The flat semicircular
 * plate carries a degree scale round its arc and a fixed slit vane at each end
 * of its diameter; the alidade, an arm pivoted at the centre with its own vane
 * at the tip, swings across the half circle. The pointer is the mark being
 * sighted: the arm turns to it on a spring and its vane is bright. At rest the
 * arm leans left of square and the right fixed vane is bright. The slider is
 * how quickly the arm follows.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle, clamped to
 * the arc); the hit is on the plate's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 50, Z0 = 27, Z1 = 30, VH = 24, ARM = 47, REST = (125 * Math.PI) / 180, LO = 0.2, HI = Math.PI - 0.2;
const S2 = Math.SQRT1_2;
// local (u along the diameter, v toward the viewer) to world
const W = (u, v) => [(u + v) * S2, (v - u) * S2];
const turn = (ring, a, ox = 0, oy = 0) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: ox + q.u * c - q.v * s, v: oy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

/** The half disc as a ring of samples in world space, and its crease inset by b. */
function halfDisc(b) {
  const pts = [];
  for (let i = 0; i <= 40; i++) { const t = (i / 40) * Math.PI; pts.push([R * Math.cos(t), R * Math.sin(t)]); }
  const f = fillet(pts, pts.map((_, i) => (i === 0 || i === 40 ? 3 : 0.01)), 4);
  const ring = f.map((p, i) => {
    const a = f[(i - 1 + f.length) % f.length], c = f[(i + 1) % f.length];
    const tx = c[0] - a[0], ty = c[1] - a[1], n = Math.hypot(tx, ty) || 1;
    return { u: p[0], v: p[1], nu: ty / n, nv: -tx / n };
  });
  return [ring, ring.map((q) => ({ ...q, u: q.u - q.nu * b, v: q.v - q.nv * b }))].map((r) => turn(r, -Math.PI / 4));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  const ext = [[...W(-R, 0), Z1 + VH + 2], [...W(R, 0), Z1 + VH + 2], [...W(0, R), Z1], [...W(-R, 0), Z0], [...W(R, 0), Z0], [0, 0, -46]];
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the staff, pointed at its foot, and the collar under the plate
  mk("path", { class: "sil", d: poly(hull(ringAt(P, circ(2.6, 16), -38).concat([P(0, 0, -46)]))) }, g);
  put(solid(g), prism(P, front, circ(2.6, 20), null, -38, Z0 - 5));
  put(solid(g), prism(P, front, circ(7, 32), circ(5.8, 32), Z0 - 6, Z0));
  const [dr, di] = halfDisc(1.6);
  put(solid(g), prism(P, front, dr, di, Z0, Z1));
  const ticks = [];
  for (let k = 0; k <= 18; k++) {
    const t = (k / 18) * Math.PI, r0 = k % 3 ? 44 : 40;
    ticks.push(seg(P(...W(r0 * Math.cos(t), r0 * Math.sin(t)), Z1), P(...W(47 * Math.cos(t), 47 * Math.sin(t)), Z1)));
  }
  mk("path", { class: "nf lo", d: ticks.join("") }, g);

  const VANE = rings(-1.2, -4.5, 1.2, 4.5, 0.8, 0.45);
  /** a slit vane standing at local (u, v), its face across the sight line at local angle t */
  function vane(parent, u, v, t, el) {
    const [ox, oy] = W(u, v), s = el || { s: solid(parent), slit: null };
    put(s.s, prism(P, front, turn(VANE[0], t - Math.PI / 4, ox, oy), turn(VANE[1], t - Math.PI / 4, ox, oy), Z1, Z1 + VH));
    s.slit = s.slit || mk("path", { class: "nf lo" }, s.s.g);
    s.slit.setAttribute("d", seg(P(ox, oy, Z1 + 6), P(ox, oy, Z1 + VH - 3)));
    return s;
  }
  const fixedL = vane(g, -R + 3, 1, 0), fixedR = vane(g, R - 3, 1, 0);
  const armS = solid(g);
  put(solid(g), prism(P, front, circ(3.4, 24), circ(2.4, 24), Z1 + 1.6, Z1 + 3.4));
  const tipG = mk("g", {}, g);
  let tip = null;
  const ARMR = rings(-11, -3, ARM + 2, 3, 1.4, 0.7);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;
  function draw() {
    const t = sp.x;
    if (Math.abs(t - drawn) < 1e-4) return;
    drawn = t;
    put(armS, prism(P, front, turn(ARMR[0], t - Math.PI / 4), turn(ARMR[1], t - Math.PI / 4), Z1, Z1 + 1.6));
    tip = vane(tipG, (ARM - 1) * Math.cos(t), (ARM - 1) * Math.sin(t), t, tip);
  }
  draw();

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over == null ? REST : over;
    fixedR.s.sil.classList.toggle("hi", over == null);
    armS.sil.classList.toggle("hi", over != null);
    tip.s.sil.classList.toggle("hi", over != null);
    read.textContent = over == null ? "rest" : Math.round((over * 180) / Math.PI) + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], Z1), u = (x - y) * S2, v = (x + y) * S2;
      if (Math.hypot(u, v) > R + 45) over = null;
      else over = clamp(v < 0 ? (u > 0 ? 0 : Math.PI) : Math.atan2(v, u), LO, HI);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "graphometer",
  means: "A surveyor's half circle on a staff: the alidade arm swings across the degree scale to sight the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[236, 153], [150, 160], [290, 135], null],
  mount,
});
