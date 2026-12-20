/**
 * Kids' bedroom: a loft bed with a slide down its front and a ladder at its
 * end, a desk and two toy drawers underneath, a kite on the wall. The drawers
 * roll out to the pointer, the nearer one farther. At rest one stands a
 * little open, bright. The slider is how far they roll.
 *
 * The pattern: a falloff over sliding parts, one spring each; the hit is the
 * nearest resting part on screen.
 */
const {
  Cam, circ, clamp, disposer, facing, fillet, fit, hull, mk, open, pointer, poly, prism, proj,
  put, register, rings, rrect, seg, solid, spring, stepS,
} = HL;

/** The room's shell and its few builders. X(x), Y(y), Z(z) are the three flat planes. inn is the inner foot of the walls, out the outer. */
function kit(svg, S, W, D, H, inn = [[0, D], [0, 0], [W, 0]], out = [[-4, D], [-4, -4], [W, -4]]) {
  const C = Cam(45, 0.5, S), at = (q, z) => q.map(([x, y]) => [x, y, z]);
  fit(C, [...at(out, H), ...at([...out, [W, D]], -4)], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), W3 = (q) => q.map((p) => P(...p));
  const X = (x) => (u, v) => P(x, u, v), Y = (y) => (u, v) => P(u, y, v), Z = (z) => (u, v) => P(u, v, z);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const soft = (q, r = 1.4) => poly(fillet(W3(q), q.map(() => r), 3));
  const rect = (M, a, b, c, d, r = 0.8) => poly(rrect(a, b, c, d, r, 4).map((q) => M(q.u, q.v)));
  const oval = (M, u, v, a, b = a) => poly(circ(1, 32).map((q) => M(u + q.u * a, v + q.v * b)));
  const path = (M, pts) => open(pts.map((q) => M(...q)));
  const rod = (p, pts, cls = "nf") => line(p, open(W3(pts)), cls);
  const ring = (x, y, r, z) => circ(r, 40).map((q) => P(x + q.u, y + q.v, z));
  // a convex solid of revolution: the hull of its rings [r, z]
  const turn = (x, y, prof) => poly(hull(prof.flatMap(([r, z]) => ring(x, y, r, z))));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, b ? i : null, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p), o = (q) => circ(q, 44).map((e) => ({ ...e, u: e.u + x, v: e.v + y }));
    put(s, prism(P, front, o(r), b ? o(r - b) : null, z0, z1));
    return s;
  };
  // the slab, then the back walls in one piece
  const foot = fillet([...out, [W, D]], Array(out.length + 1).fill(2.4), 4);
  line(g, poly(hull([-4, 0].flatMap((z) => foot.map((q) => P(...q, z))))), "sil");
  line(g, open(fillet(W3([[W - 1.4, 0, 0], [W - 1.4, D - 1.4, 0], [0, D - 1.4, 0]]), [0, 3, 0], 4)));
  line(g, soft([...at(out, H), [W, -4, 0], ...at([...inn].reverse(), 0), [-4, D, 0]], 2.4), "sil");
  line(g, path(Z(H), inn) + inn.slice(1, -1).map((q) => seg(P(...q, 0), P(...q, H))).join(""));
  return { C, P, front, g, X, Y, Z, W3, line, soft, rect, oval, path, rod, ring, turn, box, cyl };
}

const X0 = 35, BED = 46;

function mount({ stage, svg, read }, value) {
  const bag = disposer(), W = 108, D = 100;
  const { P, front, g, X, Y, Z, line, soft, rect, oval, path, rod, turn, box, cyl } = kit(svg, 1.84, W, D, 86);
  let reach = value, last = null;

  // the kite on the wall, its tail in bows, and a shelf with a ball and books
  const K = Y(0.6);
  line(g, poly(fillet([K(74, 78), K(88, 62), K(74, 36), K(60, 62)], [1.6, 1.6, 1.6, 1.6], 3)), "sil");
  line(g, path(K, [[74, 77], [74, 37]]) + path(K, [[61, 62], [87, 62]]), "nf");
  line(g, open(fillet([K(74, 36), K(80, 30), K(72, 24), K(80, 17), K(90, 18)], [0, 8, 8, 8, 0], 6)), "nf");
  for (const [u, v] of [[77.4, 30.4], [75, 24], [79, 18.6]]) line(g, poly([K(u, v), K(u - 4, v + 2.6), K(u - 4, v - 2.6)]) + poly([K(u, v), K(u + 4, v + 2.6), K(u + 4, v - 2.6)]), "");

  // under the loft: the back legs, the desk along the wall, a lamp, books
  for (const [x, y] of [[1, 2], [1, 64]]) box(g, x, y, x + 4, y + 4, 0, BED, 0.8, 0);
  line(g, rect(X(0.6), 8, 30, 30, 41, 1)); 
  box(g, 0, 3, 30, 47, 17, 24, 1.2);
  box(g, 5, 8, 14, 11, 24, 35, 0.6, 0.4); box(g, 5, 11.4, 14, 14, 24, 33, 0.6, 0.4); box(g, 5, 14.4, 14, 18, 24, 36, 0.6, 0.4);
  line(g, rect(Z(24), 14, 22, 26, 33, 0.8), ""); 
  cyl(g, 10, 40, 3.6, 24, 25.4, 0); rod(g, [[10, 40, 25.4], [8, 42, 33], [13, 38, 38]], "nf sil"); line(g, turn(15, 37, [[4.2, 33], [1.6, 38]]), "sil");

  // two toy drawers on the floor: a box each, with its things
  const things = [[[7, 5, 4.4], [18, 12, 3.6], [8, 13, 3], [29, 6, 4.2], [30, 14, 3]], [[8, 12, 4.6], [18, 5, 3.6], [19, 13, 3], [29, 7, 3.6]]];
  const drawers = [[4, 24], [26, 46]].map(([y0, y1], k) => {
    const e = mk("g", {}, g), side = solid(e), well = line(e, "", "nf"), balls = things[k].map(() => [line(e, "", ""), line(e, "")]), face = solid(e), grip = line(e, "", "nf"), wheels = line(e, "", "");
    return { y0, y1, side, well, balls, face, grip, wheels, set: things[k], rest: k ? 5 : 15, at: P(X0, (y0 + y1) / 2, 9), s: spring(0), was: NaN };
  });
  function roll(o, cm) {
    const x1 = X0 + cm, x0 = Math.max(1, x1 - 43), [a, b] = rings(x0, o.y0, x1, o.y1, 1.2, 0.8);
    put(o.side, prism(P, front, a, b, 1.6, 14));
    o.well.setAttribute("d", cm > 5 ? rect(Z(14), X0 - 4, o.y0 + 2, x1 - 3, o.y1 - 2, 1) : "");
    // a ball shows once the drawer has brought it clear of the desk
    o.balls.forEach(([c, d], i) => {
      const [u, v, r] = o.set[i], x = x1 - 4 - u, q = P(x, o.y0 + 2 + v, 14), on = x - r > X0 - 4, R = r * 1.84;
      c.setAttribute("d", on ? poly(circ(R, 28).map((n) => [q[0] + n.u, q[1] - R * 0.3 + n.v])) : "");
      d.setAttribute("d", on ? poly(circ(1, 24).map((n) => [q[0] + n.u * R * 0.4 - n.v * R * 0.5, q[1] - R * 0.3 + n.v * R * 0.8])) : "");
    });
    const [p, r] = rings(x1, o.y0 - 0.6, x1 + 2, o.y1 + 0.6, 0.8, 0.5);
    put(o.face, prism(P, front, p, r, 1.6, 16));
    o.grip.setAttribute("d", rect(X(x1 + 2), o.y0 + 5.6, 9.4, o.y1 - 5.6, 12.4, 1.4));
    o.wheels.setAttribute("d", [o.y0 + 2.6, o.y1 - 2.6].map((y) => oval(X(x1 + 2), y, 1.8, 1.8)).join(""));
  }

  // the loft itself: deck, mattress, pillow, quilt, then the rail along the front
  const bed = mk("g", {}, g);
  box(bed, 34, 46.6, 38, 50.6, 0, BED, 0.8, 0);
  box(bed, 0, 0, 38, 70, BED, BED + 5, 1.4);
  box(bed, 0, 67, 2.6, 69.6, BED + 5, 70, 0.8, 0);
  box(bed, 2, 2, 35, 67, BED + 5, BED + 10, 2.4, 1.2);
  line(bed, soft([[7, 5, 57], [29, 5, 57], [30, 17, 57.6], [6, 17, 57.6]], 5), "");
  line(bed, poly([P(2.4, 24, 56.4), P(35, 24, 56.4), P(35, 66, 56.4), P(2.4, 66, 56.4)])); line(bed, path(Z(56.4), [[2.4, 29], [35, 29]]));
  for (const x of [0, 36]) box(bed, x, -0.4, x + 3, 2.6, BED, 70, 0.8, 0);
  rod(bed, [[1.6, 69, 66], [1.6, 2, 66]], "nf sil");
  for (const z of [60, 66]) box(bed, 36, 2, 38.4, 49, z, z + 3, 0.8, 0);
  for (const y of [17, 33, 48]) box(bed, 36, y, 38.6, y + 3, BED + 4, 70, 0.8, 0);
  // the ladder at the near end
  for (const x of [8, 26]) box(bed, x, 70, x + 2.6, 73, 0, 64, 0.8, 0);
  for (let z = 8; z < 46; z += 9) box(bed, 10.6, 70.6, 26, 72.6, z, z + 2.4, 0.6, 0);

  // the slide: a chute that leaves the deck level, drops, and levels out
  const run = Array.from({ length: 19 }, (_, i) => { const t = i / 18; return [37 + 59 * t, 3 + 44 * (0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, t * 1.12))) ]; });
  const wall = (y, up) => run.map(([x, z]) => [x, y, z + up]), edge = (y) => poly([...wall(y, 5), ...wall(y, -2.4).reverse()].map((q) => P(...q)));
  line(g, edge(52), "sil");
  line(g, poly([...wall(52.6, 0), ...wall(67, 0).reverse()].map((q) => P(...q))), "");
  line(g, edge(67.6), "sil"); line(g, open(wall(67.6, 3.4).map((q) => P(...q))));
  box(g, 62, 63.4, 65, 66.4, 0, 22, 0.6, 0);
  line(g, edge(67.6), "sil"); line(g, open(wall(67.6, 3.2).map((q) => P(...q))));

  // on the floor: building blocks and a ball
  box(g, 66, 80, 76, 90, 0, 9, 1.2); box(g, 77.4, 82, 86, 91, 0, 8, 1.2); box(g, 71, 81, 80, 90, 9, 17.4, 1.2);
  line(g, oval(Y(90), 75.4, 13.2, 2.4) + oval(X(86), 86.4, 4, 2.2));
  const c = P(94, 22, 8), ball = (f) => circ(8 * 1.84, 40).map((q) => [c[0] + f(q.u, q.v), c[1] + q.v]);
  line(g, poly(ball((u) => u)), "sil"); line(g, poly(ball((u, v) => u * 0.45 + v * 0.3))); line(g, oval(Z(16), 94, 22, 2), "");

  const B = register(stage, (dt) => {
    let m = false;
    for (const o of drawers) { if (stepS(o.s, dt)) m = true; if (o.s.x !== o.was) roll(o, o.was = o.s.x); }
    return m;
  });
  bag.add(B.unregister);
  for (const o of drawers) o.s = spring(o.rest);
  function aim(p) {
    last = p;
    const d = p && drawers.map((o) => Math.hypot(o.at[0] - p[0], o.at[1] - p[1])), act = p ? (d[0] < d[1] ? 0 : 1) : 0;
    drawers.forEach((o, i) => {
      o.s.t = p ? 43 * reach * (i === act ? 1 : clamp(0.9 - Math.abs(d[0] - d[1]) / 60, 0.35, 0.8)) : o.rest;
      for (const e of [o.face.sil, o.grip]) e.classList.toggle("hi", i === act);
    });
    read.textContent = p ? Math.round(drawers[act].s.t) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(last); }, destroy: bag.dispose };
}

hairline({
  name: "kidsbunkroom",
  means: "A child's room cut open: toy drawers roll out from under the loft bed, the one nearer the pointer farther.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.06],
  tour: [[216, 180], [200, 190], [240, 170], null],
  mount,
});
