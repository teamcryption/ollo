/**
 * Traction engine: a boiler on big spoked rear wheels, a firebox, a chimney
 * over the smokebox, a flywheel on the side and a steering front axle. The
 * front axle swings to steer toward the pointer and the flywheel turns as it
 * nears. At rest the wheels stand a little turned.
 *
 * The pattern: continuous springs (a steering angle, a flywheel angle); the
 * hit is on the ground plane, which never moves.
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
const rw = (y) => (s, o = 0) => wheel(-24, y, 20, 12 + o);
const fly = (s, o = 0) => wheel(0, 15, 48, s.a + o);
const steer = (dy, h) => (s) => (u, v, w) => {
  const c = Math.cos(s.s * R), n = Math.sin(s.s * R), X = u * (h ? 1 : 1), Y = dy + w;
  return [30 + X * c - Y * n, X * n + Y * c, (h ?? 11) + v];
};
const rear = (y) => [{ ring: disc(20, 2.6, 44), z0: -3, z1: 3, xf: (s) => rw(y)(s) }, ...spokes(8, 18, 3, 3.6, rw(y)), { ring: disc(3.6, 0.8, 18), z0: 3, z1: 5, xf: (s) => rw(y)(s) }];
const front = (y) => ({ ring: disc(11, 1.8, 32), z0: -2.5, z1: 2.5, xf: steer(y) });
const parts = [
  ...rear(-21),
  { ring: box(-38, -12, -16, 12, 3, 1.2), z0: 14, z1: 46, xf: at(0, 0, 0) },
  front(-17),
  { ring: box(-2, -17, 2, 17, 1, 0.5), z0: 9, z1: 13, xf: (s) => (u, v, w) => { const c = Math.cos(s.s * R), n = Math.sin(s.s * R); return [30 + u * c - v * n, u * n + v * c, w]; } },
  { ring: disc(11, 1.6, 32), z0: -16, z1: 26, xf: () => (u, v, w) => [w, u, 32 + v] },
  { ring: disc(12, 1.4, 32), z0: 26, z1: 35, xf: () => (u, v, w) => [w, u, 32 + v] },
  { ring: box(-2, -6, 14, 6, 2, 1), z0: 41, z1: 48, xf: at(0, 0, 0) },
  { ring: disc(3.6, 0.8, 18), z0: 43, z1: 72, xf: at(30, 0, 0) },
  { ring: disc(5, 1.1, 18), z0: 68, z1: 73, xf: at(30, 0, 0) },
  { ring: disc(12, 1.7, 36), z0: -1.5, z1: 1.5, xf: (s) => fly(s) }, ...spokes(5, 10.5, 1.5, 2.2, fly), { ring: disc(2.6, 0.7, 14), z0: 1.5, z1: 3.4, xf: (s) => fly(s) },
  ...rear(21),
];
const FRONT = parts.length;
parts.push(front(17));

hairline({
  name: "tractionengine",
  means: "A traction engine: its front axle steers toward the pointer, and the side flywheel turns as the pointer nears.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.2],
  tour: [[201, 89], [228, 204], [150, 180], null],
  mount: figure({
    S: 2.4, c: [0, 0], hz: 0, reach: 120, rest: { s: 10, a: 20 }, parts, hiRest: FRONT,
    poses: [{ s: -32 }, { s: 32 }],
    aim: (k, w) => ({ s: clamp(Math.atan2(w[1], w[0] + 30) / R, -30, 30), a: 20 + 300 * k }),
    hiOn: () => FRONT,
    word: (t) => Math.round(t.s) + "°",
  }),
});
