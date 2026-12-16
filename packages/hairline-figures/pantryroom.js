/**
 * Walk-in pantry: shelves wrap the two back walls and a low unit stands along
 * the cut third wall. Crates on the floor and baskets on the middle shelf pull
 * out toward the pointer, the nearest one farthest; jars, tins and bottles
 * stand on the shelves between. At rest a few are left pulled out, one bright.
 * The slider is how far they slide.
 *
 * The pattern: a falloff by screen distance, a spring per basket; each is
 * picked by the middle of its resting front, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
/** A footprint turned by a about its own origin, then set down at (x, y). */
const turn = (ring, a, x, y) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: x + q.u * c - q.v * s, v: y + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

/** The camera and the few builders: boxes, rounds, loaves, marks on a wall or a top. */
function kit(svg, S, ext, cy = 164) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, Math.min(0.9, Math.min(x1 - x0, y1 - y0) * 0.3));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r, r > 12 ? 72 : 28), b ? disc(x, y, r - b, r > 12 ? 72 : 28) : null, z0, z1));
    return s;
  };
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 24).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const pill = (a, b, r) => poly(hull(ball(a, r).concat(ball(b, r))));
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  return { C, P, front, g, line, box, cyl, pill, fy, fx };
}
/** The slab and the two back walls as one L, T thick. */
function shell({ P, g, box }, W, D, H, T = 4) {
  box(g, -T, -T, W, D, -4, 0, 3);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
}
const extent = (W, D, H, T = 4) => [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]];

const W = 104, D = 104, H = 88, SD = 17, LV = [0, 25, 47, 69], XS = [34, 57, 80], BW = 20, OUT = 18;
const REST = [2, 9, 1, 0, 5, 2, 7, 0, 3, 1, 10, 0], FAV = 10;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const K = kit(svg, 1.7, extent(W, D, H)), { P, front, g, line, box, cyl, fy, fx } = K;
  let reach = value;
  shell(K, W, D, H);
  // one shelf board round the corner, as an L
  const board = (z) => put(solid(g), {
    sil: poly(fillet([P(0, 0, z), P(W, 0, z), P(W, 0, z - 2), P(W, SD, z - 2), P(SD, SD, z - 2), P(SD, D, z - 2), P(0, D, z - 2), P(0, D, z)], Array(8).fill(1.2), 3)),
    crease: open([P(W - 0.8, 0.8, z), P(W - 0.8, SD - 0.8, z), P(SD - 0.8, SD - 0.8, z), P(SD - 0.8, D - 0.8, z), P(0.8, D - 0.8, z)]),
  });
  const jar = (x, y, r, z, h) => { cyl(g, x, y, r, z, z + h); cyl(g, x, y, r * 0.8, z + h, z + h + 2.4, 0.6); };
  const bottle = (x, y, z) => { cyl(g, x, y, 3, z, z + 9); cyl(g, x, y, 1.3, z + 9, z + 14.5, 0); };
  const baskets = [];
  const basket = (wall, u, z, crate) => {
    const i = baskets.length, gr = mk("g", {}, g);
    const b = { wall, u, z, h: crate ? 17 : 12, crate, s: solid(gr), rim: line(gr, "", ""), m: line(gr, ""), p: spring(REST[i]), last: NaN };
    const c = wall ? P(u + BW / 2, SD - 2, z + b.h / 2) : P(SD - 2, u + BW / 2, z + b.h / 2);
    baskets.push(Object.assign(b, { c }));
  };
  for (const [l, z] of LV.entries()) {
    if (l) board(z);
    if (l % 2 === 0) {
      if (l) jar(8, 8, 5.5, z, 12); else jar(10, 10, 8, z, 15);
      for (const u of XS) basket(1, u, z, !l);
      for (const u of XS) basket(0, u, z, !l);
    } else {
      jar(8, 8, 5, z, 10);
      const row = l === 1 ? [[24, 4, 9], [35, 4, 12], [46, 4, 9], [59, 5.4, 7], [73, 5.4, 11], [84, 0], [92, 0]] : [[23, 0], [31, 0], [44, 5.6, 10], [58, 5.6, 7], [72, 4, 12], [83, 4, 9], [94, 4, 12]];
      for (const [u, r, h] of row) r ? jar(u, 9, r, z, h) : bottle(u, 9, z);
      for (const [u, r, h] of [...row].map(([u, r, h]) => [117 - u, r, h]).sort((a, b) => a[0] - b[0])) r ? jar(9, u, r, z, h) : bottle(9, u, z);
    }
  }
  // a step stool on the floor
  box(g, 40, 54, 58, 68, 0, 9, 1.6);
  box(g, 40, 54, 58, 61, 9, 18, 1.6);
  // the low unit on the cut third wall, with an open crate of apples on it
  box(g, 82, 52, W - 1, D - 2, 0, 20, 1.4);
  line(g, fx(W - 1, 55, 3, 76, 17) + fx(W - 1, 79, 3, 99, 17) + fy(D - 2, 85, 3, W - 4, 17));
  jar(92, 60, 6, 20, 12);
  box(g, 84.5, 72, W - 3.5, 98, 20, 28, 1.4);
  line(g, poly(ringAt(P, rrect(86.5, 74, W - 5.5, 96, 1, 4), 28)), "");
  for (const [x, y] of [[90, 79], [96, 79], [90, 86], [96, 86], [90, 92], [96, 92]]) { const c = P(x, y, 29.5); line(g, poly(circ(5.6, 20).map((q) => [c[0] + q.u, c[1] + q.v])), ""); }

  function draw(b) {
    if (b.p.x === b.last) return;
    const o = (b.last = b.p.x), { u, z, h, wall } = b, f = SD - 1.5 + o, a = 1.2, R = (i, t) => wall ? rrect(u + i + t, 2 + o + i + t, u + BW - i - t, f - i - t, 1.6, 4) : rrect(2 + o + i + t, u + i + t, f - i - t, u + BW - i - t, 1.6, 4);
    const t = b.crate ? 0 : a;
    b.s.sil.setAttribute("d", poly(hull(ringAt(P, R(0, t), z).concat(ringAt(P, R(0, 0), z + h)))));
    b.rim.setAttribute("d", poly(ringAt(P, R(1.6, 0), z + h)));
    const q = (v, w) => (wall ? P(u + v, f - t * (1 - w / h), z + w) : P(f - t * (1 - w / h), u + v, z + w)), end = (v, w) => (wall ? P(u + BW - t * (1 - w / h), f - v, z + w) : P(f - v, u + BW - t * (1 - w / h), z + w));
    let m = open([q(7, h - 3), q(7, h - 5.4), q(13, h - 5.4), q(13, h - 3), q(7, h - 3)]);
    for (const w of b.crate ? [5.5, 10.5] : [3.2, 5]) m += seg(q(1.6, w), q(BW - 1.6, w)) + seg(end(1.8, w), end(10.5, w));
    b.m.setAttribute("d", m);
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const b of baskets) { if (stepS(b.p, dt)) m = true; draw(b); }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    const d = baskets.map((b) => (p ? Math.hypot(p[0] - b.c[0], p[1] - b.c[1]) : 0));
    const act = p ? d.indexOf(Math.min(...d)) : FAV;
    baskets.forEach((b, i) => {
      b.p.t = p ? OUT * reach * Math.max(0.12, 1 - (d[i] - d[act]) / 170) : REST[i];
      b.s.sil.classList.toggle("hi", i === act);
      b.rim.classList.toggle("hi", i === act);
    });
    read.textContent = p ? Math.round(baskets[act].p.t * 2) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "pantryroom",
  means: "A walk-in pantry: the crates and baskets on its shelves slide out toward the pointer, the nearest one farthest.",
  rules: [1, 3, 5, 8],
  range: [0.35, 0.95, 1],
  tour: [[130, 190], [260, 150], [140, 130], null],
  mount,
});
