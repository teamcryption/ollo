/**
 * A-frame cabin: two steep roof slopes meeting at a ridge, a glazed gable and
 * a deck on a raised platform. The lower half of the gable is a drop-down
 * wall hinged at the floor: the nearer the pointer is to it, the further it
 * folds out, until it lies on the deck and the bed and stove inside show. At
 * rest it stands ajar, its outline bright. The slider is how far it opens.
 *
 * The pattern: one hinge, a spring on the angle; the hit is the rest pose.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, poly, prism, proj, rad, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 72, L = 60, G = 6, RIDGE = 78, PH = 38, REST = 24, DY = L + 46, HALF = W / 2, F = 4;
const edge = (z) => (z / RIDGE) * HALF;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let full = value;
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-6, DY + 8, 0], [W + 8, -4, 0], [W + 8, DY, 0], [HALF, 0, G + RIDGE]], 200, 164);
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
  // the platform and deck, its boards, and two steps down
  box(g, [-6, -4, W + 6, DY, 0, G], 2, 1.4);
  for (const [d, z] of [[10, 2], [5, 4]]) box(g, [22, DY, 50, DY + d, 0, z], 1, 0.7);
  const boards = [];
  for (let y = L + 8; y < DY - 3; y += 8) boards.push([[-3, y, G], [W + 3, y, G]]);
  marks(g, boards);

  // the cabin: the near slope with its boards and a skylight, then the gable's frame
  const on = (x, z, y = L) => [x, y, G + z], slope = (y, z) => [W - edge(z) + 1.5, y, G + z];
  const pipe = box(g, [HALF + 7, 12, HALF + 12, 17, G + 50, G + RIDGE + 4], 2.4, 1);
  pipe.g.remove();
  face(g, "sil", [slope(-2, 0), slope(L + 2, 0), [HALF, L + 2, G + RIDGE + 2], [HALF, -2, G + RIDGE + 2]], 1.5);
  marks(g, [13, 26, 39, 52, 65].map((z) => [slope(0, z), slope(L, z)]));
  face(g, "", [slope(20, 28), slope(38, 28), slope(38, 50), slope(20, 50)], 1);
  g.append(pipe.g);
  face(g, "sil", [on(-1.5, 0, L + 2), on(W + 1.5, 0, L + 2), [HALF, L + 2, G + RIDGE + 2]], 1.5);
  // upper glazing: one pane each side of the king post
  const zb = PH + 4, zt = RIDGE - 9;
  for (const s of [-1, 1]) face(g, "nf lo", [on(HALF + s * 1.2, zb), on(HALF + s * (HALF - edge(zb) - F), zb), on(HALF + s * 1.2, zt)], 0.8);

  // the opening and the room behind it: floor, left slope, back wall, bed, stove
  const xl = (z) => edge(z) + F, xr = (z) => W - edge(z) - F;
  face(g, "", [on(xl(0), 0), on(xr(0), 0), on(xr(PH), PH), on(xl(PH), PH)], 0.8);
  const back = L - 27;
  marks(g, [[on(xl(0), 0), on(xl(0), 0, back)], [on(xl(0), 0, back), on(29, 0, back)], [on(xl(0), 0, back), on(xl(15), 15, back)]]);
  box(g, [8, L - 22, 22, L - 3, G, G + 6], 1.5, 0.8);
  box(g, [9.5, L - 21, 20.5, L - 16, G + 6, G + 8.5], 1.2, 0.7);
  box(g, [35, L - 11, 43, L - 3, G + 1, G + 11], 1.5, 0.8);
  face(g, "nf lo", [on(37, 3, L - 3), on(41, 3, L - 3), on(41, 8, L - 3), on(37, 8, L - 3)], 0.6);

  // the drop-down wall: a glazed panel hinged along the floor, with a little thickness
  const wall = mk("path", { class: "sil hi" }, g), panes = mk("path", { class: "nf lo" }, g), th = 1.6;
  const pane = (x0, x1, z0, z1) => [[Math.max(x0, xl(z0) + 2), z0], [Math.min(x1, xr(z0) - 2), z0], [Math.min(x1, xr(z1) - 2), z1], [Math.max(x0, xl(z1) + 2), z1]];
  const glass = [pane(0, 25, 3, 35), pane(27.5, 44.5, 3, 35), pane(47, W, 3, 35)];
  const hinge = spring(REST);
  let last = NaN;
  function draw(deg) {
    if (deg === last) return;
    last = deg;
    const a = rad(deg), c = Math.cos(a), s = Math.sin(a);
    const at = (x, z, d) => P(x, L + 2 + z * s - d * c, G + th + z * c + d * s - th * c);
    const ring = [[xl(0), 0], [xr(0), 0], [xr(PH), PH], [xl(PH), PH]];
    wall.setAttribute("d", round(hull(ring.map(([x, z]) => at(x, z, 0)).concat(ring.map(([x, z]) => at(x, z, -th)))), 1));
    panes.setAttribute("d", glass.map((q) => round(q.map(([x, z]) => at(x, z, deg > 60 ? 0 : -th)), 0.8)).join(""));
  }
  const B = register(stage, (dt) => { const m = stepS(hinge, dt); draw(clamp(hinge.x, 0, 90)); return m; });
  bag.add(B.unregister);

  const mid = P(HALF, L + 14, G + 14);
  function aim(p) {
    const d = p ? Math.hypot(p[0] - mid[0], p[1] - mid[1]) : 999, on = d < 130;
    hinge.t = on ? full * clamp(1.25 - d / 88, 0, 1) : REST;
    read.textContent = on ? Math.round(hinge.t) + "°" : "rest";
    B.wake();
  }
  draw(REST);
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { full = v; }, destroy: bag.dispose };
}

hairline({
  name: "aframe",
  means: "An A-frame cabin: the nearer the pointer, the further the glazed front drops down onto the deck to show the room.",
  rules: [1, 3, 5, 6],
  range: [60, 90, 90],
  tour: [[170, 203], [240, 150], [130, 220], null],
  mount,
});
