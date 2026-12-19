/**
 * MRI room: a shielded room with the ring scanner, its bed on a pedestal and
 * the control window in the wall. The pointer is how far along the bed runs:
 * toward the ring and the patient slides into the bore, away and they come
 * back out. At rest the bed is out, its head end at the mouth. The slider is the travel.
 *
 * The pattern: one spring; the hit is on the bed top's own fixed plane. The
 * ring is painted over what is inside it, with the bore left open.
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
const FACE = 54, BACK = 26, CY = 51, CZ = 41, R = 25, REST = 0, FAR = 50;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, g, path, box, drum, onX, onY, line, onto, shell } = kit(svg, 1.9, 122, 102, 84);
  let reach = value;
  const ccw = (h) => (h.reduce((s, a, i) => { const b = h[(i + 1) % h.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) > 0 ? h : [...h].reverse());
  const ring = (x, r) => circ(r, 48).map((q) => P(x, CY + q.u, CZ + q.v));
  shell();
  // the control window: deep frame, the desk and two monitors behind the glass
  onY(g, 0, 62, 32, 116, 68, 2, "sil");
  onY(g, 0, 65, 35, 113, 65, 1.2);
  for (const x of [71, 92]) { onY(g, 0, x, 44, x + 16, 57, 1); line(g, [[x + 8, 0, 44], [x + 8, 0, 40]]); }
  line(g, [[65, 0, 40], [113, 0, 40]]);
  // the shielded door, with its heavy frame and long handle
  onX(g, 0, 78, 0, 98, 58, 1);
  onX(g, 0, 80, 1.5, 96, 56, 1);
  line(g, [[0, 83, 22], [0, 83, 34]], "nf sil");
  // the coil cabinet on the far wall
  box(g, 74, 2, 114, 14, 0, 20, 1.5);
  for (const x of [87.3, 100.6]) line(g, [[x, 14, 2], [x, 14, 18]]);
  box(g, 92, 4, 106, 12, 20, 25, 3);

  // the bore, and what is in it
  path(g, poly(ring(FACE, R)), "");
  path(g, poly(ring(BACK + 6, R)), "nf lo");
  const pair = (to, cls) => { const f = path(to, "", "fo"), s = path(to, "", "nf " + cls); return (o) => { f.setAttribute("d", o ? poly(o) : ""); s.setAttribute("d", o ? o.map((a, i) => { const b = o[(i + 1) % o.length]; return a.cut && b.cut ? "" : seg(a, b); }).join("") : ""); }; };
  // bed, legs, body, arm, pillow, head: boxes with round corners, [x0, y0, x1, y1, corner, [z, inset]…]
  const PARTS = [
    [56, 35, 120, 67, 5, [23, 0], [28, 0]], [57.5, 43, 70, 59, 4, [28, 0], [30.5, 0.6]], [95, 42, 117, 60, 6, [28, 0], [31, 0.5], [34, 3]],
    [70, 40, 98, 62, 7, [28, 0], [33, 0.4], [37, 2], [38.6, 5]], [58.5, 45.5, 69.5, 56.5, 5.5, ...[0, 1, 2, 3, 4, 5, 6].map((i) => [35.5 - 5.5 * Math.cos(i * Math.PI / 6), 5.45 - 5.45 * Math.sin(i * Math.PI / 6)])],
  ];
  const inner = PARTS.map((_, i) => pair(g, i ? "sil" : "sil hi"));
  // the ring itself, over them
  const prof = (b) => rrect(CY - 36 + b, b, CY + 36 - b, 78 - b, 22 - b, 10).map((q) => [q.u, q.v]);
  path(g, poly(ccw(hull(onto("x", BACK, prof(0)).concat(onto("x", FACE, prof(0)))))) + poly(ccw(ring(FACE, R)).reverse()), "sil");
  path(g, poly(onto("x", FACE, prof(1.2))));
  path(g, poly(ring(FACE, R + 4)));
  onX(g, FACE, CY - 33.4, 34, CY - 31, 46, 1.2);
  line(g, [[BACK + 14, CY + 36, 22], [BACK + 14, CY + 36, 54]]);
  // the pedestal and the bed outside
  box(g, 64, 41, 110, 61, 0, 5, 4);
  box(g, 69, 44, 105, 58, 5, 22, 3);
  line(g, [[70, 58, 14], [104, 58, 14]]);
  const outer = PARTS.map((_, i) => pair(g, i ? "sil" : "sil hi")), edge = path(g, "");

  const o = spring(REST);
  let last = NaN;
  function cutAt(p, x0, x1) {
    if (x1 - x0 < 0.6) return null;
    return hull(p.slice(5).flatMap(([z, e]) => rrect(p[0] + e, p[1] + e, p[2] - e, p[3] - e, Math.max(p[4] - e, 0.05), 6).map((q) => {
      const u = clamp(q.u, x0, x1), s = P(u, q.v, z);
      s.cut = Math.abs(u - FACE) < 0.01;
      return s;
    })));
  }
  function draw() {
    if (o.x === last) return;
    last = o.x;
    PARTS.forEach((b, i) => {
      const p = [b[0] - last, b[1], b[2] - last, ...b.slice(3)];
      inner[i](cutAt(p, Math.max(p[0], BACK), Math.min(p[2], FACE)));
      outer[i](cutAt(p, Math.max(p[0], FACE), p[2]));
    });
    const x = 118.8 - last;
    edge.setAttribute("d", open([[FACE, 65.8, 28], [x - 4, 65.8, 28], [x, 61.8, 28], [x, 41, 28]].map((q) => P(...q))));
  }
  const B = register(stage, (dt) => { const m = stepS(o, dt); draw(); return m; });
  bag.add(B.unregister);
  function aim(p) {
    o.t = p ? clamp((100 - unproj(C, p[0], p[1], 28)[0]) * 1.2, 0, FAR) * reach : REST;
    read.textContent = p ? Math.round(o.t * 3.6) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  draw();
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "mriroom",
  means: "An MRI room: the bed carries its patient into the ring scanner as far as the pointer asks, and brings them back.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1],
  tour: [[195, 184], [277, 225], [215, 195], null],
  mount,
});
