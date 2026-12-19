/**
 * Potato ridger: a toolbar on a three-point A-frame carrying two ridging
 * bodies, each a pointed share on a standard with twin curved mouldboards
 * trailing behind it in a V, and the ridges it throws up running back. The
 * pointer is where the ridge should be wide: each body's mouldboards spread on
 * a spring, the nearer one most, falling off with distance. At rest the two
 * bodies stand at uneven spreads, the right one bright. The slider is the
 * widest spread.
 *
 * The pattern: one value per part with a clamped falloff (terrain's reach);
 * the hit is on the ground plane, which never moves.
 */
const {
  Cam, clamp, fillet, fit, facing, hull, poly, prism, proj, rad, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BY = [-24, 24], WL = 26, BZ = 36, REST = [24, 34], CO = Math.cos(0.42), SI = Math.sin(0.42);
const R3 = (a) => [a[0] * CO - a[1] * SI, a[0] * SI + a[1] * CO, a[2]];
const ringW = (r) => r.map((q) => ({ u: q.u * CO - q.v * SI, v: q.u * SI + q.v * CO, nu: q.nu * CO - q.nv * SI, nv: q.nu * SI + q.nv * CO }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amax = 30 + 16 * value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-62, -46, 0], [-62, 46, 0], [20, -46, 0], [20, 46, 0], [-6, 0, 68], [3, -48, BZ + 5], [3, 48, BZ + 5]].map(R3), 200, 160);
  const P0 = proj(C), front = facing(C), P = (x, y, z) => P0(...R3([x, y, z]));
  const g = mk("g", {}, svg);

  function pole(a, b, r) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d);
    const t = d.map((x) => x / n), ref = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let u = [t[1] * ref[2] - t[2] * ref[1], t[2] * ref[0] - t[0] * ref[2], t[0] * ref[1] - t[1] * ref[0]];
    const un = Math.hypot(...u); u = u.map((x) => x / un);
    const v = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]];
    const ring = (c) => Array.from({ length: 16 }, (_, i) => {
      const w = (i / 16) * Math.PI * 2, q = (j) => c[j] + r * (Math.cos(w) * u[j] + Math.sin(w) * v[j]);
      return P(q(0), q(1), q(2));
    });
    return poly(hull(ring(a).concat(ring(b))));
  }

  const ridges = mk("path", { class: "nf dash" }, g);
  mk("path", { class: "sil", d: pole([3, -13, BZ + 5], [-6, 0, 67], 1.6) }, g);
  mk("path", { class: "sil", d: pole([3, 13, BZ + 5], [-6, 0, 67], 1.6) }, g);
  for (const by of BY) mk("path", { class: "sil", d: pole([3, by, 5], [3, by, BZ], 1.9) }, g);
  const [br, bi] = rings(-1, -48, 6, 48, 2.2, 0.8);
  put(solid(g), prism(P0, front, ringW(br), ringW(bi), BZ, BZ + 5));
  const bodies = BY.map((by, k) => {
    const far = mk("path", { class: "sil" }, g), farLo = mk("path", { class: "nf lo" }, g);
    const near = mk("path", { class: "sil" }, g), nearLo = mk("path", { class: "nf lo" }, g);
    mk("path", { d: poly(fillet(hull([P(19, by, 0), P(8, by - 4.5, 0), P(8, by + 4.5, 0), P(9, by, 9)]), [0.8, 0.8, 0.8, 0.8])) }, g);
    return { k, by, far, farLo, near, nearLo, sp: spring(rad(REST[k])), drawn: NaN };
  });

  function wing(by, a, s) {
    const T = [10 - WL * Math.cos(a), by + s * WL * Math.sin(a)], M = [10 - 0.5 * WL * Math.cos(a), by + s * (0.5 * WL * Math.sin(a) + 2.2)];
    const pts = [P(10, by, 0), P(M[0], M[1], 0), P(T[0], T[1], 0), P(T[0], T[1], 15), P(M[0], M[1], 11), P(10, by, 7)];
    return { d: poly(fillet(pts, [0.8, 2, 1.5, 1.5, 2, 0.8])), lo: seg(P(10, by, 3.5), P(M[0], M[1], 5.5)) + seg(P(M[0], M[1], 5.5), P(T[0], T[1], 7.5)), T };
  }

  function draw() {
    let changed = false, rd = "";
    for (const b of bodies) {
      const a = b.sp.x;
      const mv = !(Math.abs(a - b.drawn) < 1e-4);
      if (mv) { b.drawn = a; changed = true; }
      const f = wing(b.by, a, -1), n = wing(b.by, a, 1);
      if (mv) { b.far.setAttribute("d", f.d); b.farLo.setAttribute("d", f.lo); b.near.setAttribute("d", n.d); b.nearLo.setAttribute("d", n.lo); }
      for (const t of [f.T, n.T]) rd += seg(P(t[0] - 3, t[1], 0), P(-62, t[1] + (t[1] - b.by) * 0.25, 0));
    }
    if (changed) ridges.setAttribute("d", rd);
  }

  const B = register(stage, (dt) => { let m = false; for (const b of bodies) if (stepS(b.sp, dt)) m = true; draw(); return m; });
  bag.add(B.unregister);
  let over = null;

  function retarget() {
    let hi = bodies[1], bd = Infinity;
    for (const b of bodies) {
      if (!over) { b.sp.t = rad(REST[b.k]); continue; }
      const d = Math.hypot(over[0] - 0, over[1] - b.by);
      b.sp.t = rad(16 + (amax - 16) * clamp(1 - d / 70, 0.12, 1));
      if (d < bd) { bd = d; hi = b; }
    }
    for (const b of bodies) { b.far.classList.toggle("hi", b === hi); b.near.classList.toggle("hi", b === hi); }
    read.textContent = over ? `${Math.round(2 * WL * Math.sin(hi.sp.t) * 2.5)} cm` : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { const [wx, wy] = unproj(C, p[0], p[1], 0), x = wx * CO + wy * SI, y = -wx * SI + wy * CO; over = Math.abs(x + 15) < 65 && Math.abs(y) < 70 ? [x, y] : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { amax = 30 + 16 * v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "potatoridger",
  means: "A potato ridger: the twin mouldboards behind each share spread wider the nearer the pointer comes.",
  rules: [1, 2, 3, 5, 8],
  range: [0.4, 1, 1.2],
  tour: [[278, 203], [125, 250], [210, 230], null],
  mount,
});
