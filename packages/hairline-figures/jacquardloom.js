/**
 * Jacquard loom: a tall loom frame with a cloth plate and a comber board, the
 * jacquard head on top and its chain of punched cards riding round the
 * cylinder over it. The chain advances toward the pointer, card by card, and
 * the card on top is bright. At rest the chain sits a little past centre.
 *
 * The pattern: one continuous spring (the chain's phase); the hit is on a
 * fixed plane at mid-height, which never moves.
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
const X0 = -16, X1 = 20, CR = 10, ZC = 120, LF = 50, A = X1 - X0, ARC = (Math.PI * CR) / 2, LEN = A + ARC + LF, N = 14, GAP = 7.2;
// a point on the chain's path: over the head, round the cylinder, down the front
function onPath(s) {
  if (s < A) return [X0 + s, ZC + CR, 0];
  if (s < A + ARC) { const t = (s - A) / CR; return [X1 + CR * Math.sin(t), ZC + CR * Math.cos(t), t]; }
  return [X1 + CR, ZC - (s - A - ARC), Math.PI / 2];
}
const card = (i) => (st) => {
  const [cx, cz, t] = onPath(clamp(3 + i * GAP + st.p, 0, LEN)), tx = Math.cos(t), tz = -Math.sin(t), nx = Math.sin(t), nz = Math.cos(t);
  return (u, v, w) => [cx + u * tx + w * nx, v, cz + u * tz + w * nz];
};
const post = (x, y) => ({ ring: box(-3, -3, 3, 3, 1.2, 0.7), z0: 0, z1: 94, xf: at(x, y, 0) });
const parts = [
  post(-24, -40),
  { ring: disc(5, 1.2, 20), z0: -38, z1: 38, xf: () => (u, v, w) => [-24 + u, w, 32 + v] },
  post(24, -40), post(-24, 40),
  { ring: box(-26, 0, 26, 1.2, 0.5, 0), z0: -36, z1: 36, xf: () => wheel(0, 0, 37, 15) },
  { ring: box(20, -41, 28, 41, 2, 0.8), z0: 40, z1: 47, xf: at(0, 0, 0) },
  post(24, 40),
  { ring: box(-27, -44, 27, 44, 3, 1.2), z0: 94, z1: 100, xf: at(0, 0, 0) },
  { ring: box(-16, -22, 14, 22, 3, 1.2), z0: 100, z1: 121, xf: at(0, 0, 0) },
];
const CARD0 = parts.length;
const BACK = 0;
for (let i = 0; i < N; i++) {
  if (i === BACK) parts.push({ ring: box(-6, -6, 6, 6, 1.6, 0.8), z0: -19, z1: 19, xf: (s) => wheel(X1, 0, ZC, -s.p * 5.7) });
  parts.push({ ring: box(-3.4, -16, 3.4, 16, 0.8, 0), z0: 0, z1: 1, xf: card(i) });
}
const idx = (i) => CARD0 + i + (i >= BACK ? 1 : 0);
const top = (p) => clamp(Math.round((A + ARC / 2 - 3 - p) / GAP), 0, N - 1);

hairline({
  name: "jacquardloom",
  means: "A Jacquard loom: the chain of punched cards over its head advances toward the pointer, and the card on top is bright.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.2],
  tour: [[182, 58], [229, 87], [234, 167], null],
  mount: figure({
    S: 1.6, c: [0, 0], hz: 100, reach: 130, rest: { p: 3 }, parts, hiRest: idx(top(3)),
    poses: [{ p: -24 }, { p: 24 }],
    aim: (k, w) => ({ p: clamp((w[0] - w[1]) / 50, -1, 1) * 22 * k }),
    hiOn: (t) => idx(top(t.p)),
    word: (t) => "card " + (40 + Math.round(t.p / 2.4)),
  }),
});
