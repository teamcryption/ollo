/**
 * Water frame: a spinning frame on a cabinet, three drafting rollers along
 * its top, a row of spindles under them and a spoked drive wheel at the end.
 * Near the pointer the drive wheel turns and the bobbins fill, the spindle
 * nearest the pointer most. At rest the bobbins stand unevenly filled.
 *
 * The pattern: continuous springs (a wheel angle and a fill per spindle); the
 * hit is on the cabinet's top plane, which never moves.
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
const YS = [-30, -10, 10, 30], FR = [0.5, 0.2, 0.75, 0.35];
const roller = (x, z) => () => (u, v, w) => [x + u, w, z + v];
const bob = (y, i) => (s) => { const r = 2.4 + 3.6 * s["f" + i]; return (u, v, w) => [7 + u * r, y + v * r, w]; };
const drive = (s, o = 0) => wheel(-2, 48, 58, s.a + o);
const parts = [
  { ring: box(-14, -42, 14, 42, 4, 1.5), z0: 0, z1: 30, xf: at(0, 0, 0) },
  { ring: box(-10, -44, -4, -38, 1.5, 0.6), z0: 30, z1: 64, xf: at(0, 0, 0) },
  ...[-9, -2, 5].map((x) => ({ ring: disc(3.2, 1, 20), z0: -38, z1: 38, xf: roller(x, 61) })),
];
const BOB = [];
YS.forEach((y, i) => {
  parts.push({ ring: disc(2.6, 0.7, 16), z0: 30, z1: 33, xf: at(7, y, 0) }, { ring: disc(0.9, 0, 10), z0: 33, z1: 55, xf: at(7, y, 0) });
  BOB.push(parts.length);
  parts.push({ ring: disc(1, 0.22, 20), z0: 37, z1: 49, xf: bob(y, i) });
});
parts.push({ ring: box(-10, 38, -4, 44, 1.5, 0.6), z0: 30, z1: 64, xf: at(0, 0, 0) });
const RIM = parts.length;
parts.push({ ring: disc(14, 1.8, 40), z0: -1.5, z1: 1.5, xf: (s) => drive(s) }, ...spokes(6, 12.5, 1.5, 2.2, drive), { ring: disc(2.6, 0.7, 16), z0: 1.5, z1: 3.4, xf: (s) => drive(s) });
const rest = { a: 20 };
FR.forEach((f, i) => (rest["f" + i] = f));
const near = (w) => YS.reduce((b, y, i) => (Math.abs(y - w[1]) < Math.abs(YS[b] - w[1]) ? i : b), 0);

hairline({
  name: "waterframe",
  means: "A water frame: near the pointer the drive wheel turns the drafting rollers and the bobbins fill, the nearest spindle most.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.2],
  tour: [[112, 163], [174, 163], [250, 120], null],
  mount: figure({
    S: 2.15, c: [0, 0], hz: 30, reach: 95, rest, parts, hiRest: RIM,
    poses: [{}, { f0: 1, f1: 1, f2: 1, f3: 1 }],
    aim: (k, w) => {
      const t = { a: 20 + 320 * k };
      FR.forEach((f, i) => (t["f" + i] = f + (1 - f) * k * clamp(1 - Math.abs(YS[i] - w[1]) / 50, 0.15, 1)));
      return t;
    },
    hiOn: (t, w) => BOB[near(w)],
    word: (t, k) => Math.round(k * 900) + " rpm",
  }),
});
