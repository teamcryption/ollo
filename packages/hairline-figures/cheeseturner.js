/**
 * Cheese turner: a cellar shelf, one plank on two end boards, and a cheese
 * wheel held in a gripper, a yoke with an arm at each side of the wheel. The
 * pointer's place along the shelf is how far the gripper has turned the
 * wheel over, lifting it clear as it turns; the read-out is the angle. At
 * rest the wheel is held a little tipped, the gripper bright.
 *
 *
 * The pattern: a continuous gesture on one spring; the hit is the rest pose's
 * outline, which never moves, and the pointer's place across it sets the value.
 */
const { Cam, fit, proj, rrect, circ, hull, poly, seg, clamp, spring, stepS, disposer, mk, pointer, register } = HL;
const V = [0.61, 0.61, 0.5], R = Math.PI / 180;
const box = (u0, v0, u1, v1, r, b) => [rrect(u0, v0, u1, v1, r, 4), b ? rrect(u0 + b, v0 + b, u1 - b, v1 - b, Math.max(0.3, r - b), 4) : null];
const disc = (cu, cv, r, b, n = 28) => [circ(r, n), b ? circ(r - b, n) : null].map((q) => q && q.map((s) => ({ ...s, u: s.u + cu, v: s.v + cv })));
const ID = () => (u, v, w) => [u, v, w];

function figure(S) {
  return function mount({ stage, svg, read }, value) {
    const bag = disposer(), C = Cam(45, 0.5, S.S);
    const pts = (t) => S.parts.flatMap((p) => { const f = p.xf(t), k = p.k || 1; return p.ring[0].flatMap((q) => [f(q.u, q.v, p.z0), f(q.u * k, q.v * k, p.z1)]); });
    let ext = [];
    for (let i = 0; i <= 12; i++) ext = ext.concat(pts(i / 12));
    fit(C, ext, 200, 166);
    const P = proj(C), g = mk("g", {}, svg);
    const els = S.parts.map((p) => { const gg = mk("g", {}, g); return { p, sil: mk("path", { class: p.hi ? "sil hi" : "sil" }, gg), cr: mk("path", { class: "lo nf" }, gg) }; });
    const rope = S.lines ? mk("path", { class: "nf sil" }, g) : null;
    if (rope) els[S.lineAfter].sil.parentNode.after(rope);
    function draw(t) {
      for (const e of els) {
        const p = e.p, f = p.xf(t), k = p.k || 1, [ring, inner] = p.ring, Q = (z, s) => (q) => P(...f(q.u * s, q.v * s, z));
        if (p.vis && !p.vis(t)) { e.sil.setAttribute("d", ""); e.cr.setAttribute("d", ""); continue; }
        if (p.flat) { e.sil.setAttribute("d", poly(ring.map(Q(p.z1, 1)))); continue; }
        e.sil.setAttribute("d", poly(hull(ring.map(Q(p.z0, 1)).concat(ring.map(Q(p.z1, k))))));
        if (!inner) continue;
        const A = f(0, 0, p.z0), B = f(0, 0, p.z1), up = (B[0] - A[0]) * V[0] + (B[1] - A[1]) * V[1] + (B[2] - A[2]) * V[2] > 0;
        e.cr.setAttribute("d", poly(inner.map(up ? Q(p.z1, k) : Q(p.z0, 1))));
      }
      if (rope) rope.setAttribute("d", S.lines(t).map(([a, b]) => seg(P(...a), P(...b))).join(""));
    }
    // the hit is the rest pose's outline, grown a little: it never moves with the parts
    const H = hull(pts(S.rest).map((q) => P(...q))), cx = H.reduce((s, q) => s + q[0], 0) / H.length, cy = H.reduce((s, q) => s + q[1], 0) / H.length;
    const HG = H.map((q) => [cx + (q[0] - cx) * 1.1, cy + (q[1] - cy) * 1.1]), xs = H.map((q) => q[0]), X0 = Math.min(...xs), X1 = Math.max(...xs);
    const side = (p, sg) => HG.every((q, i) => { const r = HG[(i + 1) % HG.length]; return sg * ((r[0] - q[0]) * (p[1] - q[1]) - (r[1] - q[1]) * (p[0] - q[0])) >= 0; });
    const inside = (p) => side(p, 1) || side(p, -1);
    // the continuous clock: one spring on the gesture, the slider is its stiffness
    const sp = spring(S.rest, { k: 100 * value, c: 18 * Math.sqrt(value) });
    let drawn = S.rest;
    draw(S.rest);
    const B = register(stage, (dt) => {
      const m = stepS(sp, dt), t = clamp(sp.x, 0, 1);
      if (Math.abs(t - drawn) > 1e-4) { drawn = t; draw(t); }
      return m;
    });
    bag.add(B.unregister);
    const aim = (p) => {
      if (p && inside(p)) {
        const t = clamp(((p[0] - X0) / (X1 - X0)) * 1.3 - 0.15, 0, 1);
        sp.t = t;
        read.textContent = S.word(t);
      } else { sp.t = S.rest; read.textContent = "rest"; }
      B.wake();
    };
    bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
    bag.add(() => svg.replaceChildren());
    read.textContent = "rest";
    return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); B.wake(); }, destroy: bag.dispose };
  };
}

const LIFT = (t) => 17 * Math.sin(Math.PI * t);
const wheel = (t) => { const a = t * 180 * R, c = Math.cos(a), s = Math.sin(a), z = 30 + LIFT(t); return (u, v, w) => [u * c - w * s, v, z + u * s + w * c]; };
const up = (t) => (u, v, w) => [u, v, w + LIFT(t)];
const SPEC = { S: 2.3, rest: 0.08, word: (t) => Math.round(t * 180) + "°", parts: [
  { ring: box(-40, -22, -36, 22, 1.5, 0.6), z0: 0, z1: 22, xf: ID },
  { ring: box(36, -22, 40, 22, 1.5, 0.6), z0: 0, z1: 22, xf: ID },
  { ring: box(-44, -24, 44, 24, 3, 1.2), z0: 22, z1: 26, xf: ID },
  { ring: box(-2, -18.5, 2, -16, 1, 0), z0: 30, z1: 54, xf: up, hi: true },
  { ring: disc(0, 0, 15, 1.6, 40), z0: -4, z1: 4, xf: wheel },
  { ring: box(-2, 16, 2, 18.5, 1, 0), z0: 30, z1: 54, xf: up, hi: true },
  { ring: box(-2.5, -19, 2.5, 19, 1.5, 0.6), z0: 54, z1: 58, xf: up, hi: true },
  { ring: disc(0, 0, 2.4, 0, 16), z0: 58, z1: 70, xf: up, hi: true },
] };

hairline({
  name: "cheeseturner",
  means: "A cheese turner: the gripper lifts the wheel off the cellar shelf and turns it over as far as the pointer goes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[140, 170], [200, 150], [260, 180], null],
  mount: figure(SPEC),
});
