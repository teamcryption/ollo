/**
 * Eye test room: the blind is down, the exam chair faces a lit panel of rings,
 * and the lens head hangs from the arm of its stand. The pointer takes the
 * head round the stand: out toward the wall, or in before the eyes of whoever
 * sits. Its line of sight goes with it, and the chair lifts to meet it. At rest the head waits half way out.
 *
 * The pattern: a continuous aim, one spring on the arm's angle; the hit is on
 * the lens head's own fixed plane. The slider is how quickly it follows.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

/** The camera and the builders: boxes, drums, extruded profiles, panels and lines, all rounded, all opaque. */
function kit(svg, S, W, D, H) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-4, D, -4], [W, -4, -4], [W, D, -4], [-4, -4, H], [-4, D, H], [W, -4, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (to, d, cls = "nf lo") => mk("path", { class: cls, d }, to);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.5) => {
    const s = solid(to), [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, Math.min(x1 - x0, y1 - y0) * 0.3));
    put(s, prism(P, front, a, b, z0, z1));
    return s;
  };
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const drum = (to, x, y, R, z0, z1) => {
    const s = solid(to);
    put(s, prism(P, front, at(circ(R, 40), x, y), R > 3 ? at(circ(R - 1, 40), x, y) : null, z0, z1));
    return s;
  };
  const onX = (to, x, y0, z0, y1, z1, r = 1, cls = "") => path(to, poly(rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v))), cls);
  const onY = (to, y, x0, z0, x1, z1, r = 1, cls = "") => path(to, poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))), cls);
  const line = (to, pts, cls) => path(to, open(pts.map((q) => P(...q))), cls);
  // a round ended profile between two points of a vertical plane, and its extrusion from a to b along the other axis
  const cap = (p, q, r) => hull([p, q].flatMap(([u, z]) => circ(r, 20).map((c) => [u + c.u, z + c.v])));
  const onto = (axis, a, pts) => pts.map(([u, z]) => (axis === "x" ? P(a, u, z) : P(u, a, z)));
  const slab = (s, axis, p, q, r, a, b) => put(s, {
    sil: poly(hull(onto(axis, a, cap(p, q, r)).concat(onto(axis, b, cap(p, q, r))))),
    crease: poly(onto(axis, b, cap(p, q, r - 0.8))),
  });
  const ball = (p, r) => { const [a, b] = P(...p); return circ(r * S, 24).map((q) => [a + q.u, b + q.v]); };
  const rod = (to, pts, r, cls = "sil") => path(to, poly(hull(pts.flatMap((p) => ball(p, r)))), cls);
  const shell = () => {
    box(g, -4, -4, W, D, -4, 0, 2);
    box(g, -4, -4, 0, D, 0, H, 0.8);
    box(g, 0, -4, W, 0, 0, H, 0.8);
  };
  return { C, P, front, g, path, box, drum, onX, onY, line, cap, onto, slab, ball, rod, shell, at };
}
const S = 1.98, SX = 64, SY = 18, ARM = 36, AZ = 66, LZ = 52, REST = 2.9, IN = Math.PI / 2, OUT = 3.2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, g, path, box, drum, onX, onY, line, slab, ball, rod, shell } = kit(svg, S, 114, 104, 78);
  shell();
  // the panel of rings, large to small
  box(g, 0, 34, 3, 78, 26, 70, 2);
  onX(g, 3, 37, 29, 75, 67, 1.5, "nf lo");
  for (const [z, r, n, w] of [[58.5, 5.5, 2, 18], [45.5, 3.6, 3, 11.5], [35, 2.2, 4, 8.4]]) {
    for (let i = 0; i < n; i++) path(g, poly(circ(r, 28).map((q) => P(3, 56 + (i - (n - 1) / 2) * w + q.u, z + q.v))), "nf sil");
  }
  // the blind, drawn down
  box(g, 14, 0, 46, 3.4, 66, 70, 1);
  onY(g, 1.5, 16, 24, 44, 66, 0.8);
  for (let z = 30; z < 66; z += 6) line(g, [[16.6, 1.5, z], [43.4, 1.5, z]]);
  // the desk with its lamp
  box(g, 82, 3, 111, 22, 0, 23, 2);
  for (const z of [3, 12.5]) { onY(g, 22, 84.5, z, 108.5, z + 8, 1); line(g, [[93, 22, z + 5.4], [100, 22, z + 5.4]], "nf sil"); }
  drum(g, 102, 12, 4, 23, 24.5);
  rod(g, [[102, 12, 25], [102, 12, 38]], 0.8);
  path(g, poly(hull(circ(7, 32).map((q) => P(102 + q.u, 12 + q.v, 36)).concat(circ(3, 32).map((q) => P(102 + q.u, 12 + q.v, 44))))), "sil");
  // the stand
  box(g, SX - 9, SY - 9, SX + 9, SY + 9, 0, 4, 4);
  drum(g, SX, SY, 3.2, 4, AZ + 4);
  // the stool, the chair's foot, foot rest, seat and far arm
  drum(g, 30, 84, 8, 0, 2); drum(g, 30, 84, 1.6, 2, 17); drum(g, 30, 84, 9, 17, 21);
  drum(g, 78, 56, 13, 0, 3); drum(g, 78, 56, 4, 3, 23);
  const low = mk("g", {}, g);
  slab(solid(low), "y", [57, 20], [48, 6], 1.8, 47, 65);
  slab(solid(low), "y", [40, 5], [48, 5], 1.6, 45, 67);
  slab(solid(low), "y", [72, 33], [88, 33], 1.8, 39, 43);
  slab(solid(low), "y", [60, 21], [86, 21], 3.6, 43, 69);
  // the head on its arm, and where it looks
  const sight = path(g, "", "nf dash"), arm = path(g, "", "sil"), stem = path(g, "", "sil");
  const eyes = [0, 1].map(() => { const e = mk("g", {}, g); return { g: e, s: path(e, "", "sil hi"), c: path(e, ""), l: path(e, "", "nf sil") }; });
  const high = mk("g", {}, g);
  // the chair's back, head rest and near arm, nearer than the head
  slab(solid(high), "y", [90, 25], [97, 55], 3.6, 43, 69);
  slab(solid(high), "y", [98, 63], [99, 67], 3, 49, 63);
  rod(high, [[82, 71, 20], [82, 71, 32]], 1.2);
  slab(solid(high), "y", [70, 33], [90, 33], 1.8, 69, 73);

  const a = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    if (a.x === last) return;
    last = a.x;
    const c = Math.cos(last), s = Math.sin(last), at = (d, n, z) => P(SX + d * c - n * s, SY + d * s + n * c, z);
    const w = (d, n, z) => [SX + d * c - n * s, SY + d * s + n * c, z];
    arm.setAttribute("d", poly(hull([w(0, 0, AZ + 5), w(ARM, 0, AZ + 5)].flatMap((p) => ball(p, 2.2)))));
    stem.setAttribute("d", poly(hull([w(ARM, 0, AZ + 5), w(ARM, 0, LZ)].flatMap((p) => ball(p, 1.6)))));
    const up = `translate(0 ${(-7.5 * S * 0.866 * clamp((OUT - last) / (OUT - IN), 0, 1)).toFixed(2)})`;
    low.setAttribute("transform", up); high.setAttribute("transform", up);
    const near = c - s > 0 ? 3 : -3, order = c + s > 0 ? [0, 1] : [1, 0];
    eyes.forEach((e, i) => {
      const d = ARM + (order[i] ? 11.6 : -11.6), disc = (r, n) => circ(r, 44).map((q) => at(d + q.u, n, LZ + q.v));
      e.s.setAttribute("d", poly(hull(disc(12, -3).concat(disc(12, 3)))));
      e.c.setAttribute("d", poly(disc(10.4, near)));
      e.l.setAttribute("d", poly(disc(4.4, near)));
    });
    sight.setAttribute("d", [-11.6, 11.6].map((d, i) => seg(at(ARM + d, 0, LZ), P(3, 47 + i * 18, 58.5))).join(""));
  }
  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);
  function aim(p) {
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], LZ);
      let t = Math.atan2(y - SY, x - SX);
      if (t < -IN) t += Math.PI * 2;
      a.t = clamp(t, IN, OUT);
    } else a.t = REST;
    read.textContent = p ? Math.round((OUT - a.t) * 180 / Math.PI) + "°" : "rest";
    B.wake();
  }
  aim(null);
  draw();
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { a.k = 100 * v; a.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "eyetestroom",
  means: "An eye test room: the lens head swings round its stand with the pointer, out to the wall or in to the exam chair, which rises.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[210, 150], [120, 120], [170, 150], null],
  mount,
});
