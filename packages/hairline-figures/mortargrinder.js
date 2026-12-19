/**
 * Mortar grinder: a bench mortar grinder, a plinth with a flared mortar bowl
 * in front, a round column at the back with the motor head on top, and an arm
 * on a carriage that carries the pestle. The nearer the pointer comes to the
 * bowl, the lower the arm slides and the deeper the pestle sinks into the
 * mortar; the read-out gives the grinding speed. At rest the pestle hangs
 * just over the bowl, whose rim is bright. The slider is the stiffness.
 *
 * The pattern: a continuous falloff on a spring; the hit is on the rim's plane.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, ringAt, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const MX = 14, RIM = 36, ZUP = 76, ZDN = 58, PL = 30, REST = 0.25, CX = -30;
const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-44, -30, 0], [40, 30, 0], [40, -30, 0], [-44, 30, 0], [CX, 0, 98], [MX + 22, 0, RIM]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [br, bi] = rings(-44, -30, 40, 30, 9, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 9));
  put(solid(g), prism(P, front, at(circ(6, 28), CX, 0), at(circ(5, 28), CX, 0), 9, 84));
  // the mortar: a bowl flaring from its foot to its rim, the opening as its crease
  const foot = at(circ(14, 40), MX, 0), top = at(circ(23, 40), MX, 0);
  const bowl = solid(g);
  bowl.sil.setAttribute("d", poly(hull(ringAt(P, foot, 9).concat(ringAt(P, top, RIM)))));
  bowl.cr.setAttribute("d", poly(ringAt(P, at(circ(20.5, 40), MX, 0), RIM)));
  const pestle = solid(g), arm = solid(g);
  // the motor head on the column's top
  const [hr, hi] = rings(CX - 10, -10, CX + 10, 10, 5, 1.2);
  put(solid(g), prism(P, front, hr, hi, 84, 98));

  const z = spring(ZUP - REST * (ZUP - ZDN), { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, f = 0, on = false;

  function draw(az) {
    if (az === last) return;
    last = az;
    const [ar, ai] = rings(CX - 9, -6, MX + 7, 6, 5, 1.2);
    put(arm, prism(P, front, ar, ai, az, az + 7));
    // the pestle: a rod with a fat round end, cut where it enters the mortar
    const zb = az - PL, vis = Math.max(zb, RIM - 1), pts = ringAt(P, at(circ(3.2, 20), MX, 0), az);
    for (let i = 0; i <= 4; i++) {
      const t = (i / 4) * (Math.PI / 2), zz = zb + 6 - 6 * Math.cos(t);
      if (zz >= vis - 0.01) pts.push(...ringAt(P, at(circ(3.2 + 2.6 * Math.sin(t), 20), MX, 0), zz));
    }
    pts.push(...ringAt(P, at(circ(zb + 6 > vis ? 5.8 : 4.6, 20), MX, 0), Math.max(vis, zb + 6)), ...ringAt(P, at(circ(4.6, 20), MX, 0), vis));
    pestle.sil.setAttribute("d", poly(hull(pts)));
    pestle.cr.setAttribute("d", "");
    read.textContent = on ? Math.round(f * 24) * 5 + " rpm" : "rest";
  }

  const B = register(stage, (dt) => { const m = stepS(z, dt); draw(z.x); return m; });
  bag.add(B.unregister);

  function set(v, active) {
    on = active; f = v;
    z.t = ZUP - (active ? v : REST) * (ZUP - ZDN);
    bowl.sil.classList.toggle("hi", !active);
    pestle.sil.classList.toggle("hi", active);
    last = NaN;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], RIM), d = Math.hypot(x - MX, y);
      if (d > 80) return set(0, false);
      set(clamp(1 - (d - 8) / 60, 0, 1), true);
    },
    leave: () => set(0, false),
  }));
  set(0, false);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { z.k = 100 * v; z.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "mortargrinder",
  means: "A bench mortar grinder: the nearer the pointer comes to the bowl, the lower the arm slides and the deeper the pestle grinds.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[110, 172], [180, 182], [224, 188], null],
  mount,
});
