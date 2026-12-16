/**
 * Sound mirror: a concrete listening wall with a shallow dish in its face,
 * and a microphone trumpet on a stand that rides a rail out from the dish.
 * The pointer along the rail is where the trumpet goes: it slides on a spring
 * to hunt for the focus. At rest it sits a little short of the middle.
 * The slider is how quickly the trumpet follows (a stiffer or softer spring).
 *
 * The pattern: a continuous slide; the hit is on the ground plane, which
 * never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HC = 40, R = 30, LO = 16, HI = 72, REST = 20;

function tube(P, a, d, len, r0, r1, n = 22) {
  const z = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let u = [d[1] * z[2] - d[2] * z[1], d[2] * z[0] - d[0] * z[2], d[0] * z[1] - d[1] * z[0]];
  const m = Math.hypot(...u); u = u.map((x) => x / m);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  const ring = (off, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return P(...[0, 1, 2].map((j) => a[j] + d[j] * off + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])));
  });
  return poly(hull(ring(0, r0).concat(ring(len, r1))));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-9, -40, 0], [-9, 40, 0], [9, 40, 0], [9, -40, 0], [-6, -38, 78], [-6, 38, 78], [88, 0, 0], [92, 0, 46]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [fr, fi] = rings(-10, -42, 10, 42, 3, 1.2);
  put(solid(g), prism(P, front, fr, fi, 0, 3));
  const [wr, wi] = rings(-6, -38, 5, 38, 4, 1.4);
  put(solid(g), prism(P, front, wr, wi, 3, 78));
  // the dish on the wall's face: its rim, and two dim rings falling into it
  const onFace = (r, x) => circ(r, 56).map((q) => P(x, q.u, HC + q.v));
  mk("path", { class: "nf", d: poly(onFace(R, 5.2)) }, g);
  mk("path", { class: "nf lo", d: poly(onFace(R * 0.62, 5.2)) }, g);
  mk("path", { class: "nf lo", d: poly(onFace(R * 0.25, 5.2)) }, g);
  const [rr, ri] = rings(10, -2.5, 90, 2.5, 1.2, 0.5);
  put(solid(g), prism(P, front, rr, ri, 0, 1.6));
  const foot = solid(g), post = mk("path", { class: "sil" }, g), horn = mk("path", { class: "sil hi" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;

  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-3) return;
    drawn = sp.x;
    const x = 5 + sp.x;
    put(foot, prism(P, front, circ(7, 32).map((q) => ({ ...q, u: q.u + x + 4, v: q.v })), circ(5.8, 32).map((q) => ({ ...q, u: q.u + x + 4, v: q.v })), 1.6, 4));
    post.setAttribute("d", tube(P, [x + 4, 0, 4], [0, 0, 1], HC - 8, 1.4, 1.4));
    horn.setAttribute("d", tube(P, [x + 14, 0, HC], [-1, 0, 0], 16, 2.2, 6.5));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over ?? REST;
    read.textContent = over == null ? "rest" : Math.round(over * 5) + " cm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(y) > 46 || x < -14 || x > 110 ? null : clamp(x - 9, LO, HI);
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
  name: "soundmirror",
  means: "A concrete sound mirror: the microphone trumpet slides along the rail toward the pointer, hunting the dish's focus.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[294, 279], [253, 258], [226, 244], null],
  mount,
});
