/**
 * Medieval village: two round thatched huts, a roofed well, an open smithy
 * with its anvil and chimney, and a water mill on a stream with a tall
 * paddle wheel. The pointer goes round the wheel and the wheel turns after
 * it, carrying the ripples downstream. At rest it stands a part turn on, its
 * rim bright. The slider is how far one sweep of the pointer turns it.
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

const WX0 = 62, WX1 = 72, WY = 24, WZ = 33, R = 32, NP = 12, REST = 8;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gain = value;
  const C = Cam(45, 0.5, 1.82);
  fit(C, [[-6, 100, -6], [136, 12, -6], [116, 112, -6], [30, 0, 66], [50, 10, 66]], 200, 166);
  const K = kit(C), { P, line, box, cone, pane, house, disc } = K, g = mk("g", {}, svg);
  K.plate(g, [[4, -6], [70, -10], [130, 0], [140, 46], [130, 100], [84, 122], [22, 122], [-10, 88], [-10, 30]], 18, 2, -6, 0);

  // the stream, under the wheel and out over the near edge
  const bank = (x) => Array.from({ length: 25 }, (_, i) => { const t = i / 24; return P(x + 7 * Math.sin(t * 3.4) - 3 * t, -9 + t * 127, 0); });
  line(g, open(bank(60)) + open(bank(82)), "nf");
  const ripples = line(g, "");

  // the mill behind its wheel
  house(g, "y", 8, 10, 46, 56, 0, 34, 25, 3, 3);
  box(g, 18, 14, 26, 22, 48, 68, 1.2);
  line(g, pane("y", 46, 28, 0.5, 9, 14) + pane("y", 46, 16, 18, 6, 7) + pane("y", 46, 43, 18, 6, 7) + pane("y", 46, 29.5, 38, 7, 7) + seg(P(11, 46, 31), P(55, 46, 31)) + [16, 26, 36].map((y) => seg(P(46, y, 47), P(54, y, 39))).join(""));

  // the wheel: paddles first, then its drum, then the spokes on the near face
  const wheel = mk("g", {}, g), at = (r, a, x) => P(x, WY + r * Math.cos(a), WZ + r * Math.sin(a));
  const paddles = line(wheel, "", "sil"), rimC = (r, x, n = 48) => Array.from({ length: n }, (_, i) => at(r, (i / n) * Math.PI * 2, x));
  const rim = line(wheel, poly(hull(rimC(R - 7, WX0).concat(rimC(R - 7, WX1)))), "sil");
  line(wheel, poly(rimC(R - 13, WX1)), "nf");
  line(wheel, poly(rimC(R - 8.5, WX1)));
  const spokes = line(wheel, "", "nf");
  line(wheel, poly(hull(rimC(3.4, WX1, 20).concat(rimC(3.4, WX1 + 4, 20)))) + poly(rimC(1.2, WX1 + 4, 14)), "");

  // round huts, thatched
  const hut = (x, y, r, h) => {
    cone(g, x, y, r, r, 0, h);
    line(g, open([P(x - 3, y + r, 0.4), P(x - 3, y + r, h - 1), P(x + 3, y + r * 0.98, h - 1), P(x + 3, y + r * 0.98, 0.4)]));
    cone(g, x, y, r + 5, 1.2, h - 3, h + 25);
    const th = (a, t) => { const q = lerp(r + 5, 1.2, t); return P(x + q * Math.cos(a), y + q * Math.sin(a), lerp(h - 3, h + 25, t)); };
    line(g, [-0.4, 0.05, 0.5, 0.95, 1.4, 1.85].map((a, i) => seg(th(a, i % 2 ? 0.06 : 0.14), th(a, i % 2 ? 0.5 : 0.8))).join(""));
    cone(g, x, y, 3, 1.4, h + 21, h + 28);
  };
  hut(8, 66, 12, 13); hut(37, 88, 14, 14);

  // the well, with its little roof and bucket
  const wx = 115, wy = 34;
  cone(g, wx, wy, 8, 8, 0, 8);
  line(g, poly(ringAt(P, disc(wx, wy, 5), 8)));
  box(g, wx - 8.5, wy - 1, wx - 6.5, wy + 1, 6, 22, 0.8, 0.5);
  line(g, seg(P(wx, wy, 20), P(wx, wy, 12)));
  box(g, wx + 6.5, wy - 1, wx + 8.5, wy + 1, 6, 22, 0.8, 0.5);
  house(g, "x", wx - 9, wy - 6, wx + 9, wy + 6, 21, 0.5, 8, 1.5, 1.4);

  // a plank bridge, then the smithy: back wall, posts, anvil, forge chimney
  box(g, 58, 72, 88, 84, 2, 4.5, 1);
  line(g, [63, 68, 73, 78, 83].map((x) => seg(P(x, 72.8, 4.5), P(x, 83.2, 4.5))).join(""));
  box(g, 92, 74, 120, 78, 0, 17, 0.8);
  box(g, 95, 78, 105, 87, 0, 9, 1);
  box(g, 108, 92, 116, 96, 0, 4, 0.8); box(g, 105, 91, 118, 97, 4, 7.5, 1.4);
  for (const x of [94, 118]) box(g, x - 1.2, 100, x + 1.2, 102.4, 0, 17, 0.8, 0.5);
  house(g, "x", 91, 75, 121, 103, 16.4, 0.6, 14, 2, 2.6);
  box(g, 95, 80, 102, 87, 23, 37, 1);

  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    const a0 = (v * Math.PI) / 180;
    let d = "", s = "";
    for (let i = 0; i < NP; i++) {
      const a = a0 + (i / NP) * Math.PI * 2;
      d += poly(hull([at(R - 9, a, WX0 - 1), at(R, a, WX0 - 1), at(R, a, WX1 + 1), at(R - 9, a, WX1 + 1), at(R - 9, a + 0.07, WX1 + 1), at(R, a + 0.06, WX1 + 1)]));
      if (i % 2 === 0) s += seg(at(3.6, a, WX1), at(R - 13, a, WX1));
      s += seg(at(R - 13, a, WX1), at(R - 7, a, WX1));
    }
    paddles.setAttribute("d", d);
    spokes.setAttribute("d", s);
    let w = "";
    for (let i = 0; i < 6; i++) {
      const t = ((((i * 0.17 + v / 360) % 1) + 1) % 1) * 0.92 + 0.04, x = 71 + 7 * Math.sin(t * 3.4) - 3 * t + (i % 2 ? 4 : -4), y = -9 + t * 127;
      if (y < 68 || y > 88) w += seg(P(x, y - 5, 0), P(x + 0.6, y + 5, 0));
    }
    ripples.setAttribute("d", w);
  }
  const sp = spring(REST, { eps: 0.05 });
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer's place across the fixed village, left to right
  function aim(t) {
    sp.t = t === null ? REST : t * gain;
    rim.classList.add("hi");
    read.textContent = t === null ? "rest" : Math.round(sp.t) + "°";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, {
    move: ([x, y]) => (Math.abs(x - 200) > 185 || y < 8 || y > 312 ? aim(null) : aim((x - 200) / 170)),
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { gain = v; }, destroy: bag.dispose };
}

hairline({
  name: "medievalvillage",
  means: "A medieval village of thatched huts, a well, a smithy and a water mill: the mill wheel turns as the pointer crosses it.",
  rules: [1, 3, 5, 8],
  range: [60, 180, 360],
  tour: [[266, 103], [120, 170], [225, 130], null],
  mount,
});
