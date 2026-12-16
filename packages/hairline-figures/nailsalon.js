/**
 * Nail salon: two walls with a display of polish bottles on three shelves, a
 * pedicure throne with its foot spa, and a manicure table with a lamp and a
 * hand cushion. The pointer raises the bottles off their shelves in a wave,
 * the nearest highest. At rest a few stand proud, one bright. The slider is
 * how high the wave goes.
 *
 * The pattern: a falloff over a field (terrain), one spring per bottle; the
 * hit is on the wall's own fixed plane.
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
const ROWS = [66, 43, 20], COLS = 7, FAV = 9;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, g, line, path, box, cyl, cone, bar, mass, fx } = kit(svg, 1.78, 104, 104, 92, true);
  let reach = value;

  // the round mirror with its inner rim
  const ring = (r) => poly(circ(r, 44).map((q) => P(64 + q.u, 0, 64 + q.v)));
  line(g, ring(20), "sil"); line(g, ring(17.6));
  path(g, [[70, 0, 58], [78, 0, 68]]); path(g, [[72, 0, 54], [80, 0, 64]]);

  // the polish wall: three shelves, seven bottles each
  line(g, fx(0, 5, 13, 99, 90, 2), "");
  const bottles = [];
  ROWS.forEach((z, r) => {
    box(g, 0, 7, 10, 97, z - 2, z, 0.8, 0.5);
    for (let c = 0; c < COLS; c++) {
      const y = 14 + c * 12.6, grp = mk("g", {}, g), k = bottles.length, rest = k === FAV ? 4 : [0, 1.2, 0, 0.5, 2, 0, 0.8][(c * 3 + r) % 7];
      bottles.push({ y, z, rest, h: spring(rest), last: NaN, glass: line(grp, "", "sil"), cap: line(grp, "", "sil") });
    }
  });

  // the pedicure throne under the mirror
  box(g, 42, 6, 86, 48, 0, 10, 3);
  mass(g, [[49, 8, 10], [79, 8, 10], [49, 20, 10], [79, 20, 10], [50, 5, 50], [78, 5, 50], [50, 13, 50], [78, 13, 50]], 8);
  line(g, poly(rrect(54, 24, 75, 46, 5, 5).map((q) => P(q.u, 20 - (q.v - 10) * 0.175, q.v))));
  box(g, 49, 18, 79, 42, 10, 22, 4, 1.4);
  for (const x of [43, 79]) { box(g, x, 14, x + 6, 40, 10, 24, 2.6); box(g, x - 0.6, 14, x + 6.6, 42, 24, 27.4, 3); }
  // the foot spa before it
  cone(g, 64, 63, 13, 0, 16, 13);
  line(g, poly(ringAt(P, disc(64, 63, 13.6), 13)), "");
  line(g, poly(ringAt(P, disc(64, 63, 9), 12)) + poly(ringAt(P, disc(64, 63, 4.6), 12)));
  path(g, [[64, 48, 13], [64, 48, 22], [64, 55, 22], [64, 55, 18.6]], "nf sil");

  // the manicure table: two pedestals, a top, a cushion, a lamp, two polishes
  box(g, 24, 60, 38, 70, 0, 23); box(g, 24, 88, 38, 98, 0, 23);
  for (const z of [8, 15]) path(g, [[38, 90, z], [38, 96, z]]);
  box(g, 21, 56, 42, 101, 23, 26, 3, 1);
  cyl(g, 28, 62, 4, 26, 27.6);
  bar(g, [[28, 62, 28], [25, 61, 44]], 0.9); bar(g, [[25, 61, 44], [28, 70, 49]], 0.9);
  bar(g, [[28, 69, 48.4], [28, 82, 46]], 2.4);
  bar(g, [[29, 75, 28.4], [29, 85, 28.4], [36, 75, 28.4], [36, 85, 28.4]], 2.6);
  path(g, [[31, 76, 31], [34, 84, 31]]);
  for (const y of [92, 97.4]) { cyl(g, 33, y, 2.2, 26, 30, 0); cyl(g, 33, y, 1.1, 30, 34, 0); }
  // the client's stool
  cyl(g, 64, 92, 7, 0, 1.4); cyl(g, 64, 92, 1.2, 1.4, 12, 0); cyl(g, 64, 92, 8.4, 12, 16.5, 1);

  const B = register(stage, (dt) => {
    let m = false;
    for (const b of bottles) {
      if (stepS(b.h, dt)) m = true;
      if (b.h.x === b.last) continue;
      const z = b.z + (b.last = b.h.x), q = disc(5.2, b.y, 4, 20);
      b.glass.setAttribute("d", poly(hull(ringAt(P, q, z).concat(ringAt(P, q, z + 5), ringAt(P, disc(5.2, b.y, 1.9), z + 7.4)))));
      b.cap.setAttribute("d", poly(hull(ringAt(P, disc(5.2, b.y, 2), z + 7.2).concat(ringAt(P, disc(5.2, b.y, 1.4), z + 14)))));
    }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let act = FAV;
    if (p) {
      // the pointer on the bottles' plane, x = 5.2
      const y = 5.2 - (p[0] - C.ox) / C.S / Math.SQRT1_2, b0 = P(5.2, y, 0)[1], z = (b0 - p[1]) / (b0 - P(5.2, y, 1)[1]);
      const d = (b) => Math.hypot(b.y - y, b.z + 7 - z);
      bottles.forEach((b, k) => { if (d(b) < d(bottles[act])) act = k; });
    }
    const a = bottles[act];
    bottles.forEach((b, k) => {
      b.h.t = p ? 8.5 * reach * Math.max(0.08, 1 - Math.hypot(b.y - a.y, (b.z - a.z) * 0.6) / 80) : b.rest;
      for (const s of [b.glass, b.cap]) s.classList.toggle("hi", k === act);
    });
    read.textContent = p ? a.h.t.toFixed(1) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "nailsalon",
  means: "A nail salon cut open: the polish bottles lift off their shelves in a wave that follows the pointer.",
  rules: [1, 3, 5, 6],
  range: [0.5, 0.9, 1],
  tour: [[90, 140], [130, 130], [160, 90], null],
  mount,
});
