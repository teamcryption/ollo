/**
 * Tiny house: a narrow gabled house on a two-axle trailer, with a drawbar and
 * jockey wheel at one end and a door, steps and a round window in the gable
 * at the other. A side room is fitted in the long wall: the nearer the
 * pointer is to it, the further it slides out. At rest it is part way out,
 * its outline bright. The slider is how far it can go.
 *
 * The pattern: one slide, a spring; the hit is the distance from the rest pose.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, poly, prism, proj, rad, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 96, Y1 = 36, G = 11, TOP = G + 36, RH = 17, REST = 3, MY = Y1 / 2;
const A0 = 6, A1 = 49, AZ0 = G + 1, AZ1 = G + 29;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let far = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-30, MY, 0], [X1 + 16, 0, 0], [X1 + 14, 26, 0], [A0, Y1 + 42, AZ0], [0, MY, TOP + RH + 3], [X1, Y1, 0]], 200, 164);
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
  const disc = (x, y, z, r, n = 28) => Array.from({ length: n }, (_, i) => P(x + r * Math.cos(i / n * 2 * Math.PI), y, z + r * Math.sin(i / n * 2 * Math.PI)));
  const wheel = (x, y, r, w) => {
    mk("path", { class: "sil", d: poly(hull(disc(x, y - w, r, r).concat(disc(x, y, r, r)))) }, g);
    mk("path", { class: "nf lo", d: poly(disc(x, y, r, r * 0.55)) + poly(disc(x, y, r, r * 0.18, 10)) }, g);
  };
  // the drawbar, its jockey wheel, and the trailer bed
  wheel(-20, MY + 1.5, 3.6, 3);
  box(g, [-21.5, MY - 1.5, -18.5, MY + 1.5, 6, 16], 1, 0.6);
  box(g, [-30, MY - 2, 2, MY + 2, 6, 9], 1, 0.6);
  box(g, [-2, -1, X1 + 2, Y1 + 1, 7, G], 1.5, 0.8);

  // the house: walls and gable end, then the near roof slope over them
  face(g, "sil", [[0, Y1, G], [X1, Y1, G], [X1, 0, G], [X1, 0, TOP], [X1, MY, TOP + RH], [0, MY, TOP + RH], [0, Y1, TOP]], 1);
  marks(g, [[[X1, Y1, G], [X1, Y1, TOP]]]);
  const onY = (a, b, s, t) => face(g, "nf lo", [[a, Y1, s], [b, Y1, s], [b, Y1, t], [a, Y1, t]], 1);
  const onX = (a, b, s, t) => face(g, "nf lo", [[X1, a, s], [X1, b, s], [X1, b, t], [X1, a, t]], 1);
  onY(60, 86, G + 15, G + 28);
  marks(g, [[[73, Y1, G + 15], [73, Y1, G + 28]]]);
  onX(6, 18, G, G + 25); onX(22, 32, G + 13, G + 25);
  mk("path", { class: "nf lo", d: poly(Array.from({ length: 24 }, (_, i) => P(X1, MY + 3.6 * Math.cos(i * Math.PI / 12), TOP + 4 + 3.6 * Math.sin(i * Math.PI / 12)))) }, g);
  // the roof: a slab along the ridge and down to the near eave
  const o = 3, ez = TOP - RH * o / MY, r = TOP + RH, t = 2.6;
  const prof = [[-o, ez], [MY, r], [Y1 + o, ez], [Y1 + o, ez + t], [MY, r + t], [-o, ez + t]];
  mk("path", { class: "sil", d: round([[-o, MY, r + t], [X1 + o, MY, r + t], [X1 + o, Y1 + o, ez + t], [X1 + o, Y1 + o, ez], [-o, Y1 + o, ez], [-o, Y1 + o, ez + t]].map(pt), 1) }, g);
  face(g, "sil", prof.map(([y, z]) => [X1 + o, y, z]), 0.6);
  const down = (x, k) => [x, lerp(MY, Y1 + o, k), lerp(r, ez, k) + t];
  marks(g, [12, 24, 36, 48, 60, 72, 84].map((x) => [down(x, 0.03), down(x, 0.97)]));
  marks(g, [[down(-o + 1, 1), down(X1 + o - 1, 1)]]);

  // two wheels under one mudguard, and steps up to the door
  wheel(62, Y1 + 5, 8, 6);
  wheel(80, Y1 + 5, 8, 6);
  box(g, [52, Y1, 90, Y1 + 6, 16.5, 18.5], 1, 0.6);
  for (const [d, z] of [[6, 7], [12, 3.5]]) box(g, [X1 + 2 + d - 6, 5, X1 + 2 + d, 19, 0, z], 0.8, 0.6);

  // the side room: the frame in the wall, the room's walls and window, and its flat roof
  onY(A0 - 1.5, A1 + 1.5, AZ0 - 1, AZ1 + 2);
  const room = solid(g), glass = mk("path", { class: "nf lo" }, g), lid = solid(g);
  room.sil.classList.add("hi");
  const slide = spring(REST);
  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    const y = Y1 + v, body = rings(A0, Y1 - 0.5, A1, y, 0.8, 0.2), top = rings(A0 - 1, Y1 - 0.5, A1 + 1, y + 1, 0.8, 0.4);
    put(room, prism(P, front, body[0], body[1], AZ0, AZ1));
    put(lid, prism(P, front, top[0], top[1], AZ1, AZ1 + 1.8));
    const win = [[A0 + 6, AZ0 + 8], [A1 - 6, AZ0 + 8], [A1 - 6, AZ1 - 4], [A0 + 6, AZ1 - 4]].map(([x, z]) => P(x, y, z));
    const m = (A0 + A1) / 2, side = v > 12 ? round([[Y1 + 4, AZ0 + 8], [y - 4, AZ0 + 8], [y - 4, AZ1 - 4], [Y1 + 4, AZ1 - 4]].map(([q, z]) => P(A1, q, z)), 0.8) : "";
    glass.setAttribute("d", round(win, 1) + seg(P(m, y, AZ0 + 8), P(m, y, AZ1 - 4)) + side);
  }
  const B = register(stage, (dt) => { const m = stepS(slide, dt); draw(Math.max(1.5, slide.x)); return m; });
  bag.add(B.unregister);

  const mid = P((A0 + A1) / 2, Y1 + 12, (AZ0 + AZ1) / 2);
  function aim(p) {
    const d = p ? Math.hypot(p[0] - mid[0], p[1] - mid[1]) : 999, on = d < 190;
    slide.t = on ? far * clamp(1.2 - d / 120, 0.05, 1) : REST;
    read.textContent = on ? Math.round(slide.t * 4) + " cm" : "rest";
    B.wake();
  }
  draw(REST);
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { far = v; }, destroy: bag.dispose };
}

hairline({
  name: "tinyhouse",
  means: "A tiny house on a two-axle trailer: the nearer the pointer is to the side room, the further it slides out of the wall.",
  rules: [1, 3, 5, 6],
  range: [22, 38, 42],
  tour: [[139, 180], [200, 190], [270, 180], null],
  mount,
});
