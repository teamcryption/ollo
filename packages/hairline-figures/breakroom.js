/**
 * Office break room: a fridge and a kitchenette with a coffee machine and a
 * sink on one wall, a clock and a notice board on the other, and a high table
 * with stools. The fridge door swings on its hinge to the pointer, and its
 * drawer slides out with it. The slider is how quickly the door follows.
 *
 * The pattern: a continuous aim round a hinge; the hit is on a plane at the
 * door's middle, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, rrect,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

/** The scene's camera and its few builders: boxes, marks on a face, round things. */
function kit(svg, S, W, D, H, walls = true, pts = []) {
  const T = walls ? 4 : 0, C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], ...(walls ? [[-T, -T, H], [-T, D, H], [W, -T, H]] : [[0, 0, 0]]), ...pts], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const soft = (q, r) => fillet(q, q.map(() => r), 3), W3 = (q) => q.map((p) => P(...p));
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const pane = (q, r = 1.4) => poly(soft(W3(q), r));
  const rod = (p, q, cls = "nf") => line(p, open(W3(q)), cls);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, b ? i : null, z0, z1));
    return s;
  };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const ox = (x, y, z, r) => circ(r, 40).map((q) => P(x, y + q.u, z + q.v));
  const oy = (y, x, z, r) => circ(r, 40).map((q) => P(x + q.u, y, z + q.v));
  const cyl = (p, x, y, r, z0, z1, b = 0.9) => {
    const at = (R) => circ(R, 40).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), s = solid(p);
    put(s, prism(P, front, at(r), b ? at(r - b) : null, z0, z1));
    return s;
  };
  const ball = (p, x, y, z, r, cls = "") => {
    const c = P(x, y, z);
    return line(p, poly(circ(r * S, 40).map((q) => [c[0] + q.u, c[1] + q.v])), cls);
  };
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  if (walls) {
    const b = 0.9, i = T - b;
    put(solid(g), {
      sil: pane([[-T, -T, H], [W, -T, H], [W, -T, 0], [W, 0, 0], [0, 0, 0], [0, D, 0], [-T, D, 0], [-T, D, H]], 2.4),
      crease: open(fillet(W3([[W - b, b - T, H], [W - b, i - T, H], [i - T, i - T, H], [i - T, D - b, H], [b - T, D - b, H]]), [0, 2, 2, 2, 0], 3)),
    });
  }
  return { C, P, front, g, line, pane, rod, box, fy, fx, ox, oy, cyl, ball };
}
const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
const HX = 28, HY = 8, L = 34, SHUT = 4, WIDE = 95, REST = 14;

function mount({ stage, svg, read }, value) {
  const bag = disposer(), W = 106, D = 108;
  const { C, P, front, g, line, pane, rod, box, fy, fx, ox, oy, cyl, ball } = kit(svg, 1.88, W, D, 76);

  // the other wall: a clock and a notice board with pinned sheets
  line(g, poly(oy(0, 84, 60, 8)), "");
  line(g, poly(oy(0, 84, 60, 6.6)));
  rod(g, [[84, 0, 65], [84, 0, 60], [87.5, 0, 58]]);
  line(g, fy(0, 66, 22, 100, 47, 1), "");
  for (const [x, z, w, h] of [[69, 34, 9, 10], [81, 36, 7, 8], [90.5, 31, 7, 12], [70, 25, 8, 6], [81, 25, 7, 8]]) line(g, fy(0, x, z, x + w, z + h, 0.5));

  // the fridge, its shelves and what is on them
  box(g, 0, HY - 1, HX, HY + L + 1, 0, 66, 2, 1.1);
  line(g, fx(HX, HY + 2, 19, HY + L - 2, 63, 1.4), "");
  for (const z of [33, 47]) line(g, fx(HX, HY + 2, z, HY + L - 2, z + 1.2, 0.3), "");
  const bottle = (y, z, h) => line(g, pane([[HX, y - 2, z], [HX, y + 2, z], [HX, y + 2, z + h * 0.6], [HX, y + 0.9, z + h * 0.75], [HX, y + 0.9, z + h], [HX, y - 0.9, z + h], [HX, y - 0.9, z + h * 0.75], [HX, y - 2, z + h * 0.6]], 0.8), "");
  for (const y of [14, 19, 24]) bottle(y, 48.2, 12);
  line(g, fx(HX, 29, 48.2, 37, 55, 1), "");
  line(g, fx(HX, 13, 34.2, 23, 40, 1), "");
  bottle(28, 34.2, 10.5); bottle(34, 34.2, 10.5);
  for (const y of [15, 21.5, 28, 34.5]) line(g, poly(ox(HX, y, 23.2, 3)), "");

  // the kitchenette: cupboards, worktop, coffee machine, sink, a shelf of mugs
  box(g, 0, 45, 25, 104, 0, 26, 1.6, 0.9);
  for (const y of [47, 66.3, 85.6]) { line(g, fx(25, y, 3, y + 16.6, 23, 1)); rod(g, [[25, y + 5, 20], [25, y + 11.6, 20]]); }
  box(g, 0, 44, 27, 105, 26, 28.6, 1.4, 0.9);
  box(g, 0, 50, 11, 102, 60, 62, 0.8, 0.5);
  for (const y of [56, 65, 74, 95]) cyl(g, 5.5, y, 3.2, 62, 68.5, 0.7);
  box(g, 4, 50, 20, 70, 28.6, 51, 2, 1);
  line(g, fx(20, 53, 31, 67, 42, 1.2), "");
  rod(g, [[20, 58, 42], [20, 58, 39.5]], "nf"); rod(g, [[20, 62, 42], [20, 62, 39.5]], "nf");
  cyl(g, 20.5, 60, 3, 28.8, 34.5, 0.7);
  for (const y of [55, 60, 65]) line(g, poly(ox(20, y, 46.4, 1.3)));
  line(g, poly(rrect(8, 79, 21, 99, 3, 6).map((q) => P(q.u, q.v, 28.6))), "");
  line(g, poly(rrect(9.5, 80.5, 19.5, 97.5, 2.4, 6).map((q) => P(q.u, q.v, 28.6))));
  rod(g, [[5, 89, 28.6], [5, 89, 41], [8, 89, 43], [12, 89, 41], [12, 89, 38]], "nf sil");

  // the moving parts: the freezer drawer and the door with its racks
  const drawer = solid(g), grip = line(g, ""), door = solid(g), face = line(g, "", "nf");
  // the high table and its stools
  const stool = (x, y) => {
    cyl(g, x, y, 5.6, 0, 1.4, 0.7); cyl(g, x, y, 1.1, 1.4, 21, 0);
    cyl(g, x, y, 6.8, 21, 24.4, 1.2);
  };
  const TX = 82, TY = 76;
  stool(59, 74); stool(86, 51);
  cyl(g, TX, TY, 9, 0, 1.6, 1); cyl(g, TX, TY, 1.9, 1.6, 34, 0);
  cyl(g, TX, TY, 18, 34, 36.4, 1.2);
  cyl(g, 75, 80, 2.6, 36.4, 41.4, 0.6); cyl(g, 87, 69, 2.6, 36.4, 41.4, 0.6);
  stool(94, 97);

  const sp = spring(REST, opt(value));
  let last = NaN;
  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    const a = (sp.x * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a), out = 2.6 + 24 * clamp((sp.x - SHUT) / 91, 0, 1);
    const at = (l, n) => [HX + l * s + n * c, HY + l * c - n * s];
    const T = (r) => r.map((q) => { const [u, v] = at(q.v, q.u); return { u, v, nu: q.nv * s + q.nu * c, nv: q.nv * c - q.nu * s }; });
    const on = (l0, z0, l1, z1, n, r = 1) => poly(rrect(l0, z0, l1, z1, r, 4).map((q) => P(...at(q.u, n), q.v)));
    const [r0, r1] = rings(0.2, 0, 3.4, L, 1.4, 0.7), [d0, d1] = rings(HX - 2, HY, HX + out, HY + L, 1.2, 0.8);
    put(drawer, prism(P, front, d0, d1, 2, 16));
    grip.setAttribute("d", fx(HX + out, HY + 9, 11, HY + L - 9, 13, 1));
    put(door, prism(P, front, T(r0), T(r1), 18, 65));
    // outside, the long handle; inside, the racks with their bottles
    face.setAttribute("d", c > s ? on(L - 5, 28, L - 3, 48, 3.4) : sp.x > 52 ? on(3, 21, L - 3, 62, 0) + [24, 38, 51].map((z) => on(4.5, z, L - 4.5, z + 5, 0) + [8, 14, 20].map((l) => on(l, z + 5, l + 3.6, z + 9.4, 0)).join("")).join("") : "");
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 30), dx = x - HX, dy = y - HY;
      sp.t = dx <= 0 ? SHUT : clamp((Math.atan2(dx, dy) * 180) / Math.PI * 1.25 - 6, SHUT, WIDE);
    } else sp.t = REST;
    door.sil.classList.add("hi");
    read.textContent = p ? Math.round(sp.t - SHUT) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => Object.assign(sp, opt(v)), destroy: bag.dispose };
}

hairline({
  name: "breakroom",
  means: "An office break room: the fridge door swings open to the pointer and the drawer under it slides out.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[265, 155], [235, 190], [110, 200], null],
  mount,
});
