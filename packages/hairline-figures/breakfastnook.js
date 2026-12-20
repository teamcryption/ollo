/**
 * Breakfast nook: a window bench that follows the three sides of a bay, a
 * round table laid for four and a big pendant over it. As the pointer comes
 * to the table the pendant lowers and the plates lift to meet it, the nearest
 * first and highest. At rest one plate sits bright. The slider is how far.
 *
 * The pattern: a stagger round a circle, one tween per plate; plates are
 * picked by where they rest on the table, which never moves.
 */
const {
  Cam, circ, clamp, disposer, facing, fillet, fit, hull, mk, open, pointer, poly, prism, proj,
  put, register, rings, rrect, seg, solid, spring, stepS, tset, tval, tween, tdone, unproj, r2,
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

const C0 = 46, T = 57, ZT = 30, R = 25, FAV = 0;

function mount({ stage, svg, read }, value) {
  const bag = disposer(), W = 106, D = 106, H = 86;
  const inn = [[0, D], [0, C0], [C0, 0], [W, 0]], out = [[-4, D], [-4, C0 - 1.7], [C0 - 1.7, -4], [W, -4]];
  const { C, P, g, X, Y, Z, W3, line, rect, oval, path, rod, ring, turn, box, cyl } = kit(svg, 1.84, W, D, H, inn, out);
  let reach = value, last = null;

  // a tall window in each side of the bay: frame, panes, a sill
  const A = (u, v) => P(C0 * (1 - u / 65), C0 * (u / 65), v);
  for (const [M, a, b, n] of [[X(0), 52, 97, 2], [A, 7, 58, 3], [Y(0), 52, 97, 2]]) {
    line(g, rect(M, a, 27, b, 78, 1.4), "sil"); line(g, rect(M, a + 2, 29, b - 2, 76, 0.8), "nf");
    line(g, Array.from({ length: n - 1 }, (_, i) => a + ((b - a) * (i + 1)) / n).map((u) => path(M, [[u - 0.7, 29], [u - 0.7, 76]]) + path(M, [[u + 0.7, 29], [u + 0.7, 76]])).join("") + path(M, [[a + 2, 61], [b - 2, 61]]) + path(M, [[a + 2, 62.4], [b - 2, 62.4]]), "nf");
  }

  // the bench, in one piece round the bay, its seat pad and cushions
  const seat = (d, z) => [[0.2, 102 + 0, z], [0.2, C0, z], [C0, 0.2, z], [102, 0.2, z], [102, d, z], [C0 + d * 0.414, d, z], [d, C0 + d * 0.414, z], [d, 102, z]];
  const lip = (d, z) => seat(d, z).slice(3).concat([[0.2, 102, z]]);
  const block = (d, z0, z1) => { const s = seat(d, z1), f = seat(d, z0); line(g, poly(fillet(W3([s[0], s[1], s[2], s[3], f[3], f[4], f[5], f[6], f[7], f[0]]), Array(10).fill(1.4), 3)), "sil"); };
  block(18, 0, 13); block(19.4, 13, 17.6);
  line(g, open(W3(lip(18.6, 17.6))));
  for (const [M, us] of [[X(18), [72, 88]], [Y(18), [72, 88]]]) for (const u of us) line(g, rect(M, u - 7, 2.4, u + 7, 10.8, 0.8));
  const pillow = (pts) => line(g, poly(fillet(W3(pts), Array(4).fill(5), 5)), "sil");
  pillow([[3, 90, 17.6], [3, 75, 17.6], [1, 75, 31], [1, 90, 31]]); pillow([[6, 74, 17.6], [6, 62, 17.6], [2, 62, 28], [2, 74, 28]]);
  pillow([[75, 3, 17.6], [90, 3, 17.6], [90, 1, 31], [75, 1, 31]]); pillow([[62, 6, 17.6], [74, 6, 17.6], [74, 2, 28], [62, 2, 28]]);

  // the round table on its foot
  cyl(g, T, T, 13, 0, 2, 1.2); cyl(g, T, T, 3, 2, ZT - 3, 0); cyl(g, T, T, R, ZT - 3, ZT, 1.3);
  // the plates: a dashed ring where each rests, then the plate, far to near
  const ANG = [45, 135, -45, 225].map((a) => (a * Math.PI) / 180);
  const spots = ANG.map((a) => [T + 15.5 * Math.cos(a), T + 15.5 * Math.sin(a)]);
  line(g, spots.map(([x, y]) => poly(ring(x, y, 5, ZT))).join(""), "nf dash");
  const layer = mk("g", {}, g);
  const plates = spots.map(([x, y]) => ({ x, y, s: tween(0), was: NaN })), jug = () => {
    line(layer, turn(T, T, [[3, ZT], [4.6, ZT + 3], [3, ZT + 8]]), "sil"); line(layer, oval(Z(ZT + 8), T, T, 2.6), "");
    for (const [d, z, r] of [[-4.4, 11, 2.6], [4.4, 12, 2.6], [0, 14.6, 3]]) { const c = P(T + d / 1.4, T - d / 1.4, ZT + z), b = P(T, T, ZT + 8); line(layer, seg(b, c), "nf"); line(layer, poly(circ(r * 1.6, 5).flatMap((q, i, n) => { const m = n[(i + 1) % 5]; return [[c[0] + q.u, c[1] + q.v], [c[0] + (q.u + m.u) * 0.42, c[1] + (q.v + m.v) * 0.42]]; })), ""); }
  };
  for (const i of [3, 1, 2, -1, 0]) {
    if (i < 0) { jug(); continue; }
    const e = mk("g", {}, layer), o = plates[i];
    o.sil = line(e, turn(o.x, o.y, [[4.4, 0], [7.6, 1.8]]), "sil"); line(e, oval(Z(1.8), o.x, o.y, 4.8)); 
    line(e, oval(Z(4), o.x, o.y, 2.6), ""); o.e = e;
  }

  // the pendant on an arm from the wall, its cord and its wide shade
  const cord = line(g, "", "nf"), lamp = mk("g", {}, g);
  const cup = [[2.6, 14], [4, 11], [15, 1.4], [15.4, 0]];
  line(lamp, turn(T, T, cup), "sil"); line(lamp, open(ring(T, T, 15, 1.6).filter((q, i, a) => q[1] >= P(T, T, 1.6)[1]).sort((a, b) => a[0] - b[0])));
  line(lamp, open(ring(T, T, 5, 10.4).filter((q) => q[1] >= P(T, T, 10.4)[1]).sort((a, b) => a[0] - b[0])));
  cyl(lamp, T, T, 1.8, 14, 17, 0);
  const pend = spring(77), up = P(0, 0, 0)[1] - P(0, 0, 1)[1];
  let hung = NaN;

  // two stools drawn up on the open side
  for (const [x, y] of [[95, 60], [60, 95]]) { cyl(g, x, y, 6, 0, 1.6, 0.8); cyl(g, x, y, 1.3, 1.6, 17, 0); cyl(g, x, y, 8.6, 17, 21, 1.4); }

  const B = register(stage, (dt, now) => {
    let m = stepS(pend, dt);
    if (pend.x !== hung) {
      hung = pend.x;
      lamp.setAttribute("transform", `translate(0 ${r2(-hung * up)})`);
      cord.setAttribute("d", seg(P(T, T, hung + 17), P(C0 / 2, C0 / 2, H - 2)));
    }
    for (const o of plates) {
      const z = tval(o.s, now);
      if (!tdone(o.s, now)) m = true;
      if (z !== o.was) { o.was = z; o.e.setAttribute("transform", `translate(0 ${r2(-(ZT + z) * up)})`); }
    }
    return m;
  });
  bag.add(B.unregister);
  function lay(p) {
    last = p;
    const w = p && unproj(C, p[0], p[1], ZT), far = plates.map((o) => (w ? Math.hypot(o.x - w[0], o.y - w[1]) : 0)), near = Math.min(...far);
    const act = w ? far.indexOf(near) : FAV, now = performance.now();
    plates.forEach((o, i) => {
      tset(o.s, w ? 13 * reach * clamp(1 - (far[i] - near) / 44, 0.25, 1) : 0, now, w ? (far[i] - near) * 5 : 0);
      o.sil.classList.toggle("hi", i === act);
    });
    pend.t = w ? 77 - 24 * reach : 77;
    read.textContent = w ? Math.round(13 * reach) + " cm" : "rest";
    B.wake();
  }
  lay(null);
  bag.add(pointer(stage, { move: lay, leave: () => lay(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; lay(last); }, destroy: bag.dispose };
}

hairline({
  name: "breakfastnook",
  means: "A breakfast nook in a bay window: the pendant lowers over the round table and the plates lift, nearest the pointer first.",
  rules: [1, 2, 3, 5, 8],
  range: [0.4, 1, 1.08],
  tour: [[200, 220], [245, 195], [160, 195], null],
  mount,
});
