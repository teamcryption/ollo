/**
 * Shelf lift robot: a low, rounded warehouse robot under a four-legged shelf
 * pod, its top plate jacking the pod off the floor. As the pointer nears the
 * plate lifts the pod higher and leans it toward the pointer. At rest the pod
 * sits just lifted, leaning a touch.
 *
 * The pattern: continuous springs (a lift and a lean); the hit is on the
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
// the pod leans about the top of the lift plate, by small angles tx, ty in degrees
const pod = (x, y) => (s) => (u, v, w) => {
  const X = x + u, Y = y + v, Z = w + s.L, dz = Z - (13 + s.L), a = s.tx * R, b = s.ty * R;
  return [X + a * dz, Y + b * dz, Z - a * X - b * Y];
};
const leg = (x, y) => ({ ring: box(-2.2, -2.2, 2.2, 2.2, 0.9, 0.5), z0: 0, z1: 70, xf: pod(x, y) });
const shelf = (z) => ({ ring: box(-24, -24, 24, 24, 2, 1.2), z0: z, z1: z + 2, xf: pod(0, 0) });
const parts = [
  leg(-23, -23),
  { ring: box(-19, -19, 19, 19, 6, 1.5), z0: 1, z1: 12, xf: at(0, 0, 0) },
  { ring: disc(11, 1.2, 28), z0: 0, z1: 1, xf: (s) => (u, v, w) => [u, v, 12 + w * (1 + s.L)] },
  shelf(14), shelf(40), shelf(66),
  leg(23, -23), leg(-23, 23), leg(23, 23),
];
const BODY = 1;

hairline({
  name: "shelfliftrobot",
  means: "A shelf lift robot: its top plate lifts the shelf pod higher as the pointer nears and leans it toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.2],
  tour: [[150, 230], [200, 226], [250, 230], null],
  mount: figure({
    S: 2.25, c: [0, 0], hz: 0, reach: 90, rest: { L: 3, tx: -2, ty: 1.5 }, parts, hiRest: BODY,
    poses: [{ L: 16, tx: 5, ty: 5 }, { L: 16, tx: -5, ty: -5 }, { L: 16, tx: 5, ty: -5 }, { L: 16, tx: -5, ty: 5 }],
    aim: (k, w) => { const n = Math.hypot(w[0], w[1]) || 1; return { L: 3 + 13 * Math.min(k, 1.2), tx: (4 * k * w[0]) / n, ty: (4 * k * w[1]) / n }; },
    hiOn: () => BODY,
    word: (t) => Math.round(t.L) + " cm",
  }),
});
