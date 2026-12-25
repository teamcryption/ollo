/**
 * Ski village: a two-peaked snowy mountain with pistes and pines, and at its
 * foot chalets under thick snow roofs, an ice rink and a lift station. A cabin
 * climbs the lift to where the pointer stands along the cable while the one
 * on the other rope comes down. At rest the bright cabin hangs below half way.
 * The slider is how far up the cable the cabin may go.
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

const W = 124, YH = 66, CX = 92, RX = 9;
const RIDGE = [[0, 40], [14, 58], [26, 74], [38, 60], [52, 48], [66, 56], [82, 68], [98, 56], [112, 40], [W, 24]];
const ridge = (x) => { let i = 1; while (i < RIDGE.length - 1 && RIDGE[i][0] < x) i++; const [a, b] = [RIDGE[i - 1], RIDGE[i]]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); };
const snow = (x, y) => ridge(x) * Math.max(0, 1 - y / YH);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 1.8);
  fit(C, [[0, W, -6], [W, 0, -6], [W, W, -6], [26, 0, 76]], 200, 166);
  const K = kit(C), { P, line, box, cone, pane, house } = K, g = mk("g", {}, svg);
  K.plate(g, [[-5, -3], [W + 5, -3], [W + 5, W], [-5, W]], 9, 2, -6, 0);

  // the mountain, its far ridge and its foot
  const foot = [[W, 60], [100, 69], [76, 63], [48, 70], [20, 64], [0, 68]];
  K.shape(g, [...RIDGE.map(([x, z]) => P(x, 2, z)), P(W, 2, 0), ...foot.map(([x, y]) => P(x, y, 0))], 5);
  const on = (x, y) => P(x, y, snow(x, y));
  line(g, open([on(26, 3), on(31, 12), on(27, 18), on(33, 26)]) + open([on(82, 3), on(78, 11), on(82, 17)]) + open([P(W - 9, 5, 26), P(W - 6, 30, 14), P(W - 10, 60, 0)]));
  const piste = (x0, w) => open(Array.from({ length: 34 }, (_, i) => { const t = i / 33; return on(x0 + w * Math.sin(t * 11) * (0.5 + t), 14 + t * 48); }));
  line(g, piste(48, 5) + piste(51.5, 5));
  const pine = (x, y, s = 1) => { const z = snow(x, y); cone(g, x, y, 1.1, 1.1, z - 1, z + 4 * s); cone(g, x, y, 5 * s, 2, z + 3 * s, z + 10 * s); cone(g, x, y, 3.8 * s, 0.4, z + 8.5 * s, z + 18 * s); };
  pine(12, 34); pine(22, 44, 1.1); pine(8, 52, 1.1); pine(66, 36); pine(112, 34, 1.1);

  // the top station, the pylon, the two ropes
  const zt = snow(CX, 8);
  box(g, CX - 9, 2, CX + 9, 13, zt - 8, zt + 8, 1.5);
  line(g, pane("y", 13, CX - 7, zt - 2, 14, 7));
  box(g, CX - 10, 1, CX + 10, 15, zt + 8, zt + 11, 2);
  const YA = 78, YB = 13, ZA = 24, ZB = zt + 5, zp = snow(CX, 42);
  const rope = (t, x) => [x, lerp(YA, YB, t), lerp(ZA, ZB, t)];
  cone(g, CX, 42, 2.2, 1.5, zp - 1, lerp(ZA, ZB, 36 / 65) + 1);
  line(g, seg(P(CX - 10, 42, lerp(ZA, ZB, 36 / 65)), P(CX + 10, 42, lerp(ZA, ZB, 36 / 65))), "nf");
  line(g, [CX - RX, CX + RX].map((x) => seg(P(...rope(0, x)), P(...rope(1, x)))).join(""), "nf");

  const cabs = [0, 1].map((side) => {
    const s = solid(g), m = line(s.g, "");
    return { side, s, m };
  });
  let last = NaN;
  function draw(t) {
    if (t === last) return;
    last = t;
    for (const c of cabs) {
      const u = c.side ? 1.22 - t : t, [x, y, z] = rope(clamp(u, 0.04, 0.97), c.side ? CX + RX : CX - RX), b = z - 22;
      const [a, i] = rings(x - 7, y - 8, x + 7, y + 8, 3.4, 1.4);
      put(c.s, prism(P, K.front, a, i, b, b + 17));
      c.m.setAttribute("d", pane("y", y + 8, x - 4.5, b + 7, 9, 7) + pane("x", x + 7, y - 5.5, b + 7, 11, 7) + seg(P(x, y, b + 17), P(x, y, z)));
    }
  }

  // the village: lift station, chalets, rink
  const chalet = (ax, a0, b0, a1, b1, h, r) => {
    house(g, ax, a0, b0, a1, b1, 0, h, r, 3.5, 3.4);
    const m = (b0 + b1) / 2, o = ax;
    line(g, pane(o, a1, m - 2.2, 0.5, 4.4, 7) + pane(o, a1, m - 2, h + 1, 4, 4) + seg(K.on(o)(b0 + 1, a1, h - 1.5), K.on(o)(b1 - 1, a1, h - 1.5)));
  };
  box(g, CX - 14, 72, CX + 14, 92, 0, 18, 1.5);
  line(g, pane("y", 92, CX - 10, 0.5, 20, 11) + pane("x", CX + 14, 76, 5, 12, 7));
  box(g, CX - 16, 70, CX + 16, 94, 18, 22, 2);
  chalet("y", 72, 4, 92, 26, 11, 13);
  chalet("y", 74, 38, 94, 62, 13, 14);
  pine(70, 100, 1.1); pine(32, 80);
  box(g, 8, 101, 60, 120, 0, 4, 8, 1.4);
  const [, ice] = rings(8, 101, 60, 120, 8, 3);
  line(g, poly(ringAt(P, ice, 4)) + open(Array.from({ length: 30 }, (_, i) => { const t = (i / 29) * Math.PI * 2; return P(34 + 13 * Math.sin(t), 110.5 + 4 * Math.sin(2 * t), 4); })));
  chalet("y", 100, 88, 116, 110, 10, 12);

  const REST = 0.36, sp = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  const a = P(...rope(0, CX - RX)), b = P(...rope(1, CX - RX)), L2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
  function aim(t) {
    sp.t = t === null ? REST : 0.27 + t * top;
    cabs[0].s.sil.classList.add("hi");
    read.textContent = t === null ? "rest" : Math.round(1200 + sp.t * 900) + " m";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, {
    move: ([x, y]) => (Math.abs(x - 200) > 180 || y < 10 || y > 312 ? aim(null) : aim(clamp(((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / L2, 0, 1))),
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; }, destroy: bag.dispose };
}

hairline({
  name: "skivillage",
  means: "A ski village under a snowy mountain: the gondola climbs the cable toward the pointer as the other cabin comes down.",
  rules: [1, 3, 5, 8],
  range: [0.35, 0.68, 0.7],
  tour: [[288, 105], [215, 190], [262, 130], null],
  mount,
});
