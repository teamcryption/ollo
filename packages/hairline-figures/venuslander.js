/**
 * Venus lander: a round pressure sphere sitting in a crushable landing ring
 * on struts, a wide drag disc round its shoulders and a cone antenna on top.
 * On its flank, a camera port with a hinged cover. The pointer is the call to
 * look: the cover flips open on its top hinge, wider the nearer the pointer.
 * At rest the cover is just ajar, and bright.
 * The slider is how quickly the cover follows (a stiffer or softer spring).
 *
 * The pattern: a continuous opening (a spring on one angle); the hit is on the
 * ground plane, which never moves; the body is painted bottom to top.
 */
const { Cam, circ, clamp, fit, facing, hull, poly, prism, proj, ringAt, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1)), dep = (p) => p[0] + p[1] + 0.816 * p[2];
const rot = (p, o, k, a) => { const v = sub(p, o), c = Math.cos(a), s = Math.sin(a), d = k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
  return add(o, add(add(mul(v, c), mul(cross(k, v), s)), mul(k, d * (1 - c)))); };
const ring3 = (c, d, r, n = 20) => { d = unit(d); const u = unit(Math.abs(d[2]) < 0.9 ? cross(d, [0, 0, 1]) : cross(d, [1, 0, 0])), v = cross(d, u);
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI; return add(c, add(mul(u, r * Math.cos(t)), mul(v, r * Math.sin(t)))); }); };
const tube = (a, b, r) => ring3(a, sub(b, a), r, 10).concat(ring3(b, sub(b, a), r, 10));

const SC = [0, 0, 30], SR = 20, DZ = 39, DR = 30, REST = 18, AMAX = 115;
const N = unit([0.66, 0.66, -0.3]), PC = add(SC, mul(N, SR - 1)), PE = add(SC, mul(N, SR + 6));
const HU = unit(cross(N, [0, 0, 1])), UP = cross(HU, N), HINGE = add(PE, mul(HU, 7.2));
const sphere = (keep) => {
  const out = [];
  for (let la = -90; la <= 90; la += 10) for (let lo = 0; lo < 360; lo += 12) {
    const a = la * Math.PI / 180, b = lo * Math.PI / 180, p = add(SC, [SR * Math.cos(a) * Math.cos(b), SR * Math.cos(a) * Math.sin(b), SR * Math.sin(a)]);
    if (keep(p[2])) out.push(p);
  }
  const r = Math.sqrt(SR * SR - (DZ - SC[2]) ** 2);
  return out.concat(ring3([0, 0, DZ], [0, 0, 1], r, 36));
};
/** The cover, a thin disc on the port's mouth, turned up about its top hinge. */
const cover = (deg) => {
  const a = -deg * Math.PI / 180, c = add(PE, mul(N, 0.6)), r = (p) => rot(p, HINGE, UP, a);
  return ring3(c, N, 7.2, 24).map(r).concat(ring3(add(c, mul(N, 1.4)), N, 7.2, 24).map(r));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.15);
  const ext = [[0, 0, 70], [DR, DR, 0].map((v) => v * 0.71)];
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; ext.push([DR * Math.cos(a), DR * Math.sin(a), DZ], [27 * Math.cos(a), 27 * Math.sin(a), 0]); }
  fit(C, ext.concat(cover(AMAX), cover(0)), 200, 168);
  const P = proj(C), S = (q) => P(q[0], q[1], q[2]), front = facing(C);
  const g = mk("g", {}, svg);
  const shape = (pts) => { const s = solid(g); s.sil.setAttribute("d", poly(hull(pts.map(S)))); return s; };
  put(solid(g), prism(P, front, circ(27, 64), circ(23.5, 64), 0, 5));
  const struts = [0, 1, 2, 3, 4, 5].map((k) => {
    const a = (k / 6) * Math.PI * 2 + 0.3, c = Math.cos(a), s = Math.sin(a);
    return tube([24 * c, 24 * s, 5], [12 * c, 12 * s, 17], 1.1);
  }).sort((p, q) => dep(p[0]) - dep(q[0]));
  struts.filter((t) => dep(t[0]) < 0).forEach(shape);
  shape(sphere((z) => z <= DZ));
  struts.filter((t) => dep(t[0]) >= 0).forEach(shape);
  shape(tube(PC, PE, 6.2)).cr.setAttribute("d", poly(ring3(PE, N, 4.6, 24).map(S)));
  const lid = solid(g);
  put(solid(g), prism(P, front, circ(DR, 72), circ(DR - 2, 72), DZ, DZ + 2.2));
  shape(sphere((z) => z >= DZ + 2).map((p) => (p[2] < DZ + 2.2 ? [p[0], p[1], DZ + 2.2] : p)));
  put(solid(g), prism(P, front, circ(2.4, 20), null, SC[2] + SR - 1, 53));
  const cone = solid(g);
  cone.sil.setAttribute("d", poly(hull(ringAt(P, circ(2.6, 24), 52).concat(ringAt(P, circ(8, 32), 60)))));
  cone.cr.setAttribute("d", poly(ringAt(P, circ(6.8, 32), 60)));
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;
  lid.sil.classList.add("hi");

  function draw() {
    if (Math.abs(sp.x - drawn) < 0.01) return;
    drawn = sp.x;
    const pts = cover(sp.x);
    lid.sil.setAttribute("d", poly(hull(pts.map(S))));
    lid.cr.setAttribute("d", sp.x > 95 ? "" : poly(pts.slice(24).map(S)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over == null ? REST : over;
    read.textContent = over == null ? "rest" : Math.round(over) + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (q) => {
      const [x, y] = unproj(C, q[0], q[1], 0), d = Math.hypot(x - PE[0], y - PE[1]);
      over = Math.hypot(x, y) > 85 ? null : clamp(1.15 - d / 60, 0, 1) * AMAX;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "venuslander",
  means: "A Venus lander: the hinged cover on its camera port flips open, wider the nearer the pointer comes to it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 250], [215, 285], [260, 230], null],
  mount,
});
