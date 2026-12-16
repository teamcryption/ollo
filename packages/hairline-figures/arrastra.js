/**
 * Arrastra: a round paved pit with a post at its centre and a long sweep arm
 * pivoting on it, two drag stones chained under the arm. The pointer is where
 * the arm should point: it swings round on a spring, the stones dragging under
 * it, and lights. At rest the arm lies across the pit and the outer stone is
 * bright. The read-out is the pace, faster nearer the rim. The slider is the
 * spring.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit is
 * on the pit's floor, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RS = 46, ARM = RS + 16, ZA = 14, REST = 2.6, ST = [[18, 28], [34, 44]];

function rot(ring, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[-ARM, -ARM, -6], [ARM, ARM, -6], [ARM, -ARM, -6], [-ARM, ARM, -6], [0, 0, ZA + 5]].map(([x, y, z]) => [x * 0.72, y * 0.72, z]), 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(RS, 72), circ(RS - 2, 72), -6, 0));
  mk("path", { class: "nf lo", d: poly(circ(8, 40).map((q) => P(q.u, q.v, 0))) }, g);

  const stones = ST.map(([r0, r1]) => {
    const s = solid(g), chain = mk("path", { class: "nf lo" }, s.g);
    return { s, chain, rg: rings(r0, -5, r1, 5, 2.5, 0.8), m: (r0 + r1) / 2 };
  });
  const post = solid(g);
  put(post, prism(P, front, circ(4.5, 24), circ(3.6, 24), 0, ZA));
  const arm = solid(g), armRg = rings(-9, -2.6, ARM, 2.6, 1.5, 0.6);

  const th = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(a) {
    const ar = Math.round(a * 1000) / 1000;
    if (ar === last) return;
    last = ar;
    const c = Math.cos(ar), s = Math.sin(ar);
    stones.forEach((st) => {
      put(st.s, prism(P, front, rot(st.rg[0], ar), rot(st.rg[1], ar), 0, 6));
      st.chain.setAttribute("d", seg(P(st.m * c, st.m * s, 6), P(st.m * c, st.m * s, ZA)));
      st.depth = st.m * (c + s);
    });
    // paint order: the nearer stone after the farther
    const [a0, a1] = stones[0].depth <= stones[1].depth ? stones : [stones[1], stones[0]];
    g.insertBefore(a0.s.g, post.g); g.insertBefore(a1.s.g, post.g);
    put(arm, prism(P, front, rot(armRg[0], ar), rot(armRg[1], ar), ZA, ZA + 5));
  }
  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(th.x); return m; });
  bag.add(B.unregister);

  function set(p) {
    if (p) {
      const a = Math.atan2(p[1], p[0]);
      th.t = a + 2 * Math.PI * Math.round((th.t - a) / (2 * Math.PI));
    } else th.t = REST + 2 * Math.PI * Math.round((th.t - REST) / (2 * Math.PI));
    arm.sil.classList.toggle("hi", !!p);
    stones[1].s.sil.classList.toggle("hi", !p);
    read.textContent = p ? Math.round(2 + 4 * clamp(Math.hypot(p[0], p[1]) / RS, 0, 1)) + " rpm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { const [x, y] = unproj(C, sx, sy, 0); set(Math.hypot(x, y) > RS + 20 || Math.hypot(x, y) < 3 ? null : [x, y]); },
    leave: () => set(null),
  }));
  set(null);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { th.k = 100 * v; th.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "arrastra",
  means: "An arrastra: the pointer swings the sweep arm round its post, dragging the stones across the paved pit.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[241, 140], [150, 200], [280, 190], null],
  mount,
});
