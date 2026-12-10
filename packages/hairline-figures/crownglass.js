/**
 * Crown glass: a disc of glass spun flat on the end of a pontil rod, resting on
 * a glassmaker's bench. The nearer the pointer comes to the disc, the faster it
 * spins and the wider it flares, on a spring; its bullseye stays at the hub.
 * At rest the disc is half spun, its rim bright.
 *
 * The pattern: a continuous aim (one spring on the radius), hit on the ground plane.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const DX = 20, DZ = 52, R0 = 14, R1 = 46, REST = 27, TAU = Math.PI * 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-74, -30, 0], [30, 30, 0], [30, -30, 0], [-74, 30, 0], [DX, R1, DZ + R1], [DX, -R1, DZ + R1], [DX, R1, DZ - R1], [DX, -R1, DZ - R1]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const ringX = (x, z, r, a = 0, n = 48) => Array.from({ length: n }, (_, i) => { const t = a + (i / n) * TAU; return P(x, r * Math.cos(t), z + r * Math.sin(t)); });
  const [br, bi] = rings(-74, -12, -22, 12, 4, 1.4);
  put(solid(g), prism(P, front, br, bi, 0, 6));
  for (const x of [-64, -32]) { const [pr, pi] = rings(x - 3, -3, x + 3, 3, 1.5, 0.6); put(solid(g), prism(P, front, pr, pi, 6, DZ - 3)); }
  mk("path", { class: "sil", d: poly(hull(ringX(-72, DZ, 1.8, 0, 16).concat(ringX(DX, DZ, 1.8, 0, 16)))) }, g);
  const disc = mk("path", { class: "sil hi" }, g), face = mk("path", { class: "nf lo" }, g);
  const eye = mk("path", { class: "nf" }, g), streak = mk("path", { class: "nf lo" }, g);
  const r = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;

  function draw() {
    if (Math.abs(r.x - last) < 1e-3) return;
    last = r.x;
    const R = r.x, a = R / 6;
    disc.setAttribute("d", poly(hull(ringX(DX - 1, DZ, R).concat(ringX(DX + 1, DZ, R)))));
    face.setAttribute("d", poly(ringX(DX + 1, DZ, R - 2.4)));
    eye.setAttribute("d", poly(ringX(DX + 1.4, DZ, 4.5, 0, 24)));
    const q = (rr, t) => P(DX + 1, rr * Math.cos(t), DZ + rr * Math.sin(t));
    streak.setAttribute("d", [0, 2.1, 4.2].map((o) => seg(q(7, a + o), q(R - 5, a + o + 0.5))).join(""));
  }

  const B = register(stage, (dt) => { const m = stepS(r, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(d) {
    over = d !== null;
    r.t = over ? clamp(R1 - d * 0.42, R0, R1) : REST;
    read.textContent = over ? Math.round(r.t * 2.2) + " cm" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x - DX, y);
      retarget(d < 110 ? d : null);
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { r.k = 100 * v; r.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "crownglass",
  means: "A crown glass disc spun on a pontil: the nearer the pointer, the faster it spins and the wider it flares.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[113, 194], [200, 240], [266, 287], null],
  mount,
});
