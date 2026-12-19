/**
 * Furniture showroom: a corner of the shop floor with three round plinths, an
 * armchair with its lamp, a made bed and a dining table with its chairs.
 * Every plinth is a turntable: each turns its set to face the pointer, and
 * the one nearest is bright. At rest they stand turned three different ways.
 * The slider is how far round they come.
 *
 * The pattern: an aim per part, a spring on each angle; the hit is on the
 * plinth tops' plane. Each set is painted back to front for the way it faces.
 */
const {
  Cam, circ, disposer, facing, fillet, fit, hull, mk, open, pointer,
  poly, prism, proj, put, register, rings, rrect, seg, solid, spring,
  stepS, unproj,
} = HL;

const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
/** A ring turned by a about the origin, then stood at (cx, cy). */
const spin = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

/** The room: a slab and two back walls, and its few builders, all rounded and all opaque. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const wire = (p, pts, cls) => line(p, open(pts.map((q) => P(...q))), cls);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, (x1 - x0) * 0.3, (y1 - y0) * 0.3));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  // a soft solid: the hull of balls [x, y, z, r]
  const soft = (balls) => poly(hull(balls.flatMap(([x, y, z, r]) => { const c = P(x, y, z); return circ(r * S, 28).map((q) => [c[0] + q.u, c[1] + q.v]); })));
  const loaf = (p, balls, cls = "sil") => line(p, soft(balls), cls);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { C, P, front, g, line, wire, box, cyl, soft, loaf, fy, fx };
}
const Z = 5, R = 25, FAV = 0;
// a set is boxes [x0, y0, x1, y1, z0, z1, corner], its front along +x
const round = (x, y, r, z0, z1) => [x - r, y - r, x + r, y + r, z0, z1, r];
const LOUNGE = [
  [-6, -8, 10, 8, 0, 9, 1.4], [-6, -8, 11.4, 8, 9, 13, 2.4], [-13, -12, -6, 12, 0, 27, 3], [-6, -13, 10, -8, 0, 17, 2.4], [-6, 8, 10, 13, 0, 17, 2.4],
  round(-7, 18, 3.6, 0, 1.2), round(-7, 18, 0.7, 1.2, 33), round(-7, 18, 6, 33, 42), round(-3, -19, 4.4, 0, 11), round(-3, -19, 1.8, 11, 17),
];
const BED = [
  [-20, -14, -17, 14, 0, 25, 1.3], [-17, -12, 19, 12, 0, 5, 1.6], [-17, -12, 19, 12, 5, 11, 2.4], [-15, -10.6, -8, -0.8, 11, 14.4, 2.6], [-15, 0.8, -8, 10.6, 11, 14.4, 2.6],
  [-5, -12.6, 19.6, 12.6, 11, 12.6, 2.4], [-14, 14.4, -6, 21, 0, 9, 1.2], round(-10, 17.7, 0.6, 9, 13), round(-10, 17.7, 3, 13, 18),
];
const chair = (x, y, dx, dy) => [
  [x - 2, y - 2, x + 2, y + 2, 0, 8, 1], [x - 4.4, y - 4.4, x + 4.4, y + 4.4, 8, 10, 1.6],
  dx ? [x + dx * 4.9 - 0.9, y - 4.4, x + dx * 4.9 + 0.9, y + 4.4, 10, 25, 0.8] : [x - 4.4, y + dy * 4.9 - 0.9, x + 4.4, y + dy * 4.9 + 0.9, 10, 25, 0.8],
];
const DINING = [round(0, 0, 6, 0, 1.4), round(0, 0, 1.8, 1.4, 15), round(0, 0, 12, 15, 17), round(0, 0, 2.2, 17, 24), ...chair(-16, 0, -1, 0), ...chair(0, 16, 0, 1), ...chair(0, -16, 0, -1)];
const SETS = [[32, 90, LOUNGE, 0.5], [90, 32, BED, 1.2], [91, 91, DINING, 0.75]];

/** Back to front for a viewer along (vx, vy): b waits for a when a is behind it on every axis that parts them. */
function painted(items, vx, vy) {
  const sign = (a, b, i, j, v) => (a[j] <= b[i] + 0.01 ? v : b[j] <= a[i] + 0.01 ? -v : 0);
  const behind = (a, b) => { const s = [sign(a, b, 0, 2, vx), sign(a, b, 1, 3, vy), sign(a, b, 4, 5, 1)]; return s.some((n) => n > 1e-6) && !s.some((n) => n < -1e-6); };
  const left = items.map((_, i) => i), out = [];
  while (left.length) { const k = left.findIndex((b) => left.every((a) => a === b || !behind(items[a], items[b]))); out.push(...left.splice(Math.max(k, 0), 1)); }
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, front, g, line, wire, box, cyl, fy, fx } = kit(svg, 1.66, 124, 124, 66);
  let reach = value;

  // the shop window on the left wall
  line(g, fx(0, 54, 12, 116, 58, 1.2), "");
  for (const y of [74, 95]) line(g, fx(0, y - 0.7, 12, y + 0.7, 58, 0.3), "");
  // a wardrobe in the corner
  box(g, 0, 10, 15, 44, 0, 54, 1.4);
  for (const y of [12, 27.8]) line(g, fx(15, y, 3, y + 14.2, 51, 1));
  for (const y of [24.6, 29.4]) wire(g, [[15, y, 24], [15, y, 31]], "nf sil");
  // rugs hung on their rail
  box(g, 28, 0, 118, 2.6, 58, 60, 0.8, 0.5);
  [[32, 20, 14], [58, 24, 22], [88, 26, 12]].forEach(([x, w, z], k) => {
    box(g, x, 0.6, x + w, 2, z, 58, 0.5, 0.3);
    line(g, fy(2, x + 3, z + 4, x + w - 3, 54, 1));
    if (k === 1) for (const r of [4, 8]) line(g, poly([[0, 1.7], [1, 0], [0, -1.7], [-1, 0]].map(([a, b]) => P(x + w / 2 + a * r * 0.8, 2, 40 + b * r))));
    else for (let i = 1; i < 4; i++) wire(g, [[x + 3, 2, z + 4 + i * (50 - z) / 4], [x + w - 3, 2, z + 4 + i * (50 - z) / 4]]);
    for (let u = 2; u < w - 0.5; u += 3) wire(g, [[x + u, 2, z], [x + u, 2, z - 2.4]]);
  });

  const sets = SETS.map(([x, y, items, rest]) => {
    const base = cyl(g, x, y, R, 0, Z, 1.4), p = mk("g", {}, g);
    const parts = items.map((b) => ({ s: solid(p), ring: rings(b[0], b[1], b[2], b[3], b[6], Math.min(0.8, (b[2] - b[0]) * 0.3, (b[3] - b[1]) * 0.3)) }));
    return { x, y, rest, items, base, p, parts, a: spring(rest), last: NaN, order: "" };
  });

  const B = register(stage, (dt) => {
    let m = false;
    for (const s of sets) {
      if (stepS(s.a, dt)) m = true;
      if (s.a.x === s.last) continue;
      const a = (s.last = s.a.x);
      s.parts.forEach((b, i) => put(b.s, prism(P, front, spin(b.ring[0], a, s.x, s.y), spin(b.ring[1], a, s.x, s.y), Z + s.items[i][4], Z + s.items[i][5])));
      const row = painted(s.items, Math.cos(a) + Math.sin(a), Math.cos(a) - Math.sin(a)), key = row.join();
      if (key !== s.order) { s.order = key; s.p.append(...row.map((i) => s.parts[i].s.g)); }
    }
    return m;
  });
  bag.add(B.unregister);

  function face(p) {
    const o = p && unproj(C, p[0], p[1], Z), far = (s) => Math.hypot(o[0] - s.x, o[1] - s.y), turn = Math.PI * 2;
    const act = o ? sets.reduce((a, s, i) => (far(s) < far(sets[a]) ? i : a), 0) : FAV;
    sets.forEach((s, i) => {
      const off = o && far(s) > 5 ? Math.atan2(o[1] - s.y, o[0] - s.x) - s.rest : 0, to = s.rest + (off - turn * Math.round(off / turn)) * reach;
      s.a.t += to - s.a.t - turn * Math.round((to - s.a.t) / turn);
      s.base.sil.classList.toggle("hi", i === act);
      if (i === act) read.textContent = o ? Math.round((to - s.rest) * 180 / Math.PI) + "°" : "rest";
    });
    B.wake();
  }
  face(null);
  bag.add(pointer(stage, { move: face, leave: () => face(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "furnitureshowroom",
  means: "A furniture showroom: an armchair, a bed and a dining set on turntables, each turning to face the pointer.",
  rules: [1, 5, 6, 8],
  range: [0.3, 0.9, 1],
  tour: [[130, 180], [270, 190], [200, 210], null],
  mount,
});
