/**
 * Walk-in shower: a tiled wet room with a rain head, a slatted bench, a niche
 * of bottles and a warm towel rail. The frosted glass slides along the floor
 * track to the pointer, and the rain falls farther as it closes. At rest it
 * stands nearly shut, bright. The slider is how quickly it follows.
 *
 * The pattern: one continuous value on a spring; the pointer's screen x is
 * read against the track, which never moves.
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
const REST = 42, MAX = 52, YG = 60, TOP = 66;

function mount({ stage, svg, read }, value) {
  const bag = disposer(), W = 104, D = 98;
  const { P, g, X, Y, Z, line, rect, oval, path, rod, ring, turn, box, cyl } = kit(svg, 1.88, W, D, 82);

  // large tiles up both walls
  let tiles = "";
  for (let z = 20; z < 80; z += 20) tiles += path(X(0), [[0, z], [D, z]]) + path(Y(0), [[0, z], [W, z]]);
  for (let i = 0, u = 20; u < 100; u += 20, i++) tiles += path(X(0), [[u, 0], [u, 81]]) + path(Y(0), [[u, 0], [u, 81]]);
  line(g, tiles);
  // the floor of the shower, with its long drain
  line(g, rect(Z(0), 1, 1, W - 3, 56, 2), "nf");
  line(g, rect(Z(0), 22, 46, 98, 51, 1), ""); line(g, Array.from({ length: 14 }, (_, i) => path(Z(0), [[26 + i * 5.2, 47], [26 + i * 5.2, 50]])).join(""));

  // the niche of bottles, the mixer and the hand shower
  line(g, rect(Y(0), 76, 34, 99, 55, 1), ""); line(g, path(Y(0), [[78, 55], [78, 36.4], [99, 36.4]]));
  for (const [x, w, h] of [[81, 4.4, 10], [87, 3.6, 13], [92.4, 4.6, 8]]) { line(g, rect(Y(0), x, 36.4, x + w, 36.4 + h, 1), ""); line(g, rect(Y(0), x + w / 2 - 0.9, 36.4 + h, x + w / 2 + 0.9, 38.4 + h, 0.3), ""); }
  box(g, 46, 0, 64, 3, 30, 35, 1.2); line(g, oval(Y(3), 50, 32.5, 1.6) + oval(Y(3), 60, 32.5, 1.6), "");
  // the bench, slatted, with a folded towel
  for (const y of [8, 46]) box(g, 2, y, 17, y + 4, 0, 15, 0.8, 0);
  box(g, 0, 4, 19, 54, 15, 18, 1.2); line(g, [4.6, 9.4, 14.2].map((x) => path(Z(18), [[x, 5], [x, 53]])).join(""));
  for (const z of [18, 21.4]) box(g, 3, 10, 16, 26, z, z + 3.4, 1.6);
  cyl(g, 9.5, 42, 3, 18, 27, 0.7); cyl(g, 9.5, 42, 1, 27, 30, 0);

  // the rain head on its arm, and the rain
  const rain = line(g, "", "nf"), pool = line(g, "");
  box(g, 53.6, 0, 56.4, 30, 73, 75, 0.8, 0);
  box(g, 42, 17, 68, 43, 69, 71.6, 2, 1.1);
  const DROPS = [];
  for (const x of [45.5, 51.8, 58.2, 64.5]) for (const y of [21, 30, 39]) DROPS.push([x, y, ((x * 7 + y * 3) % 9)]);

  // the towel rail beyond the glass: a ladder of bars and two towels
  for (const y of [68, 92]) rod(g, [[2.4, y, 16], [2.4, y, 70]], "nf sil");
  for (let z = 20; z < 70; z += 6.6) rod(g, [[2.4, 68, z], [2.4, 92, z]]);
  for (const [a, b, z0, z1] of [[70.5, 89.5, 46, 67], [70.5, 82, 18, 40.6]]) { line(g, rect(X(4), a, z0, b, z1, 1.2), "sil"); line(g, path(X(4), [[a + 0.6, z0 + 3], [b - 0.6, z0 + 3]]) + path(X(4), [[a + 0.6, z0 + 5], [b - 0.6, z0 + 5]])); }

  // the glass: a clear fixed pane and the frosted one that slides past it
  box(g, 0, YG - 2, W - 2, YG + 3, 0, 1.4, 0.8, 0.4);
  const E = 48, shine = (M, a) => path(M, [[a + 8, 50], [a + 17, 62]]) + path(M, [[a + 8, 43], [a + 22, 62]]);
  line(g, rect(Y(YG - 1), 1, 1.4, E, TOP, 1), "nf"); line(g, shine(Y(YG - 1), 4));
  rod(g, [[0, YG, TOP + 1.4], [W - 2, YG, TOP + 1.4]], "nf sil"); 
  const slab = solid(g), frost = line(g, ""), grip = line(g, "", "");
  // the mat and a round stool in front
  line(g, rect(Z(0), 50, 70, 88, 90, 3), ""); line(g, rect(Z(0), 52, 72, 86, 88, 2));
  for (const [x, y] of [[21, 86], [30, 82], [29, 91]]) rod(g, [[26 + (x - 26) * 0.6, 86 + (y - 86) * 0.6, 17], [x, y, 0]], "nf sil");
  cyl(g, 26, 86, 8, 16, 18.6, 1.1);
  line(g, turn(26, 86, [[3, 18.6], [4.4, 22], [4.4, 26]]), "sil"); line(g, oval(Z(26), 26, 86, 3.4));
  line(g, [[-7, 35], [-3, 41], [3, 42], [7, 36]].map(([d, z]) => { const a = P(26, 86, 26), b = P(26 + d / 1.4, 86 - d / 1.4, z); return open([a, [(a[0] + b[0]) / 2 - d * 0.1, (a[1] + b[1]) / 2 - 3], b]); }).join(""), "nf sil");

  const sp = spring(REST, opt(value));
  let was = NaN;
  function draw() {
    if (sp.x === was) return;
    const x = (was = sp.x), k = clamp((x - 4) / (MAX - 8), 0, 1), M = Y(YG + 2), B = Y(YG + 0.4), o = rrect(x, 1.4, x + 48, TOP, 1, 3);
    put(slab, { sil: poly(hull([...o.map((q) => M(q.u, q.v)), ...o.map((q) => B(q.u, q.v))])), crease: rect(M, x + 1.8, 3.2, x + 46.2, TOP - 1.8) });
    frost.setAttribute("d", Array.from({ length: 10 }, (_, i) => path(M, [[x + 5 + i * 4, 6], [x + 5 + i * 4, TOP - 5]])).join(""));
    grip.setAttribute("d", rect(M, x + 41, 26, x + 43.6, 44, 1.1));
    let r = "";
    for (const [a, b, c] of DROPS) for (let z = 67 - c; z > 66 - 8 - 58 * k; z -= 9) if (z > 4) r += seg(P(a, b, z), P(a, b, z - 4.6 * Math.min(1, 0.4 + k)));
    rain.setAttribute("d", r);
    pool.setAttribute("d", k > 0.3 ? [6, 12, 18].map((q) => poly(ring(55, 30, q * (k - 0.2), 0))).join("") : "");
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  const s0 = P(48, YG, 30)[0], px = P(1, 0, 0)[0] - P(0, 0, 0)[0];
  function aim(p) {
    sp.t = p ? clamp(24 + (p[0] - s0) / px, 1, MAX) : REST;
    slab.sil.classList.add("hi"); grip.classList.add("hi");
    read.textContent = p ? Math.round(sp.t * 2) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => Object.assign(sp, opt(v)), destroy: bag.dispose };
}

hairline({
  name: "wetroom",
  means: "A walk-in shower cut open: the frosted glass slides along its track to the pointer, and the rain falls as it closes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[135, 180], [170, 190], [225, 210], null],
  mount,
});
