/**
 * Sweet shop: a two-wall shop with a shelf and a cabinet of big glass jars, a giant
 * swirled lollipop on the wall, a stepped lollipop stand and a row of scoop
 * bins. The lids of the jars near the pointer lift on a rising heap of
 * sweets, the one under it highest. At rest one lid stands open, bright.
 * The slider is how high the lids lift.
 *
 * The pattern: a falloff over two shelves, one spring per jar; the hit takes
 * the jar whose resting middle is nearest on screen.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect,
  seg, spring, stepS, disposer, mk, pointer, put, register, solid,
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
  // a turned solid from its profile, [radius, height] from the foot up
  const lathe = (p, x, y, prof, r = 4) => {
    const c = P(x, y, 0), k = c[1] - P(x, y, 1)[1], f = prof[0], n = prof.length;
    const side = fillet(prof.map(([a, z]) => [c[0] + a * S, c[1] - z * k]).concat(prof.map(([a, z]) => [c[0] - a * S, c[1] - z * k]).reverse()),
      Array.from({ length: 2 * n }, (_, i) => (i === 0 || i === 2 * n - 1 ? 0 : r)), 6);
    const foot = Array.from({ length: 13 }, (_, i) => { const a = Math.PI - (i / 12) * Math.PI; return [c[0] + f[0] * S * Math.cos(a), c[1] - f[1] * k + f[0] * S * 0.5 * Math.sin(a)]; });
    return line(p, poly(side.concat(foot)), "sil");
  };
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { C, P, front, g, X, Y, Z, line, rect, oval, shape, path, box, cyl, lathe };
}

/** One spring per part, its target a falloff from the pointer's place on the resting parts. */
function field({ stage, svg, read, value, parts, fav, where, far, unit, max, span, per = 1, side = 1 }) {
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
      q.s.t = w ? max * reach * (i === act ? 1 : clamp(side * (1 - (d[i] - near) / span), far, 1)) : q.rest;
      for (const e of q.hi) e.classList.toggle("hi", i === act);
    });
    read.textContent = w ? Math.round(parts[act].s.t * per) + unit : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(last); }, destroy: bag.dispose };
}

const R = 8.6, JH = 18, SHELF = [[58, 11], [20, 29]], JX = [24, 43.5, 63, 82.5, 102];

function mount({ stage, svg, read }, value) {
  const S = 1.66, { P, g, X, Y, line, rect, box, cyl } = kit(svg, S, 114, 104, 102);
  const round = (to, p, r, cls = "sil") => line(to, poly(circ(r * S, 24).map((q) => [p[0] + q.u, p[1] + q.v])), cls);
  // a swirl on a flat face: a spiral of arms inside a disc
  const swirl = (M, u, v, r, arms) => Array.from({ length: arms }, (_, k) => open(Array.from({ length: 12 }, (_, i) => { const q = i / 11, t = (k / arms) * Math.PI * 2 + q * 1.5; return M(u + r * q * Math.cos(t), v + r * q * Math.sin(t)); }))).join("");
  const disc3 = (to, u, v, r, x0, x1) => { line(to, poly(hull(circ(r, 40).flatMap((q) => [X(x0)(u + q.u, v + q.v), X(x1)(u + q.u, v + q.v)]))), "sil"); line(to, poly(circ(r - 1, 40).map((q) => X(x1)(u + q.u, v + q.v)))); };

  // the left wall: one giant lollipop with a bow
  box(g, 0, 53, 3, 57, 22, 60, 1, 0.6);
  disc3(g, 55, 74, 22, 0, 5);
  line(g, swirl(X(5), 55, 74, 21, 7));
  for (const q of [-1, 1]) line(g, poly(fillet([X(4)(55, 46), X(4)(55 + q * 10, 51), X(4)(55 + q * 10, 41)], [1, 3, 3], 4)), "sil");
  line(g, rect(X(4), 53, 43.6, 57, 48.4, 1), "sil");

  // the two shelves of jars
  const parts = [];
  SHELF.forEach(([z, JY], r) => {
    if (r) {
      box(g, 14, 0, 113, JY + 11, 0, z - 3, 1.4);
      line(g, [0, 1, 2, 3].map((k) => rect(Y(JY + 11), 18 + k * 23.5, 3, 38.5 + k * 23.5, z - 6)).join(""));
    }
    box(g, 13, 0, 114, JY + (r ? 13 : 11), z - 3, z, 1.4, 0.8);
    JX.forEach((x, k) => {
      const a = mk("g", {}, g), fav = r === 1 && k === 1, up = P(0, 0, 0)[1] - P(0, 0, 1)[1];
      cyl(a, x, JY, R, z, z + JH, 0);
      // the sweets inside: balls, sticks or discs
      const c = P(x, JY, z + 3), kind = (k + r * 2) % 3;
      if (kind === 0) for (const [u, v] of [[-5, 10], [0, 11.5], [5, 10], [-2.6, 6], [2.6, 6], [-5, 2], [0, 1.4], [5, 2]]) round(a, [c[0] + u * S, c[1] - v * S + 2.5 * S], 2.5, "lo");
      if (kind === 1) line(a, [-5.4, -2.7, 0, 2.7, 5.4].map((u, i) => seg([c[0] + u * S, c[1] + 2 * S], [c[0] + u * S, c[1] - (9.6 + (i % 2) * 2.4) * S]) + open(Array.from({ length: 9 }, (_, j) => { const t = (j / 8) * Math.PI; return [c[0] + (u + 1.1 * (1 - Math.cos(t))) * S, c[1] - (9.6 + (i % 2) * 2.4 + 1.6 * Math.sin(t)) * S]; }))).join(""), "nf lo");
      if (kind === 2) line(a, [0, 3.4, 6.8, 10.2].map((h) => poly(circ(6.4, 28).map((q) => P(x + q.u, JY + q.v, z + 2 + h)))).join(""), "nf lo");
      line(a, poly(circ(R - 1.4, 30).map((q) => P(x + q.u, JY + q.v, z + JH))), "sil");
      const heap = mk("g", {}, a);
      for (const [u, v] of [[-3.2, 0], [3.2, 0], [0, 2.6]]) round(heap, (([p, q]) => [p + u * S, q - v * S + 1.4 * S])(P(x, JY, z + JH)), 3);
      const lid = mk("g", {}, a), rim = cyl(lid, x, JY, R + 0.5, z + JH, z + JH + 3, 1.2), knob = round(lid, P(x, JY, z + JH + 4.6), 2.2);
      parts.push({
        at: [x, z], m: P(x, JY, z + 12), rest: fav ? 10 : [0, 2.4, 0, 1, 0][(k + r * 3) % 5], hi: [rim.sil, knob], fav,
        draw(e) {
          lid.setAttribute("transform", `translate(0 ${(-e * up).toFixed(2)})`);
          heap.setAttribute("transform", `translate(0 ${(-Math.max(0, e - 4) * up * 0.4).toFixed(2)})`);
        },
      });
    });
  });

  // the scoop bins along the front: three slanted tubs of sweets on one unit
  for (let k = 0; k < 3; k++) {
    const y0 = 46 + k * 18.5, y1 = y0 + 18.5, M = (x, y) => P(x, y, 27 - (x - 12) * 0.34);
    line(g, poly(hull([[12, y0], [12, y1], [36, y0], [36, y1]].flatMap(([x, y]) => [P(x, y, 0), M(x, y)]))), "sil");
    line(g, poly(rrect(14, y0 + 2, 34, y1 - 2, 2, 4).map((q) => M(q.u, q.v))), "sil");
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) round(g, M(18.6 + i * 5.4, y0 + 4.7 + j * 4.6), 2.7);
    line(g, rect(X(36), y0 + 3, 3, y1 - 3, 15));
  }

  // the lollipop stand: two round steps with lollies standing in them
  cyl(g, 80, 66, 19, 0, 12, 1.4);
  const lolly = (x, y, z, h, r) => {
    line(g, poly(hull([P(x - 0.5, y + 0.5, z), P(x + 0.5, y - 0.5, z), P(x - 0.5, y + 0.5, z + h), P(x + 0.5, y - 0.5, z + h)])), "sil");
    const p = P(x, y, z + h + r), F = (u, v) => [p[0] + u * S, p[1] + v * S];
    round(g, p, r);
    line(g, swirl(F, 0, 0, r - 0.6, 5));
  };
  for (const t of [4.1, 4.9, 3.3, 5.7]) lolly(80 + 14.5 * Math.cos(t), 66 + 14.5 * Math.sin(t), 12, 16, 5);
  cyl(g, 80, 66, 10, 12, 24, 1.2);
  lolly(80, 66, 24, 14, 7.5);
  for (const t of [2.6, 0, 1.9, 0.75, 1.3]) lolly(80 + 14.8 * Math.cos(t), 66 + 14.8 * Math.sin(t), 12, 9 + 3 * Math.sin(t * 5), 5);

  const where = (p) => parts.reduce((b, q) => (Math.hypot(q.m[0] - p[0], q.m[1] - p[1]) < Math.hypot(b.m[0] - p[0], b.m[1] - p[1]) ? q : b)).at;
  return field({ stage, svg, read, value, parts, fav: parts.findIndex((q) => q.fav), where, far: 0.35, unit: " cm", max: 19, span: 84 });
}

hairline({
  name: "sweetshop",
  means: "A sweet shop cut open: the lid of the jar under the pointer lifts on its heap of sweets, and its neighbours follow.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.1],
  tour: [[234, 181], [209, 93], [301, 139], null],
  mount,
});
