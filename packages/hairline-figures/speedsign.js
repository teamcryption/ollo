/**
 * Speed display sign: a radar sign on a post, a wide housing with a sun visor
 * and a radar eye, its face a row of ten segments that climb in height. The
 * pointer is the approaching car: its screen x sets the measured speed on a
 * spring, and the segments light up one by one as the speed climbs. At rest
 * a slow car has lit the first few.
 *
 * The pattern: a continuous value (a spring on one number), shown as a count
 * of lit parts; the hit is the pointer's screen x, against the sign's rest x.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, open, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Z0 = 66, Z1 = 104, W = 32, D = 7, N = 10, MAX = 80, REST = 26;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-W - 2, -D - 6, 0], [W + 2, D + 6, 0], [-W - 2, D + 6, Z1 + 3], [W + 2, -D - 6, Z1 + 3], [-12, -12, 0], [12, 12, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-12, -12, 12, 12, 4, 1.2);
  put(solid(g), prism(P, front, br, bi, 0, 2.5));
  put(solid(g), prism(P, front, circ(2.4, 20), null, 2.5, Z0 + 2));
  const [hr, hi] = rings(-W, -D, W, D, 4, 1.4);
  put(solid(g), prism(P, front, hr, hi, Z0, Z1));
  const [vr, vi] = rings(-W - 1, -D - 1, W + 1, D + 6, 3, 1);
  put(solid(g), prism(P, front, vr, vi, Z1, Z1 + 1.6));
  // the face is the +y side of the housing; everything on it lies at y = D + 0.05
  const F = (x, z) => P(x, D + 0.05, z);
  const fr = fillet([F(-W + 3, Z0 + 3), F(W - 3, Z0 + 3), F(W - 3, Z1 - 3), F(-W + 3, Z1 - 3)], [2, 2, 2, 2]);
  mk("path", { class: "nf lo", d: poly(fr) }, g);
  const eye = Array.from({ length: 21 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return F(-W + 8 + 2.6 * Math.cos(t), Z1 - 9 + 2.6 * Math.sin(t)); });
  mk("path", { class: "nf", d: open(eye) }, g);
  const bars = Array.from({ length: N }, (_, i) => {
    const x = -W + 14 + i * 4.8, z1 = Z0 + 10 + 3 + i * 2.3;
    const d = poly(fillet([F(x, Z0 + 8), F(x + 2.6, Z0 + 8), F(x + 2.6, z1), F(x, z1)], [0.6, 0.6, 0.6, 0.6]));
    return mk("path", { class: "nf lo", d }, g);
  });
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let lit = -1;

  function draw() {
    const n = Math.round((clamp(sp.x, 0, MAX) / MAX) * N);
    if (n === lit) return;
    lit = n;
    bars.forEach((b, i) => b.setAttribute("class", i < n ? "nf hi" : "nf lo"));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  const px0 = P(0, 0, Z0)[0];

  function retarget(p) {
    sp.t = p ? clamp((p[0] - px0 + 140) / 280, 0, 1) * MAX : REST;
    read.textContent = p ? Math.round(sp.t) + " km/h" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => retarget(p), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "speedsign",
  means: "A radar speed sign: the pointer is the approaching car, and the sign's segments climb and light as its speed rises.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[120, 200], [320, 200], [240, 190], null],
  mount,
});
