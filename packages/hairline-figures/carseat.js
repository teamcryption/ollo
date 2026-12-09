/**
 * Car seat: a baby carrier, a rocking tub with a raised headrest, a folding
 * canopy behind the head and a carry handle pivoting on hubs at its sides.
 * The nearer the pointer comes to the handle's grip, the further the handle
 * swings over to carry and the canopy opens over the seat with it. At rest
 * the handle lies back over the foot, bright. The slider is the handle's reach.
 *
 * The pattern: one continuous answer (a spring), hit from the rest pose's box
 * and the grip's rest point, which never move.
 */
const {
  Cam, circ, clamp, fit, hull, lerp, poly, proj, rad, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HY = 26, HZ = 15, CY = 20, CZ = 18, CR = 22, A0 = 12;
const area = (q) => q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
const rx = (p, o, a) => {
  const c = Math.cos(rad(a)), s = Math.sin(rad(a)), y = p[1] - o[1], z = p[2] - o[2];
  return [p[0], o[1] + y * c - z * s, o[2] + y * s + z * c];
};
const up = (u, v, w) => [u, v, w];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amt = value;
  const C = Cam(45, 0.5, 3.3);
  fit(C, [[-4, 0, 0], [34, 0, 0], [34, 62, 0], [-4, 62, 0], [34, 62, 24], [-4, 12, 50], [34, 12, 50], [15, -3, 30]], 200, 172);
  const P = proj(C), SG = Math.sign(area(rrect(0, 0, 9, 9, 2).map((q) => P(q.u, q.v, 0))));
  function slab(s, ring, inner, w0, w1, f) {
    const at = (r, w) => r.map((q) => P(...f(q.u, q.v, w))), B = at(ring, w1), top = area(B) * SG > 0;
    put(s, { sil: poly(hull(at(ring, w0).concat(B))), crease: inner ? poly(at(inner, top ? w1 : w0)) : "" });
  }
  const g = mk("g", {}, svg);
  const farArm = solid(g);
  slab(solid(g), rrect(5, 8, 25, 44, 6), null, 0, 4, up);
  slab(solid(g), rrect(0, 0, 30, 50, 10, 6), rrect(2.4, 2.4, 27.6, 47.6, 7.6, 6), 4, 18, up);
  slab(solid(g), rrect(3, 1, 27, 17, 7, 6), rrect(4.6, 2.6, 25.4, 15.4, 5.4, 6), 18, 29, up);
  const hood = solid(g), bar = solid(g), nearArm = solid(g), hub = solid(g);
  slab(hub, circ(3.4, 20), circ(2, 20), 34, 35.6, (u, v, w) => [w, HY + u, HZ + v]);
  for (const s of [farArm, bar, nearArm]) s.sil.classList.add("hi");

  const sp = spring(0);
  let last = NaN;
  function draw(t) {
    const al = lerp(A0, amt, t), ph = lerp(68, 125, t);
    if (al === last) return;
    last = al;
    const H = (u, v, w) => rx([u, HY + v, HZ + w], [0, HY, HZ], al);
    slab(farArm, rrect(-4, -3, -1, 34, 1.5), null, -1.4, 1.4, H);
    slab(nearArm, rrect(31, -3, 34, 34, 1.5), null, -1.4, 1.4, H);
    slab(bar, rrect(-4, 29, 34, 35, 2.5), null, -1.8, 1.8, H);
    const pts = [], at = (x, a, r) => P(x, CY + r * Math.cos(a), CZ + r * Math.sin(a));
    for (let i = 0; i <= 14; i++) { const a = rad(180 - (ph * i) / 14); pts.push(at(0.5, a, CR), at(29.5, a, CR)); }
    const lip = rad(180 - ph);
    put(hood, { sil: poly(hull(pts)), crease: seg(at(2, lip, CR - 1.6), at(28, lip, CR - 1.6)) });
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(clamp(sp.x, 0, 1)); return m; });
  bag.add(B.unregister);
  draw(0);

  const R = [[-4, 0, 0], [34, 50, 0], [34, 0, 0], [-4, 50, 0], [15, -2, 34], [34, 60, 24], [-4, 60, 24]].map((p) => P(...p));
  const xs = R.map((q) => q[0]), ys = R.map((q) => q[1]);
  const bx = [Math.min(...xs) - 10, Math.max(...xs) + 10], by = [Math.min(...ys) - 10, Math.max(...ys) + 10];
  const gp = P(15, HY + 32 * Math.cos(rad(A0)), HZ + 32 * Math.sin(rad(A0))), D = bx[1] - bx[0];
  function move([sx, sy]) {
    const inside = sx > bx[0] && sx < bx[1] && sy > by[0] && sy < by[1];
    sp.t = inside ? clamp(1.25 - (1.4 * Math.hypot(sx - gp[0], sy - gp[1])) / D, 0.1, 1) : 0;
    read.textContent = inside ? Math.round(lerp(A0, amt, sp.t)) + "°" : "rest";
    B.wake();
  }
  read.textContent = "rest";
  bag.add(pointer(stage, { move, leave: () => { sp.t = 0; read.textContent = "rest"; B.wake(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amt = v; last = NaN; draw(clamp(sp.x, 0, 1)); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "carseat",
  means: "A baby car seat carrier: near the grip, the carry handle swings over the seat and the canopy opens with it.",
  rules: [1, 3, 5, 6, 8],
  range: [60, 90, 110],
  tour: [[135, 206], [215, 215], [255, 150], null],
  mount,
});
