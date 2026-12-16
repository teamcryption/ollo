/**
 * Sewing studio: two walls of an atelier with four rolls of cloth on a rail,
 * a board of thread spools, a dress form, and a table with the machine and
 * the piece being sewn. The pointer pulls the cloth down off the rolls, the
 * nearest to the pointer's own height and its neighbours part of the way. At
 * rest the lengths hang uneven, one hem bright. The slider is how much the
 * neighbours follow.
 *
 * The pattern: a falloff along a row (riffle), one spring per roll; rolls are
 * picked on the wall's own fixed plane.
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
const XS = [7, 31, 55, 79], WD = 21, RZ = 78, REST = [22, 40, 18, 30], FAV = 1, YC = 11;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, g, line, path, box, cyl, bar, mass, pot, fx } = kit(svg, 1.78, 106, 102, 92, true);
  let reach = value;

  // the rail and its rolls, the cloth falling before each one
  for (const x of [4, 104]) box(g, x - 1.2, 0, x + 1.2, 7, RZ - 4, RZ + 4, 0.6);
  bar(g, [[3, 5.6, RZ], [105, 5.6, RZ]], 0.8);
  const rolls = XS.map((x, k) => {
    const grp = mk("g", {}, g);
    return { x, k, sp: spring(REST[k]), last: NaN, cloth: line(grp, "", "sil"), marks: line(grp, ""), body: line(grp, "", "sil"), end: line(grp, "", ""), core: line(grp, "") };
  });

  // the board of spools on the other wall
  line(g, fx(0, 8, 36, 58, 84, 2), "sil");
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const y = 15 + c * 12, z = 41 + r * 14;
    cyl(g, 4.4, y, 4, z, z + 1.2, 0); cyl(g, 4.4, y, 2.8, z + 1.2, z + 7, 0); cyl(g, 4.4, y, 4, z + 7, z + 8.4, 0);
  }
  // the dress form on its stand
  for (const a of [0.5, 2.6, 4.7]) bar(g, [[22, 78, 3], [22 + 10 * Math.cos(a), 78 + 10 * Math.sin(a), 0.8]], 0.9);
  bar(g, [[22, 78, 3], [22, 78, 24]], 1);
  pot(g, 22, 78, 0, [[10, 22], [11.6, 26], [11.8, 30], [10.4, 35], [8, 40], [7, 43.5], [8.2, 49], [10.6, 54], [10.8, 58], [10.2, 62], [7.4, 65.6], [3.6, 67.6], [3.2, 72]]);
  const C0 = P(22, 78, 0), up = C0[1] - P(22, 78, 1)[1], on = (u, z) => [C0[0] + u * C.S, C0[1] - z * up];
  line(g, open([on(1.4, 69), on(2.6, 60), on(3.6, 53), on(1.6, 43), on(3.6, 33), on(3.2, 19)]));
  line(g, open(Array.from({ length: 13 }, (_, i) => { const a = Math.PI * i / 12, q = on(7 * Math.cos(a), 43.5); return [q[0], q[1] + 3.5 * C.S * Math.sin(a)]; })), "nf");

  // the table, with the machine and the piece running over its edge
  for (const [x, y] of [[49, 52], [99, 52], [49, 78], [99, 78]]) cyl(g, x, y, 1.3, 0, 20, 0);
  box(g, 82, 51, 98, 79, 6, 20, 1.4); path(g, [[84, 79, 13], [96, 79, 13]]);
  box(g, 45, 48, 103, 82, 20, 23, 3, 1.2);
  box(g, 58, 57, 94, 69, 23, 26, 2);
  box(g, 82, 58, 92, 68, 26, 42, 2.4);
  bar(g, [[64, 63, 33], [64, 63, 27]], 0.7);
  box(g, 60, 58, 68, 68, 32, 40, 2.4);
  box(g, 59, 57.6, 93, 68.4, 37, 47, 3, 1);
  cyl(g, 86, 63, 1.8, 47, 52, 0);
  line(g, poly(circ(5, 24).map((q) => P(95, 63 + q.u, 40 + q.v))), "sil"); line(g, poly(circ(1.4, 12).map((q) => P(95, 63 + q.u, 40 + q.v))));
  const hem = [P(50, 66, 25.4), P(73, 66, 25.4), P(73, 83, 24), P(73, 83, 8), P(65, 83, 10), P(58, 83, 7.6), P(50, 83, 9.4), P(50, 83, 24)];
  line(g, poly(fillet(hem, hem.map(() => 3), 4)), "sil");
  path(g, [[50.6, 83, 24], [72.4, 83, 24]]);
  path(g, [[58, 83, 21], [58, 83, 10]]); path(g, [[65, 83, 21], [65, 83, 12]]);
  // the stool
  cyl(g, 88, 93, 6, 0, 1.4); cyl(g, 88, 93, 1.2, 1.4, 10, 0); cyl(g, 88, 93, 7.6, 10, 14, 1);

  const B = register(stage, (dt) => {
    let m = false;
    for (const r of rolls) {
      if (stepS(r.sp, dt)) m = true;
      if (r.sp.x === r.last) continue;
      const L = (r.last = r.sp.x), { x, k } = r, R = 6 - L * 0.026, z1 = RZ - L, cw = WD - 3, X = x + 1.5, at = (u, z) => P(X + u, YC, z);
      r.cloth.setAttribute("d", poly([at(0, RZ), at(cw, RZ), ...Array.from({ length: 13 }, (_, i) => at(cw * (1 - i / 12), z1 + 0.9 * Math.sin(i * 1.5 + k)))]));
      let d = "";
      if (k === 0) for (let u = 3.6; u < cw; u += 3.6) d += seg(at(u, RZ), at(u, z1 + 2));
      if (k === 1) for (let z = z1 + 5; z < RZ - 6; z += 6) d += seg(at(0.6, z), at(cw - 0.6, z));
      if (k === 2) for (let z = z1 + 5, n = 0; z < RZ - 8; z += 5, n++) for (let u = n % 2 ? 3 : 6; u < cw - 1; u += 6) d += poly(circ(1, 8).map((q) => at(u + q.u, z + q.v)));
      if (k === 3) for (let z = z1 + 4; z < RZ - 10; z += 7) d += open([0.6, 4.8, 9, 13.2, cw - 0.6].map((u, i) => at(u, z + (i % 2 ? 4 : 0))));
      r.marks.setAttribute("d", d);
      const end = (u, q) => circ(q, 24).map((s) => P(u, 5.6 + s.u, RZ + s.v)), b = end(x + WD - 1, R);
      r.body.setAttribute("d", poly(hull(end(x + 1, R).concat(b))));
      r.end.setAttribute("d", poly(b));
      r.core.setAttribute("d", poly(end(x + WD - 1, R * 0.62)) + poly(end(x + WD - 1, 1.5)));
    }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let act = FAV, L = 0;
    if (p) {
      // the pointer on the cloths' plane, y = YC
      const x = (p[0] - C.ox) / C.S / Math.SQRT1_2 + YC, b = P(x, YC, 0)[1], z = (b - p[1]) / (b - P(x, YC, 1)[1]);
      const d = (r) => Math.abs(r.x + WD / 2 - x);
      rolls.forEach((r, k) => { if (d(r) < d(rolls[act])) act = k; });
      L = clamp(RZ - z, 14, 75);
    }
    rolls.forEach((r, k) => {
      r.sp.t = p ? lerp(16, L, k === act ? 1 : Math.max(0, 1 - Math.abs(k - act) * (1.15 - 0.75 * reach))) : REST[k];
      r.cloth.classList.toggle("hi", k === act);
    });
    read.textContent = p ? (L / 20).toFixed(1) + " m" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "sewingstudio",
  means: "A sewing studio: the pointer pulls cloth down off the rolls on the wall, and the neighbours follow part way.",
  rules: [1, 3, 5, 6],
  range: [0.4, 1, 1.2],
  tour: [[225, 120], [260, 170], [305, 140], null],
  mount,
});
