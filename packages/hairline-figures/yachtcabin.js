/**
 * Yacht cabin: a motor yacht whose whole deck, with its wheelhouse, hatch and
 * bow rail, lifts clear of the hull to show the rooms below: galley at the
 * stern, saloon with settees round a table, and the berth in the bow. The
 * deck rises as the pointer goes up and settles shut as it goes down. At
 * rest it floats over its guides, its edge bright. The slider is the reach.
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

const L = 164, RIM = 25, FL = 15, REST = 0.8;
/** Half the beam at x: full aft, drawn in to the bow. */
const half = (x, w = 25, tip = L) => (x < 70 ? w * (0.88 + 0.12 * Math.sin((x / 70) * (Math.PI / 2))) : w * Math.pow(Math.max(0, 1 - ((x - 70) / (tip - 70)) ** 2), 0.62));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let cap = value;
  const { P, g, line, box, post, pts, top } = kit(svg, 1.84, [[0, 22, 0], [0, -22, RIM], [L, 0, 10], [100, 24, 0], [30, -14, RIM + 72], [60, -14, RIM + 72]], 168);
  // one side of a hull line, stern to tip: w the half beam, x0 and tip its ends
  const edge = (side, w, x0, tip) => Array.from({ length: 41 }, (_, i) => { const x = tip - (tip - x0) * (1 - i / 40) ** 1.7; return [x, side * half(x, w, tip)]; });
  const loop = (w, x0, tip) => edge(1, w, x0, tip).concat(edge(-1, w, x0, tip).reverse());
  const lay = (ps, z) => ps.map(([x, y]) => P(x, y, z));
  const WL = loop(19, 4, L - 15), SH = loop(25, 0, L), IN = loop(22, 3, L - 5);

  // the water's edge, the hull, and the well inside it
  line(g, poly(lay(loop(25, -5, L - 4), 0)) + poly(lay(loop(32, -12, L + 8), 0)));
  const shell = poly(hull(lay(WL, 0).concat(lay(SH, RIM))));
  line(g, shell, "sil");
  line(g, poly(lay(IN, RIM)), "");
  line(g, open(lay([[3, 12]].concat(edge(-1, 22, 3, L - 5).slice(0, 30)), FL)));
  // the galley, aft on the far side
  box(g, 3, -5, 12, 7, FL, 21, 1, 0.8);
  box(g, 8, -19, 48, -8, FL, 30, 1.4, 1);
  line(g, top(30, 12, -17, 26, -10, 1.6) + [16, 22].map((x) => poly(ringAt(P, disc(x, -13.5, 2.4, 20), 30))).join("") + top(30, 31, -17, 44, -10, 3), "");
  // the saloon: a settee each side of the table
  box(g, 54, -20, 94, -16, FL, 29, 1.6, 0.9); box(g, 54, -17, 94, -8, FL, 21.5, 2, 1);
  line(g, [67.3, 80.6].map((x) => seg(P(x, -16, 21.5), P(x, -8, 21.5))).join(""));
  post(g, 74, 2, 1.6, FL, 26, 0);
  { const s = solid(g), o = (r, b) => rrect(60 + b, -4 + b, 88 - b, 8 - b, r - b, 8); put(s, { sil: poly(hull(ringAt(P, o(6, 0), 26).concat(ringAt(P, o(6, 0), 27.6)))), crease: poly(ringAt(P, o(6, 1.4), 27.6)) }); }
  box(g, 54, 12, 94, 20, FL, 23, 2, 1);
  // the bulkhead, its doorway, and the berth shaped to the bow
  box(g, 98, -18, 100, -5, FL, 29, 0.6, 0);
  const berth = loop(20, 3, L - 9).filter(([x]) => x > 104), quilt = loop(18, 3, L - 12).filter(([x]) => x > 119);
  line(g, poly(hull(lay(berth, 18).concat(lay(berth, 25)))), "sil"); line(g, poly(lay(quilt, 25.4)));
  for (const y of [-13, 2]) box(g, 106, y, 115, y + 11, 25, 28, 3, 1.2);
  box(g, 98, 7, 100, 20, FL, 29, 0.6, 0);
  // the near side of the hull, over whatever stands behind it
  const nearIn = edge(1, 22, 3, L - 5), nearOut = edge(1, 25, 0, L);
  line(g, poly(lay(nearIn, RIM).concat([P(L, 0, RIM)], lay(edge(1, 19, 4, L - 15).reverse(), 0), [P(0, 22, RIM)])), "fo");
  line(g, open(lay(nearIn, RIM)), "nf"); line(g, open(lay(nearOut, RIM)), "nf"); line(g, open([P(0, 22, RIM), ...lay(edge(1, 19, 4, L - 15), 0), P(L, 0, RIM)]), "nf sil");
  const on = (x, z) => P(x, half(x, 19 + (6 * z) / RIM), z);
  line(g, open(Array.from({ length: 31 }, (_, i) => on(3 + i * 4.6, 19))));
  for (const x of [22, 40, 58, 76, 94]) line(g, poly(circ(1, 20).map((q) => on(x + q.u * 4.4, 11.5 + q.v * 3))), "");

  // the guides, then the deck that lifts: plate, wheelhouse, hatch, rail
  const ties = line(g, "", "nf dash"), lift = mk("g", {}, g), Z = RIM;
  const plate = solid(lift);
  put(plate, { sil: poly(hull(lay(SH, Z).concat(lay(SH, Z + 3)))), crease: poly(lay(IN, Z + 3)) });
  plate.sil.classList.add("hi");
  line(lift, top(Z + 3, 4, -16, 21, 16, 4), ""); box(lift, 5, -14, 11, 14, Z + 3, Z + 8, 2, 1);
  const cabin = (x0, x1, y, z0, X0, X1, Y, z1, r) => {
    const s = solid(lift), a = rrect(x0, -y, x1, y, r, 7), b = rrect(X0, -Y, X1, Y, r - 1, 7), c = rrect(X0 + 1.5, 1.5 - Y, X1 - 1.5, Y - 1.5, r - 2.5, 7);
    put(s, { sil: poly(hull(ringAt(P, a, z0).concat(ringAt(P, b, z1)))), crease: poly(ringAt(P, c, z1)) });
    // glass: panes on the near side and across the front, on the leaning walls
    const sd = (u, t) => P(x0 + (X0 - x0) * t + u * (x1 - x0 + (X1 - X0 - x1 + x0) * t), y + (Y - y) * t, z0 + (z1 - z0) * t);
    const fr = (v, t) => P(x1 + (X1 - x1) * t, (2 * v - 1) * (y + (Y - y) * t), z0 + (z1 - z0) * t);
    const pane = (f, a0, a1) => poly(fillet([f(a0, 0.25), f(a1, 0.25), f(a1, 0.82), f(a0, 0.82)], [1.6, 1.6, 1.6, 1.6], 3));
    line(lift, pane(sd, 0.09, 0.34) + pane(sd, 0.38, 0.62) + pane(sd, 0.66, 0.87) + pane(fr, 0.16, 0.47) + pane(fr, 0.53, 0.84), "");
  };
  cabin(26, 106, 16, Z + 3, 30, 88, 13, Z + 17, 5);
  box(lift, 27, -15, 84, 15, Z + 17, Z + 19, 5, 1.6);
  post(lift, 120, 0, 6, Z + 3, Z + 4.6, 1.4);
  const rail = (side) => edge(side, 23, 0, L - 3).filter(([x]) => x > 108), near = rail(1), far = rail(-1);
  line(lift, open(lay(far.concat(near.slice().reverse()), Z + 11)), "nf");
  line(lift, [far, near].flatMap((r) => [0, 6, 12, 18].map((i) => r[i]).filter(Boolean)).map(([x, y]) => seg(P(x, y, Z + 3), P(x, y, Z + 11))).join(""), "nf");

  let last = "";
  function draw(t) {
    const key = t.toFixed(4) + cap;
    if (key === last) return;
    last = key;
    const h = t * cap, dy = P(0, 0, h)[1] - P(0, 0, 0)[1];
    lift.setAttribute("transform", `translate(0 ${dy.toFixed(2)})`);
    ties.setAttribute("d", [[0.6, 21.5], [0.6, -21.5], [L, 0]].map(([x, y]) => seg(P(x, y, RIM), P(x, y, RIM + h))).join(""));
  }
  drive(bag, stage, svg, read, { rest: REST, draw, map: (p) => (230 - p[1]) / 140, say: (t) => Math.round(t * cap * 5) + " cm" });
  return { set: (v) => { cap = v; draw(REST); }, destroy: bag.dispose };
}

hairline({
  name: "yachtcabin",
  means: "A motor yacht whose deck lifts off the hull as the pointer goes up, showing the galley, the saloon and the berth in the bow.",
  rules: [1, 3, 5, 6],
  range: [40, 54, 58],
  tour: [[150, 220], [230, 160], [200, 90], null],
  mount,
});
