/**
 * Auction house: an auctioneer at the rostrum with a gavel, the lot on its
 * easel, and two rows of bidders. The paddles go up round the pointer and
 * fall off with distance; at rest one bidder holds a paddle high and the
 * others are half-way to making up their minds. The slider is how far the
 * bidding spreads.
 *
 * The pattern: a field with a falloff, one spring per paddle; the hit is on
 * the plane of the bidders' shoulders, which never moves.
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
const ROWS = [64, 101], COLS = [16, 48, 80], FAV = 0, UP = 60, DOWN = 19;
const REST = [1, 0.12, 0, 0.1, 0, 0.25];

function mount({ stage, svg, read }, value) {
  const bag = disposer(), W = 118, D = 102;
  let reach = value;
  const { C, P, g, line, pane, rod, box, fx, ox, cyl, ball } = kit(svg, 2, W, D, 0, false, [[8, 24, 52], [14, 70, 62]]);

  // the platform, the auctioneer, the rostrum and the gavel on its block
  box(g, 0, 2, 38, 100, 0, 5, 3, 1.2);
  cyl(g, 9, 24, 6.6, 5, 38, 1.6);
  ball(g, 9, 24, 45, 5, "sil");
  box(g, 18, 12, 30, 36, 5, 31, 1.6, 0.9);
  line(g, fx(30, 15, 9, 33, 27.5, 1.2));
  box(g, 15, 9, 33, 39, 31, 34, 2, 1);
  cyl(g, 25, 19, 5, 34, 36, 0.8);
  line(g, poly(hull([P(25, 20, 39.6), P(25, 34, 38), P(25, 34, 36), P(25, 20, 37.6)])), "sil");
  line(g, poly(hull([...ox(21, 19, 39, 3), ...ox(29, 19, 39, 3)])), "sil");
  line(g, poly(ox(29, 19, 39, 3)));

  // the lot: a framed landscape on an easel
  rod(g, [[14, 69, 60], [4, 69, 5]], "nf sil");
  rod(g, [[15, 67, 62], [17, 56, 5]], "nf sil");
  rod(g, [[15, 71, 62], [17, 82, 5]], "nf sil");
  box(g, 14, 52, 20, 86, 18, 20.5, 1, 0.5);
  box(g, 15, 49, 18, 89, 20.5, 53, 1, 0.6);
  line(g, fx(18, 52.5, 24, 85.5, 49.5, 0.6), "");
  rod(g, [[18, 52.5, 30], [18, 61, 41], [18, 67, 33], [18, 73, 38], [18, 85.5, 28]], "nf lo");
  line(g, poly(ox(18, 77, 43.5, 2.8)));

  // the bidders, each on a chair, a paddle in the near hand
  const bids = [];
  for (const x of ROWS) for (const y of COLS) {
    const el = mk("g", {}, g);
    for (const [u, v] of [[-6, 7], [6, -7], [6, 7]]) rod(el, [[x + u, y + v, 0], [x + u, y + v, 10]], "nf");
    box(el, x - 8, y - 8.5, x + 8, y + 8.5, 9, 12, 2, 0.9);
    cyl(el, x - 1, y, 6, 12, 28, 1.6);
    ball(el, x - 1, y, 33.6, 4.8, "sil");
    box(el, x + 6, y - 8.5, x + 8.4, y + 8.5, 12, 25, 1.1, 0.6);
    const arm = line(el, "", "nf sil"), rim = line(el, "", "sil"), face = line(el, "");
    const i = bids.length;
    bids.push({ x, y, i, sp: spring(REST[i], opt(1)), last: NaN, arm, rim, face });
  }
  function draw(b) {
    if (b.sp.x === b.last) return;
    b.last = b.sp.x;
    const z = lerp(DOWN, UP, b.sp.x), y = b.y + 11.5, x = b.x;
    b.arm.setAttribute("d", open([P(x - 1, b.y + 5.6, 24), P(x + 1, y + 1, lerp(17, 31, b.sp.x)), P(x, y, z - 7)]));
    b.rim.setAttribute("d", poly(hull([...ox(x - 0.8, y, z, 8), ...ox(x + 0.8, y, z, 8)])));
    b.face.setAttribute("d", poly(ox(x + 0.8, y, z, 6.2)));
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const b of bids) { if (stepS(b.sp, dt)) m = true; draw(b); }
    return m;
  });
  bag.add(B.unregister);

  let last = null;
  function aim(p) {
    last = p;
    const q = p && unproj(C, p[0], p[1], 24);
    let near = bids[FAV], bd = Infinity;
    for (const b of bids) {
      const d = q ? Math.hypot(q[0] - b.x, q[1] - b.y) : 0;
      if (q && d < bd) { bd = d; near = b; }
      b.d = d;
    }
    // the nearest bidder is always all the way up; the rest follow by distance
    for (const b of bids) b.sp.t = q ? clamp(1.5 - (b.d - bd) / (56 * reach), 0, 1) : REST[b.i];
    for (const b of bids) b.rim.classList.toggle("hi", b === near);
    const n = bids.filter((b) => b.sp.t > 0.5).length;
    read.textContent = q ? n + (n > 1 ? " bids" : " bid") : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(last); }, destroy: bag.dispose };
}

hairline({
  name: "auctionhouse",
  means: "An auction in full swing: the bidders near the pointer put their paddles up, under the auctioneer's gavel.",
  rules: [1, 3, 4, 5],
  range: [0.6, 1, 1.7],
  tour: [[215, 205], [290, 190], [140, 200], null],
  mount,
});
