/**
 * Emergency entrance: a hospital front with a hung canopy over a wide pair of
 * sliding doors, an ambulance drawn up beside it. As the pointer nears the
 * doorway the two glass leaves part and the stretcher rolls out between them.
 * At rest the doors stand a hand apart. The slider is how wide they go.
 *
 * The pattern: one spring, its target a falloff from the doorway's fixed
 * centre on screen; the stretcher rides the same spring.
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
const FACE = 30, MID = 64, LEAF = 24, TALL = 39, REST = 0.16;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, path, box, drum, onX, onY, line, rod } = kit(svg, 1.97, 116, 108, 70);
  let reach = value;
  const ccw = (h) => (h.reduce((s, a, i) => { const b = h[(i + 1) % h.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) > 0 ? h : [...h].reverse());
  // a box cut by the doorway's plane: the half inside, or the half outside, with no line along the cut
  const half = (to, cls) => ({ f: path(to, "", "fo"), s: path(to, "", "nf " + cls) });
  const cut = (h, b, inside) => {
    const y0 = inside ? Math.max(b[1], 5) : Math.max(b[1], FACE), y1 = inside ? Math.min(b[3], FACE) : b[3];
    if (y1 - y0 < 0.3) { h.f.setAttribute("d", ""); h.s.setAttribute("d", ""); return; }
    const pts = [b[4], b[5]].flatMap((z) => rrect(b[0], y0, b[2], y1, 1.2, 4).map((q) => P(q.u, q.v, z)));
    const o = hull(pts);
    h.f.setAttribute("d", poly(o)); h.s.setAttribute("d", poly(o));
  };
  box(g, 0, 0, 116, 108, -4, 0, 3);
  // the lobby behind the doorway, then the building around it
  onY(g, FACE, MID - 25, 0, MID + 25, TALL, 0.8);
  line(g, [[MID - 13, FACE, TALL], [MID - 13, FACE, 10], [MID + 25, FACE, 10]]);
  onY(g, FACE, MID - 4, 10, MID + 12, 33, 0.8, "nf lo");
  const GURNEY = [[56, 2, 72, 32, 4, 6.5], [55, 0, 73, 34, 15, 19], [57, 2, 71, 10, 19, 22]];
  const inG = GURNEY.map(() => half(g, "sil"));
  const ring = rrect(4, 2, 112, FACE, 1.5, 4), sil = ccw(hull([0, 66].flatMap((z) => ring.map((q) => P(q.u, q.v, z)))));
  const hole = ccw(rrect(MID - 25, 0.4, MID + 25, TALL, 0.8, 6).map((q) => P(q.u, FACE, q.v))).reverse();
  path(g, poly(sil) + poly(hole), "sil");
  line(g, [[5.5, FACE - 1, 66], [111, FACE - 1, 66], [111, 4, 66]]);
  box(g, 10, 7, 34, 22, 66, 72, 1.5);
  onX(g, 112, 8, 24, 24, 48, 1);
  line(g, [[112, 16, 24], [112, 16, 48]]);
  // the two leaves on their track
  line(g, [[16, FACE, TALL + 1], [111, FACE, TALL + 1]]);
  const leaves = [-1, 1].map((k) => ({ k, s: path(g, "", "sil hi"), a: path(g, ""), b: path(g, "") }));
  // the canopy, hung on two rods
  box(g, 26, FACE, 102, 53, 57, 62, 3);
  for (const x of [38, 90]) line(g, [[x, FACE, 65], [x, 49, 62]], "nf sil");
  // the stretcher outside
  const legs = path(g, "", "nf sil"), outG = GURNEY.map(() => half(g, "sil"));
  for (const x of [9, 21]) drum(g, x, 48, 2.6, 0, 13);
  // the ambulance
  const ax = -10, ay = 9, cab = (y) => [[88, 17], [107, 17], [99, 29], [88, 29]].map(([x, z]) => P(x + ax, y + ay, z));
  const pane = (pts) => path(g, poly(pts.map(([x, y, z]) => P(x + ax, y + ay, z))), "nf lo");
  box(g, 54 + ax, 66 + ay, 90 + ax, 92 + ay, 5, 33, 2.5);
  box(g, 88 + ax, 67 + ay, 113 + ax, 91 + ay, 5, 17, 3);
  path(g, poly(hull(cab(68).concat(cab(90)))), "sil");
  pane([[105.4, 70, 19], [105.4, 88, 19], [99.8, 88, 27.4], [99.8, 70, 27.4]]);
  pane([[91, 90, 18.5], [103, 90, 18.5], [98, 90, 27], [91, 90, 27]]);
  onY(g, 92 + ay, 58 + ax, 20, 72 + ax, 29, 1.2);
  for (const z of [12, 15]) line(g, [[55 + ax, 92 + ay, z], [89 + ax, 92 + ay, z]]);
  line(g, [[76 + ax, 92 + ay, 7], [76 + ax, 92 + ay, 31]]);
  for (const x of [64 + ax, 100 + ax]) { onY(g, 92 + ay, x - 6, 0, x + 6, 12, 6, "sil"); onY(g, 92 + ay, x - 2.5, 3.5, x + 2.5, 8.5, 2.5, "nf lo"); }
  for (const y of [71 + ay, 86 + ay]) onX(g, 113 + ax, y - 2, 10, y + 2, 14, 1.8);
  box(g, 80 + ax, 69 + ay, 87 + ax, 89 + ay, 33, 37, 1.6);

  const o = spring(REST);
  let last = NaN;
  function draw() {
    if (o.x === last) return;
    last = o.x;
    for (const l of leaves) {
      const x0 = MID + (l.k < 0 ? -LEAF : 0) + l.k * 23 * last, x1 = x0 + LEAF, q = (a, z0, b, z1, r) => poly(rrect(a, z0, b, z1, r, 4).map((c) => P(c.u, FACE + 1, c.v)));
      l.s.setAttribute("d", q(x0, 0, x1, TALL, 1));
      l.a.setAttribute("d", q(x0 + 2.4, 13, x1 - 2.4, TALL - 2.4, 0.8));
      l.b.setAttribute("d", q(x0 + 2.4, 2.4, x1 - 2.4, 11, 0.8));
    }
    const dy = -16 + 46 * last, parts = GURNEY.map((b) => [b[0], b[1] + dy, b[2], b[3] + dy, b[4], b[5]]);
    parts.forEach((b, i) => { cut(inG[i], b, true); cut(outG[i], b, false); });
    const ys = [4, 30].map((y) => y + dy).filter((y) => y > FACE + 1);
    legs.setAttribute("d", ys.flatMap((y) => [57.5, 70.5].map((x) => seg(P(x, y, 0.5), P(x, y, 15)))).join(""));
  }
  const B = register(stage, (dt) => { const m = stepS(o, dt); draw(); return m; });
  bag.add(B.unregister);
  const [cx, cy] = P(MID, FACE, 20);
  function aim(p) {
    const d = p ? Math.hypot(p[0] - cx, p[1] - cy) : 0;
    o.t = p ? clamp(1.12 - d / 170, 0.1, 1) * reach : REST;
    read.textContent = p ? Math.round(o.t * 230) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  draw();
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "emergencyentrance",
  means: "An emergency entrance: the glass doors slide apart as the pointer nears and a stretcher rolls out to the ambulance.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1],
  tour: [[242, 176], [110, 200], [300, 150], null],
  mount,
});
