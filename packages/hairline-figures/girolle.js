/**
 * Girolle: the Tête de Moine curler, a round wooden board with a spindle
 * through a wheel of cheese and a crank blade riding its top. The pointer's
 * bearing round the spindle is the crank's: the blade sweeps round after it
 * on a spring, a rosette curling up at its edge, a dim arc marking the shaved
 * sweep. At rest the crank stands at 330°, bright. The slider is how quickly it
 * follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (officechairs' spring, on one angle); the hit
 * is on the cheese top's plane, which never moves.
 */
const {
  Cam, circ, facing, fit, open, poly, prism, proj, rad, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RW = 58, RC = 40, HC = 34, ZB = 6, ARM = 46, REST = rad(-30);
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  const TZ = ZB + HC;
  fit(C, [[-RW, -RW, 0], [RW, RW, 0], [RW, -RW, 0], [-RW, RW, 0], [0, 0, TZ + 20], [ARM, 0, TZ + 19], [-ARM, 0, TZ + 19], [0, ARM, TZ + 19], [0, -ARM, TZ + 19]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(RW, 72), circ(RW - 2.2, 72), 0, ZB));
  put(solid(g), prism(P, front, circ(RC, 72), circ(RC - 2, 72), ZB, TZ));
  const arc = mk("path", { class: "nf lo" }, g), rose = mk("path", { class: "nf" }, g);
  const far = mk("g", {}, g);
  put(solid(g), prism(P, front, circ(2.2, 16), null, TZ, TZ + 18));
  const near = mk("g", {}, g);
  const arm = solid(near), knob = solid(near), hub = solid(near);
  arm.sil.classList.add("hi");
  const [ar, ai] = rings(-4, -3.5, ARM, 3.5, 2.5, 1);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, nearSide = null;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const c = Math.cos(a), s = Math.sin(a), z = TZ + 2;
    put(arm, prism(P, front, turn(ar, a), turn(ai, a), z, z + 3));
    put(hub, prism(P, front, circ(5, 24), circ(4, 24), z - 1, z + 5));
    const kx = (ARM - 4) * c, ky = (ARM - 4) * s;
    put(knob, prism(P, front, circ(3, 18).map((q) => ({ ...q, u: q.u + kx, v: q.v + ky })), null, z + 3, z + 14));
    // the shaved sweep from the rest bearing, and a rosette curling at the blade's edge
    const n = 40, sweep = a - REST, pts = [];
    for (let i = 0; i <= n; i++) { const t = REST + (sweep * i) / n; pts.push(P(30 * Math.cos(t), 30 * Math.sin(t), TZ)); }
    arc.setAttribute("d", Math.abs(sweep) > 0.05 ? open(pts) : "");
    const rr = 7 + 4 * Math.min(1, Math.abs(sweep) / Math.PI), rx = 26 * c - 10 * s, ry = 26 * s + 10 * c, ros = [];
    for (let i = 0; i < 36; i++) { const t = (i / 36) * Math.PI * 2, r = rr * (0.8 + 0.2 * Math.cos(7 * t)); ros.push(P(rx + r * Math.cos(t), ry + r * Math.sin(t), TZ + 1 + 1.2 * Math.cos(7 * t))); }
    rose.setAttribute("d", poly(ros));
    const isNear = c + s > 0;
    if (isNear !== nearSide) { nearSide = isNear; (isNear ? near : far).append(arm.g, knob.g, hub.g); if (!isNear) near.append(hub.g); }
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = over == null ? sp.t + wrap(REST - sp.t) : sp.t + wrap(over - sp.t);
    const deg = Math.round(((over == null ? REST : over) * 180) / Math.PI + 360) % 360;
    read.textContent = over == null ? "rest" : deg + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TZ), r = Math.hypot(x, y);
      over = r > RW + 30 || r < 4 ? null : Math.atan2(y, x);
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
  name: "girolle",
  means: "A girolle on a cheese wheel: the crank blade sweeps round the spindle after the pointer, curling a rosette.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[115, 123], [271, 88], [200, 194], null],
  mount,
});
