/**
 * Woodworking shop: two walls with a timber rack on one and a tool board over
 * a bench on the other, a table saw in the middle. The pointer pushes the
 * board through the blade, the cut opening behind it, and draws the planks in
 * the rack along, the nearest shelf most. At rest the board waits, bright,
 * with its first cut made. The slider is how far the board may go.
 *
 * The pattern: one long feed along x, hit on the saw table's fixed plane.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

/** The room's camera and its few builders: boxes, rounds, tubes, wheels, marks on a wall or a top. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const path = (p, pts, cls) => line(p, open(pts.map((q) => P(...q))), cls);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const disc = (x, y, r) => circ(r, 36).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 16).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const tube = (p, pts, r, cls = "sil") => line(p, poly(hull(pts.flatMap((a, k) => ball(a, r[k] ?? r)))), cls);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  // a circle standing in a wall's plane: "x" faces +x, "y" faces +y
  const loop = (ax, x, y, z, r) => circ(r, 40).map((q) => (ax === "x" ? P(x, y + q.u, z + q.v) : P(x + q.u, y, z + q.v)));
  // a tyre on its rim, its near face w in front of (x, y, z)
  const wheel = (p, ax, x, y, z, R, w, rim = 0.6) => {
    const n = ax === "x" ? [x + w, y, z] : [x, y + w, z];
    line(p, poly(hull(loop(ax, x, y, z, R).concat(loop(ax, ...n, R)))), "sil");
    line(p, poly(loop(ax, ...n, R - 0.9)));
    line(p, poly(loop(ax, ...n, R * rim)), "");
    return n;
  };
  // a profile pushed along y, convex
  const slabY = (p, pts, y0, y1, cls = "sil") => line(p, poly(hull(pts.flatMap(([x, z]) => [P(x, y0, z), P(x, y1, z)]))), cls);
  const shift = (el, dx, dy, dz) => { const a = P(0, 0, 0), b = P(dx, dy, dz); el.setAttribute("transform", `translate(${(b[0] - a[0]).toFixed(2)} ${(b[1] - a[1]).toFixed(2)})`); };
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { C, P, front, g, line, path, box, cyl, tube, fy, fx, loop, wheel, slabY, shift };
}

const ZT = 26, BX = 66, BY = 58, LEN = 46, X0 = 56, FULL = 35;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, front, g, line, path, box, cyl, tube, fx, fy } = kit(svg, 1.86, 112, 98, 78);
  let reach = value;

  // the timber rack: two posts with arms, three shelves of planks
  for (const x of [24, 84]) box(g, x, 0, x + 4, 2.4, 6, 74, 0.5, 0.4);
  const shelves = [[34, 3, 66, 5, 83], [50, 5, 83, 2, 62], [66, 2, 60, 4, 84]].map(([z, a, al, b, bl], k) => {
    for (const x of [24, 84]) box(g, x, 2.4, x + 4, 15, z - 3, z, 0.5, 0.4);
    const s = mk("g", {}, g), [c, d, e] = [0, 1, 2].map(() => solid(s));
    return { z, sp: spring(0), last: NaN, draw: (u) => {
      const bar = (o, x0, l, y0, y1, z0, z1) => { const [r, i] = rings(x0 + u, y0, x0 + u + l, y1, 0.6, 0.6); put(o, prism(P, front, r, i, z0, z1)); };
      bar(c, a, al, 3, 8, z, z + 3); bar(d, b, bl, 8.6, 14, z, z + 3); bar(e, a + 6 + k * 4, al - 12, 4, 12, z + 3, z + 6);
    } };
  });

  // the tool board: a hand saw, a square, three chisels
  line(g, fx(0, 34, 40, 92, 70, 1.4), "");
  line(g, poly([[40, 63], [66, 60], [66, 53], [40, 59]].map(([y, z]) => P(0, y, z))), "");
  line(g, fx(0, 66, 51, 74, 63, 3), ""); line(g, fx(0, 68.4, 54, 71.6, 60, 1.4));
  for (const [k, y] of [80, 84.5, 89].entries()) { path(g, [[0, y, 50 - k * 2], [0, y, 58]], "nf"); line(g, fx(0, y - 1.2, 58, y + 1.2, 65, 1), ""); }
  path(g, [[0, 40, 53], [0, 40, 44], [0, 56, 44]], "nf");
  // the bench, with a shelf, a vise and a plane on it
  for (const y of [35, 88]) box(g, 1, y, 16, y + 4, 0, 23, 0.8, 0.5);
  box(g, 1, 36, 16, 91, 7, 9.4, 0.8, 0.5);
  box(g, 0, 32, 19, 95, 23, 27, 1.2);
  box(g, 5, 42, 11, 58, 27, 29.4, 1); tube(g, [[8, 45, 31], [8, 47, 33]], 1.4); box(g, 6, 50, 10, 53, 29.4, 33, 0.8, 0.5);
  box(g, 19.6, 74, 22.6, 86, 16, 27, 0.8, 0.5); tube(g, [[23, 80, 20], [27, 80, 20]], 0.9); tube(g, [[27, 76, 20], [27, 84, 20]], 0.6);

  // the roller stand the board runs on to, then the saw: cabinet, table, fence, hand wheel
  for (const y of [49, 66]) box(g, 33, y, 36, y + 3, 0, 22, 0.6, 0.4);
  box(g, 30, 46, 39, 71, 0, 2, 1); tube(g, [[34.5, 48, 23.8], [34.5, 69, 23.8]], 2);
  box(g, 52, 42, 88, 74, 0, 20, 2);
  line(g, poly(circ(5.4, 32).map((q) => P(64 + q.u, 74, 11 + q.v))), ""); line(g, poly(circ(1.4, 16).map((q) => P(64 + q.u, 74, 11 + q.v))));
  line(g, fy(74, 75, 5, 84, 16, 1));
  box(g, 46, 36, 94, 80, 20, ZT - 2, 2, 1.2);
  box(g, 46, 39, 94, 42.5, ZT - 2, ZT + 2, 0.8, 0.6);
  const board = solid(g), kerf = line(g, "", "sil");
  board.sil.classList.add("hi");
  // the blade's teeth, as much of it as stands over the board
  const teeth = [];
  for (let i = 0; i <= 44; i++) { const a = Math.PI * (0.08 + 0.84 * i / 44), r = i % 2 ? 13 : 11.2; teeth.push(P(BX + r * Math.cos(a), BY, ZT - 1 + r * Math.sin(a))); }
  line(g, poly(teeth), "sil");
  line(g, open(circ(4, 32).filter((q) => q.v >= 0.5).map((q) => P(BX + q.u, BY, ZT - 1 + q.v))));
  // offcuts on the floor
  box(g, 88, 84, 106, 89, 0, 3, 0.6, 0.6); box(g, 84, 90, 100, 94.5, 0, 3, 0.6, 0.6); box(g, 90, 86.5, 103, 92, 3, 6, 0.6, 0.6);

  const feed = spring(0);
  let last = NaN;
  function draw() {
    for (const s of shelves) if (s.sp.x !== s.last) s.draw(s.last = s.sp.x);
    if (feed.x === last) return;
    const x = X0 - (last = feed.x), [r, i] = rings(x, 45, x + LEN, 72, 0.8, 0.9);
    put(board, prism(P, front, r, i, ZT - 2, ZT + 1));
    kerf.setAttribute("d", poly([[x, BY - 0.8], [BX - 8, BY - 0.4], [BX - 8, BY + 0.4], [x, BY + 0.8]].map(([a, b]) => P(a, b, ZT + 1))));
  }
  const B = register(stage, (dt) => { let m = stepS(feed, dt); for (const s of shelves) if (stepS(s.sp, dt)) m = true; draw(); return m; });
  bag.add(B.unregister);
  function aim(p) {
    const t = p ? clamp((98 - unproj(C, p[0], p[1], ZT)[0]) / 48, 0.25, 1) : 0;
    feed.t = t * FULL * reach;
    for (const s of shelves) s.sp.t = p ? (12 + 12 * t) * reach * clamp(1.25 - Math.abs(p[1] - P(54, 8, s.z)[1]) / 190, 0.75, 1) : 0;
    read.textContent = p ? Math.round(feed.t * 4) + " cm" : "rest";
    B.wake();
  }
  draw(); aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "woodworkshop",
  means: "A woodworking shop: the pointer feeds a board through the table saw and draws the planks along their rack.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.9, 1],
  tour: [[230, 190], [200, 180], [170, 170], null],
  mount,
});
