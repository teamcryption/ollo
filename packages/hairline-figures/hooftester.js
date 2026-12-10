/**
 * Hoof tester: long farrier's pincers lying on the bench, two crossed arms on
 * a pivot, each jaw bending inward to a round pad. The pointer's distance
 * from the jaws' line is the gap they hold: the arms turn on a spring and the
 * bright pads close toward it. At rest the jaws stand half open. The slider
 * is how quickly the arms follow.
 *
 * The pattern: a continuous angle on a spring, clamped; the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, prism, proj, rad, rrect, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TIP = [42, 5], RT = Math.hypot(...TIP), DT = Math.atan2(TIP[1], TIP[0]), G0 = 10, G1 = 42, GR = 18, H = 3.6;
const angOf = (g) => DT + Math.asin(clamp(g / (2 * RT), 0, 1));
const rot = (ring, a, dx = 0, dy = 0) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: c * q.u - s * q.v + dx, v: s * q.u + c * q.v + dy, nu: c * q.nu - s * q.nv, nv: s * q.nu + c * q.nv }));
};
/** A capsule bar from p to q, half-width w, and its crease ring. */
const bar = (p, q, w) => {
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]), a = Math.atan2(q[1] - p[1], q[0] - p[0]);
  return [rot(rrect(-w, -w, len + w, w, w, 4), a, p[0], p[1]), rot(rrect(-w + 0.7, -w + 0.7, len + w - 0.7, w - 0.7, w - 0.7, 4), a, p[0], p[1])];
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  const a1 = angOf(G1), hx = -76 * Math.cos(a1), hy = 76 * Math.sin(a1) + 5;
  fit(C, [[hx, hy, 0], [hx, -hy, 0], [44, 30, 0], [44, -30, 0], [0, 0, 3 * H]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const arms = [-1, 1].map((s) => ({
    s, z: s < 0 ? 0 : H,
    segs: [[[-76, 0], [-10, 0], 3.4], [[-10, 0], [22, s * 9], 3], [[22, s * 9], [TIP[0], -s * TIP[1]], 2.6]],
    els: [solid(g), solid(g), solid(g)], pad: solid(g),
  }));
  arms.forEach((arm) => arm.pad.sil.classList.add("hi"));
  put(solid(g), prism(P, front, circ(3.4, 20), circ(2.5, 20), 2 * H, 2 * H + 1.2));
  const gap = spring(GR, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    if (gap.x === last) return;
    last = gap.x;
    const a0 = angOf(gap.x);
    for (const arm of arms) {
      const a = a0 * arm.s;
      arm.segs.forEach(([p, q, w], i) => { const [r, n] = bar(p, q, w); put(arm.els[i], prism(P, front, rot(r, a), rot(n, a), arm.z, arm.z + H)); });
      const { u: tx, v: ty } = rot([{ u: TIP[0], v: -arm.s * TIP[1], nu: 1, nv: 0 }], a)[0];
      const pad = (r) => circ(r, 24).map((q) => ({ ...q, u: q.u + tx, v: q.v + ty }));
      put(arm.pad, prism(P, front, pad(4.6), pad(3.4), arm.z, arm.z + H + 1.5));
    }
  }
  const B = register(stage, (dt) => { const m = stepS(gap, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(p) {
    let over = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x > -20 && x < 100 && Math.abs(y) < 70;
      if (over) gap.t = clamp(2 * Math.abs(y), G0, G1);
    }
    if (!over) gap.t = GR;
    read.textContent = over ? Math.round((gap.t - 9.2) * 1.5) + " mm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: retarget, leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { gap.k = 100 * v; gap.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "hooftester",
  means: "A farrier's hoof tester: the long pincers' jaws close or open toward the pointer, the gap read in millimetres.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[292, 216], [247, 238], [269, 227], null],
  mount,
});
