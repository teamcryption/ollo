/**
 * Open-plan living: a kitchen run with its hood and a dining table on one
 * side, a lounge under a wide window on the other, and between them a slatted
 * wall of three panels that slides out of its stack to divide the room. Its
 * leading edge follows the pointer. The slider is how quickly.
 *
 * The pattern: one continuous value on a spring; the pointer's screen x is
 * read against the floor track, which never moves.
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

const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
const XW = 66, PW = 28, MAX = 60, REST = 5, HW = 58;

function mount({ stage, svg, read }, value) {
  const bag = disposer(), W = 134, D = 100;
  const { P, front, g, X, Y, Z, line, soft, rect, oval, path, rod, turn, box, cyl } = kit(svg, 1.64, W, D, 70);

  // the kitchen along the left wall: cupboards, hood, tall fridge
  box(g, 0, 2, 17, 20, 0, 60, 1.4); line(g, rect(X(17), 3.6, 2, 18.4, 36, 0.8) + rect(X(17), 3.6, 38, 18.4, 58, 0.8)); rod(g, [[17, 16, 22], [17, 16, 33]]); rod(g, [[17, 16, 41], [17, 16, 48]]);
  box(g, 0, 21, 17, 78, 0, 22, 1.4); box(g, 0, 20.6, 18, 79, 22, 24.4, 1);
  for (const y of [22.6, 36.6, 50.6, 64.4]) { line(g, rect(X(17), y, 2.4, y + 12.4, 20, 0.8)); rod(g, [[17, y + 3.6, 17], [17, y + 8.8, 17]]); }
  box(g, 0, 22, 10, 38, 42, 60, 1); box(g, 0, 62, 10, 78, 42, 60, 1); line(g, rect(X(10), 23.4, 43.4, 36.6, 58.6, 0.6) + rect(X(10), 63.4, 43.4, 76.6, 58.6, 0.6));
  box(g, 0, 46, 7, 54, 46, 68, 0.8); line(g, poly(hull([[0, 46, 49], [7, 46, 49], [7, 54, 49], [0, 54, 49], [0, 41, 41], [14, 41, 41], [14, 59, 41], [0, 59, 41]].map((q) => P(...q)))), "sil"); box(g, 0, 41, 14, 59, 38.4, 41.4, 0.8, 0.4);
  for (const [x, y] of [[5.4, 45.6], [5.4, 54], [12.4, 45.6], [12.4, 54]]) line(g, oval(Z(24.4), x, y, 2.6), "nf");
  cyl(g, 9, 70, 3.6, 24.4, 31, 0.7); 

  // the lounge: a wide window, a sofa below it, a lamp, a low table on a rug
  line(g, rect(Y(0), 80, 32, 126, 62, 1.2), "sil"); line(g, rect(Y(0), 82, 34, 124, 60, 0.6) + [96, 110].map((x) => path(Y(0), [[x, 34], [x, 60]])).join(""), "nf");
  line(g, rect(Z(0), 80, 18, 129, 74, 3), ""); line(g, rect(Z(0), 82, 20, 127, 72, 2));
  box(g, 82, 4, 126, 10, 0, 23, 2.4); box(g, 82, 6, 126, 26, 3, 11, 2); box(g, 87, 10, 104, 26, 11, 15, 2); box(g, 104, 10, 121, 26, 11, 15, 2);
  line(g, soft([[89, 13, 15], [99, 13, 15], [99, 9.6, 25], [89, 9.6, 25]], 4), "sil"); line(g, soft([[109, 13, 15], [119, 13, 15], [119, 9.6, 25], [109, 9.6, 25]], 4), "sil");
  box(g, 81, 5, 87, 27, 2, 17, 2.2); box(g, 121, 5, 127, 27, 2, 17, 2.2);
  for (const a of [0.5, 2.6, 4.7]) rod(g, [[105, 52, 8], [105 + 8 * Math.cos(a), 52 + 8 * Math.sin(a), 0]], "nf sil");
  cyl(g, 105, 52, 13, 8, 10.4, 1.1); box(g, 100, 47, 108, 53, 10.4, 12, 0.6, 0.4); cyl(g, 110, 56, 2, 10.4, 14.4, 0.5);

  // the dining table and its chairs, in front of the kitchen
  const chair = (x, y, s) => {
    const back = () => box(g, x - 5, s < 0 ? y - 5 : y + 3.4, x + 5, s < 0 ? y - 3.4 : y + 5, 11, 27, 0.8, 0.5);
    line(g, [[-4, -4], [4, -4], [-4, 4], [4, 4]].map(([a, b]) => seg(P(x + a, y + b, 11), P(x + a, y + b, 0))).join(""), "nf");
    if (s < 0) back();
    box(g, x - 5, y - 5, x + 5, y + 5, 11, 13, 1.2, 0.8);
    if (s > 0) back();
  };
  for (const x of [34, 50]) chair(x, 51, -1);
  for (const [x, y] of [[26, 57], [57, 57], [26, 75], [57, 75]]) box(g, x - 1.2, y - 1.2, x + 1.2, y + 1.2, 0, 18, 0.4, 0);
  box(g, 23, 54, 60, 78, 18, 20.6, 2, 1);
  cyl(g, 41, 66, 4.6, 20.6, 23.6, 1); for (const [x, y] of [[33, 60], [50, 60], [33, 72], [50, 72]]) line(g, oval(Z(20.6), x, y, 3.6), "nf");
  for (const x of [34, 50]) chair(x, 84, 1);

  // the dividing wall: its floor track, then three slatted panels, the far one fixed
  box(g, XW - 1.4, 1, XW + 6.6, 93, 0, 1, 0.6, 0.4);
  const panels = [0, 1, 2].map(() => { const s = solid(g); return { s, slats: line(g, "") }; });
  const pull = line(g, "", "");
  const sp = spring(REST, opt(value));
  let was = NaN;
  function draw() {
    if (sp.x === was) return;
    was = sp.x;
    panels.forEach(({ s, slats }, i) => {
      const y = 2 + (sp.x * i) / 2, x = XW + i * 1.9, [a, b] = rings(x, y, x + 1.7, y + PW, 0.6, 0.35), M = X(x + 1.7);
      put(s, prism(P, front, a, b, 1, HW));
      slats.setAttribute("d", rect(M, y + 2, 3.4, y + PW - 2, HW - 2.6, 0.6) + [1, 2, 3, 4, 5].map((k) => path(M, [[y + 2 + k * 4, 3.4], [y + 2 + k * 4, HW - 2.6]])).join(""));
    });
    const e = 2 + sp.x + PW;
    pull.setAttribute("d", rect(X(XW + 5.6), e - 5.4, 20, e - 3, 34, 0.9));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  const o = P(XW + 5, 0, 20)[0], px = o - P(XW + 5, 1, 20)[0];
  function aim(p) {
    sp.t = p ? clamp((o - p[0]) / px - PW / 2, 0, MAX) : REST;
    panels[2].s.sil.classList.add("hi"); pull.classList.add("hi");
    read.textContent = p ? Math.round((sp.t + PW) * 4) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => Object.assign(sp, opt(v)), destroy: bag.dispose };
}

hairline({
  name: "openliving",
  means: "An open-plan home cut open: a slatted wall slides out to the pointer and divides the kitchen and table from the lounge.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[170, 190], [140, 210], [210, 170], null],
  mount,
});
