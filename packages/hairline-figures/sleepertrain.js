/**
 * Sleeper train cabin: a slice of a night train on its wheels and rail, the
 * near side cut away: a made-up lower bunk under the window, a washbasin and
 * mirror in the corner, a suitcase, and the side corridor with its end door.
 * The upper bunk folds down off the wall on its straps as the pointer goes
 * down, and its ladder swings out from under it to the floor. At rest it hangs part way, bright. The slider is how far it folds up.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, ringAt, rings, rrect, seg,
  spring, stepS, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The camera and a few builders: boxes, posts, profiles run along x or y, and outlines on a wall or a top. */
function kit(svg, S, ext, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const post = (p, x, y, r, z0, z1, b = 1) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  const round = (pr, r) => fillet(pr, pr.map(() => r), 4);
  // a convex profile [y, z] run along x, or [x, z] run along y: its silhouette and its near face
  const runX = (s, pr, x0, x1, r = 1) => {
    const q = round(pr, r), at = (x) => q.map(([y, z]) => P(x, y, z));
    put(s, { sil: poly(hull(at(x0).concat(at(x1)))), crease: poly(at(x1)) });
    return s;
  };
  const runY = (s, pr, y0, y1, r = 1) => {
    const q = round(pr, r), at = (y) => q.map(([x, z]) => P(x, y, z));
    put(s, { sil: poly(hull(at(y0).concat(at(y1)))), crease: poly(at(y1)) });
    return s;
  };
  const pts = (d) => d.map((q) => P(...q));
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  const oy = (y, x, z, r) => circ(r, 32).map((q) => P(x + q.u, y, z + q.v));
  return { C, P, front, g, line, box, post, runX, runY, pts, fy, fx, top, oy };
}

/** One number on a spring: map(point) aims it, draw(value) draws it, say(value) names it. */
function drive(bag, stage, svg, read, { rest, map, draw, say }) {
  const sp = spring(rest);
  let last = NaN;
  const show = (t) => { if (t !== last) { last = t; draw(t); } };
  show(rest);
  const L = register(stage, (dt) => { const m = stepS(sp, dt); show(sp.x); return m; });
  bag.add(L.unregister);
  const aim = (p) => {
    sp.t = p ? clamp(map(p), 0, 1) : rest;
    read.textContent = p ? say(sp.t) : "rest";
    L.wake();
  };
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
}

const W = 102, D = 74, HY = 5, HZ = 48, DEEP = 30, X0 = 24, X1 = 98, REST = 0.14;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let up = value;
  const { P, g, line, box, runX, runY, fy, fx, oy, top } = kit(svg, 1.72, [[-3, D + 14, -27], [W, D + 14, -27], [W, -3, 80], [-3, -3, 82], [-3, 50, 82]], 166);
  // the track, the wheels and the frame
  box(g, -3, 30, W + 2, D + 14, -27, -23, 4, 1.4);
  box(g, -3, 73, W + 2, 78, -23, -20, 1, 0.8);
  box(g, -3, -3, W, D, -8, 0, 1.6, 1.4);
  for (const x of [14, 36, 66, 88]) {
    const s = solid(g), c = (y) => oy(y, x, -11, 9);
    put(s, { sil: poly(hull(c(73).concat(c(78)))), crease: poly(oy(78, x, -11, 6)) + poly(oy(78, x, -11, 2)) });
  }
  // the window wall, the end wall under the roof's curve, and the end door
  box(g, -3, -3, W, 0, 0, 80, 0.8, 0.8);
  line(g, fy(0, 34, 22, 88, 45, 4), ""); line(g, fy(0, 37, 25, 85, 42, 3));
  line(g, seg(P(61, 0, 25), P(61, 0, 42)) + poly(hull([[44, 25], [57, 25], [51, 34]].map(([x, z]) => P(x, 0, z)))));
  const wall = fillet([[-3, 0], [-3, 80], [D, 80], [D, 0]], [0.1, 1, 34, 0.1], 12), w = wall.map(([y, z]) => P(0, y, z));
  line(g, poly(hull(w.concat(wall.map(([y, z]) => P(-3, y, z))))), "sil"); line(g, poly(w));
  line(g, fx(0, 54, 0.6, 69, 52, 2), ""); line(g, fx(0, 57, 28, 66, 47, 2) + fx(0, 65, 20, 66.6, 24, 0.5));
  // the washbasin under its mirror
  line(g, fx(0, 6, 36, 22, 60, 5), ""); line(g, fx(0, 8, 38, 20, 58, 4));
  box(g, 0, 3, 18, 25, 0, 25, 2, 1.2);
  line(g, poly(ringAt(P, disc(10, 14, 6.5), 25)), ""); line(g, poly(ringAt(P, disc(10, 14, 2), 23.6)) + fx(18, 5, 3, 13.4, 21) + fx(18, 14.6, 3, 23, 21));
  line(g, seg(P(1.5, 14, 25), P(1.5, 14, 30)) + seg(P(1.5, 14, 30), P(6, 14, 30)), "nf");
  // the lower bunk, made up
  box(g, X0, 1, X1, 29, 0, 11, 1.4, 1);
  line(g, fy(29, X0 + 4, 2, 59, 9) + fy(29, 63, 2, X1 - 4, 9));
  box(g, X0, 1.5, X1 - 0.5, 28.5, 11, 16, 3, 1.4);
  box(g, X0 + 3, 4, X0 + 17, 25, 16, 20, 4, 1.6);
  runX(solid(g), [[1, 12], [1, 18], [29.5, 18], [29.5, 9], [3, 9]], X0 + 24, X1 + 0.5, 1.6);
  line(g, [0, 4].map((d) => seg(P(X0 + 30 + d, 2, 18), P(X0 + 30 + d, 29, 18)) + seg(P(X0 + 30 + d, 29.5, 17), P(X0 + 30 + d, 29.5, 10))).join(""));

  // the upper bunk: straps, board and bedding, turning on the wall
  const bunk = mk("g", {}, g), strapA = line(bunk, "", "nf"), bed = solid(bunk), board = solid(bunk), strapB = line(bunk, "", "nf"), sheet = line(bunk, ""), rungs = line(bunk, "", "nf"), rails = [0, 1].map(() => line(bunk, "", "sil"));
  board.sil.classList.add("hi");
  // the suitcase, the corridor's cut partition and its runner
  box(g, 5, 33, 21, 42, 0, 14, 2, 1); line(g, open([P(10, 37.5, 14), P(10, 37.5, 18), P(16, 37.5, 18), P(16, 37.5, 14)]), "nf");
  line(g, top(0, 4, 56, W - 3, 69, 2), "");
  box(g, 0, 48, 38, 51, 0, 15, 0.8, 0.8); box(g, 66, 48, W, 51, 0, 15, 0.8, 0.8);

  let last = "";
  function draw(t) {
    const key = t.toFixed(4) + up;
    if (key === last) return;
    last = key;
    const a = ((1 - t) * up * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    const q = (d, n) => [HY + d * c - n * s, HZ + d * s + n * c];
    runX(board, [q(0, 0), q(DEEP, 0), q(DEEP, 3), q(0, 3)], X0, X1, 0.8);
    runX(bed, [q(1, 3), q(DEEP - 1.5, 3), q(DEEP - 1.5, 8), q(1, 8)], X0 + 1.5, X1 - 1.5, 1.6);
    // seen from above the bedding covers the board; seen from below the board covers it
    const over = a < 0.68;
    if (over) board.g.after(bed.g); else bed.g.after(board.g);
    const u = (x, d, n) => { const [y, z] = q(d, n); return P(x, y, z); };
    sheet.setAttribute("d", over
      ? poly(rrect(X0 + 5, 4, X0 + 17, DEEP - 4, 3, 4).map((o) => u(o.u, o.v, 8))) + seg(u(X0 + 26, 2, 8), u(X0 + 26, DEEP - 2, 8))
      : poly(rrect(X0 + 5, 4, X1 - 5, DEEP - 4, 2, 4).map((o) => u(o.u, o.v, 0))));
    // the ladder: folded under the board, it swings out and runs down to the floor
    const [ey, ez] = q(DEEP - 1, -1.4), from = Math.PI + a, th = from + (rad(275) - from) * t, len = 26 + 20.5 * t;
    const l = (x, d) => P(x, ey + d * Math.cos(th), ez + d * Math.sin(th));
    rails.forEach((r, k) => { const x = 41 + k * 14; r.setAttribute("d", poly([l(x, 0), l(x + 2, 0), l(x + 2, len), l(x, len)])); });
    rungs.setAttribute("d", [0.2, 0.4, 0.6, 0.8].map((k) => seg(l(43, len * k), l(55, len * k)) + seg(l(43, len * k + 1.6), l(55, len * k + 1.6))).join(""));
    strapA.setAttribute("d", seg(P(X0 + 4, 0, 79), u(X0 + 4, DEEP - 1, 3)));
    strapB.setAttribute("d", seg(P(X1 - 4, 0, 79), u(X1 - 4, DEEP - 1, 3)));
  }
  drive(bag, stage, svg, read, { rest: REST, draw, map: (p) => (p[1] - 70) / 130, say: (t) => Math.round((1 - t) * up) + "°" });
  return { set: (v) => { up = v; draw(REST); }, destroy: bag.dispose };
}

hairline({
  name: "sleepertrain",
  means: "A night train's sleeping compartment cut open: the upper bunk folds down on its straps and its ladder drops to the floor.",
  rules: [1, 3, 5, 6],
  range: [50, 80, 84],
  tour: [[200, 80], [220, 140], [240, 200], null],
  mount,
});
