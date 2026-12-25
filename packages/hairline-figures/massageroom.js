/**
 * Massage room: a padded table with a face cradle and a draped towel, a stone
 * warmer on a cabinet with rolled towels over it, and a five-leaf folding
 * screen standing before a robe on its peg. The free end of the screen follows
 * the pointer: pushed toward the corner it folds up tight and shows the robe,
 * drawn out it opens nearly flat. At rest it stands half folded, bright. The
 * slider is the flattest it may open to, in degrees.
 *
 * The pattern: one continuous angle on a spring; the hit is the pointer's
 * place along the screen's fixed line on the floor.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, ringAt, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The camera and the few builders everything here is made with. */
function kit(svg, S, ext, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const boxAt = (s, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => {
    const [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, 0.3 * Math.min(x1 - x0, y1 - y0)));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const box = (p, ...a) => boxAt(solid(p), ...a);
  const cyl = (p, x, y, r, z0, z1, b = 0.8, n = 36) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r, n), disc(x, y, r - b, n), z0, z1)); return s; };
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 16).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const pill = (p, a, b, r, cls = "") => line(p, poly(hull(ball(a, r).concat(ball(b, r)))), cls);
  // flat shapes on the planes y = y and x = x
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const shape = (pts, r = 2) => poly(fillet(pts.map((q) => P(...q)), Array(pts.length).fill(r), 4));
  return { C, P, front, g, line, box, boxAt, cyl, ball, pill, fy, fx, shape };
}

/** A floor slab with two back walls on it. */
const roomBox = (W, D, H, T = 4) => [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H]];
function room({ P, g, box }, W, D, H, T = 4) {
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
}

const W = 116, D = 98, H = 78, N = 5, LW = 16, SX = 20, SY = 24, SH = 52, REST = 42, TIGHT = 80;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let flat = value;
  const k = kit(svg, 1.8, roomBox(W, D, H)), { P, g, line, box, cyl, pill, fx, fy, shape } = k;
  room(k, W, D, H);

  // a slatted window high on one wall, the robe on its peg under it
  line(g, fy(0, 26, 60, 66, 72), "");
  line(g, [34, 42, 50, 58].map((x) => seg(P(x, 0, 61), P(x, 0, 71))).join(""));
  pill(g, [90, 0, 63], [90, 3, 63], 1.2);
  line(g, shape([[86, 0, 60], [94, 0, 60], [103, 0, 52], [101, 0, 34], [97, 0, 34], [98, 0, 12], [82, 0, 12], [83, 0, 34], [79, 0, 34], [77, 0, 52]], 3), "");
  line(g, open([P(87, 0, 60), P(91, 0, 42), P(93, 0, 60)]) + seg(P(91, 0, 42), P(91, 0, 13)) + seg(P(83.4, 0, 37), P(97, 0, 37)));

  // rolled towels on a shelf over the cabinet and its stone warmer
  box(g, 0, 32, 13, 78, 46, 48.4, 0.8, 0.6);
  const roll = (y, z, r = 4.8) => {
    const ring = (x, q) => circ(q, 24).map((c) => P(x, y + c.u, z + c.v));
    line(g, poly(hull(ring(1, r).concat(ring(12, r)))), "");
    line(g, poly(ring(12, r)) + poly(ring(12, r * 0.45)));
  };
  roll(39, 53.2); roll(49, 53.2); roll(44, 61.4);
  cyl(g, 7, 62, 2.6, 48.4, 57, 0.7, 20); cyl(g, 7, 70, 3.2, 48.4, 54, 0.7, 20);
  box(g, 1, 32, 18, 78, 0, 23, 1.4);
  line(g, fx(18, 34, 2, 54, 20) + fx(18, 56, 2, 76, 20) + seg(P(18, 51, 11), P(18, 51, 14)) + seg(P(18, 59, 11), P(18, 59, 14)));
  box(g, 3, 38, 16, 70, 23, 29, 2);
  line(g, poly(rrect(5, 40, 14, 68, 1.6, 4).map((q) => P(q.u, q.v, 29))), "nf");
  for (const y of [44.6, 53.6, 62.6]) {
    const c = P(9.5, y, 30.4);
    line(g, poly(circ(6.4, 24).map((q) => [c[0] + q.u, c[1] + q.v * 0.62])), "");
  }

  const leaves = Array.from({ length: N }, () => { const p = mk("g", {}, g); return { sil: line(p, "", "sil hi"), in: line(p, "") }; });

  // the table: legs and rails, the padded top, the face cradle and a draped towel
  for (const [x, y] of [[38, 53], [92, 53], [38, 75], [92, 75]]) box(g, x - 1.6, y - 1.6, x + 1.6, y + 1.6, 0, 22, 0.7, 0.4);
  box(g, 37, 73.6, 93, 76, 7, 10, 0.6, 0.4);
  pill(g, [98, 64, 22], [104, 64, 22], 0.9);
  box(g, 32, 50, 99, 78, 21, 27.5, 5, 1.6);
  cyl(g, 107, 64, 7.4, 22, 27, 1.2); line(g, poly(disc(107, 64, 3.4).map((q) => P(q.u, q.v, 27))), "");
  line(g, shape([[48, 50.4, 27.8], [66, 50.4, 27.8], [66, 78.4, 27.8], [66, 78.4, 15], [48, 78.4, 15], [48, 78.4, 27.8]], 1.4), "");
  line(g, open([P(48, 78.4, 27.8), P(66, 78.4, 27.8)]) + seg(P(48.4, 78.4, 17.4), P(65.6, 78.4, 17.4)));
  box(g, 35, 56, 43, 72, 27.5, 31.5, 3, 1);

  const ang = spring(REST);
  let last = NaN, over = null;
  function draw(a) {
    const c = Math.cos(rad(a)) * LW, s = Math.sin(rad(a)) * LW * 0.5;
    leaves.forEach((l, i) => {
      const v = i % 2 ? -1 : 1, A = [SX + i * c, SY - v * s], B = [SX + (i + 1) * c, SY + v * s];
      const foot = disc(...A, 0.9, 12).concat(disc(...B, 0.9, 12)), at = (t, z) => P(lerp(A[0], B[0], t), lerp(A[1], B[1], t), z);
      l.sil.setAttribute("d", poly(hull(ringAt(P, foot, 1).concat(ringAt(P, foot, SH)))));
      // a leaf turned edge on has no face to mark
      const e = Math.abs(at(0, 0)[0] - at(1, 0)[0]);
      l.in.setAttribute("d", e < 7 ? "" : poly([at(0.16, 5), at(0.84, 5), at(0.84, 48), at(0.16, 48)]) + seg(at(0.16, 19), at(0.84, 19)) + seg(at(0.16, 34), at(0.84, 34)) + seg(at(0.5, 5), at(0.5, 48)));
    });
  }
  const B = register(stage, (dt) => {
    const m = stepS(ang, dt);
    if (ang.x !== last) draw(last = ang.x);
    return m;
  });
  bag.add(B.unregister);

  const o = P(SX, SY, 0)[0], ux = P(SX + 1, SY, 0)[0] - o;
  function aim(p) {
    over = p;
    ang.t = p ? clamp(Math.acos(clamp((p[0] - o) / ux / (N * LW), 0, 1)) * 180 / Math.PI, flat, TIGHT) : REST;
    read.textContent = p ? Math.round(ang.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { flat = v; if (over) aim(over); }, destroy: bag.dispose };
}

hairline({
  name: "massageroom",
  means: "A massage room: the folding screen's free end follows the pointer, folding up tight to show the robe or opening nearly flat.",
  rules: [1, 3, 5, 8],
  range: [8, 14, 34],
  tour: [[204, 115], [270, 150], [183, 105], null],
  mount,
});
