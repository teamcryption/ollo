/**
 * Honey creamer: an open steel tank on three legs, a honey gate at its foot,
 * a bridge across the rim carrying the motor, and a flat paddle turning in
 * the honey below. The pointer circles the tank and the paddle follows it
 * round, slowly, on a soft spring; the further out, the faster the read-out.
 * At rest the paddle stands at an angle, the motor bright. The slider is how
 * stiffly the paddle follows.
 *
 * The pattern: a continuous aim (spotlights) on an angle; the hit is on the
 * honey's plane, which never moves. The front wall is painted over the paddle.
 */
const {
  Cam, circ, clamp, fit, facing, open, poly, prism, proj, rings, ringAt, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RT = 34, Z0 = 20, Z1 = 72, HZ = 58, REST = 0.45;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const turn = (ring, a) => { const c = Math.cos(a), s = Math.sin(a); return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c })); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-RT - 4, -RT - 4, 0], [RT + 12, RT + 12, 0], [RT + 4, -RT - 4, 0], [-RT - 4, RT + 4, 0], [0, 0, 94]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  for (const a of [1.3, 3.4, 5.5]) put(solid(g), prism(P, front, disc(28 * Math.cos(a), 28 * Math.sin(a), 3), disc(28 * Math.cos(a), 28 * Math.sin(a), 2), 0, Z0 + 2));
  const outer = circ(RT, 64), lip = circ(RT - 1.6, 64);
  mk("path", { class: "sil", d: prism(P, front, outer, lip, Z0, Z1).sil }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, lip, Z1)) }, g);
  mk("path", { class: "nf lo", d: open(run(circ(RT - 1.6, 64), (q) => !front(q)).map((q) => P(q.u, q.v, HZ))) }, g);
  const blade = solid(g);
  put(solid(g), prism(P, front, circ(2, 16), circ(1.2, 16), Z1 - 1.5, Z1 + 1));
  // the front wall, over the paddle's lower half, and the rim's near edge
  const nearTop = run(lip, front).map((q) => P(q.u, q.v, Z1)), nearFoot = run(circ(RT - 0.6, 64), front).map((q) => P(q.u, q.v, Z0 + 0.8));
  mk("path", { class: "fo", d: poly(nearTop.concat(nearFoot.reverse())) }, g);
  mk("path", { class: "nf lo", d: open(nearTop) }, g);
  const ga = Math.PI / 4, [sr, si] = rings(RT - 3, -4, RT + 9, 4, 2.5, 1);
  put(solid(g), prism(P, front, turn(sr, ga), turn(si, ga), Z0 + 4, Z0 + 11));
  const [br, bi] = rings(-RT - 4, -3.5, RT + 4, 3.5, 2.5, 1);
  put(solid(g), prism(P, front, br, bi, Z1, Z1 + 5));
  const motor = solid(g);
  put(motor, prism(P, front, circ(8.5, 32), circ(7, 32), Z1 + 5, Z1 + 21));
  const [pr, pi] = rings(-RT + 6, -1.6, RT - 6, 1.6, 1.6, 0.6);
  const ang = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, act = false, rpm = 0;

  function draw() {
    if (Math.abs(ang.x - last) < 1e-4) return;
    last = ang.x;
    put(blade, prism(P, front, turn(pr, ang.x), turn(pi, ang.x), HZ - 12, Z1 - 1.5));
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(a, on) {
    act = on;
    // the paddle is the same every half turn: go the short way
    let t = a;
    while (t - ang.t > Math.PI / 2) t -= Math.PI;
    while (t - ang.t < -Math.PI / 2) t += Math.PI;
    ang.t = t;
    blade.sil.classList.toggle("hi", on);
    motor.sil.classList.toggle("hi", !on);
    read.textContent = on ? `${rpm} rpm` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], HZ), r = Math.hypot(x, y);
      if (r < 4 || r > RT + 40) return set(REST, false);
      rpm = Math.round(4 + 20 * clamp(r / (RT + 40), 0, 1));
      set(Math.atan2(y, x), true);
    },
    leave: () => set(REST, false),
  }));
  bag.add(() => svg.replaceChildren());
  set(REST, false);
  return { set: (v) => { ang.k = 100 * v; ang.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "honeycreamer",
  means: "A honey creamer: an open tank with a motor on a bridge; its paddle turns slowly in the honey to follow the pointer round.",
  rules: [1, 5, 6, 8],
  range: [0.3, 0.6, 1],
  tour: [[151, 131], [200, 155], [250, 131], null],
  mount,
});
