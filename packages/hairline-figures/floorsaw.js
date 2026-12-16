/**
 * Floor saw: a walk-behind concrete saw on a slab, a deck on four wheels with
 * the engine on top, handlebars raked back, and a toothed blade under its
 * half-round guard on the near side. The pointer is where the operator leans:
 * the nearer it comes to the blade, the deeper the blade sinks into the slab,
 * on a spring. At rest the blade bites a little, bright. The slider is the
 * deepest cut.
 *
 * The pattern: a continuous value (terrain's spring); the hit is on the
 * slab's plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 36, BY = 24, BR = 23, GR = 26, REST = 4;

function tube(P, a, b, r, n = 16) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), e = d.map((x) => x / L);
  const h = Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [e[1] * h[2] - e[2] * h[1], e[2] * h[0] - e[0] * h[2], e[0] * h[1] - e[1] * h[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  const ring = (c) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
  const A = ring(a), B = ring(b);
  return { sil: poly(hull(A.concat(B))), b: poly(B) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let deep = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-74, -44, -6], [66, 44, -6], [66, -44, -6], [-74, 44, -6], [-64, -14, 56], [-64, 14, 56], [BX, BY + 4, 20 + GR]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(g); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  const pipe = (a, b, r, cls = "sil") => { const t = tube(P, a, b, r); mk("path", { d: t.sil, class: cls }, g); return t; };
  const wheel = (x, y0, y1) => { const t = tube(P, [x, y0, 8], [x, y1, 8], 8, 24); mk("path", { d: t.sil, class: "sil" }, g); mk("path", { d: t.b, class: "nf lo" }, g); mk("path", { d: tube(P, [x, y1, 8], [x, y1 + 1, 8], 2.5).sil, class: "nf lo" }, g); };

  // the slab, and the chalk line the cut will follow
  box(-74, -44, 66, 44, -6, 0, 6, 2);
  mk("path", { d: seg(P(BX + BR + 2, BY, 0), P(64, BY, 0)), class: "dash" }, g);
  // handlebars, far to near, then the deck, engine and wheels
  pipe([-64, -15, 54], [-64, 15, 54], 2.2);
  pipe([-34, -10, 20], [-63, -13, 54], 1.6);
  pipe([-34, 10, 20], [-63, 13, 54], 1.6);
  wheel(-26, -20, -15); wheel(12, -20, -15);
  box(-36, -15, 24, 15, 8, 20, 4, 1.5);
  const eng = box(-28, -11, 6, 11, 20, 36, 5, 1.6);
  mk("path", { d: tube(P, [-8, -2, 36], [-8, -2, 39], 3).sil, class: "lo" }, eng.g);
  wheel(-26, 15, 20); wheel(12, 15, 20);

  // the moving head: arm, arbor, blade, guard
  const arm = mk("path", { class: "sil" }, g), arbor = mk("path", { class: "sil" }, g);
  const blade = mk("path", { class: "sil hi" }, g), flange = mk("path", { class: "nf lo" }, g);
  const guard = mk("path", { class: "sil" }, g), face = mk("path", { class: "nf lo" }, g);
  const dz = spring(REST);
  let last = NaN, over = false;

  function disc(y, r, a0, a1, n, zc, teeth) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = a0 + ((a1 - a0) * i) / n, rr = teeth && i % 2 ? r - 1.6 : r;
      out.push(P(BX + rr * Math.cos(t), y, Math.max(0, zc + rr * Math.sin(t))));
    }
    return out;
  }
  function draw(d) {
    const v = Math.round(d * 20) / 20;
    if (v === last) return;
    last = v;
    const zc = BR - v;
    arm.setAttribute("d", tube(P, [20, 15, 16], [BX, 15, zc], 3).sil);
    arbor.setAttribute("d", tube(P, [BX, 14, zc], [BX, BY - 1, zc], 4.5).sil);
    blade.setAttribute("d", poly(disc(BY, BR, 0, Math.PI * 2, 72, zc, true)));
    flange.setAttribute("d", poly(disc(BY + 0.5, 5, 0, Math.PI * 2, 20, zc, false)));
    const near = disc(BY + 4, GR, 0.3, Math.PI - 0.2, 24, zc, false), far = disc(BY - 3, GR, 0.3, Math.PI - 0.2, 24, zc, false);
    guard.setAttribute("d", poly(hull(near.concat(far))));
    face.setAttribute("d", poly(near));
  }

  const B = register(stage, (dt) => { const m = stepS(dz, dt); draw(dz.x); return m; });
  bag.add(B.unregister);
  function aim(t) {
    dz.t = over ? lerp(3, deep, t) : REST;
    read.textContent = over ? `${Math.round(dz.t)} cm` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x > -84 && x < 76 && y > -54 && y < 54;
      aim(clamp(1 - Math.hypot(x - BX, y - BY) / 95, 0, 1));
    },
    leave: () => { over = false; aim(0); },
  }));
  bag.add(() => svg.replaceChildren());
  aim(0);
  draw(REST);
  return { set: (v) => { deep = v; }, destroy: bag.dispose };
}

hairline({
  name: "floorsaw",
  means: "A walk-behind floor saw on a slab: the nearer the pointer comes to the blade, the deeper it sinks into the concrete.",
  rules: [1, 3, 5, 8],
  range: [8, 14, 17],
  tour: [[222, 239], [170, 200], [260, 250], null],
  mount,
});
