/**
 * Bean slicer: a table bean slicer, a big blade wheel on a pillar over a base,
 * a feed chute running into its middle, three blades across the wheel's face
 * and a crank on its hub. Near the pointer the crank turns the wheel, blades
 * and all. At rest the crank leans up, bright.
 *
 * The pattern: one discrete choice (a 700ms tween) moving a turning part; the
 * hit is the rest pose's outline, which never moves.
 */
const { Cam, fit, proj, rrect, circ, hull, poly, tween, tset, tval, tdone, disposer, mk, pointer, register } = HL;
const V = [0.61, 0.61, 0.5], R = Math.PI / 180;
const box = (u0, v0, u1, v1, r, b) => [rrect(u0, v0, u1, v1, r, 4), b ? rrect(u0 + b, v0 + b, u1 - b, v1 - b, Math.max(0.3, r - b), 4) : null];
const disc = (cu, cv, r, b) => [r, r - b].map((q, i) => (i && !b ? null : circ(q, 24).map((s) => ({ ...s, u: s.u + cu, v: s.v + cv }))));
const ID = () => (u, v, w) => [u, v, w];
const rotZ = (a, cx = 0, cy = 0) => (u, v, w) => [cx + u * Math.cos(a * R) - v * Math.sin(a * R), cy + u * Math.sin(a * R) + v * Math.cos(a * R), w];

function figure(S) {
  return function mount({ stage, svg, read }, value) {
    const bag = disposer(), C = Cam(45, 0.5, S.S);
    let amp = value;
    const pts = (a) => S.parts.flatMap((p) => { const f = p.xf(a); return [p.z0, p.z1].flatMap((z) => p.ring[0].map((q) => f(q.u, q.v, z))); });
    let ext = [];
    for (let i = 0; i <= 6; i++) ext = ext.concat(pts(S.a0 + ((S.a1 - S.a0) * 1.2 * i) / 6));
    fit(C, ext, 200, 166);
    const P = proj(C), g = mk("g", {}, svg);
    const els = S.parts.map((p) => { const gg = mk("g", {}, g); return { p, sil: mk("path", { class: "sil" }, gg), cr: mk("path", { class: "lo nf" }, gg) }; });
    function draw(a) {
      for (const e of els) {
        const p = e.p, f = p.xf(a), [ring, inner] = p.ring, Q = (z) => (q) => P(...f(q.u, q.v, z));
        if (p.vis && !p.vis(a)) { e.sil.setAttribute("d", ""); e.cr.setAttribute("d", ""); continue; }
        e.sil.setAttribute("d", poly(hull(ring.map(Q(p.z0)).concat(ring.map(Q(p.z1))))));
        if (!inner) continue;
        const A = f(0, 0, p.z0), B = f(0, 0, p.z1), up = (B[0] - A[0]) * V[0] + (B[1] - A[1]) * V[1] + (B[2] - A[2]) * V[2] > 0;
        e.cr.setAttribute("d", poly(inner.map(Q(up ? p.z1 : p.z0))));
      }
    }
    // the hit is the rest pose's outline, grown a little: it never moves with the part
    const H = hull(pts(S.a0).map((q) => P(...q))), cx = H.reduce((s, q) => s + q[0], 0) / H.length, cy = H.reduce((s, q) => s + q[1], 0) / H.length;
    const HG = H.map((q) => [cx + (q[0] - cx) * 1.12, cy + (q[1] - cy) * 1.12]);
    const side = (p, sg) => HG.every((q, i) => { const r = HG[(i + 1) % HG.length]; return sg * ((r[0] - q[0]) * (p[1] - q[1]) - (r[1] - q[1]) * (p[0] - q[0])) >= 0; });
    const inside = (p) => side(p, 1) || side(p, -1);
    for (const e of els) if (e.p.hi) e.sil.classList.add("hi");
    const tw = tween(0);
    let drawn = NaN, on = false;
    const B = register(stage, (_dt, now) => {
      const a = S.a0 + (S.a1 - S.a0) * tval(tw, now) * amp;
      if (a !== drawn) { drawn = a; draw(a); }
      return !tdone(tw, now);
    });
    bag.add(B.unregister);
    const set = (v) => {
      if (v === on) return;
      on = v;
      tset(tw, v ? 1 : 0, performance.now(), 0);
      read.textContent = v ? S.word : "rest";
      B.wake();
    };
    bag.add(pointer(stage, {
      move: (p) => set(inside(p)),
      leave: () => set(false),
    }));
    bag.add(() => svg.replaceChildren());
    read.textContent = "rest";
    return { set: (v) => { amp = v; drawn = NaN; B.wake(); }, destroy: bag.dispose };
  };
}

const H = 34;
const face = () => (u, v, w) => [w, u, H + v];
const spin = (k) => (a) => { const t = (a + k * 120) * R; return (u, v, w) => [w, u * Math.cos(t) - v * Math.sin(t), H + u * Math.sin(t) + v * Math.cos(t)]; };
const grip = (a) => (u, v, w) => [w, 23 * Math.cos(a * R) + u, H + 23 * Math.sin(a * R) + v];
const SPEC = { S: 3.1, a0: 60, a1: 240, word: "45 rpm", parts: [
  { ring: box(-30, -24, 14, 24, 5, 1.5), z0: 0, z1: 5, xf: ID },
  { ring: box(-16, -5, -7, 5, 2, 0.8), z0: 5, z1: 27, xf: ID },
  { ring: box(-42, -6, -3, 6, 2.5, 1), z0: 27, z1: 33, xf: ID },
  { ring: disc(0, 0, 25, 1.6), z0: -2, z1: 2, xf: face },
  ...[0, 1, 2].map((k) => ({ ring: box(6, -1.2, 22, 1.2, 1.1, 0), z0: 2, z1: 3.4, xf: spin(k + 0.5) })),
  { ring: disc(0, 0, 4.5, 1), z0: 2, z1: 5, xf: face },
  { ring: box(-3, -3, 25, 3, 3, 1), z0: 5, z1: 8, xf: spin(0), hi: true },
  { ring: disc(0, 0, 3.2, 1), z0: 8, z1: 19, xf: grip, hi: true },
] };

hairline({
  name: "beanslicer",
  means: "A bean slicer: the crank turns the blade wheel on its pillar, the blades sweeping round its face, when the pointer comes near.",
  rules: [1, 3, 4, 5, 8],
  range: [0.5, 1, 1.2],
  tour: [[229, 93], [190, 150], [150, 110], null],
  mount: figure(SPEC),
});
