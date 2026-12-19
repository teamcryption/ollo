/**
 * Cakewalk: the fairground walkway ride, two long walkway platforms side by
 * side on a plinth, a handrail on two posts between them. Near the pointer the
 * walkways rock on their pivots, one end up and the other down, in opposite
 * senses. At rest they lean a little apart, the near walkway bright.
 *
 * The pattern: one discrete choice (a 700ms tween) moving hinged parts; the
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

const pitch = (sg, zc) => (a) => (u, v, w) => { const t = sg * a * R, d = w - zc; return [u * Math.cos(t) - d * Math.sin(t), v, zc + u * Math.sin(t) + d * Math.cos(t)]; };
const SPEC = { S: 2.0, a0: 5, a1: -14, word: "14 cm", parts: [
  { ring: box(-58, -32, 58, 32, 6, 1.5), z0: 0, z1: 6, xf: ID },
  { ring: box(-4, -20, 4, -8, 1.5, 0.6), z0: 6, z1: 12, xf: ID },
  { ring: box(-50, -25, 50, -5, 3, 1.2), z0: 12, z1: 15, xf: pitch(1, 13.5) },
  { ring: box(-47, -1.6, -43, 1.6, 1.2, 0), z0: 6, z1: 38, xf: ID },
  { ring: box(43, -1.6, 47, 1.6, 1.2, 0), z0: 6, z1: 38, xf: ID },
  { ring: box(-48, -2, 48, 2, 1.8, 0.7), z0: 38, z1: 41, xf: ID },
  { ring: box(-4, 8, 4, 20, 1.5, 0.6), z0: 6, z1: 12, xf: ID },
  { ring: box(-50, 5, 50, 25, 3, 1.2), z0: 12, z1: 15, xf: pitch(-1, 13.5), hi: true },
] };

hairline({
  name: "cakewalk",
  means: "A cakewalk ride: the two walkway platforms rock on their pivots, ends up and down in turn, when the pointer comes near.",
  rules: [1, 3, 4, 5, 8],
  range: [0.5, 1, 1.2],
  tour: [[179, 173], [235, 190], [163, 140], null],
  mount: figure(SPEC),
});
