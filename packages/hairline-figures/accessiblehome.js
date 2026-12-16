/**
 * Accessible home: a gabled house on a raised porch, reached by a long railed
 * ramp on one side and an open platform lift on the other, with a wide door
 * between them. A wheelchair waits on the platform. The lift goes up its mast
 * to the pointer's height, level with the porch at the top. The slider is how
 * high the lift may go.
 *
 * The pattern: a continuous height (one spring); the hit is the pointer's
 * height on the lift's own fixed front plane.
 */
const { Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const S = 1.68, PZ = 34, X1 = 84, Y1 = 40, Y2 = 60, REST = 1.5, LX = 2, LW = 44, LY = 62, LD = 34;

/** The scene's kit: boxes, drums, wall panels and lines, all rounded, all opaque. */
function kit(C) {
  const P = proj(C), front = facing(C);
  const boxD = (x0, y0, x1, y1, z0, z1, r = 1.2) => { const [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, Math.min(x1 - x0, y1 - y0) * 0.3)); return prism(P, front, a, b, z0, z1); };
  const box = (to, ...a) => { const s = solid(to); put(s, boxD(...a)); return s; };
  const drum = (to, x, y, R, z0, z1) => { const s = solid(to), at = (r) => circ(r, 32).map((q) => ({ ...q, u: q.u + x, v: q.v + y })); put(s, prism(P, front, at(R), at(R > 3 ? R - 1 : R * 0.7), z0, z1)); return s; };
  const onX = (to, x, y0, z0, y1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v))) }, to);
  const onY = (to, y, x0, z0, x1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))) }, to);
  const path = (...runs) => runs.map((pts) => open(pts.map((q) => P(...q)))).join("");
  const line = (to, cls, ...runs) => mk("path", { class: cls, d: path(...runs) }, to);
  const solidOf = (to, pts, ...runs) => { mk("path", { class: "sil", d: poly(hull(pts.map((q) => P(...q)))) }, to); return line(to, "nf lo", ...runs); };
  const plant = (to, x, y, z, R, h) => {
    drum(to, x, y, R * 0.55, z, z + h * 0.3);
    for (const [a, l] of [[-0.75, 0.8], [0.75, 0.85], [-0.3, 1], [0.35, 0.95]]) {
      const [bx, by] = P(x, y, z + h * 0.3), L = h * l * S * 0.62, tx = bx + Math.sin(a) * L, ty = by - Math.cos(a) * L, nx = Math.cos(a) * L * 0.2, ny = Math.sin(a) * L * 0.2, mx = (bx + tx) / 2, my = (by + ty) / 2;
      mk("path", { d: `M${bx},${by}Q${mx - nx * 1.6},${my - ny * 1.6} ${tx},${ty}Q${mx + nx * 1.6},${my + ny * 1.6} ${bx},${by}Z` }, to);
    }
  };
  return { P, front, boxD, box, drum, onX, onY, path, line, solidOf, plant };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer(), C = Cam(45, 0.5, S);
  let top = value;
  fit(C, [[-8, 102, -5], [146, -8, -5], [146, 102, -5], [0, 20, PZ + 68]], 200, 164);
  const { P, boxD, box, onX, onY, path, line, solidOf, plant } = kit(C), g = mk("g", {}, svg);
  box(g, -8, -8, 146, 102, -5, 0, 5);
  // the house: porch deck, walls, and a roof with eaves
  box(g, 0, 0, X1, Y2, 0, PZ, 1.5);
  const E = PZ + 43, T = PZ + 68, ym = 20, W0 = 4, W1 = 80;
  solidOf(g, [[W0, 4, PZ], [W1, 4, PZ], [W1, 38, PZ], [W0, 38, PZ], [W0, 38, E], [W1, 38, E], [W1, 4, E], [W1, ym, T - 3]]);
  onX(g, W1, 14, PZ + 16, 28, PZ + 32, 1); line(g, "nf lo", [[W1, 21, PZ + 16], [W1, 21, PZ + 32]]);
  solidOf(g, [[0, 44, E - 3], [X1, 44, E - 3], [0, ym, T], [X1, ym, T], [0, 44, E - 5], [X1, 44, E - 5], [X1, ym, T - 3]], [[1, 44, E - 3], [X1, 44, E - 3], [X1, ym, T]]);
  for (const k of [0.3, 0.62]) line(g, "nf lo", [[3, 44 - 24 * k, E - 3 + (T - E + 3) * k], [X1 - 2, 44 - 24 * k, E - 3 + (T - E + 3) * k]]);
  // the wide door, its level handle bar, and a window
  onY(g, 38, 12, PZ, 38, PZ + 32, 1); onY(g, 38, 15, PZ + 14, 35, PZ + 29, 1, "nf lo"); line(g, "nf", [[16, 38, PZ + 10], [34, 38, PZ + 10]]);
  onY(g, 38, 50, PZ + 12, 72, PZ + 36, 1); line(g, "nf lo", [[61, 38, PZ + 12], [61, 38, PZ + 30]]);
  // the ramp, falling away from the porch, with a rail on both sides
  const R0 = X1, R1 = 140, zAt = (x) => PZ * (1 - (x - R0) / (R1 - R0)), rail = (y, xs, h = 15) => {
    line(g, "nf", ...xs.map((x) => [[x, y, zAt(x)], [x, y, zAt(x) + h]]), [[xs[0], y, zAt(xs[0]) + h], [xs.at(-1), y, zAt(xs.at(-1)) + h]]);
    line(g, "nf lo", [[xs[0], y, zAt(xs[0]) + h / 2], [xs.at(-1), y, zAt(xs.at(-1)) + h / 2]]);
  };
  const post = [R0 + 1, R0 + 18, R0 + 36, R1 - 3];
  rail(Y1, post);
  solidOf(g, [[R0, Y1, 0], [R0, Y2, 0], [R0, Y1, PZ], [R0, Y2, PZ], [R1, Y1, 0], [R1, Y2, 0]], [[R0, Y1, PZ], [R0, Y2, PZ], [R1, Y2, 0]]);
  rail(Y2, post);
  // the porch rail, between lift and ramp
  const px = [LX + LW + 6, 64, R0 + 1];
  line(g, "nf", ...px.map((x) => [[x, Y2, PZ], [x, Y2, PZ + 15]]), [[px[0], Y2, PZ + 15], [px[2], Y2, PZ + 15]]);
  line(g, "nf lo", [[px[0], Y2, PZ + 7.5], [px[2], Y2, PZ + 7.5]]);
  // the lift: pit plate, mast, and the moving platform with its chair
  box(g, LX - 3, LY, LX + LW + 3, LY + LD + 3, 0, 2, 2);
  box(g, LX - 4, LY + 8, LX, LY + 18, 2, PZ + 36, 1);
  line(g, "nf lo", [[LX, LY + 11, 5], [LX, LY + 11, PZ + 33]], [[LX, LY + 15, 5], [LX, LY + 15, PZ + 33]]);
  const fold = mk("path", { class: "nf lo" }, g), car = mk("g", {}, g);
  box(car, LX + 1, LY, LX + LW, LY + LD, 2, 6, 1.5);
  // the wheelchair, side on: back, seat, arm, footrest, then the near wheels
  const wheel = (y, r, x, z, cls = "nf") => mk("path", { class: cls, d: poly(circ(r, 40).map((q) => P(LX + x + q.u, LY + y, z + q.v))) }, car);
  const ky = LY + 27;
  box(car, LX + 7, LY + 8, LX + 11, ky, 16, 43, 1);
  line(car, "nf", [[LX + 8, ky, 41], [LX + 1, ky, 43]]);
  box(car, LX + 10, LY + 8, LX + 33, ky, 18, 23, 1.5);
  line(car, "nf", [[LX + 33, ky, 20], [LX + 38, ky, 9], [LX + 43, ky, 9]], [[LX + 11, ky, 31], [LX + 27, ky, 31], [LX + 29, ky, 22]]);
  wheel(28, 4, 32, 10, "sil"); wheel(28, 12, 15, 18, "sil"); wheel(28, 9.5, 15, 18, "nf lo"); wheel(28, 2, 15, 18);
  line(car, "sil hi nf", [[LX + 2, LY + LD, 6], [LX + LW - 1, LY + LD, 6]]);

  const z = spring(REST), up = P(0, 0, 1)[1] - P(0, 0, 0)[1];
  let last = NaN;
  function draw(h) {
    if (h === last) return;
    last = h;
    car.setAttribute("transform", `translate(0 ${(h * up).toFixed(2)})`);
    // the scissor under the platform
    const b = h + 2, a = LX + 4, c = LX + LW - 4, y = LY + LD - 4;
    fold.setAttribute("d", path([[a, y, 2], [c, y, b]], [[c, y, 2], [a, y, b]]));
  }
  const B = register(stage, (dt) => { const m = stepS(z, dt); draw(z.x); return m; });
  bag.add(B.unregister);
  const p0 = P(0, LY + LD, 0), ux = P(1, LY + LD, 0);
  function leave() { z.t = REST; read.textContent = "rest"; B.wake(); }
  function move([px, py]) {
    const x = (px - p0[0]) / (ux[0] - p0[0]), h = (py - p0[1] - clamp(x, LX, LX + LW) * (ux[1] - p0[1])) / up;
    z.t = clamp(h - 6, 0, top);
    read.textContent = Math.round(z.t * 3) + " cm";
    B.wake();
  }
  draw(REST); leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; z.t = Math.min(z.t, v); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "accessiblehome",
  means: "A step-free home: the porch lift carries a wheelchair up to the pointer's height, level with the wide door.",
  rules: [1, 3, 5, 8],
  range: [18, 28, 30],
  tour: [[88, 164], [88, 225], [100, 185], null],
  mount,
});
