/**
 * Butter worker: a sloped wooden tray on four legs, a rail down each side, a
 * spout at its low end, and a fluted roller lying across it. The pointer's
 * place along the tray is where the roller rolls to, its flutes turning as
 * it goes; the read-out is the roller's travel. At rest the roller waits a
 * third of the way down, bright.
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

const ZT = (x) => 34 - 0.15 * x;
const tilt = () => (u, v, w) => [u, v, ZT(u) + w];
const XC = (t) => -28 + 56 * t;
const roll = (t) => (u, v, w) => [XC(t) + u, w, ZT(XC(t)) + 6 + v];
const flute = (k) => (t) => { const a = -XC(t) / 6 + k * 45 * R, c = Math.cos(a), s = Math.sin(a), x = XC(t), z = ZT(x) + 6; return (u, v, w) => [x + (6 + v) * c - u * s, w, z + (6 + v) * s + u * c]; };
const fluteVis = (k) => (t) => { const a = -XC(t) / 6 + k * 45 * R; return 0.61 * Math.cos(a) + 0.5 * Math.sin(a) > 0.12; };
const leg = (x, y) => ({ ring: box(x - 1.6, y - 1.6, x + 1.6, y + 1.6, 0.8, 0), z0: 0, z1: ZT(x) - 4, xf: ID });
const SPEC = { S: 2.2, rest: 0.3, word: (t) => Math.round(t * 56) + " cm", parts: [
  leg(-36, -20), leg(-36, 20), leg(36, -20), leg(36, 20),
  { ring: box(-40, -24, 40, 24, 4, 1.5), z0: -4, z1: 0, xf: tilt },
  { ring: box(40, -4, 46, 4, 1.5, 0.6), z0: -3, z1: 0, xf: tilt },
  { ring: box(-40, -24, 40, -21, 1.2, 0), z0: 0, z1: 3, xf: tilt },
  { ring: disc(0, 0, 6, 1, 32), z0: -19, z1: 19, xf: roll, hi: true },
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => ({ ring: box(-0.9, 0, 0.9, 1.4, 0.5, 0), z0: -19, z1: 19, xf: flute(k), vis: fluteVis(k) })),
  { ring: box(-40, 21, 40, 24, 1.2, 0), z0: 0, z1: 3, xf: tilt },
  { ring: disc(0, 0, 1.5, 0, 16), z0: 19, z1: 28, xf: roll },
  { ring: disc(0, 0, 2.6, 0.8, 20), z0: 28, z1: 36, xf: roll },
] };

hairline({
  name: "butterworker",
  means: "A butter worker: the fluted roller rolls down the sloped tray to where the pointer is, pressing the butter as it goes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[159, 101], [185, 113], [246, 156], null],
  mount: figure(SPEC),
});
