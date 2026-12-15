/**
 * Bungalow: a single-storey house on its plot, a wide hipped roof with a
 * chimney reaching out over a porch on four posts. The nearer the pointer is
 * to the house, the higher the roof lifts off the walls, and the rooms open
 * to view: a living room, a bedroom and a kitchen. The posts stay standing.
 * At rest the roof hovers a little, its outline bright. The slider is how
 * high it goes.
 *
 * The pattern: one lift, a spring; the hit is the distance from the rest pose.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, poly, prism, proj, rad, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 94, Y1 = 52, H = 14, T = 2.6, REST = 3, G = 3, TOP = G + H;
const E0 = -5, EX = X1 + 5, EY = Y1 + 19, RY = 33, RX0 = 31, RX1 = X1 - 31, RH = 20;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let high = value;
  const C = Cam(45, 0.5, 1.98);
  fit(C, [[-9, EY + 6, 0], [X1 + 9, -9, 0], [X1 + 9, EY + 6, 0], [RX0, RY, TOP + RH + 48]], 200, 162);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const pt = (q) => P(q[0], q[1], q[2]);
  const round = (pts, r) => poly(fillet(pts, pts.map(() => r), 3));
  const face = (par, cls, pts, r = 1.5) => mk("path", { class: cls, d: round(pts.map(pt), r) }, par);
  const lines = (pairs) => pairs.map(([a, b]) => seg(pt(a), pt(b))).join("");
  const marks = (par, pairs) => mk("path", { class: "nf lo", d: lines(pairs) }, par);
  const box = (par, [x0, y0, x1, y1, z0, z1], r = 1.2, b = 0.7) => {
    const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  // the plot, the porch floor and its steps
  box(g, [-9, -9, X1 + 9, EY + 6, 0, G - 1], 5, 2);
  box(g, [0, 0, X1, Y1 + 15, G - 1, G], 1, 0.6);
  box(g, [40, Y1 + 15, 56, Y1 + 20, 0, G - 0.8], 0.8, 0.6);

  // the open-top shell: the whole body, then its opening with the floor's far edges
  box(g, [0, 0, X1, Y1, G, TOP], 0.8, 0.01).cr.remove();
  const ix = X1 - T, iy = Y1 - T;
  face(g, "", [[T, T, TOP], [ix, T, TOP], [ix, iy, TOP], [T, iy, TOP]], 0.8);
  marks(g, [[[T, T, G], [ix - 17, T, G]], [[T, T, G], [T, iy - 17, G]]]);
  marks(g, [[[14, T, G + 5], [30, T, G + 5]], [[14, T, G + 11], [30, T, G + 11]], [[14, T, G + 5], [14, T, G + 11]], [[30, T, G + 5], [30, T, G + 11]]]);
  // rooms, far to near: bed and pillow, the bedroom wall, sofa, kitchen run, partitions
  for (const b of [
    [60, 4, 84, 18, G, G + 5], [61, 5, 66, 17, G + 5, G + 7], [44, T, 46.4, 12, G, TOP],
    [46.4, 25, 62, 27.4, G, TOP], [72, 25, ix, 27.4, G, TOP],
    [5, 8, 11, 32, G, G + 10], [11, 8, 18, 32, G, G + 5], [24, 14, 35, 26, G, G + 4], [44, 20, 46.4, iy, G, TOP],
    [80, 30, ix, 44, G, G + 9], [56, 33, 70, 43, G, G + 7],
  ]) box(g, b, 0.9, 0.6);
  // the near walls again, over the rooms: tops, faces, door and windows
  mk("path", { class: "fo", d: poly([[T, iy, TOP], [ix, iy, TOP], [ix, T, TOP], [X1, T, TOP], [X1, T, G], [X1, Y1, G], [T, Y1, G], [T, Y1, TOP]].map(pt)) }, g);
  marks(g, [[[T, iy, TOP], [ix, iy, TOP]], [[ix, iy, TOP], [ix, T, TOP]], [[0, Y1, TOP], [X1, Y1, TOP]], [[X1, Y1, TOP], [X1, 0, TOP]]]);
  mk("path", { class: "nf", d: lines([[[0, Y1, G], [X1, Y1, G]], [[X1, Y1, G], [X1, 0, G]]]) }, g);
  const onY = (a, b, s, t) => face(g, "nf lo", [[a, Y1, G + s], [b, Y1, G + s], [b, Y1, G + t], [a, Y1, G + t]], 0.8);
  const onX = (a, b, s, t) => face(g, "nf lo", [[X1, a, G + s], [X1, b, G + s], [X1, b, G + t], [X1, a, G + t]], 0.8);
  onY(10, 30, 4, 11); onY(43, 53, 0, 11.5); onY(64, 84, 4, 11); onX(8, 20, 4, 11); onX(31, 44, 4, 11);
  marks(g, [[[20, Y1, G + 4], [20, Y1, G + 11]], [[74, Y1, G + 4], [74, Y1, G + 11]]]);
  // the porch posts
  for (const x of [2, 33, 60, X1 - 5]) box(g, [x, Y1 + 11, x + 3, Y1 + 14, G, TOP], 0.8, 0.6);

  // the roof: eaves, four hips and a ridge, and the chimney on its near slope
  const roof = mk("path", { class: "sil hi" }, g), hips = mk("path", { class: "nf lo" }, g), stack = mk("path", { class: "" }, g), cap = mk("path", { class: "nf lo" }, g);
  const lift = spring(REST);
  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    const e = TOP + v, z = e + 2, r = z + RH, A = [E0, E0, z], Bk = [EX, E0, z], N = [EX, EY, z], L = [E0, EY, z], R0 = [RX0, RY, r], R1 = [RX1, RY, r];
    roof.setAttribute("d", round(hull([A, Bk, N, L, R0, R1, [EX, E0, e], [EX, EY, e], [E0, EY, e]].map(pt)), 2));
    hips.setAttribute("d", lines([[A, R0], [L, R0], [R0, R1], [R1, Bk], [R1, N], [L, N], [N, Bk]]));
    const a = 44, b = 52, c = 37, d = 45, at = (y) => z + RH * (EY - y) / (EY - RY) - 1, t = r + 8;
    stack.setAttribute("d", round(hull([[a, d, at(d)], [b, d, at(d)], [b, c, at(c) - 2], [a, c, t], [b, c, t], [a, d, t], [b, d, t]].map(pt)), 1));
    cap.setAttribute("d", round([[a + 1.5, c + 1.5, t], [b - 1.5, c + 1.5, t], [b - 1.5, d - 1.5, t], [a + 1.5, d - 1.5, t]].map(pt), 0.8));
  }
  const B = register(stage, (dt) => { const m = stepS(lift, dt); draw(Math.max(0, lift.x)); return m; });
  bag.add(B.unregister);

  const mid = P(X1 / 2, Y1 / 2, TOP);
  function aim(p) {
    const d = p ? Math.hypot((p[0] - mid[0]) / 1.5, p[1] - mid[1]) : 999, on = d < 105;
    lift.t = on ? high * clamp(1.2 - d / 88, 0, 1) : REST;
    read.textContent = on ? (lift.t / 10).toFixed(1) + " m" : "rest";
    B.wake();
  }
  draw(REST);
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { high = v; }, destroy: bag.dispose };
}

hairline({
  name: "bungalow",
  means: "A bungalow with a hipped roof over its porch: the nearer the pointer, the higher the roof lifts to show the rooms.",
  rules: [1, 3, 5, 6],
  range: [30, 44, 48],
  tour: [[211, 161], [110, 200], [300, 200], null],
  mount,
});
