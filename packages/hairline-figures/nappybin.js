/**
 * Nappy bin: a tall pedal bin, a liner ring at its mouth under a lid hinged
 * along the back. The pointer is a foot: the nearer it comes to the pedal,
 * the further the pedal sinks and the lid swings up on its hinge. At rest the
 * lid sits ajar, bright. The slider is how far the lid can open.
 *
 * The pattern: one continuous answer (a spring on the opening), hit from the
 * rest pose's box and the pedal's rest point, which never move.
 */
const {
  Cam, clamp, fit, hull, lerp, poly, proj, rad, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 56, REST = 10;
const area = (q) => q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
const rx = (p, o, a) => {
  const c = Math.cos(rad(a)), s = Math.sin(rad(a)), y = p[1] - o[1], z = p[2] - o[2];
  return [p[0], o[1] + y * c - z * s, o[2] + y * s + z * c];
};
const up = (u, v, w) => [u, v, w];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amt = value;
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[-1, -9, 0], [37, 39, 0], [37, -9, 0], [-1, 39, 0], [-1, -9, 92], [37, -9, 92], [37, 32, H + 4]], 200, 158);
  const P = proj(C), SG = Math.sign(area(rrect(0, 0, 9, 9, 2).map((q) => P(q.u, q.v, 0))));
  /** A rounded slab: ring and crease ring in (u, v), thickness w0..w1, placed in the world by f. */
  function slab(s, ring, inner, w0, w1, f) {
    const at = (r, w) => r.map((q) => P(...f(q.u, q.v, w))), B = at(ring, w1), top = area(B) * SG > 0;
    put(s, { sil: poly(hull(at(ring, w0).concat(B))), crease: inner ? poly(at(inner, top ? w1 : w0)) : "" });
  }
  const g = mk("g", {}, svg), bg = mk("g", {}, g), lg = mk("g", {}, g);
  slab(solid(bg), rrect(-1, -1, 37, 31, 9, 6), rrect(1, 1, 35, 29, 7, 6), 0, 3, up);
  slab(solid(bg), rrect(0, 0, 36, 30, 8, 6), rrect(1.6, 1.6, 34.4, 28.4, 6.4, 6), 3, H, up);
  slab(solid(bg), rrect(5, 5, 31, 25, 5, 6), rrect(7, 7, 29, 23, 3, 6), H - 1, H + 1.5, up);
  const ped = solid(bg), lid = solid(lg), tab = solid(lid.g);
  lid.sil.classList.add("hi");

  const sp = spring(0);
  let last = NaN, open = null;
  function draw(t) {
    const th = lerp(REST, amt, t);
    if (th === last) return;
    last = th;
    const L = (u, v, w) => rx([u, -1 + v, H + 1.5 + w], [0, -1, H + 1.5], th);
    slab(lid, rrect(-1, 0, 37, 32, 9, 6), rrect(1, 2, 35, 30, 7, 6), 0, 4, L);
    slab(tab, rrect(13, 29, 23, 33.5, 1.5), null, -3, 1.5, L);
    slab(ped, rrect(10, 0, 26, 9, 3), rrect(11.5, 1.5, 24.5, 7.5, 2), 1.5, 4.5, (u, v, w) => rx([u, 29 + v, w], [0, 29, 3], -16 * t));
    const o = th > 30;
    if (o !== open) { open = o; if (o) g.append(lg, bg); else g.append(bg, lg); }
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(clamp(sp.x, 0, 1)); return m; });
  bag.add(B.unregister);
  draw(0);

  const R = [[-1, -1, 0], [37, 31, 0], [37, -1, 0], [-1, 31, 0], [-1, -1, H + 6], [37, 31, H + 6], [18, 38, 0]].map((p) => P(...p));
  const xs = R.map((q) => q[0]), ys = R.map((q) => q[1]);
  const bx = [Math.min(...xs) - 10, Math.max(...xs) + 10], by = [Math.min(...ys) - 10, Math.max(...ys) + 10];
  const pd = P(18, 34, 3), D = by[1] - by[0];
  function move([sx, sy]) {
    const inside = sx > bx[0] && sx < bx[1] && sy > by[0] && sy < by[1];
    sp.t = inside ? clamp(1.2 - (1.2 * Math.hypot(sx - pd[0], sy - pd[1])) / D, 0.12, 1) : 0;
    read.textContent = inside ? Math.round(lerp(REST, amt, sp.t)) + "°" : "rest";
    B.wake();
  }
  read.textContent = "rest";
  bag.add(pointer(stage, { move, leave: () => { sp.t = 0; read.textContent = "rest"; B.wake(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amt = v; last = NaN; draw(clamp(sp.x, 0, 1)); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "nappybin",
  means: "A pedal nappy bin: the nearer the pointer comes to the pedal, the further it sinks and the lid swings up on its hinge.",
  rules: [1, 3, 5, 6, 8],
  range: [50, 75, 95],
  tour: [[161, 283], [215, 190], [232, 112], null],
  mount,
});
