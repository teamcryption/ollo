/**
 * Pottery studio: two walls with shelves of turned pots, a kiln with an
 * arched door, and a wheel with a pot on it. The pointer swings the kiln's
 * door; once it is clear, the shelf of fired pots rolls out after it. At rest
 * the door stands ajar, bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous aim (one spring for the angle, the shelf read off
 * it); the hit is the pointer's own screen x, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The scene's camera and its few builders: boxes, rounds, turned pots, masses, marks on a wall or a top. */
function kit(svg, S, W, D, H, walls, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, walls ? H : 0], [W, -T, walls ? H : 0]], 200, 162);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const path = (p, pts, cls) => line(p, open(pts.map((q) => P(...q))), cls);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), m = Math.min(x1 - x0, y1 - y0), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, m * 0.3));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  const cone = (p, x, y, r0, z0, r1, z1, cls = "sil") => line(p, poly(hull(ringAt(P, disc(x, y, r0), z0).concat(ringAt(P, disc(x, y, r1), z1)))), cls);
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 20).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const barD = (pts, r) => poly(hull(pts.flatMap((a) => ball(a, r))));
  const bar = (p, pts, r, cls = "sil") => line(p, barD(pts, r), cls);
  // a convex mass between world points, its corners rounded on screen
  const massD = (pts, r = 2) => { const h = hull(pts.map((q) => P(...q))); return poly(fillet(h, h.map(() => r), 4)); };
  const mass = (p, pts, r) => line(p, massD(pts, r), "sil");
  // a turned pot from its profile of [radius, height], mouth open
  const potD = (x, y, z, prof) => {
    const e = (r, h, a) => { const c = P(x, y, z + h), k = r * S; return [c[0] + k * Math.cos(a), c[1] + k * 0.5 * Math.sin(a)]; };
    const n = prof.length - 1, arc = (i, a, b) => Array.from({ length: 13 }, (_, j) => e(...prof[i], a + (b - a) * j / 12));
    const up = prof.slice(1, n).map(([r, h]) => e(r, h, 0)), dn = prof.slice(1, n).reverse().map(([r, h]) => e(r, h, Math.PI));
    return [poly([...arc(0, Math.PI, 0), ...up, ...arc(n, 0, -Math.PI), ...dn]), open(arc(n, 0, Math.PI))];
  };
  const pot = (p, x, y, z, prof) => { const d = potD(x, y, z, prof); return [line(p, d[0], "sil"), line(p, d[1])]; };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  if (walls) {
    const b = 0.9, i = T - b;
    put(solid(g), {
      sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
      crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
    });
  }
  return { C, P, front, g, line, path, box, cyl, cone, bar, barD, massD, mass, potD, pot, fy, fx };
}
const X0 = 56, X1 = 100, YF = 36, KZ = 7, KH = 62, REST = 60, OPEN = 95;
const JAR = [[2.6, 0], [4.6, 3], [5, 6], [3.6, 9.5], [2.2, 11.4], [2.8, 13]], BOWL = [[2, 0], [4, 2], [5.4, 5], [5.8, 7]];
const VASE = [[2.6, 0], [4, 4], [4.2, 8], [2.6, 12.4], [1.5, 15], [2.4, 17]], CUP = [[2.8, 0], [3.2, 3], [3.2, 8]], JUG = [[3.4, 0], [4.8, 4], [4.6, 7], [3, 11], [3.4, 14]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, front, g, line, path, box, cyl, cone, bar, pot, potD } = kit(svg, 1.78, 110, 104, 92, true);

  // the shelves of pots on the left wall
  for (const y of [8, 88]) box(g, 0, y, 1.4, y + 2, 12, 86, 0.6);
  for (const [z, row] of [[18, [BOWL, JUG, JAR, BOWL, VASE, CUP]], [41, [JAR, CUP, BOWL, VASE, BOWL, JAR]], [64, [VASE, BOWL, JAR, CUP, JUG, BOWL]]]) {
    box(g, 0, 5, 13, 93, z - 2, z, 1);
    row.forEach((p, i) => pot(g, 6.8, 13 + i * 14.4, z, p));
  }

  // the kiln: flue, feet, body, and the arched mouth
  box(g, 72, 2, 84, 12, KH, 92, 1.4);
  for (const x of [X0, X1]) box(g, x - 3, YF - 8, x + 3, YF - 1, 0, KZ, 1);
  box(g, X0 - 5, 2, X1 + 5, YF, KZ - 3, KH, 3, 1.4);
  for (const z of [20, 46]) path(g, [[X1 + 5, 5, z], [X1 + 5, YF - 3, z]]);
  const W = X1 - X0, Z0 = KZ, ZS = 34;
  // the arch, as [along, height] from the hinge, inset by m
  const arch = (m) => [[m, Z0 + m], ...Array.from({ length: 19 }, (_, i) => { const a = Math.PI * (1 - i / 18); return [W / 2 + (W / 2 - m) * Math.cos(a), ZS + (W / 2 - m) * Math.sin(a)]; }), [W - m, Z0 + m]];
  line(g, poly(arch(0).map(([u, z]) => P(X0 + u, YF, z))), "");
  line(g, poly(arch(3).map(([u, z]) => P(X0 + u, YF, z))));

  // the wheel: tub, disc, and the pot being thrown
  box(g, 10, 78, 22, 92, 0, 3, 2);
  cyl(g, 28, 73, 9, 0, 14, 1.2);
  cone(g, 28, 73, 11, 12, 15, 20);
  line(g, poly(ringAt(P, disc(28, 73, 13.2), 20)), "");
  cyl(g, 28, 73, 9, 19, 21, 1);
  pot(g, 28, 73, 21, [[4.6, 0], [7, 3], [8.2, 8], [7.2, 12.4], [5.8, 15], [6.8, 17.6]]);
  const [bx] = P(28, 73, 0);
  for (const h of [5, 9]) line(g, open(Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (0.15 + 0.07 * i); return [bx + 13.6 * Math.cos(a), P(28, 73, 21 + h)[1] + 6.8 * Math.sin(a)]; })));
  // the seat
  cyl(g, 54, 94, 6, 0, 1.4); cyl(g, 54, 94, 1.3, 1.4, 11, 0); cyl(g, 54, 94, 8, 11, 15, 1);

  const cart = mk("g", {}, g), tray = solid(cart);
  const ware = [[63, JUG, 1.25], [73.5, VASE, 1.5], [84, JAR, 1.2]].map(([x, p, k]) => ({ x, p: p.map(([r, z]) => [r * 1.08, z * k * 1.2]), a: line(cart, "", "sil"), b: line(cart, "") }));
  const door = mk("g", {}, g), slab = line(door, "", "sil hi"), face = line(door, ""), knob = line(door, "", "nf");
  // two bags of clay by the kiln
  bar(g, [[92, 86, 4], [92, 94, 4], [103, 86, 4], [103, 94, 4]], 4); path(g, [[93, 90, 8], [102, 90, 8]]);
  bar(g, [[94, 87, 11], [94, 93, 11], [102, 87, 11], [102, 93, 11]], 4); path(g, [[94, 90, 15], [101, 90, 15]]);

  const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) }), t = spring(REST, opt(value));
  let last = NaN, wide = null;
  const B = register(stage, (dt) => {
    const m = stepS(t, dt);
    if (t.x === last) return m;
    last = t.x;
    const a = last * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), T = 4, h = c > s ? T : 0;
    const at = (u, n, z) => P(X0 + c * u - s * n, YF + s * u + c * n, z);
    slab.setAttribute("d", poly(hull(arch(0).flatMap(([u, z]) => [at(u, 0, z), at(u, T, z)]))));
    face.setAttribute("d", poly(arch(3.4).map(([u, z]) => at(u, h, z))) + (h ? "" : seg(at(4, 0, 22), at(W - 4, 0, 22)) + seg(at(4, 0, 35), at(W - 4, 0, 35))));
    knob.setAttribute("d", h ? poly(circ(2.6, 14).map((q) => at(W - 7 + q.u, T, 30 + q.v))) : "");
    // the shelf rolls out of the mouth once the door is past it; before, the door covers it
    const out = 30 * clamp((last - 50) / (OPEN - 50), 0, 1), [r0, r1] = rings(X0 + 3, YF, X1 - 3, YF + 1 + out, 0.5, 0.3);
    put(tray, prism(P, front, r0, r1, KZ + 1, KZ + 4));
    for (const w of ware) { const d = potD(w.x, YF - 3 + out, KZ + 4, w.p); w.a.setAttribute("d", d[0]); w.b.setAttribute("d", d[1]); }
    if (last > 50 !== wide) { wide = last > 50; if (wide) door.after(cart); else cart.after(door); }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    // toward the left opens it, toward the kiln shuts it
    t.t = p ? lerp(OPEN, 3, clamp((p[0] - 130) / 150, 0, 1)) : REST;
    read.textContent = p ? Math.round(t.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { Object.assign(t, opt(v)); }, destroy: bag.dispose };
}

hairline({
  name: "potterystudio",
  means: "A pottery studio: the kiln's arched door swings with the pointer and the fired pots roll out behind it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[130, 180], [280, 180], [190, 180], null],
  mount,
});
