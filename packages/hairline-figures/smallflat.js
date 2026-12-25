/**
 * Studio flat: an open-top cutaway of one small room. A kitchenette runs
 * along the back wall under a window, a little table stands on a round rug,
 * and against the side wall a tall cabinet holds a wall bed, folded up. The
 * nearer the pointer comes to the bed's floor space, the further the bed
 * swings down on its hinge, until it lies flat with its pillows showing. At
 * rest the bed is up and bright. The slider is how far the pull reaches.
 *
 * The pattern: one spring, the fold angle, read from the pointer's distance
 * to the bed's footprint on the floor, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, ringAt, rings, spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

const BY0 = 26, BY1 = 58, L = 40, T = 6, HX = 1, HZ = 6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, at = null;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-3, -3, -3], [103, -3, -3], [103, 73, -3], [-3, 73, -3], [-3, -3, 50]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.7) => { const s = solid(g), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const face = (pts, cls = "") => mk("path", { class: cls, d: poly(fillet(pts.map((q) => P(...q)), pts.map(() => 0.6), 2)) }, g);
  const line = (pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, g);
  const disc = (x, y, r, z, cls = "nf lo") => mk("path", { class: cls, d: poly(ringAt(P, circ(r, 18).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), z)) }, g);

  box(-3, -3, 103, 73, -3, 0, 2.4, 1.2);
  box(0, -3, 103, 0, 0, 32, 0.6, 0.5);
  box(-3, -3, 0, 73, 0, 32, 0.6, 0.5);
  // the window over the sink: frame, glass, glazing bars, sill
  face([[60, 0, 17], [84, 0, 17], [84, 0, 29], [60, 0, 29]]);
  face([[61.5, 0, 18.5], [82.5, 0, 18.5], [82.5, 0, 27.5], [61.5, 0, 27.5]], "nf lo");
  line([[72, 0, 18.5], [72, 0, 27.5]]);
  box(58.5, 0, 85.5, 2.2, 15.8, 17, 0.4, 0.3);
  // the kitchenette: tall fridge, a counter with sink and two rings, a wall cupboard
  box(32, 0, 44, 11, 0, 30, 1.2, 0.8);
  line([[32.5, 11, 18], [43.5, 11, 18]]); line([[41.5, 11, 20.5], [41.5, 11, 25]]);
  box(44, 0, 98, 12, 0, 13, 1, 0.8);
  mk("path", { class: "nf lo", d: poly(ringAt(P, rings(65, 2.5, 78, 9.5, 1.6, 0.5)[0], 13)) }, g);
  line([[71.5, 1.5, 13], [71.5, 1.5, 16], [71.5, 4, 16]], "nf");
  disc(86, 6, 2.6, 13); disc(93, 6, 2.2, 13);
  for (const x of [57, 82]) line([[x, 12, 1], [x, 12, 11.5]]);
  box(86, 0, 98, 7, 20, 30, 0.8, 0.6);
  // the bed cabinet: its far side, then the bed, then its near side and top
  box(0, BY0 - 4, 7.6, BY0, 0, 50, 0.6, 0.5);
  const bed = mk("g", {}, g);
  const sil = mk("path", { class: "sil hi" }, bed), cr = mk("path", { class: "nf lo" }, bed);
  box(0, BY1, 7.6, BY1 + 4, 0, 50, 0.6, 0.5);
  box(0, BY0 - 4, 7.6, BY1 + 4, 46, 50, 0.6, 0.5);
  // the rug, the table and its stool
  disc(70, 48, 15, 0);
  const ring = (x, y, r) => circ(r, 20).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  put(solid(g), prism(P, front, ring(68, 44, 1.2), ring(68, 44, 0.6), 0, 11));
  put(solid(g), prism(P, front, ring(68, 44, 8), ring(68, 44, 7.2), 11, 12.4));
  put(solid(g), prism(P, front, ring(80, 56, 4), ring(80, 56, 3.3), 0, 7));

  // a point on the bed: u along its length, t through its thickness, at y
  const W = (a, u, t, y) => { const s = Math.sin(rad(a)), c = Math.cos(rad(a)); return P(HX + u * s + t * c, y, HZ + u * c - t * s); };
  const quad = (a, u0, u1, t, cls) => poly([W(a, u0, t, BY0 + 2), W(a, u1, t, BY0 + 2), W(a, u1, t, BY1 - 2), W(a, u0, t, BY1 - 2)]);
  const ang = spring(0);
  let last = NaN;
  function draw() {
    const a = ang.x;
    if (a === last) return;
    last = a;
    const pts = [];
    for (const u of [0, L]) for (const t of [0, T]) for (const y of [BY0, BY1]) pts.push(W(a, u, t, y));
    sil.setAttribute("d", poly(hull(pts)));
    // flat side up shows the mattress, pillows and the turned cover; folded, the panel and its pull
    cr.setAttribute("d", a > 45
      ? quad(a, 1.5, L - 1.5, 0) + quad(a, 2.5, 8.5, 0) + open([W(a, 14, 0, BY0 + 2), W(a, 14, 0, BY1 - 2)])
      : quad(a, 2, L - 2, T) + open([W(a, L - 5, T, BY0 + 12), W(a, L - 5, T, BY1 - 12)]));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);
  function aim(p) {
    at = p;
    let d = 1e3;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0);
      d = Math.hypot(Math.max(0 - x, 0, x - L), Math.max(BY0 - y, 0, y - BY1));
    }
    ang.t = p ? 90 * clamp(1.25 - d / reach, 0, 1) : 0;
    read.textContent = p ? Math.round(ang.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(at); }, destroy: bag.dispose };
}

hairline({
  name: "smallflat",
  means: "A studio flat cut open: a kitchenette, a table, and a wall bed that folds down as the pointer nears its floor space.",
  rules: [1, 3, 5, 8],
  range: [30, 50, 80],
  tour: [[146, 180], [222, 230], [150, 150], null],
  mount,
});
