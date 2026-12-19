/**
 * Optician shop: a two-wall shop with a lit wall of nine pairs of glasses, a
 * sight chart, a long mirror, and a test chair under its lens head. The glasses
 * step out of the wall on their pegs round the pointer. At rest one pair is
 * out, bright. The slider is how far they come.
 *
 * The pattern: a falloff over a grid, one spring per pair; the hit is on a
 * fixed plane in front of the wall.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect,
  seg, spring, stepS, disposer, mk, place, pointer, put, register, solid,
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
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  // the pointer on a wall plane: [y, z] on x = x, or [x, z] on y = y
  const o = P(0, 0, 0), kx = P(1, 0, 0)[0] - o[0], ky = P(1, 0, 0)[1] - o[1], kz = o[1] - P(0, 0, 1)[1];
  const onY = (p, y) => { const x = y + (p[0] - o[0]) / kx; return [x, (o[1] + (x + y) * ky - p[1]) / kz]; };
  return { C, P, front, g, X, Y, Z, line, rect, oval, shape, path, box, cyl, onY };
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

const COLS = [22, 55, 88], ROWS = [16, 38, 60], REST = [[4, 12, 6], [10, 4, 44], [2, 14, 8]];
const KIND = [["square", "cat", "round"], ["cat", "round", "square"], ["round", "square", "cat"]];
/** One lens, centred, its outer side toward +u. */
const LENS = {
  round: circ(6.2, 28).map((q) => [q.u, q.v]),
  square: rrect(-6.6, -4.6, 6.6, 4.6, 2.2, 6).map((q) => [q.u, q.v]),
  cat: fillet([[-6, 3.6], [8.6, 6.4], [6, -3.4], [0, -5.2], [-5.4, -3]], [3, 1.6, 4, 4, 4], 6),
};

function mount({ stage, svg, read }, value) {
  const { P, front, g, X, Y, line, rect, oval, path, box, cyl, onY } = kit(svg, 1.84, 108, 98, 82);

  // the sight chart on one wall: rings that shrink row by row, a lamp over it
  box(g, 0, 60, 2.4, 94, 28, 72, 1);
  [[1, 5, 63], [2, 3.4, 51.5], [3, 2.3, 42.5], [4, 1.4, 35]].forEach(([n, r, z]) => { for (let i = 0; i < n; i++) line(g, oval(X(2.4), 77 + (i - (n - 1) / 2) * (r * 2 + 3.4), z, r), "nf"); });
  box(g, 0, 65, 8, 89, 75, 78, 1);
  // a long mirror beside it
  line(g, rect(X(0.4), 22, 12, 42, 70, 9), "sil");
  line(g, rect(X(0.4), 24.2, 14.2, 39.8, 67.8, 7) + path(X(0.4), [[28, 42], [35, 54]]) + path(X(0.4), [[32, 40], [36, 47]]));

  // the lit wall: a bay to each pair of glasses, the strip light along its top
  const parts = [];
  for (const x of COLS) for (const z of ROWS) line(g, rect(Y(0), x - 15.5, z - 10, x + 15.5, z + 11, 2));
  box(g, 5, 0, 105, 6, 74, 77, 1);
  ROWS.forEach((z, r) => COLS.forEach((x, c) => {
    const e = mk("g", {}, g), arms = line(e, "", "nf"), peg = solid(e), bridge = line(e, "", "nf sil"), lens = line(e, "", "sil"), rim = line(e, ""), pts = LENS[KIND[r][c]];
    parts.push({
      at: [x, z], rest: REST[r][c], hi: [lens, bridge],
      draw(cm) {
        const y = cm / 2 + 3, M = Y(y), b = Math.max(y - 17, 0.5), [a, i] = rings(x - 1.5, 0, x + 1.5, y, 0.8, 0.5);
        put(peg, prism(P, front, a, i, z - 2.4, z + 0.2));
        const two = (k) => [-1, 1].map((s) => poly(pts.map(([u, v]) => M(x + s * (8 + u * k), z + v * k)))).join("");
        arms.setAttribute("d", [-1, 1].map((s) => open([P(x + s * 14.6, y, z + 2.6), P(x + s * 14.6, b, z + 2.6), P(x + s * 14.6, Math.max(b - 2, 0.2), z - 1)])).join(""));
        bridge.setAttribute("d", path(M, [[x - 2.4, z + 1.6], [x - 1, z + 2.9], [x + 1, z + 2.9], [x + 2.4, z + 1.6]]));
        lens.setAttribute("d", two(1));
        rim.setAttribute("d", two(0.74));
      },
    });
  }));

  // the test chair: foot, stem, back with its head rest, arms and seat
  const cx = 34, cy = 66;
  cyl(g, cx, cy, 12, 0, 2.6, 1.4);
  cyl(g, cx, cy, 3, 2.6, 14, 0);
  box(g, cx - 11, cy - 13, cx + 11, cy - 8, 17, 44, 3, 1.4);
  box(g, cx - 6, cy - 12.5, cx + 6, cy - 8, 45, 54, 2.2, 1.2);
  box(g, cx - 14, cy - 10, cx - 11, cy + 8, 25, 28, 1.4);
  box(g, cx - 11, cy - 10, cx + 11, cy + 13, 13, 19, 4, 1.6);
  box(g, cx + 11, cy - 10, cx + 14, cy + 8, 25, 28, 1.4);
  box(g, cx - 7, cy + 13, cx + 7, cy + 22, 4, 6, 2);
  // the lens head on its stand, swung before the sitter
  const sx = 63, sy = 78;
  box(g, sx - 10, sy - 9, sx + 10, sy + 9, 0, 14, 2);
  cyl(g, sx, sy, 2, 14, 80, 0);
  box(g, cx - 1.6, sy - 1.6, sx + 2, sy + 1.6, 76, 79.4, 1.4, 0.6);
  cyl(g, cx, sy, 1.2, 66, 76, 0);
  const H = Y(sy + 2), Hb = Y(sy - 2);
  for (const s of [-1, 1]) {
    const u = cx + s * 7.4, ring = circ(7.4, 36).map((q) => [u + q.u, 61 + q.v]);
    line(g, poly(hull(ring.flatMap((q) => [H(...q), Hb(...q)]))), "sil");
    line(g, oval(H, u, 61, 6.2)); line(g, oval(H, u, 61, 2.4), "nf");
    for (let i = 0; i < 6; i++) place(mk("circle", { r: 0.9, class: "dot off" }, g), H(u + 4.3 * Math.cos(i * Math.PI / 3), 61 + 4.3 * Math.sin(i * Math.PI / 3)));
  }

  return field({ stage, svg, read, value, parts, fav: 5, where: (p) => onY(p, 8), far: 0.1, unit: " cm", max: 72, span: 72 });
}

hairline({
  name: "opticianshop",
  means: "An optician cut open: the glasses step out of the lit wall on their pegs, the pair under the pointer farthest.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.1],
  tour: [[230, 110], [270, 150], [310, 130], null],
  mount,
});
