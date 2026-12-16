/**
 * Curd mill: a toothed drum between two cheeks on a base, a flared hopper of
 * curd standing over it, and a crank on the drum's axle. The pointer's place
 * along the mill is how far the crank has been wound, the drum's teeth
 * turning with it; the read-out is the speed that winding stands for. At
 * rest the crank stands a little past upright, bright.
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

const H = 24, TH = (t) => (30 + t * 400) * R;
const drum = () => (u, v, w) => [u, w, H + v];
const tooth = (k) => (t) => { const a = TH(t) + k * 36 * R, c = Math.cos(a), s = Math.sin(a); return (u, v, w) => [(10 + v) * c - u * s, w, H + (10 + v) * s + u * c]; };
const toothVis = (k) => (t) => { const a = TH(t) + k * 36 * R; return 0.61 * Math.cos(a) + 0.5 * Math.sin(a) > 0.12; };
const arm = (t) => { const c = Math.cos(TH(t)), s = Math.sin(TH(t)); return (u, v, w) => [u * c - v * s, w, H + u * s + v * c]; };
const grip = (t) => { const c = Math.cos(TH(t)), s = Math.sin(TH(t)); return (u, v, w) => [13 * c + u, w, H + 13 * s + v]; };
const SPEC = { S: 2.6, rest: 0.15, word: (t) => Math.round(t * 120) + " rpm", parts: [
  { ring: box(-24, -26, 24, 26, 4, 1.5), z0: 0, z1: 6, xf: ID },
  { ring: box(-14, -22, 14, -18, 2, 0.8), z0: 6, z1: 36, xf: ID },
  { ring: disc(0, 0, 10, 1.2, 32), z0: -18, z1: 18, xf: drum },
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => ({ ring: box(-1, 0, 1, 1.8, 0.5, 0), z0: -17, z1: 17, xf: tooth(k), vis: toothVis(k) })),
  { ring: box(-14, 18, 14, 22, 2, 0.8), z0: 6, z1: 36, xf: ID },
  { ring: box(-10, -22, 10, 22, 3, 1.4), z0: 36, z1: 56, k: 1.45, xf: ID },
  { ring: disc(0, 0, 2, 0, 16), z0: 22, z1: 27, xf: drum },
  { ring: box(-3, -3, 13, 3, 3, 1), z0: 27, z1: 30, xf: arm, hi: true },
  { ring: disc(0, 0, 2.2, 0, 16), z0: 30, z1: 39, xf: grip, hi: true },
] };

hairline({
  name: "curdmill",
  means: "A curd mill: the crank winds round with the pointer and the toothed drum under the hopper of curd turns with it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[145, 185], [187, 146], [245, 205], null],
  mount: figure(SPEC),
});
