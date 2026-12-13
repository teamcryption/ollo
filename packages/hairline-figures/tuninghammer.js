/**
 * Tuning hammer: a lever on a tuning pin in a slab of pin block, with its
 * neighbour pins and their wire coils. The pointer is where the lever should
 * point: the head turns the pin toward it, on a spring, and the read-out gives
 * the pitch the turn has reached. At rest the lever lies to the right. The
 * slider is how quickly the lever follows.
 *
 * The pattern: a continuous angle (spotlights' spring, wrapped); the hit is
 * the pointer's angle on the ground plane round the pin, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BZ = 9, HZ0 = 18, HZ1 = 38, LEV = 50, GRIP = 26, REST = -40;
const PINS = [[-22, -18], [0, -22], [22, -18], [-26, 6], [24, 8]];
const V = [0.612, 0.612, 0.5];

function tube(P, a, b, r0, r1 = r0, n = 24) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), e = d.map((x) => x / L);
  const ref = Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [e[1] * ref[2] - e[2] * ref[1], e[2] * ref[0] - e[0] * ref[2], e[0] * ref[1] - e[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  const ring = (c, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
  const toward = e[0] * V[0] + e[1] * V[1] + e[2] * V[2] > 0;
  return { sil: poly(hull(ring(a, r0).concat(ring(b, r1)))), crease: poly(toward ? ring(b, r1 * 0.78) : ring(a, r0 * 0.78)) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let over = null;
  const C = Cam(45, 0.5, 2.1);
  const RR = LEV + GRIP;
  fit(C, [[-RR, -RR, 0], [RR, RR, 0], [RR, -RR, 0], [-RR, RR, 0], [0, 0, HZ1 + 18]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const cyl = (x, y, r, z0, z1, parent = g) => { const el = solid(parent); put(el, prism(P, front, circ(r, 28).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), circ(r - 0.7, 28).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), z0, z1)); return el; };
  const coil = (x, y, parent) => { for (const z of [BZ + 1.5, BZ + 3, BZ + 4.5]) mk("path", { class: "nf lo", d: poly(circ(3.4, 20).map((q) => P(x + q.u, y + q.v, z))) }, parent); };

  // the pin block slab, then the neighbour pins far to near
  const [o, i] = rings(-40, -36, 40, 30, 5, 1.6);
  put(solid(g), prism(P, front, o, i, 0, BZ));
  for (const [x, y] of PINS.slice().sort((a, b) => a[0] + a[1] - b[0] - b[1])) { const p = cyl(x, y, 2.6, BZ, BZ + 9); coil(x, y, p.g); }
  const pin = cyl(0, 0, 2.6, BZ, HZ0); coil(0, 0, pin.g);

  // the head (a socket with a collar) and the lever, each in its own group so their order can swap
  const headG = mk("g", {}, g), levG = mk("g", {}, g);
  cyl(0, 0, 6, HZ0, HZ1, headG); cyl(0, 0, 4.4, HZ1, HZ1 + 4, headG);
  const shaft = solid(levG), grip = solid(levG), knob = solid(levG);
  grip.sil.classList.add("hi");
  const ang = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    const a = ang.x;
    if (a === drawn) return;
    drawn = a;
    const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180), at = (r, z) => [r * c, r * s, z];
    put(shaft, tube(P, at(3, HZ1 - 6), at(LEV, HZ1 + 6), 2.6, 2.4));
    put(grip, tube(P, at(LEV, HZ1 + 6), at(LEV + GRIP, HZ1 + 12), 4.6, 5.4));
    put(knob, tube(P, at(LEV + GRIP, HZ1 + 12), at(LEV + GRIP + 3, HZ1 + 12.6), 5.4, 3.6));
    if (c + s > 0) headG.after(levG); else levG.after(headG);
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  const hz = (a) => (436 + ((((a - REST) % 360) + 360) % 360) / 45).toFixed(1);
  function retarget() {
    if (over) {
      const want = (Math.atan2(over[1], over[0]) * 180) / Math.PI;
      ang.t = ang.t + ((((want - ang.t) % 360) + 540) % 360) - 180;
    } else ang.t = REST;
    read.textContent = over ? hz(ang.t) + " Hz" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y); over = r > 8 && r < RR + 30 ? [x, y] : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { ang.k = 100 * v; ang.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "tuninghammer",
  means: "A tuning hammer on a pin in the pin block: the lever turns the pin toward the pointer, and the read-out gives the pitch.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[111, 211], [96, 114], [304, 114], null],
  mount,
});
