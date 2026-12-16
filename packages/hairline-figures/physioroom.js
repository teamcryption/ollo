/**
 * Physiotherapy room: wall bars and a mirror, a pair of parallel bars on their
 * plate, a gym ball, and the treatment bed on its scissor lift. Higher with
 * the pointer and the bed goes up, its head section rising as it goes; lower
 * and it folds down to sitting height. The slider is how high it goes.
 *
 * The pattern: one spring that follows the pointer's height in the frame; the
 * legs are solved from the bed's height, so nothing comes apart.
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
const LOW = 13, HIGH = 43, REST = 16, Y0 = 56, Y1 = 84;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, path, box, drum, onX, onY, line, slab, ball, rod, shell } = kit(svg, 1.98, 114, 104, 78);
  let reach = value;
  shell();
  // the wall bars, and the mirror beside them
  for (let z = 10; z < 70; z += 7.5) rod(g, [[8, 3.4, z], [32, 3.4, z]], 0.9);
  for (const x of [6, 32]) box(g, x, 0, x + 3, 5, 0, 72, 0.8);
  onY(g, 0, 48, 10, 106, 68, 2, "sil");
  onY(g, 0, 50.4, 12.4, 103.6, 65.6, 1.2, "nf lo");
  for (const [a, b] of [[60, 78], [66, 92]]) line(g, [[a, 0, 34 + (a - 60)], [b, 0, 56]]);
  // a shelf of rolled mats on the other wall
  box(g, 0, 26, 12, 66, 40, 42, 0.8);
  for (const y of [34, 46, 58]) { path(g, poly(hull([1, 12].flatMap((x) => circ(5, 24).map((q) => P(x, y + q.u, 47 + q.v))))), "sil"); path(g, poly(circ(2.2, 20).map((q) => P(12, y + q.u, 47 + q.v)))); }
  onX(g, 0, 78, 24, 98, 62, 1.2, "sil");
  line(g, [[0, 88, 24], [0, 88, 62]]);
  // the parallel bars on their plate
  box(g, 42, 12, 110, 38, 0, 2, 2);
  for (const y of [16, 34]) {
    for (const x of [50, 102]) { drum(g, x, y, 2.4, 2, 4); rod(g, [[x, y, 4], [x, y, 33]], 1.1); }
    rod(g, [[44, y, 35], [108, y, 35]], 1.8);
  }
  // the gym ball
  path(g, poly(ball([17, 78, 13], 13)), "sil");
  for (const t of [-0.45, 0, 0.45]) {
    const r = 13 * Math.cos(t);
    path(g, open(circ(r, 48).filter((q) => q.u + q.v > r * 0.62 * Math.tan(t) * -1).sort((a, b) => a.u - a.v - b.u + b.v).map((q) => P(17 + q.u * 0.94, 78 + q.v * 0.94, 13 + 13 * Math.sin(t)))));
  }
  // the bed: foot frame, two scissors, the long pad and the head section
  box(g, 38, Y0 + 1, 94, Y1 - 1, 0, 4, 3);
  const far = [path(g, "", "sil"), path(g, "", "sil")], near = [path(g, "", "sil"), path(g, "", "sil")];
  const frame = solid(g), head = solid(g), pad = solid(g);
  pad.sil.classList.add("hi");
  drum(g, 104, 94, 7, 0, 3); drum(g, 104, 94, 1.6, 3, 15); drum(g, 104, 94, 7.5, 15, 19);

  const h = spring(REST);
  let last = NaN;
  const bar2 = (el, y, a, b) => el.setAttribute("d", poly(hull([[a[0], y, a[1]], [b[0], y, b[1]]].flatMap((p) => ball(p, 1.3)))));
  function draw() {
    if (h.x === last) return;
    last = h.x;
    const z = last, dx = Math.sqrt(44 * 44 - (z - 5) * (z - 5)), x0 = 46, x1 = x0 + dx;
    [[far, Y0 + 4], [near, Y1 - 4]].forEach(([s, y]) => { bar2(s[0], y, [x0, 5], [x1, z]); bar2(s[1], y, [x1, 5], [x0, z]); });
    slab(frame, "y", [50, z + 1], [92, z + 1], 1.4, Y0 + 2, Y1 - 2);
    const a = 0.1 + (z - LOW) / (HIGH - LOW) * 0.75;
    slab(head, "y", [49, z + 5.4], [49 - 19 * Math.cos(a), z + 5.4 + 19 * Math.sin(a)], 2.8, Y0, Y1);
    slab(pad, "y", [56, z + 5.4], [98, z + 5.4], 2.8, Y0, Y1);
  }
  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);
  function aim(p) {
    h.t = p ? LOW + (HIGH - LOW) * clamp((235 - p[1]) / 90, 0, 1) * reach : REST;
    read.textContent = p ? Math.round(h.t * 2.2 + 12) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  draw();
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "physioroom",
  means: "A physiotherapy room: the treatment bed rises on its scissor lift as the pointer goes up, and folds down as it drops.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1],
  tour: [[200, 130], [220, 230], [190, 170], null],
  mount,
});
