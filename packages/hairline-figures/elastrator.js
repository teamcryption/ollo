/**
 * Elastrator: ring-applicator pliers lying open on the bench, two crossed
 * arms on a pivot, each jaw ending in a pair of prongs, a rubber ring
 * stretched round all four. The pointer's distance from the jaws' line is how
 * wide the prongs spread: the arms turn on a spring and the bright ring
 * stretches with them. At rest the ring is held a little open. The slider is
 * how quickly the arms follow.
 *
 * The pattern: a continuous angle on a spring, clamped; the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, poly, prism, proj, rad, ringAt, rrect, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const JL = 30, PO = 4.5, A0 = 4, A1 = 24, REST = 11, H = 3.5, PZ = 15;
const rot = (ring, a, dx = 0, dy = 0) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: c * q.u - s * q.v + dx, v: s * q.u + c * q.v + dy, nu: c * q.nu - s * q.nv, nv: s * q.nu + c * q.nv }));
};
/** A capsule bar from p to q, half-width w, and its crease ring. */
const bar = (p, q, w) => {
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]), a = Math.atan2(q[1] - p[1], q[0] - p[0]);
  return [rot(rrect(-w, -w, len + w, w, w, 4), a, p[0], p[1]), rot(rrect(-w + 0.7, -w + 0.7, len + w - 0.7, w - 0.7, w - 0.7, 4), a, p[0], p[1])];
};
const ARM = [[[-66, 0], [-24, 0], 4], [[-24, 0], [JL, 0], 2.4]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.85);
  const far = (a) => [JL * Math.cos(rad(a)) + PO + 3, JL * Math.sin(rad(a)) + 3, PZ];
  fit(C, [[-66 * Math.cos(rad(A1)), -66 * Math.sin(rad(A1)) - 4, 0], [-66 * Math.cos(rad(A1)), 66 * Math.sin(rad(A1)) + 4, 0], far(A1), [far(A1)[0], -far(A1)[1], PZ], [JL + 8, 0, 0]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // arm B (jaw toward -y) lies under arm A (jaw toward +y)
  const arms = [-1, 1].map((s) => ({ s, z: s < 0 ? 0 : H, parts: ARM.map(() => solid(g)), prongs: [] }));
  for (const arm of arms) arm.prongs = [0, 1].map(() => solid(g));
  const pivot = solid(g);
  put(pivot, prism(P, front, circ(3, 20), circ(2.2, 20), 2 * H, 2 * H + 1.2));
  const ringEl = mk("path", { class: "nf hi" }, g);
  const ang = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    if (ang.x === last) return;
    last = ang.x;
    const corners = [];
    for (const arm of arms) {
      const a = rad(ang.x) * arm.s;
      ARM.forEach(([p, q, w], i) => { const [r, n] = bar(p, q, w); put(arm.parts[i], prism(P, front, rot(r, a), rot(n, a), arm.z, arm.z + H)); });
      const tx = JL * Math.cos(a), ty = JL * Math.sin(a);
      [-PO, PO].forEach((o, i) => {
        const c = circ(1.6, 14).map((q) => ({ ...q, u: q.u + tx + o, v: q.v + ty }));
        put(arm.prongs[i], prism(P, front, c, circ(1, 14).map((q) => ({ ...q, u: q.u + tx + o, v: q.v + ty })), arm.z + H, PZ + 2));
        corners.push([tx + o + Math.sign(o) * 1.6, ty + arm.s * 1.6]);
      });
    }
    const quad = [corners[0], corners[1], corners[3], corners[2]];
    ringEl.setAttribute("d", poly(fillet(quad, [3, 3, 3, 3], 4).map(([x, y]) => P(x, y, PZ - 2))));
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(p) {
    let over = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x > -20 && x < 90 && Math.abs(y) < 60;
      if (over) ang.t = clamp((Math.atan2(Math.abs(y), JL) * 180) / Math.PI, A0, A1);
    }
    if (!over) ang.t = REST;
    read.textContent = over ? Math.round(2 * JL * Math.sin(rad(ang.t)) + 3) + " mm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: retarget, leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { ang.k = 100 * v; ang.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "elastrator",
  means: "Ring-applicator pliers: the four prongs spread the rubber ring wider as the pointer moves out from the jaws.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[300, 226], [222, 264], [266, 243], null],
  mount,
});
