/**
 * Playroom: a striped teepee in the corner, a small slide along the wall under
 * a string of flags, and five block towers on a round mat. The tower at the
 * pointer builds up block by block, its neighbours less, each carrying its own
 * top piece. At rest the towers stand uneven, the tallest bright. The slider
 * is how high they may build.
 *
 * The pattern: a falloff over scattered parts, one spring per tower; the hit
 * is on the floor, where the towers stand whatever their height.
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

const BW = 6.2, BH = 9.4, MAX = 7;
const TOWERS = [[56, 56, 2, "cone"], [82, 50, 3, "arch"], [40, 78, 1, "ball"], [68, 78, 4, "cone"], [92, 76, 1, "ball"]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, front, g, line, box, cyl, cone, pill, fy, fx, top, shape } = kit(svg, 1.82, 108, 98, 88);
  let tall = value, over = null;

  // a round window on one wall; flags on a string across the other
  for (const r of [13, 10.8]) line(g, poly(circ(r, 40).map((q) => P(0, 72 + q.u, 56 + q.v))), r > 12 ? "" : "nf lo");
  line(g, seg(P(0, 72, 45.2), P(0, 72, 66.8)) + seg(P(0, 61.2, 56), P(0, 82.8, 56)));
  const sag = (t) => 80 - 12 * Math.sin(t * Math.PI);
  line(g, open(Array.from({ length: 25 }, (_, i) => P(38 + 66 * i / 24, 0, sag(i / 24)))), "nf sil");
  for (let i = 0; i < 6; i++) { const t0 = (i + 0.12) / 6, t1 = (i + 0.88) / 6; line(g, shape([[38 + 66 * t0, 0, sag(t0)], [38 + 66 * t1, 0, sag(t1)], [38 + 33 * (t0 + t1), 0, sag((t0 + t1) / 2) - 12]], 1), ""); }

  // the teepee: poles crossing at the top, hide, hem stripe and a tied door
  const TX = 25, TY = 28, TR = 21, TZ = 60;
  for (const a of [0.2, 1.4, 2.6, 3.9, 5.1]) { const x = Math.cos(a), y = Math.sin(a); pill(g, [TX + x * 2, TY + y * 2, TZ - 4], [TX - x * 5, TY - y * 5, TZ + 11], 0.7); }
  cone(g, TX, TY, TR, 2.6, 0, TZ);
  const on = (a, z) => { const r = lerp(TR, 2.6, z / TZ); return P(TX + r * Math.cos(a), TY + r * Math.sin(a), z); };
  const band = (z) => open(Array.from({ length: 25 }, (_, i) => on(-0.62 + 2.82 * i / 24, z)));
  line(g, band(5) + band(44) + band(48));
  line(g, open(Array.from({ length: 21 }, (_, i) => on(-0.5 + 2.58 * i / 20, i % 2 ? 36 : 42))));
  const gap = (a, k, n = 10) => Array.from({ length: n }, (_, i) => on(a + k * Math.pow(1 - i / (n - 1), 0.8), 34 * i / (n - 1)));
  line(g, poly([...gap(0.8, -0.5), ...gap(0.8, 0.5).reverse()]), "");
  line(g, poly([...gap(0.8, 0.5), on(1.36, 14)]), "");

  // the slide: steps behind, a deck, the chute and its two rails
  const SY0 = 10, SY1 = 26, DZ = 36;
  for (const y of [SY0 + 1, SY1 - 1]) for (const x of [55, 67]) box(g, x - 1.2, y - 1.2, x + 1.2, y + 1.2, 0, DZ, 0.6);
  box(g, 53, SY0, 69, SY1, DZ - 3, DZ, 1);
  const run = [[68, DZ], [72, DZ - 2], [88, 11], [94, 5.6], [103, 4]];
  const path = (y, up) => run.map(([x, z]) => [x, y, z + up]);
  const smooth = (pts) => fillet(pts.map((q) => P(...q)), pts.map((_, i) => (i % (pts.length - 1) ? 6 : 0.1)), 5);
  const wall = (y) => line(g, poly(smooth([...path(y, 6), ...path(y, -1).reverse()])), "");
  wall(SY0);
  line(g, poly([...smooth(path(SY0, 0)), ...smooth(path(SY1, 0)).reverse()]), "");
  wall(SY1);
  for (const y of [SY0, SY1]) line(g, open(Array.from({ length: 15 }, (_, i) => { const a = i * Math.PI / 14; return P(61 - 7 * Math.cos(a), y, DZ + 12 * Math.min(1, Math.sin(a) * 1.5)); })), "nf sil");

  // the mat, a ball, and the towers
  line(g, poly(disc(66, 68, 33, 56).map((q) => P(q.u, q.v, 0)))); line(g, poly(disc(66, 68, 30.4, 56).map((q) => P(q.u, q.v, 0))));
  pill(g, [16, 80, 7], [16, 80, 7], 7);
  const o = P(16, 80, 7);
  line(g, open(Array.from({ length: 13 }, (_, i) => { const a = -1.2 + i * 0.2; return [o[0] - 5 + 9 * Math.cos(a), o[1] + 12 * Math.sin(a)]; })));
  const turn = (ring, x, y, a) => ring.map((q) => { const c = Math.cos(a), s = Math.sin(a); return { u: x + q.u * c - q.v * s, v: y + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }; });
  const [BO, BI] = rings(-BW, -BW, BW, BW, 1.4, 0.9);
  const towers = TOWERS.map(([x, y, rest, cap], k) => {
    const grp = mk("g", {}, g);
    return { x, y, rest, cap, k, blocks: Array.from({ length: MAX }, () => solid(grp)), top: solid(grp), s: spring(rest), last: NaN };
  });
  // every block sits a little turned and off centre, the way a child leaves it
  const ring = (t, i, r) => turn(r, t.x + Math.sin(i * 2.3 + t.k) * 0.9, t.y + Math.cos(i * 1.7 + t.k * 2) * 0.9, Math.sin(i * 1.9 + t.k * 1.3) * 0.16);
  function draw(t) {
    const h = t.last;
    t.blocks.forEach((b, i) => {
      const f = clamp(h - i, 0, 1);
      put(b, f > 0.08 ? prism(P, front, ring(t, i, BO), ring(t, i, BI), i * BH, (i + f) * BH) : { sil: "", crease: "" });
    });
    const z = h * BH, at = disc(t.x, t.y, 5.4);
    if (t.cap === "cone") put(t.top, { sil: poly(hull(ringAt(P, at, z).concat(ringAt(P, disc(t.x, t.y, 0.8), z + 13)))), crease: "" });
    else if (t.cap === "ball") { const c = P(t.x, t.y, z + 5); put(t.top, { sil: poly(circ(5 * C.S, 28).map((q) => [c[0] + q.u, c[1] + q.v])), crease: "" }); }
    else {
      // a bridge block: a slab with a half round cut under it
      const cut = Array.from({ length: 13 }, (_, i) => { const a = i * Math.PI / 12; return P(t.x + 3.4 * Math.cos(a), t.y + 5, z + 5 * Math.sin(a)); });
      const p = prism(P, front, turn(rings(-8, -5, 8, 5, 1, 0.8)[0], t.x, t.y, 0), turn(rings(-8, -5, 8, 5, 1, 0.8)[1], t.x, t.y, 0), z, z + 9);
      put(t.top, { sil: p.sil, crease: p.crease + open(cut) });
    }
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const t of towers) {
      if (stepS(t.s, dt)) m = true;
      if (t.s.x !== t.last) { t.last = t.s.x; draw(t); }
    }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    over = p;
    let k = 3;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0), far = (t) => Math.hypot(t.x - x, t.y - y);
      towers.forEach((t, i) => { if (far(t) < far(towers[k])) k = i; });
    }
    towers.forEach((t, i) => {
      t.s.t = p ? Math.max(1, Math.round(MAX * tall * Math.max(0.16, 1 - Math.hypot(t.x - towers[k].x, t.y - towers[k].y) / 62))) : t.rest;
      for (const b of [...t.blocks, t.top]) b.sil.classList.toggle("hi", i === k);
    });
    read.textContent = p ? towers[k].s.t + " blocks" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { tall = v; aim(over); }, destroy: bag.dispose };
}

hairline({
  name: "playroomkids",
  means: "A playroom: the block tower at the pointer builds up piece by piece, and its neighbours build less.",
  rules: [1, 3, 5, 9],
  range: [0.5, 1, 1],
  tour: [[145, 244], [235, 253], [196, 262], null],
  mount,
});
