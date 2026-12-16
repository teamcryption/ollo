/**
 * Hit and miss engine: a stationary engine on a skid, a water hopper over its
 * cylinder, a crankcase and twin spoked flywheels. As the pointer nears, both
 * flywheels spin up, further the closer it comes. At rest they stand turned.
 *
 * The pattern: one continuous spring (the flywheel angle); the hit is on the
 * ground plane, which never moves.
 */
const { Cam, fit, proj, rrect, circ, hull, poly, unproj, clamp, spring, stepS, disposer, mk, pointer, register } = HL;
const V = [0.61, 0.61, 0.5], R = Math.PI / 180;
const box = (u0, v0, u1, v1, r, b) => [rrect(u0, v0, u1, v1, r, 4), b ? rrect(u0 + b, v0 + b, u1 - b, v1 - b, Math.max(0.3, r - b), 4) : null];
const disc = (r, b, n = 28) => [circ(r, n), b ? circ(r - b, n) : null];
const at = (x, y, z) => () => (u, v, w) => [x + u, y + v, z + w];
// a ring standing in the plane of heading yaw and z, turned by a; w runs along the axle
const wheel = (x, y, z, a, yaw = 0) => (u, v, w) => {
  const c = Math.cos(a * R), s = Math.sin(a * R), p = u * c - v * s, q = u * s + v * c, h = Math.cos(yaw * R), k = Math.sin(yaw * R);
  return [x + p * h - w * k, y + p * k + w * h, z + q];
};
const spokes = (n, r, w0, w1, xf) => Array.from({ length: n }, (_, i) => ({ ring: box(-0.9, 2, 0.9, r, 0.4, 0), z0: w0, z1: w1, xf: (s) => xf(s, (i * 360) / n) }));

function figure(S) {
  return function mount({ stage, svg, read }, value) {
    const bag = disposer(), C = Cam(45, 0.5, S.S), keys = Object.keys(S.rest), sp = {};
    let amp = value, over = null;
    for (const k of keys) sp[k] = spring(S.rest[k]);
    const pts = (st) => S.parts.flatMap((p) => { const f = p.xf(st); return [p.z0, p.z1].flatMap((z) => p.ring[0].map((q) => f(q.u, q.v, z))); });
    fit(C, S.poses.flatMap((o) => pts({ ...S.rest, ...o })), 200, 166);
    const P = proj(C), g = mk("g", {}, svg);
    const els = S.parts.map((p) => { const gg = mk("g", {}, g); return { p, sil: mk("path", { class: "sil" }, gg), cr: mk("path", { class: "lo nf" }, gg), d: "", c: "" }; });
    function draw() {
      const st = {};
      for (const k of keys) st[k] = sp[k].x;
      for (const e of els) {
        const p = e.p, f = p.xf(st), [ring, inner] = p.ring, Q = (z) => (q) => P(...f(q.u, q.v, z));
        const d = poly(hull(ring.map(Q(p.z0)).concat(ring.map(Q(p.z1)))));
        if (d !== e.d) { e.d = d; e.sil.setAttribute("d", d); }
        if (!inner) continue;
        const A = f(0, 0, p.z0), B = f(0, 0, p.z1), up = (B[0] - A[0]) * V[0] + (B[1] - A[1]) * V[1] + (B[2] - A[2]) * V[2] > 0;
        const c = poly(inner.map(Q(up ? p.z1 : p.z0)));
        if (c !== e.c) { e.c = c; e.cr.setAttribute("d", c); }
      }
    }
    const B = register(stage, (dt) => { let m = false; for (const k of keys) if (stepS(sp[k], dt)) m = true; draw(); return m; });
    bag.add(B.unregister);
    function retarget() {
      const k = over ? clamp((S.reach - Math.hypot(over[0] - S.c[0], over[1] - S.c[1])) / (S.reach * 0.55), 0, 1) * amp : 0;
      const t = over ? S.aim(k, over, amp) : S.rest;
      for (const n of keys) sp[n].t = t[n];
      const hi = over ? S.hiOn(t, over) : S.hiRest;
      els.forEach((e, i) => e.sil.classList.toggle("hi", i === hi));
      read.textContent = over ? S.word(t, k) : "rest";
      B.wake();
    }
    bag.add(pointer(stage, {
      move: (p) => { const w = unproj(C, p[0], p[1], S.hz); over = Math.hypot(w[0] - S.c[0], w[1] - S.c[1]) < S.reach ? w : null; retarget(); },
      leave: () => { over = null; retarget(); },
    }));
    bag.add(() => svg.replaceChildren());
    retarget();
    return { set: (v) => { amp = v; retarget(); }, destroy: bag.dispose };
  };
}
const fw = (y) => (s, o = 0) => wheel(6, y, 28, s.a + o);
const flywheel = (y) => [
  { ring: disc(20, 2.4, 44), z0: -2.2, z1: 2.2, xf: (s) => fw(y)(s) },
  ...spokes(5, 18, 2.2, 2.9, fw(y)),
  { ring: disc(3.4, 0.8, 18), z0: 2.2, z1: 4.4, xf: (s) => fw(y)(s) },
];
const parts = [
  { ring: box(-46, -18, 30, 18, 4, 1.5), z0: 0, z1: 5, xf: at(0, 0, 0) },
  { ring: box(-46, -8, -38, 8, 2, 0.8), z0: 9, z1: 27, xf: at(0, 0, 0) },
  { ring: box(-38, -11, -6, 11, 3, 1.2), z0: 5, z1: 32, xf: at(0, 0, 0) },
  { ring: box(-34, -8, -12, 8, 2, 0.8), z0: 32, z1: 35, xf: at(0, 0, 0) },
  ...flywheel(-16),
  { ring: box(-6, -10, 14, 10, 3, 1.2), z0: 5, z1: 30, xf: at(0, 0, 0) },
  { ring: disc(2.2, 0, 14), z0: -14, z1: 14, xf: () => wheel(6, 0, 28, 0) },
];
const RIM = parts.length;
parts.push(...flywheel(16));

hairline({
  name: "hitandmissengine",
  means: "A hit and miss engine: its twin flywheels spin up as the pointer nears, faster the closer it comes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.2],
  tour: [[163, 147], [193, 120], [193, 211], null],
  mount: figure({
    S: 2.65, c: [0, 0], hz: 0, reach: 100, rest: { a: 18 }, parts, hiRest: RIM, poses: [{}],
    aim: (k) => ({ a: 18 + 330 * k }),
    hiOn: () => RIM,
    word: (t, k) => Math.round(k * 450) + " rpm",
  }),
});
