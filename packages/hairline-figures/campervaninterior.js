/**
 * Campervan interior: a van with its near side cut away: a bed across the
 * back with pillows, a galley with a hob and sink along the far wall, and a
 * round table, behind a cab with windscreen and lamps. The pop-up roof
 * rises on its rear hinge as the pointer goes up, drawing out its canvas. At
 * rest it stands a little open, bright. The slider is how high it may go.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, seg,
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

const W = 54, FL = 18, TOP = 73, LEN = 92, REST = 0.16;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let cap = value;
  const { P, g, line, box, post, runX, runY, pts, fy, fx, top, oy } = kit(svg, 1.74, [[0, 0, TOP], [0, W, 0], [141, W, 4], [141, 0, 30], [94, 0, TOP + 50], [94, W, TOP + 50]], 168);
  const ring = (y, x, z, r) => poly(oy(y, x, z, r));
  const wheel = (x) => {
    const c = (y, r) => oy(y, x, 13, r);
    line(g, poly(c(W, 15.6)), "");
    put(solid(g), { sil: poly(hull(c(W - 5, 13).concat(c(W + 1, 13)))), crease: poly(c(W + 1, 8)) + poly(c(W + 1, 2.4)) });
  };
  // the floor, the far wall with its windows, and the back wall
  runY(solid(g), [[0, 11], [100, 11], [100, FL], [0, FL]], 0, W, 1);
  box(g, 0, 0, 98, 2, FL, TOP, 0.8, 0);
  for (const [a, b] of [[10, 42], [52, 88]]) { line(g, fy(2, a, 45, b, 66, 4), ""); line(g, fy(2, a + 2, 47, b - 2, 64, 3)); }
  box(g, 0, 0, 3, W, FL, TOP, 0.8, 0.8);
  line(g, fx(3, 9, 44, 45, 66, 4), "");
  // the bed across the back
  box(g, 3, 2, 46, W - 2, FL, 29, 1.2, 1);
  line(g, fy(W - 2, 7, 20.5, 23, 27) + fy(W - 2, 26, 20.5, 42, 27));
  box(g, 3, 2.5, 46, W - 2, 29, 35, 3, 1.4);
  for (const y of [5, 29]) box(g, 5, y, 16, y + 20, 35, 39, 4, 1.6);
  runY(solid(g), [[24, 33], [24, 37], [47, 37], [47, 27], [26, 27]], 2, W - 1, 1.6);
  line(g, seg(P(29, 2, 37), P(29, W - 1, 37)));
  // the galley: cupboards, hob, sink and tap
  box(g, 51, 2, 92, 29, FL, 38, 1.4, 1.2);
  line(g, [52.5, 65.8, 79].map((x) => fy(29, x, 20, x + 11.4, 35.6)).join(""));
  line(g, top(38, 54, 10, 71, 26, 2) + [58.6, 66.6].map((x) => poly(ringAt(P, disc(x, 18, 3.2), 38))).join(""), "");
  line(g, top(38, 75, 11, 89, 26, 4), ""); line(g, top(38, 77, 13, 87, 24, 3));
  line(g, open(pts([[82, 8, 38], [82, 8, 46], [82, 14, 46], [82, 14, 44]])), "nf");
  // the table on its post
  post(g, 64, 42, 4.4, FL, 19.4, 0); post(g, 64, 42, 1.4, 19, 32, 0); post(g, 64, 42, 9, 32, 34, 1.2);

  // the cab: body, glasshouse, door, windscreen and lamps
  runY(solid(g), [[94, 8], [94, 44], [119, 44], [137, 37], [141, 30], [141, 8]], 0, W, 2);
  runY(solid(g), [[94, 43], [94, TOP], [105, TOP], [121, 43]], 1, W - 1, 1.2);
  line(g, poly(fillet(pts([[97, W - 1, 45.5], [97, W - 1, 69], [104.2, W - 1, 69], [115.6, W - 1, 45.5]]), [2, 2, 2, 2], 3)), "");
  const ws = (t, y) => P(105 + 16 * t + 0.3, y, TOP - 30 * t);
  line(g, poly(fillet([ws(0.16, 5), ws(0.16, W - 5), ws(0.9, W - 4), ws(0.9, 4)], [4, 4, 4, 4], 4)), "");
  line(g, seg(P(97, W, 16), P(97, W, 42)) + seg(P(99, W, 38), P(104, W, 38)));
  for (const y of [9, W - 9]) { line(g, poly(circ(4.6, 28).map((q) => P(141, y + q.u, 26 + q.v))), ""); line(g, poly(circ(2.6, 24).map((q) => P(141, y + q.u, 26 + q.v)))); }
  line(g, fx(141, 18, 23, W - 18, 29, 2) + seg(P(141, 20, 26), P(141, W - 20, 26)));
  box(g, 139, 1, 144, W - 1, 8, 14, 2, 1);
  // the near sill and back post that stay after the cut
  runY(solid(g), [[0, 8], [95, 8], [95, 22], [0, 22]], W - 2, W, 1);
  runY(solid(g), [[0, 20], [3, 20], [3, TOP], [0, TOP]], W - 2, W, 0.6);
  wheel(24); wheel(117);
  // the fixed roof, then the canvas and the lid that rise off it
  box(g, 0, 0, 107, W, TOP, TOP + 4, 4, 1.6);
  const Z = TOP + 4, HX = 5;
  const end = line(g, "", ""), side = line(g, "", ""), folds = line(g, ""), lid = solid(g);
  lid.sil.classList.add("hi");

  let last = "";
  function draw(t) {
    const key = t.toFixed(4) + cap;
    if (key === last) return;
    last = key;
    const a = (t * cap * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    const u = (d, n) => [HX + d * c - n * s, Z + 0.6 + d * s + n * c], F = LEN - 4, [fxx, fz] = u(F, 0);
    end.setAttribute("d", poly([P(HX + F, 5, Z), P(HX + F, W - 5, Z), P(fxx, W - 5, fz), P(fxx, 5, fz)]));
    side.setAttribute("d", poly([P(HX, W - 5, Z), P(HX + F, W - 5, Z), P(fxx, W - 5, fz)]));
    const b = (x, k) => { const [tx, tz] = u(x, 0); return [HX + x + (tx - HX - x) * k, Z + (tz - Z) * k]; };
    const on = (x, k) => { const [X, zz] = b(x, k); return P(X, W - 5, zz); };
    const ef = (y, k) => { const [X, zz] = b(F, k); return P(X, y, zz); };
    folds.setAttribute("d", [1 / 3, 2 / 3].map((k) => open([P(HX, W - 5, Z), on(F, k), ef(5, k)])).join("")
      + poly(fillet([on(52, 0.2), on(78, 0.2), on(78, 0.8), on(52, 0.72)], [2, 2, 2, 2], 3)));
    runY(lid, [u(-2, 0), u(LEN, 0), u(LEN - 3, 5), u(2, 5)], 2, W - 2, 1.4);
  }
  drive(bag, stage, svg, read, { rest: REST, draw, map: (p) => (190 - p[1]) / 100, say: (t) => Math.round(t * cap * 4.6) + " cm" });
  return { set: (v) => { cap = v; draw(REST); }, destroy: bag.dispose };
}

hairline({
  name: "campervaninterior",
  means: "A campervan with its side cut away to show bed, galley and table: the pop-up roof rises on its canvas as the pointer goes up.",
  rules: [1, 3, 5, 6],
  range: [16, 28, 30],
  tour: [[150, 190], [220, 130], [240, 75], null],
  mount,
});
