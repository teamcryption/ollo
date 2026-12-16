/**
 * Spirit safe: a locked brass-and-glass case on a plinth, with a swinging
 * spout over three receivers: feints, spirit, feints. The pointer swings the
 * spout along the row; the receiver under its target is bright, and the
 * read-out gives the strength running there. At rest the spout sits just off
 * the spirit receiver. The slider is how quickly the spout follows.
 *
 * The pattern: a continuous aim on a spring; the hit is on the ground plane.
 */
const {
  Cam, circ, clamp, fit, facing, fillet, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = [-28, 0, 28], BY = 22, BR = 9, BZ = 6, BH = 10, PIV = [0, 1, 38], REST = 5;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function tube(P, a, b, r, n = 16) {
  const d = [0, 1, 2].map((j) => b[j] - a[j]), L = Math.hypot(...d) || 1, e = d.map((x) => x / L);
  const w = Math.abs(e[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let u = [e[1] * w[2] - e[2] * w[1], e[2] * w[0] - e[0] * w[2], e[0] * w[1] - e[1] * w[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  const ring = (c) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
  return poly(hull(ring(a).concat(ring(b))));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-40, -34, 0], [40, 32, 0], [40, -34, 0], [-40, 32, 0], [-18, -20, 50], [18, -6, 50]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-40, -34, 40, 32, 5, 1.6);
  put(solid(g), prism(P, front, pr, pi, 0, BZ));
  const [sr, si] = rings(-24, -26, 24, 0, 4, 1.6);
  put(solid(g), prism(P, front, sr, si, BZ, 44));
  const [lr, li] = rings(-16, -20, 16, -6, 3, 1.2);
  put(solid(g), prism(P, front, lr, li, 44, 48));
  // the glass on the front face, and the brass bar across it
  const win = fillet([[-18, 14], [18, 14], [18, 36], [-18, 36]].map(([x, z]) => P(x, 0, z)), [3, 3, 3, 3]);
  mk("path", { d: poly(win), class: "nf lo" }, g);
  mk("path", { d: poly([P(-18, 0, 25), P(18, 0, 25)]), class: "nf lo" }, g);
  const bowls = BX.map((x) => {
    const s = solid(g);
    put(s, prism(P, front, disc(x, BY, BR), disc(x, BY, BR - 1.6), BZ, BZ + BH));
    return s;
  });
  const arm = mk("path", { class: "sil" }, g), nozzle = mk("path", { class: "sil" }, g);
  mk("path", { d: tube(P, [PIV[0], PIV[1] - 1, PIV[2]], [PIV[0], PIV[1] + 2, PIV[2]], 4.2), class: "sil" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = null;

  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    const end = [sp.x, BY, BZ + BH + 16];
    arm.setAttribute("d", tube(P, PIV, end, 2.2));
    nozzle.setAttribute("d", tube(P, end, [sp.x, BY, BZ + BH + 9], 1.6));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over ?? REST;
    const t = sp.t;
    let near = 0, bd = Infinity;
    BX.forEach((x, k) => { if (Math.abs(x - t) < bd) { bd = Math.abs(x - t); near = k; } });
    bowls.forEach((s, k) => s.sil.classList.toggle("hi", k === near));
    read.textContent = over === null ? "rest" : `${Math.round(72 - 0.045 * t * t)}%`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], BZ + BH);
      over = Math.abs(x) > 60 || y < -60 || y > 70 ? null : clamp(x, -28, 28);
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
  name: "spiritsafe",
  means: "A spirit safe: the pointer swings the spout from the feints to the spirit receiver, and the read-out gives its strength.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[122, 167], [165, 188], [208, 210], null],
  mount,
});
