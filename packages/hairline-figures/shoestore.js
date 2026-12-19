/**
 * Shoe shop: a two-wall shop with a wall of nine shoes, a pile of boxes, a
 * buttoned bench and a foot measure. Each shoe stands on its own shelf, which
 * slides out round the pointer. At rest they stand uneven, one trainer out,
 * bright. The slider is how far they come.
 *
 * The pattern: a falloff over a grid, one spring per shelf; the hit is on a
 * fixed plane in front of the wall.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt,
  rrect, seg, spring, stepS, disposer, mk, place, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The shop's shell and its few builders. X(x), Y(y), Z(z) are the three flat planes. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const X = (x) => (u, v) => P(x, u, v), Y = (y) => (u, v) => P(u, y, v), Z = (z) => (u, v) => P(u, v, z);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const rect = (M, a, b, c, d, r = 0.8) => poly(rrect(a, b, c, d, r, 4).map((q) => M(q.u, q.v)));
  const oval = (M, u, v, a, b = a) => poly(circ(1, 36).map((q) => M(u + q.u * a, v + q.v * b)));
  const shape = (M, pts, r = 2) => poly(fillet(pts.map((q) => M(q[0], q[1])), pts.map(() => r), 5));
  const path = (M, pts) => open(pts.map((q) => M(q[0], q[1])));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  // a flat outline given a thickness: each edge from the near copy or the far one, by the side it faces
  const slab = (Mn, Mf, pts, r = 2) => {
    const at = (M) => fillet(pts.map((q) => M(q[0], q[1])), pts.map(() => r), 4);
    const a = at(Mn), b = at(Mf), v = [a[0][0] - b[0][0], a[0][1] - b[0][1]];
    const area = a.reduce((s, q, i) => { const n = a[(i + 1) % a.length]; return s + q[0] * n[1] - n[0] * q[1]; }, 0);
    let crease = "";
    const out = a.flatMap((q, i) => {
      const j = (i + 1) % a.length, n = ((a[j][1] - q[1]) * v[0] - (a[j][0] - q[0]) * v[1]) * Math.sign(area);
      if (n > 0) return [q, a[j]];
      crease += seg(q, a[j]);
      return [b[i], b[j]];
    });
    return { sil: poly(out), crease };
  };
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  // the pointer on a wall plane: [y, z] on x = x, or [x, z] on y = y
  const o = P(0, 0, 0), kx = P(1, 0, 0)[0] - o[0], ky = P(1, 0, 0)[1] - o[1], kz = o[1] - P(0, 0, 1)[1];
  const onX = (p, x) => { const y = x - (p[0] - o[0]) / kx; return [y, (o[1] + (x + y) * ky - p[1]) / kz]; };
  return { C, P, front, g, X, Y, Z, line, rect, oval, shape, path, box, cyl, slab, onX };
}

/** One spring per part, its target a falloff from the pointer's place on the resting parts. */
function field({ stage, svg, read, value, parts, fav, where, far, unit, max, span }) {
  const bag = disposer();
  let reach = value, last = null;
  for (const q of parts) q.s = spring(q.rest);
  const B = register(stage, (dt) => {
    let m = false;
    for (const q of parts) {
      if (stepS(q.s, dt)) m = true;
      if (q.s.x !== q.was) q.draw((q.was = q.s.x));
    }
    return m;
  });
  bag.add(B.unregister);
  function aim(p) {
    last = p;
    const w = p && where(p), d = parts.map((q) => (w ? Math.hypot(...q.at.map((v, i) => v - w[i])) : 0));
    const near = Math.min(...d), act = w ? d.indexOf(near) : fav;
    parts.forEach((q, i) => {
      q.s.t = w ? max * reach * clamp(1 - (d[i] - near) / span, far, 1) : q.rest;
      for (const e of q.hi) e.classList.toggle("hi", i === act);
    });
    read.textContent = w ? Math.round(parts[act].s.t) + unit : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(last); }, destroy: bag.dispose };
}

const COLS = [7, 37, 67], ROWS = [12, 34, 56], REST = [[4, 10, 2], [8, 3, 40], [2, 12, 6]];
/** Side views, heel at 0 and toe at 23: the outline, then the lines on its side. */
const SHOES = {
  trainer: [[[0, 0], [23, 0], [24, 3], [21, 6.4], [14, 8.4], [10.5, 13], [1, 13.6], [0, 7]], [[0.4, 2.6], [23.6, 2.6]], [[11, 6.6], [14, 9]], [[8.4, 8], [11.6, 11.4]]],
  boot: [[[0, 0], [23, 0], [24, 4], [20, 7.4], [12, 9.6], [11.5, 19], [0.6, 19], [1, 8]], [[0.4, 2.8], [23.6, 2.8]], [[1, 15.6], [11.6, 15.6]]],
  wedge: [[[0, 0], [24, 0], [24.6, 3], [20, 6], [13, 7], [9, 10.5], [4, 11.5], [0, 13.6]], [[0.3, 7], [9, 4.2], [24.4, 2.4]], [[12, 3.6], [15, 6.6]]],
};
const WHAT = [["boot", "trainer", "wedge"], ["wedge", "boot", "trainer"], ["trainer", "wedge", "boot"]];

function mount({ stage, svg, read }, value) {
  const { P, front, g, X, Y, line, rect, oval, path, box, cyl, slab, onX } = kit(svg, 1.86, 106, 98, 80);

  // the far wall: a low mirror, and lidded boxes piled under it
  line(g, rect(Y(0), 46, 52, 102, 74, 2), "");
  line(g, rect(Y(0), 48.5, 54.5, 99.5, 71.5, 1) + path(Y(0), [[60, 57], [67, 69]]) + path(Y(0), [[66, 57], [70, 64]]));
  [[47, 3], [67, 5], [87, 4]].forEach(([x, n]) => {
    for (let i = 0; i < n; i++) {
      const z = i * 9.4, d = i % 2;
      box(g, x + d, 1, x + 16 + d, 22, z, z + 6, 0.8);
      line(g, oval(Y(22), x + 8 + d, z + 2.8, 1.3));
      box(g, x - 0.6 + d, 0.6, x + 16.6 + d, 22.8, z + 5.6, z + 9.2, 1);
    }
  });

  // the shoe wall: each shoe on its own sliding shelf
  line(g, rect(X(0), 3, 5, 96, 78, 2), "");
  const parts = [];
  ROWS.forEach((z, r) => COLS.forEach((y, c) => {
    const e = mk("g", {}, g), tray = solid(e), s = solid(e), side = line(e, ""), [out, ...marks] = SHOES[WHAT[r][c]];
    const put3 = (q) => [y + 0.5 + q[0], z + q[1]], outline = out.map(put3);
    parts.push({
      at: [y + 12, z + 7], rest: REST[r][c], hi: [s.sil],
      draw(cm) {
        const x = cm / 2 + 2, [a, b] = rings(0, y - 1.5, x + 11, y + 26, 1.4, 0.8);
        put(tray, prism(P, front, a, b, z - 2.4, z));
        put(s, slab(X(x + 8.5), X(x), outline, 2.4));
        side.setAttribute("d", marks.map((m) => path(X(x + 8.5), m.map(put3))).join(""));
      },
    });
  }));

  // the fitting bench, buttoned, on four feet
  for (const [x, y] of [[57, 46], [95, 46], [57, 62], [95, 62]]) cyl(g, x, y, 1.5, 0, 8, 0);
  box(g, 52, 42, 100, 66, 7, 11, 3);
  box(g, 52, 42, 100, 66, 11, 18, 5, 2.4);
  for (const x of [62, 76, 90]) for (const y of [49, 59]) place(mk("circle", { r: 1.6, class: "dot off" }, g), P(x, y, 18));
  // the foot measure on the floor: plate, sole, heel cup, toe bar and scale
  box(g, 54, 76, 94, 92, 0, 2, 5, 1.2);
  line(g, poly(hull(ringAt(P, disc(65, 84, 4), 2).concat(ringAt(P, disc(79, 84, 5), 2)))), "nf");
  line(g, open(Array.from({ length: 13 }, (_, i) => { const t = Math.PI * (0.5 + i / 12); return P(64 + 6 * Math.cos(t), 84 + 6 * Math.sin(t), 2); })), "nf sil");
  box(g, 86, 77, 88.6, 91, 2, 5, 0.8, 0.5);
  for (let x = 67; x < 85; x += 3) line(g, seg(P(x, 90.8, 2), P(x, 89.2, 2)));

  return field({ stage, svg, read, value, parts, fav: 5, where: (p) => onX(p, 10), far: 0.06, unit: " cm", max: 64, span: 64 });
}

hairline({
  name: "shoestore",
  means: "A shoe shop cut open: the shoes slide out from the wall on their shelves, the one under the pointer farthest.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.1],
  tour: [[90, 150], [130, 180], [160, 120], null],
  mount,
});
