/**
 * Throne room: the corner of a great hall, a tall pointed throne on three
 * steps with a carpet running down from it, pillars along both walls and long
 * banners between them. The banner nearest the pointer unrolls to its full
 * drop and the others follow by their distance from it. At rest they hang at
 * uneven lengths, one bright. The slider is the stagger.
 *
 * The pattern: one of many along a bent row.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, run, seg, spring, stepS,
  tdone, tset, tval, tween, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

/** The few solids this scene is built from, drawn with one camera. */
function kit(C) {
  const P = proj(C), front = facing(C);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const soft = (pts, r = 1) => poly(fillet(pts, pts.map(() => r)));
  const shape = (p, pts, r, cls = "sil") => line(p, soft(pts, r), cls);
  const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  // a round solid, straight or tapering
  const cone = (p, x, y, r0, r1, z0, z1) => {
    const s = solid(p);
    put(s, { sil: poly(hull(ringAt(P, disc(x, y, r0), z0).concat(ringAt(P, disc(x, y, r1), z1)))), crease: r1 > 1.5 ? open(ringAt(P, run(disc(x, y, r1 - 0.9), front), z1)) : "" });
    return s;
  };
  // a ground plate with a free, convex outline
  const plate = (p, pts, rr, b, z0, z1) => {
    const q = fillet(pts, pts.map(() => rr), 8), n = q.length, s = solid(p);
    const ring = (d) => q.map((c, i) => {
      const a = q[(i + n - 1) % n], e = q[(i + 1) % n], l = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1, nu = (e[1] - a[1]) / l, nv = (a[0] - e[0]) / l;
      return { u: c[0] - nu * d, v: c[1] - nv * d, nu, nv };
    });
    put(s, prism(P, front, ring(0), ring(b), z0, z1));
    return s;
  };
  // a profile [s, z] pushed along x or y; its near face shows as an inset crease
  const on = (ax) => (ax === "x" ? (s, a, z) => P(a, s, z) : (s, a, z) => P(s, a, z));
  const extD = (prof, ax, a0, a1, dz = 0, r = 1) => {
    const q = on(ax), f = (a) => prof.map(([s, z]) => q(s, a, z + dz)), ss = prof.map((v) => v[0]), zz = prof.map((v) => v[1]);
    const cs = (Math.min(...ss) + Math.max(...ss)) / 2, cz = (Math.min(...zz) + Math.max(...zz)) / 2, ks = 1 - 1.1 / (Math.max(...ss) - cs), kz = 1 - 1.1 / (Math.max(...zz) - cz);
    const inn = prof.map(([s, z]) => q(cs + (s - cs) * ks, a1, cz + (z - cz) * kz + dz));
    return { sil: soft(hull(f(a0).concat(f(a1))), r), crease: soft(inn, r) };
  };
  const ext = (p, ...a) => { const s = solid(p); put(s, extD(...a)); return s; };
  // a pane, door or panel on a face: ax is the way the face looks
  const pane = (ax, at, s, z, w, h) => { const q = on(ax); return poly([q(s, at, z), q(s + w, at, z), q(s + w, at, z + h), q(s, at, z + h)]); };
  // a house with a pitched roof; a runs along the ridge, b across it
  const house = (p, ax, a0, b0, a1, b1, z, h, rise, e = 2.5, t = 2) => {
    const q = ax === "x" ? P : (a, b, v) => P(b, a, v), m = (b0 + b1) / 2, zE = z + h, zR = zE + rise, zl = zE - (e * rise) / (m - b0);
    shape(p, hull([q(a0, b1, z), q(a1, b1, z), q(a1, b0, z), q(a1, b0, zE), q(a1, m, zR), q(a0, m, zR), q(a0, b1, zE)]), 0.8);
    const A = a1 + e, B = a0 - e;
    shape(p, [q(A, m, zR + t), q(A, b0 - e, zl + t), q(A, b0 - e, zl), q(A, m, zR), q(A, b1 + e, zl), q(A, b1 + e, zl + t)], 0.5);
    return shape(p, hull([q(B, m, zR + t), q(A, m, zR + t), q(A, b1 + e, zl + t), q(B, b1 + e, zl + t), q(A, b1 + e, zl), q(B, b1 + e, zl)]), 0.8);
  };
  return { P, front, line, soft, shape, disc, box, cone, plate, ext, extD, pane, house, on };
}

const W = 130, D = 112, H = 86, T = 5, ZB = 76, FULL = 66;
// banners: which wall they hang on, where, and how far down they hang at rest
const BAN = [["x", 78, 14], ["x", 43, 26], ["x", 9, 18], ["y", 9, 34], ["y", 97, 54]], BW = 17, FAV = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.82);
  fit(C, [[-T, D, -5], [W, -T, -5], [W, D, -5], [-T, -T, H], [W, -T, H], [-T, D, H]], 200, 164);
  const K = kit(C), { P, line, box, cone, shape } = K, g = mk("g", {}, svg);
  box(g, -T, -T, W, D, -5, 0, 2, 1.4);
  box(g, -T, -T, 0, D, 0, H, 0.8, 1.2);
  box(g, -T, -T, W, 0, 0, H, 0.8, 1.2);
  line(g, seg(P(0, 0, 0), P(0, 0, H)) + open([P(0, D - 1, 0), P(0, 0, 0), P(W - 1, 0, 0)]) + open([P(0, D - 1, 7), P(0, 0, 7), P(W - 1, 0, 7)]));
  // floor flags
  line(g, [27, 54, 81].map((y) => seg(P(2, y, 0), P(W - 2, y, 0))).join("") + [32, 100].map((x) => seg(P(x, 2, 0), P(x, D - 2, 0))).join(""));

  // the banners: a rod, a cloth with a notched tail, the roll it comes off
  const bans = BAN.map(([ax, s, r], k) => {
    const grp = mk("g", {}, g), q = K.on(ax);
    const cloth = line(grp, "", "sil"), mark = line(grp, "");
    line(grp, poly(hull([q(s - 2, 2, ZB), q(s + BW + 2, 2, ZB), q(s + BW + 2, 2, ZB + 4), q(s - 2, 2, ZB + 4), q(s - 2, 4, ZB + 1), q(s + BW + 2, 4, ZB + 1)])), "");
    return { k, s, q, r, cloth, mark, a: tween(r), last: NaN };
  });
  function draw(b, v) {
    if (v === b.last) return;
    b.last = v;
    const { q, s } = b, z = ZB - v, m = s + BW / 2;
    b.cloth.setAttribute("d", poly([q(s, 1.5, ZB + 1), q(s + BW, 1.5, ZB + 1), q(s + BW, 1.5, z), q(m, 1.5, z + 7), q(s, 1.5, z)]));
    const c = ZB - Math.max(9, v * 0.42), e = Math.min(7, v * 0.2);
    b.mark.setAttribute("d", open([q(s + 1.8, 1.5, ZB), q(s + 1.8, 1.5, z + 4), q(m, 1.5, z + 9.4), q(s + BW - 1.8, 1.5, z + 4), q(s + BW - 1.8, 1.5, ZB)]) + poly([q(m, 1.5, c + e * 1.4), q(m + e * 0.7, 1.5, c), q(m, 1.5, c - e * 1.4), q(m - e * 0.7, 1.5, c)]));
  }

  // pillars along both walls, round, on square feet
  const pillar = (x, y) => {
    box(g, x - 6, y - 6, x + 6, y + 6, 0, 5, 1);
    cone(g, x, y, 3.8, 3.4, 5, H - 8);
    cone(g, x, y, 3.6, 5, H - 12, H - 6);
    box(g, x - 5, y - 5, x + 5, y + 5, H - 6, H, 1);
  };
  pillar(7, 7);
  pillar(7, 41); pillar(7, 75); pillar(7, 106);
  pillar(38, 7); pillar(94, 7); pillar(W - 6, 7);

  // the steps, the carpet over them, the throne
  const X = 66;
  const st = [[25, 46, 5], [21, 39, 10], [17, 32, 15]];
  for (const [w, y, z] of st) box(g, X - w, 1, X + w, y, z - 5, z, 1.2);
  const cw = 9, cp = [[32, 15], [32, 10], [39, 10], [39, 5], [46, 5], [46, 0], [D - 5, 0]];
  const run2 = (x, n) => cp.slice(0, n).map(([y, z]) => P(x, y + 0.2, z));
  line(g, poly([...run2(X - cw, 7), ...run2(X + cw, 7).reverse()]), "");
  line(g, open(run2(X - cw + 2.2, 7)) + open(run2(X + cw - 2.2, 7)));
  const bk = [[X - 12, 15], [X + 12, 15], [X + 12, 56], [X + 7, 60], [X, 72], [X - 7, 60], [X - 12, 56]];
  K.ext(g, bk, "y", 5, 10, 0, 0.8);
  line(g, K.soft([[X - 7, 34], [X + 7, 34], [X + 7, 53], [X, 62], [X - 7, 53]].map(([x, z]) => P(x, 10, z)), 1));
  for (const x of [X - 12, X + 12]) cone(g, x, 7.5, 2.6, 1, 56, 62);
  box(g, X - 12, 10, X + 12, 27, 15, 27, 1);
  box(g, X - 9, 10, X + 9, 26, 27, 30, 2);
  for (const x of [X - 12.5, X + 8.5]) { box(g, x, 10, x + 4, 28, 27, 37, 1); box(g, x - 0.8, 10, x + 4.8, 29.5, 37, 40, 1.4); }
  // a candle stand each side of the carpet
  for (const x of [X - 24, X + 24]) { cone(g, x, 60, 5, 2, 0, 3); cone(g, x, 60, 0.9, 0.9, 3, 25); cone(g, x, 60, 1.5, 5, 24, 28); cone(g, x, 60, 1.6, 1.6, 28, 35); }

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const b of bans) { draw(b, tval(b.a, now)); if (!tdone(b.a, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  const mids = bans.map((b) => b.q(b.s + BW / 2, 1.5, ZB - 26));
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    bans.forEach((b, k) => {
      tset(b.a, a < 0 ? b.r : [FULL, 60, 48, 22, 11][Math.abs(k - a)], now, from < 0 ? 0 : Math.abs(k - from) * stag);
      b.cloth.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "480 cm";
    B.wake();
  }
  setActive(-1);
  const hit = ([x, y]) => {
    if (Math.abs(x - 200) > 180 || y < 8 || y > 300) return -1;
    let best = 0;
    mids.forEach((m, k) => { if (Math.abs(m[0] - x) < Math.abs(mids[best][0] - x)) best = k; });
    return best;
  };
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "throneroom",
  means: "A throne on steps in a pillared hall: the banner nearest the pointer unrolls to its full drop and the others follow.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[79, 132], [160, 100], [330, 130], null],
  mount,
});
