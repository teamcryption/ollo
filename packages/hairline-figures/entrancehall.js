/**
 * Entrance hall: a staircase climbs one wall to a landing, with a console and
 * a vase beneath it; the front door stands in the other wall between a
 * fanlight and a row of coat hooks over a bench. The door swings in to point
 * where the pointer is, and the light it lets in spreads over the floor while the coats lift. At
 * rest the door is ajar, bright. The slider is how quickly it follows.
 *
 * The pattern: one continuous angle on a spring; the hit is on the floor.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, ringAt, rrect, seg, unproj,
  spring, stepS, disposer, flatDot, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The room: a slab with two back walls, and the few builders everything in it is made with. */
function kit(svg, S, W, D, H, cy = 166, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H]], 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, 0.3 * Math.min(x1 - x0, y1 - y0)));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  // a round that tapers, and a round ended bar between two world points
  const cone = (p, x, y, r0, r1, z0, z1) => line(p, poly(hull(ringAt(P, disc(x, y, r0), z0).concat(ringAt(P, disc(x, y, r1), z1)))), "sil");
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 20).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const pill = (p, a, b, r, cls = "sil") => line(p, poly(hull(ball(a, r).concat(ball(b, r)))), cls);
  // flat shapes on the planes y = y and x = x, and on a top
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  const shape = (pts, r = 2) => poly(fillet(pts.map((q) => P(...q)), Array(pts.length).fill(r), 4));
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { C, P, front, g, line, box, cyl, cone, pill, fy, fx, top, shape };
}

const HX = 36, LEAF = 27, DH = 60, REST = 16, STEPS = 9, SW = 25, Y0 = 22, TREAD = 7.6, RISE = 6.6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, front, g, line, box, cyl, cone, pill, fy, fx, top, shape } = kit(svg, 1.82, 108, 98, 88);

  // turns a hung thing about its peg, flat against the wall y = 0
  const O = P(0, 0, 0), E1 = P(1, 0, 0).map((v, i) => v - O[i]), EZ = P(0, 0, 1)[1] - O[1];
  const swing = (el, x, z, deg) => {
    const c = Math.cos(rad(deg)), s = Math.sin(rad(deg)), [a, b] = E1, o = P(x, 0, z);
    const m2 = -s * a / EZ, m3 = c - s * b / EZ, m0 = (c * a - b * m2) / a, m1 = (c * b + s * EZ - b * m3) / a;
    el.setAttribute("transform", `matrix(${[m0, m1, m2, m3, o[0] - m0 * o[0] - m2 * o[1], o[1] - m1 * o[0] - m3 * o[1]].map((v) => v.toFixed(4)).join(" ")})`);
  };

  // the doorway: frame, fanlight, and the path and hedge outside
  line(g, shape([[HX - 4, 0, 0], [HX - 4, 0, 80], [HX + LEAF + 4, 0, 80], [HX + LEAF + 4, 0, 0]], 1), "");
  line(g, fy(0, HX, 0, HX + LEAF, DH, 0.5), "");
  line(g, fy(0, HX, DH + 3, HX + LEAF, 77, 1), "");
  const cx = HX + LEAF / 2;
  for (const [r0, r1] of [[4, 12.5]]) {
    line(g, open(Array.from({ length: 17 }, (_, i) => { const a = i * Math.PI / 16; return P(cx + r1 * Math.cos(a), 0, 63.5 + r1 * Math.sin(a)); })));
    line(g, open(Array.from({ length: 13 }, (_, i) => { const a = i * Math.PI / 12; return P(cx + r0 * Math.cos(a), 0, 63.5 + r0 * Math.sin(a)); })));
    for (const a of [0.63, 1.26, 1.88, 2.51]) line(g, seg(P(cx + r0 * Math.cos(a), 0, 63.5 + r0 * Math.sin(a)), P(cx + r1 * Math.cos(a), 0, 63.5 + r1 * Math.sin(a))));
  }
  line(g, open([P(HX + 1, 0, 20), P(HX + LEAF - 1, 0, 20)]) + open([P(HX + 4, 0, 1), P(cx - 3, 0, 20)]) + open([P(HX + LEAF - 4, 0, 1), P(cx + 3, 0, 20)]));
  const tree = Array.from({ length: 24 }, (_, i) => { const a = i * Math.PI / 12; return P(cx + 5 + 5.5 * Math.cos(a), 0, 38 + 9 * Math.sin(a)); });
  line(g, seg(P(cx + 5, 0, 20), P(cx + 5, 0, 29)) + poly(tree));

  const pool = line(g, "", "nf dash");
  // coats and a hat on their hooks, over a bench with a drawer row
  box(g, 72, 0, 105, 2, 60, 64, 0.6);
  for (const x of [77, 88.5, 100]) line(g, seg(P(x, 2, 62), P(x, 5, 61)), "nf sil");
  const coats = [mk("g", {}, g), mk("g", {}, g), mk("g", {}, g)];
  line(coats[0], shape([[76, 4, 60], [78, 4, 60], [82, 4, 56], [84, 4, 24], [70.6, 4, 24], [72.4, 4, 56]], 4), "");
  line(coats[0], seg(P(77, 4, 58), P(77, 4, 25)));
  line(coats[1], shape([[87.5, 4, 60], [89.5, 4, 60], [93.5, 4, 56], [94.5, 4, 33], [83, 4, 33], [83.8, 4, 56]], 4), "");
  line(coats[1], seg(P(88.5, 4, 58), P(88.5, 4, 34)) + seg(P(85.6, 4, 42), P(87, 4, 42)) + seg(P(90, 4, 42), P(91.6, 4, 42)));
  line(coats[2], poly(circ(6.4, 28).map((q) => P(100 + q.u, 4, 57 + q.v))), ""); line(coats[2], poly(circ(3.4, 24).map((q) => P(100 + q.u, 4, 57 + q.v))));
  box(g, 70, 1, 105, 13, 0, 13);
  for (const x of [72, 83, 94]) line(g, fy(13, x, 2, x + 9.4, 11));
  box(g, 69, 1, 106, 14, 13, 15.6, 1.4);

  // the stairs: a landing at the top, then steps coming down to the viewer
  const H = STEPS * RISE;
  box(g, 0, 0, SW, Y0, 0, H + RISE, 0.6);
  for (let i = 0; i < STEPS; i++) box(g, 0, Y0 + i * TREAD, SW, Y0 + (i + 1) * TREAD, 0, H - i * RISE, 0.5, 0.5);
  // one stair side over the steps' own sides, with the cupboard in it
  const side = [[SW, 0.4, 0], [SW, 0.4, H + RISE]];
  for (let i = -1; i < STEPS; i++) { const y = i < 0 ? Y0 : Y0 + (i + 1) * TREAD, z = H - i * RISE; side.push([SW, y, z], [SW, y, z - RISE]); }
  line(g, poly(side.map((q) => P(...q))), "");
  for (let i = 0; i < STEPS; i++) line(g, seg(P(3, Y0 + i * TREAD + 1, H - i * RISE), P(3, Y0 + (i + 1) * TREAD, H - i * RISE)) + (i ? "" : ""));
  // banister
  const rail = (y) => H + 24 - (y - Y0) * RISE / TREAD;
  for (let i = 0; i < STEPS; i++) line(g, seg(P(SW - 2, Y0 + (i + 0.5) * TREAD, H - i * RISE), P(SW - 2, Y0 + (i + 0.5) * TREAD, rail(Y0 + (i + 0.5) * TREAD))), "nf sil");
  box(g, SW - 3.6, Y0 + STEPS * TREAD - 3.4, SW - 0.2, Y0 + STEPS * TREAD, RISE, 33, 0.6);
  pill(g, [SW - 2, Y0 + STEPS * TREAD - 1.7, 35], [SW - 2, Y0 + STEPS * TREAD - 1.7, 35], 2.6);
  pill(g, [SW - 2, Y0, rail(Y0)], [SW - 2, Y0 + STEPS * TREAD - 4, rail(Y0 + STEPS * TREAD - 4)], 1.3);

  // the door, and the light through it
  line(g, top(0, 40, 34, 92, 78, 4)); line(g, top(0, 43, 37, 89, 75, 2.4));
  const leaf = mk("g", {}, g), slab = solid(leaf), p1 = line(leaf, ""), p2 = line(leaf, "", "nf"), knob = line(leaf, "", "");

  // a console with a vase stands against the stair side
  for (const y of [45, 69]) for (const x of [28, 36]) box(g, x - 1, y - 1, x + 1, y + 1, 0, 19, 0.5);
  box(g, 26, 42, 38, 72, 19, 23, 1);
  line(g, fx(38, 45, 20, 69, 22.2, 0.4));
  for (const [dy, dz, r] of [[-5, 17, 2.6], [5, 18, 2.6], [0, 22, 3.2]]) { line(g, seg(P(32, 51, 31), P(32, 51 + dy, 23 + dz)), "nf sil"); pill(g, [32, 51 + dy, 23 + dz], [32, 51 + dy, 23 + dz], r); }
  cone(g, 32, 51, 3.4, 2, 23, 32);
  cyl(g, 32, 64, 3.6, 23, 24.4, 0.8);

  const opt = { k: 100 * value, c: 18 * Math.sqrt(value) }, ang = spring(REST, opt);
  let last = NaN, over = null;
  function draw(d) {
    const a = rad(d), c = Math.cos(a), s = Math.sin(a);
    const at = (u, n, z) => P(HX + u * c - n * s, 1 + u * s + n * c, z);
    const turn = (ring) => ring.map((q) => ({ u: HX + q.u * c - q.v * s, v: 1 + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
    const [o, i] = rings(0, -1.1, LEAF, 1.1, 0.5, 0.4);
    put(slab, prism(P, front, turn(o), turn(i), 0.4, DH));
    // whichever face looks our way carries the panels
    const n = c > s ? 1.1 : -1.1, pane = (u0, z0, u1, z1) => poly(rrect(u0, z0, u1, z1, 0.8, 3).map((q) => at(q.u, n, q.v)));
    p1.setAttribute("d", Math.abs(c - s) < 0.12 ? "" : pane(4, 5, 12, 26) + pane(15, 5, 23, 26) + pane(4, 34, 12, 55) + pane(15, 34, 23, 55));
    p2.setAttribute("d", Math.abs(c - s) < 0.12 ? "" : pane(10, 28.6, 17, 31.2));
    const k = at(LEAF - 2.4, n * 1.6, 30);
    knob.setAttribute("d", poly(circ(2.6, 14).map((q) => [k[0] + q.u, k[1] + q.v])));
    // the draught lifts the coats, the nearest to the door most
    coats.forEach((el, i) => swing(el, [77, 88.5, 100][i], 62, clamp(d / 90, 0, 1) * [13, 10, 8][i]));
    const r = 72 * clamp(d / 90, 0, 1), e = Math.min(a, 1.5);
    pool.setAttribute("d", d < 3 ? "" : open([P(HX + LEAF, 1, 0), P(HX + LEAF + r * 0.5, r, 0), P(HX + LEAF * c * 0.9 + r * 0.35 * Math.sin(e), Math.max(LEAF * s, 4) + r * 0.7, 0), P(HX + LEAF * c, 1 + LEAF * s, 0)]));
  }
  const B = register(stage, (dt) => {
    const m = stepS(ang, dt);
    if (ang.x !== last) draw(last = ang.x);
    return m;
  });
  bag.add(B.unregister);
  slab.sil.classList.add("hi");

  function aim(p) {
    over = p;
    if (p) { const [x, y] = unproj(C, p[0], p[1], 0); ang.t = clamp(Math.atan2(Math.max(y, 0), x - HX) * 180 / Math.PI, 0, 100); } else ang.t = REST;
    read.textContent = p ? Math.round(ang.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { ang.k = 100 * v; ang.c = 18 * Math.sqrt(v); aim(over); }, destroy: bag.dispose };
}

hairline({
  name: "entrancehall",
  means: "An entrance hall: the front door swings in toward the pointer and the light spreads across the floor.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[168, 233], [300, 240], [220, 250], null],
  mount,
});
