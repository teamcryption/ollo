/**
 * Raisin seeder: a clamp-on seeder, two wire-wound rollers side by side
 * between two cheeks on a base, a crank on the near roller. Near the pointer
 * the crank turns and the rollers counter-rotate, their wires running round.
 * At rest the crank stands up, bright.
 *
 * The pattern: one discrete choice (a 700ms tween) moving turning parts; the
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

const H = 26, RR = 7;
const roll = (yc) => () => (u, v, w) => [w, yc + u, H + v];
const wire = (yc, sg, k) => (a) => { const t = (sg * a + k * 45) * R; return (u, v, w) => [w, yc + (RR + v) * Math.cos(t) - u * Math.sin(t), H + (RR + v) * Math.sin(t) + u * Math.cos(t)]; };
const wireVis = (sg, k) => (a) => { const t = (sg * a + k * 45) * R; return 0.61 * Math.cos(t) + 0.5 * Math.sin(t) > 0.15; };
const wires = (yc, sg) => [0, 1, 2, 3, 4, 5, 6, 7].map((k) => ({ ring: box(-0.7, 0, 0.7, 1.2, 0.5, 0), z0: -19, z1: 19, xf: wire(yc, sg, k), vis: wireVis(sg, k) }));
const arm = (a) => (u, v, w) => [w, 8.5 + u * Math.cos(a * R) - v * Math.sin(a * R), H + u * Math.sin(a * R) + v * Math.cos(a * R)];
const grip = (a) => (u, v, w) => [w, 8.5 + 30 * Math.cos(a * R) + u, H + 30 * Math.sin(a * R) + v];
const SPEC = { S: 2.6, a0: 70, a1: 250, word: "60 rpm", parts: [
  { ring: box(-32, -26, 32, 26, 5, 1.5), z0: 0, z1: 6, xf: ID },
  { ring: box(-27, -20, -23, 20, 2, 0.8), z0: 6, z1: 40, xf: ID },
  { ring: disc(0, 0, RR, 1.2), z0: -21, z1: 21, xf: roll(-8.5) },
  ...wires(-8.5, -1),
  { ring: disc(0, 0, RR, 1.2), z0: -21, z1: 21, xf: roll(8.5) },
  ...wires(8.5, 1),
  { ring: box(23, -20, 27, 20, 2, 0.8), z0: 6, z1: 40, xf: ID },
  { ring: box(-4, -3.5, 33, 3.5, 3.5, 1.2), z0: 27, z1: 30, xf: arm, hi: true },
  { ring: disc(0, 0, 3.6, 1), z0: 30, z1: 42, xf: grip, hi: true },
] };

hairline({
  name: "raisinseeder",
  means: "A raisin seeder: the crank turns and the two wire rollers counter-rotate between their cheeks when the pointer comes near.",
  rules: [1, 3, 4, 5, 8],
  range: [0.5, 1, 1.2],
  tour: [[189, 127], [170, 170], [220, 190], null],
  mount: figure(SPEC),
});
