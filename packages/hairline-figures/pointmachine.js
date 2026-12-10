/**
 * Point machine: a railway switch on its sleepers, two stock rails, two
 * switch blades hinged at the heel, and the point machine beside the track
 * with its drive rod running under the rails to the blades. The pointer is
 * the side the switch should be set for: the rod throws both blades across on
 * a spring, and the blade closed on its stock rail is bright. At rest the
 * switch lies set normal. The slider is how quickly the rod throws.
 *
 * The pattern: a continuous throw on one spring; the hit is on the ground plane.
 */
const {
  Cam, clamp, fit, facing, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -84, X1 = 62, GA = 12, TOE = -50, HEEL = 22, THROW = 10, RODX = -37, HZ = 6.5;
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[X0, -26, 0], [X1, 26, 0], [X0, 42, 0], [X1, -26, HZ], [-50, 42, 12]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const S = (r, z0, z1, gg = g) => { const s = solid(gg); put(s, prism(P, front, r[0], r[1], z0, z1)); return s; };
  for (let x = -76; x <= 56; x += 19) S(rings(x - 3.6, -25, x + 3.6, 25, 1.4, 0.7), 0, 2.6);
  const rod = solid(g);
  S(rings(X0, -GA - 1.4, X1, -GA + 1.4, 1, 0.5), 2.6, HZ);
  const blades = [-1, 1].map((side) => ({ side, s: solid(g), hy: side * 7 }));
  S(rings(X0, GA - 1.4, X1, GA + 1.4, 1, 0.5), 2.6, HZ);
  S(rings(-49, 27, -25, 41, 3, 1.2), 0, 11);
  S(rings(-45, 30, -38, 37, 1.2, 0.6), 11, 13);
  const BR = rings(TOE - HEEL, -1.1, 0, 1.1, 0.8, 0.4);
  const RODR = rings(RODX - 1.6, -10, RODX + 1.6, 30, 0.8, 0.4);
  const sp = spring(0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, side = -1;

  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-3) return;
    drawn = sp.x;
    const shift = sp.x * THROW;
    for (const b of blades) {
      const toeY = (b.side < 0 ? -GA + 2.5 : -0.6) + shift, a = -Math.asin((toeY - b.hy) / (HEEL - TOE));
      put(b.s, prism(P, front, turn(BR[0], a, HEEL, b.hy), turn(BR[1], a, HEEL, b.hy), 2.6, HZ - 0.4));
    }
    put(rod, prism(P, front, RODR[0].map((q) => ({ ...q, v: q.v + shift })), RODR[1].map((q) => ({ ...q, v: q.v + shift })), 1, 2.4));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(t) {
    sp.t = t == null ? 0 : t;
    side = sp.t < 0.5 ? -1 : 1;
    for (const b of blades) b.s.sil.classList.toggle("hi", b.side === side);
    read.textContent = t == null ? "rest" : Math.round(t * 115) + "mm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (x < X0 - 10 || x > X1 + 10 || Math.abs(y - 8) > 44) return set(null);
      set(clamp((y + 8) / 16, 0, 1));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "pointmachine",
  means: "A railway point machine: its drive rod throws both switch blades across toward the side the pointer is on.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[170, 120], [228, 178], [257, 217], null],
  mount,
});
