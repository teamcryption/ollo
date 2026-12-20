/**
 * Craft room: a pegboard of tools on one wall, a rail of ribbon spools on the
 * other over cubbies of yarn, a big table with a sewing machine and a cutting
 * mat, and a dress form. The ribbon nearest the pointer is pulled down, its
 * neighbours after it, less with distance. The slider is how far they pull.
 *
 * The pattern: a falloff along a row, one spring per ribbon; picked by the
 * spools' screen x, which never moves.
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

const REST = [9, 14, 10, 16, 25, 13, 9, 12], FAV = 4, RAIL = 70;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, X, Y, Z, line, rect, oval, path, rod, turn, box, cyl } = kit(svg, 1.86, 108, 98, 84);
  let reach = value, last = null;

  // the pegboard and its tools: scissors, a hoop, a ruler, a tape, pliers
  line(g, rect(X(0.6), 8, 34, 86, 77, 2), "");
  let holes = "";
  for (let y = 14; y < 84; y += 6) for (let z = 39; z < 75; z += 6) holes += seg(P(0.6, y - 0.4, z), P(0.6, y + 0.4, z));
  line(g, holes);
  const M = X(2);
  line(g, rect(M, 10, 38, 15, 74, 0.8), ""); line(g, Array.from({ length: 10 }, (_, i) => path(M, [[15, 41 + i * 3.2], [i % 2 ? 13.6 : 12.4, 41 + i * 3.2]])).join(""));
  line(g, oval(M, 30, 60, 10.5), ""); line(g, oval(M, 30, 60, 8.6), "nf"); rod(g, [[2, 28.4, 70], [2, 28.4, 73], [2, 31.6, 73], [2, 31.6, 70]]);
  line(g, poly([[49, 58], [51.4, 57], [57.4, 40], [55, 41]].map((q) => M(...q))) + poly([[57, 58], [54.6, 57], [48.6, 40], [51, 41]].map((q) => M(...q))), "");
  line(g, oval(M, 48.6, 63, 4, 5.4) + oval(M, 57.4, 63, 4, 5.4), ""); line(g, oval(M, 48.6, 63, 2.2, 3.4) + oval(M, 57.4, 63, 2.2, 3.4));
  line(g, oval(M, 74, 64, 7), ""); line(g, oval(M, 74, 64, 3.4)); line(g, rect(M, 66, 40, 69, 53, 1.2), ""); line(g, rect(M, 76, 40, 80, 46, 1) + rect(M, 77, 46, 79, 54, 0.8), "");

  // the cubbies of yarn under the rail
  box(g, 5, 0, 104, 13, 0, 22, 1.4);
  for (let i = 0; i < 5; i++) {
    const a = 7.4 + i * 19.2, c = a + 8.8;
    line(g, rect(Y(13), a, 2.6, a + 17.4, 19.6, 1), "nf");
    for (const [u, v] of i % 2 ? [[c - 3.6, 7], [c + 4.4, 7], [c, 13.6]] : [[c - 4, 7.2], [c + 4, 7.2]]) line(g, oval(Y(13), u, v, 4.3), "") && line(g, path(Y(13), [[u - 3.4, v + 1.4], [u + 1.4, v - 3.4]]) + path(Y(13), [[u - 1.6, v + 3.4], [u + 3.4, v - 1.6]]));
  }

  // the rail: each spool on it, and the ribbon that hangs off its front
  rod(g, [[4, 0, RAIL], [4, 8, RAIL], [106, 8, RAIL], [106, 0, RAIL]], "nf sil");
  const ribbons = REST.map((rest, i) => {
    const x = 9 + i * 12, e = mk("g", {}, g), c = (a, r) => circ(r, 32).map((q) => P(a, 8 + q.u, RAIL + q.v));
    line(e, poly(hull([...c(x, 7), ...c(x + 8.4, 7)])), "sil");
    line(e, poly(c(x + 8.4, 5.4)) + poly(c(x + 8.4, 1.8)));
    return { x, tail: line(e, "", ""), mid: line(e, ""), sx: P(x + 4, 15, 50)[0], s: spring(rest), was: NaN };
  });
  function hang({ x, tail, mid }, cm) {
    const z = RAIL - cm, F = Y(15);
    tail.setAttribute("d", poly([F(x + 0.8, RAIL + 1), F(x + 7.6, RAIL + 1), F(x + 7.6, z), F(x + 4.2, z + 4), F(x + 0.8, z)]));
    mid.setAttribute("d", path(F, [[x + 2.4, RAIL], [x + 2.4, z + 3.4]]) + path(F, [[x + 6, RAIL], [x + 6, z + 3.4]]));
  }

  // the dress form: a bust on a pole
  cyl(g, 16, 84, 8, 0, 2, 1); cyl(g, 16, 84, 1.2, 2, 26, 0);
  const side = [[7.6, 24], [9, 29], [5.4, 40], [8.4, 48], [7.6, 54], [2.8, 57], [2.6, 62]], bust = (k) => side.map(([r, z]) => { const q = P(16, 84, z); return [q[0] + k * r * 1.75, q[1]]; });
  line(g, poly(fillet([...bust(1), ...bust(-1).reverse()], Array(14).fill(6), 5)), "sil");
  line(g, seg(P(16, 84, 23), P(16, 84, 56))); line(g, oval(Z(62), 16, 84, 1.9), "");

  // the table, and on it the sewing machine, the mat and cloth over the edge
  for (const x of [38, 94]) box(g, x, 44, x + 5, 80, 0, 27, 1);
  box(g, 34, 40, 103, 84, 27, 30.4, 2, 1);
  line(g, rect(Z(30.4), 72, 44, 99, 72, 1), "nf"); line(g, [1, 2, 3, 4].map((i) => path(Z(30.4), [[72 + i * 5.4, 45], [72 + i * 5.4, 71]]) + path(Z(30.4), [[73, 44 + i * 5.6], [98, 44 + i * 5.6]])).join(""));
  box(g, 40, 47, 66, 58, 30.4, 33.6, 1.4); box(g, 59, 48.4, 66, 56.6, 33.6, 45, 1.4, 0);
  box(g, 40, 48.4, 66, 56.6, 43.6, 51, 2.4); box(g, 41, 50, 47, 55, 38, 43.6, 1, 0);
  rod(g, [[44, 52.5, 38], [44, 52.5, 33.6]]); line(g, oval(X(66.4), 52.5, 46.4, 3), ""); line(g, oval(Y(56.6), 53, 47.2, 1.8));
  line(g, poly([P(42, 59, 30.5), P(62, 59, 30.5), P(62, 84.6, 30.5), P(62, 84.6, 12), P(57, 84.6, 10), P(52, 84.6, 12), P(47, 84.6, 10), P(42, 84.6, 12), P(42, 84.6, 30.5)]), "");
  line(g, path(Z(30.5), [[42, 84.6], [62, 84.6]]) + [48.6, 55.4].map((x) => path(Z(30.5), [[x, 60], [x, 84.6]]) + path(Y(84.6), [[x, 30], [x, 12]])).join(""));
  for (const [x, y] of [[74, 78], [82, 78], [90, 78]]) { cyl(g, x, y, 2.6, 30.4, 31.4, 0); cyl(g, x, y, 1.8, 31.4, 36, 0); cyl(g, x, y, 2.6, 36, 37, 0); }

  const B = register(stage, (dt) => {
    let m = false;
    for (const o of ribbons) { if (stepS(o.s, dt)) m = true; if (o.s.x !== o.was) hang(o, o.was = o.s.x); }
    return m;
  });
  bag.add(B.unregister);
  function pull(p) {
    last = p;
    const act = p ? ribbons.reduce((a, o, i) => (Math.abs(p[0] - o.sx) < Math.abs(p[0] - ribbons[a].sx) ? i : a), 0) : FAV;
    ribbons.forEach((o, i) => {
      o.s.t = p ? 9 + 55 * reach * clamp(1 - Math.abs(i - act) * 0.13, 0.2, 1) : REST[i];
      o.tail.classList.toggle("hi", i === act);
    });
    read.textContent = p ? Math.round(ribbons[act].s.t) + " cm" : "rest";
    B.wake();
  }
  pull(null);
  bag.add(pointer(stage, { move: pull, leave: () => pull(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; pull(last); }, destroy: bag.dispose };
}

hairline({
  name: "craftroom",
  means: "A craft room cut open: the ribbon nearest the pointer is pulled down off its spool, its neighbours less with distance.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.95, 1],
  tour: [[200, 120], [250, 140], [310, 160], null],
  mount,
});
