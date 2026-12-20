/**
 * Architect's studio: a raked drawing board with its straightedge and lamp
 * under a tall window, and a plan chest of wide shallow drawers with two
 * building models on top; a contoured site model sits on a low table. The drawers slide out round the pointer, the
 * nearest the farthest. At rest one drawer is ajar, bright. The slider is how
 * far a drawer comes out.
 *
 * The pattern: a discrete choice, staggered tweens with a falloff; the hit is
 * on the drawers' closed fronts.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The scene's slab, its two back walls when H is given, and the few builders. X(x), Y(y), Z(z) are the flat planes. */
function kit(svg, S, W, D, H, top = H, T = 4) {
  const C = Cam(45, 0.5, S), t = H ? T : 0;
  fit(C, [[-t, D, -4], [W, -t, -4], [W, D, -4], [-t, -t, top], [-t, D, H], [W, -t, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const X = (x) => (u, v) => P(x, u, v), Y = (y) => (u, v) => P(u, y, v), Z = (z) => (u, v) => P(u, v, z);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const rect = (M, a, b, c, d, r = 0.8) => poly(rrect(a, b, c, d, r, 4).map((q) => M(q.u, q.v)));
  const path = (M, ...pts) => open(pts.map((q) => M(q[0], q[1])));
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
  // a round bar between two world points
  const rod = (p, a, b, r = 0.8, cls = "sil") => line(p, poly(hull([a, b].flatMap((q) => { const c = P(...q); return circ(r * S, 12).map((k) => [c[0] + k.u, c[1] + k.v]); }))), cls);
  // a convex solid from its corners, rounded
  const block = (p, pts, r = 1.6, cls = "sil") => { const h = hull(pts.map((q) => P(...q))); return line(p, poly(fillet(h, h.map(() => r), 4)), cls); };
  box(g, -t, -t, W, D, -4, 0, 3, 1.4);
  if (H) {
    const b = 0.9, i = T - b;
    put(solid(g), {
      sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
      crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
    });
  }
  // the pointer on an upright plane: [y, z] on x = x, or [x, z] on y = y
  const o = P(0, 0, 0), kx = P(1, 0, 0)[0] - o[0], ky = P(1, 0, 0)[1] - o[1], kz = o[1] - P(0, 0, 1)[1];
  const onY = (p, y) => { const x = y + (p[0] - o[0]) / kx; return [x, (o[1] + (x + y) * ky - p[1]) / kz]; };
  return { P, g, X, Y, line, rect, path, box, cyl, rod, block, onY };
}

const N = 6, X0 = 54, X1 = 116, FY = 30, Z0 = 5, DZ = 7, FAV = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, X, Y, line, rect, path, box, cyl, rod, block, onY } = kit(svg, 1.66, 124, 122, 84);
  let pull = value, over = null;

  // a section drawing pinned up by the corner, and the tall window
  line(g, rect(Y(0), 8, 42, 36, 74, 0.8), "");
  line(g, path(Y(0), [12, 48], [32, 48]) + path(Y(0), [15, 48], [15, 60], [22, 68], [29, 60], [29, 48]) + path(Y(0), [15, 60], [29, 60]) + path(Y(0), [22, 48], [22, 60]));
  line(g, rect(X(0), 42, 22, 106, 76, 1), "sil"); line(g, rect(X(0), 44, 24, 104, 74, 0.8) + path(X(0), [44, 56], [104, 56]) + path(X(0), [64, 24], [64, 74]) + path(X(0), [84, 24], [84, 74]));

  // the plan chest: plinth and carcass, then the drawers from the bottom up
  box(g, X0 + 2, 2, X1 - 2, FY - 2, 0, Z0 - 1, 0.8, 0);
  const TOP = Z0 + N * DZ;
  box(g, X0, 0, X1, FY, Z0 - 1, TOP + 1, 1, 0.6);
  const drawers = Array.from({ length: N }, (_, i) => {
    const e = mk("g", {}, g);
    return { i, z: Z0 + i * DZ, s: solid(e), well: line(e, "", ""), sheet: line(e, ""), pulls: line(e, "", "nf"), y: tween(0), last: NaN };
  });
  box(g, X0 - 1, -0.5, X1 + 1, FY + 1, TOP, TOP + 2.4, 1.2, 1);
  // two massing models on the chest: a stepped tower and a gabled house
  const T = TOP + 2.4;
  box(g, 88, 5, 112, 25, T, T + 1.4, 0.8, 0.5);
  box(g, 92, 8, 108, 22, T + 1.4, T + 10, 0.8, 0.6); box(g, 94, 8, 104, 18, T + 10, T + 24, 0.8, 0.6); box(g, 95.5, 9, 101, 15, T + 24, T + 33, 0.8, 0.6);
  box(g, 58, 5, 82, 25, T, T + 1.4, 0.8, 0.5);
  block(g, [[62, 9, T + 1.4], [78, 9, T + 1.4], [62, 21, T + 1.4], [78, 21, T + 1.4], [78, 9, T + 9], [62, 21, T + 9], [78, 21, T + 9], [62, 15, T + 16], [78, 15, T + 16]], 0.8);
  line(g, open([P(62, 21, T + 9), P(78, 21, T + 9), P(78, 15, T + 16)]) + seg(P(78, 21, T + 9), P(78, 21, T + 1.8)) + rect(Y(21), 66, T + 1.6, 69, T + 6.6, 0.3) + rect(Y(21), 72, T + 3.6, 75.4, T + 6.6, 0.3));

  function draw(d, v) {
    d.last = v;
    const y = FY + v, z1 = d.z + DZ - 0.8, pts = [];
    for (const x of [X0 + 0.8, X1 - 0.8]) for (const yy of [FY, y + 1]) for (const z of [d.z, z1]) pts.push(P(x, yy, z));
    const h = hull(pts);
    const M = (u, w) => P(u, w, z1);
    put(d.s, { sil: poly(fillet(h, h.map(() => 1.2), 3)), crease: open([M(X0 + 1.4, y + 0.4), M(X1 - 1.4, y + 0.4), M(X1 - 1.4, FY)]) });
    d.well.setAttribute("d", v > 1.5 ? poly([M(X0 + 3, FY), M(X1 - 3, FY), M(X1 - 3, y - 1), M(X0 + 3, y - 1)]) : "");
    d.sheet.setAttribute("d", v > 6 ? open([M(X0 + 8, FY), M(X0 + 8, y - 4), M(X1 - 12, y - 4), M(X1 - 12, FY)]) + (v > 12 ? open([M(X0 + 14, FY), M(X0 + 14, y - 8), M(X0 + 30, y - 8), M(X0 + 30, FY)]) + seg(M(X0 + 22, FY), M(X0 + 22, y - 8)) : "") : "");
    d.pulls.setAttribute("d", [X0 + 12, X1 - 20].map((x) => open([[x, 4], [x, 2.2], [x + 8, 2.2], [x + 8, 4]].map((q) => P(q[0], y + 1, d.z + q[1])))).join(""));
  }

  // the drawing board: trestle legs, the raked board, a sheet with a plan, the rule
  for (const y of [56, 102]) { rod(g, [12, y, 0.8], [26, y, 45], 1); rod(g, [40, y, 0.8], [26, y, 45], 1); }
  rod(g, [26, 56, 20], [26, 102, 20], 0.9);
  const R = (u, v) => P(44 - u * 33, 50 + v * 58, 32 + u * 30), under = [[0, 0], [1, 0], [1, 1], [0, 1]].map((q) => { const p = R(...q); return [p[0], p[1] + 4]; });
  const at = (a, b, c, d) => poly([R(a, b), R(c, b), R(c, d), R(a, d)]), H = hull([R(0, 0), R(1, 0), R(1, 1), R(0, 1), ...under]);
  line(g, poly(fillet(H, H.map(() => 2), 4)), "sil");
  line(g, at(0.03, 0.02, 0.97, 0.98)); line(g, at(0.14, 0.1, 0.9, 0.86), "");
  const way = (...q) => open(q.map((p) => R(...p)));
  line(g, way([0.5, 0.2], [0.8, 0.2], [0.8, 0.74], [0.36, 0.74], [0.36, 0.48], [0.5, 0.48], [0.5, 0.2]) + way([0.8, 0.48], [0.62, 0.48]) + way([0.5, 0.6], [0.36, 0.6]), "nf");
  line(g, at(0.22, -0.02, 0.28, 1.02), "sil");
  rod(g, [13, 109, 60], [9, 109, 76], 0.7); rod(g, [9, 109, 76], [24, 100, 82], 0.7);
  const c = (r, z) => circ(r, 24).map((q) => P(25 + q.u, 99 + q.v, z));
  line(g, poly(hull([...c(5.4, 74), ...c(2, 82)])), "sil");
  // the draughtsman's stool
  cyl(g, 66, 100, 7, 0, 1.6, 0); cyl(g, 66, 100, 1.1, 1.6, 20, 0); cyl(g, 66, 100, 7.4, 20, 23.4, 1.4);
  // the site model: contours stepping up to one small house
  box(g, 88, 82, 118, 114, 0, 9, 1.6, 1);
  box(g, 91, 85, 112, 109, 9, 11, 6, 0.8); box(g, 92, 86, 107, 104, 11, 13, 6, 0.8); box(g, 93, 87, 102, 98, 13, 15, 4, 0.8);
  box(g, 95, 89, 100, 95, 15, 20, 0.6, 0.5);

  const B = register(stage, (dt, now) => {
    let m = false;
    for (const d of drawers) {
      const v = tval(d.y, now);
      if (v !== d.last) draw(d, v);
      if (!tdone(d.y, now)) m = true;
    }
    return m;
  });
  bag.add(B.unregister);
  function aim(p) {
    over = p;
    const a = p ? clamp(Math.floor((onY(p, FY + 1)[1] - Z0) / DZ), 0, N - 1) : FAV, now = performance.now();
    for (const d of drawers) {
      const n = Math.abs(d.i - a);
      tset(d.y, p ? pull * [1, 0.72, 0.46, 0.24, 0.1, 0][n] : d.i === FAV ? 7 : d.i === 1 ? 3 : 0, now, n * 45);
      d.s.sil.classList.toggle("hi", d.i === a);
    }
    read.textContent = p ? Math.round(pull * 2.5) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { pull = v; aim(over); }, destroy: bag.dispose };
}

hairline({
  name: "architectstudio",
  means: "An architect's studio with a drawing board and models: the plan chest drawers slide out round the pointer.",
  rules: [1, 2, 3, 5, 8],
  range: [14, 38, 42],
  tour: [[263, 179], [256, 205], [280, 165], null],
  mount,
});
