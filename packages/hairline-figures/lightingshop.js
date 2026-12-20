/**
 * Lighting shop: a two-wall shop whose ceiling rails carry eight pendants, no
 * two alike, over table lamps on a round plinth and a floor lamp at each side.
 * Each pendant drops on its cord round the pointer. At rest they hang uneven,
 * the dome lowest, bright. The slider is how far they drop.
 *
 * The pattern: a falloff over the pendants, one spring each; the hit is the
 * nearest resting pendant on screen.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, seg,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

/** The shop's shell and its few builders. X(x), Y(y), Z(z) are the three flat planes. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const X = (x) => (u, v) => P(x, u, v), Y = (y) => (u, v) => P(u, y, v), Z = (z) => (u, v) => P(u, v, z);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const rect = (M, a, b, c, d, r = 0.8) => poly(rrect(a, b, c, d, r, 4).map((q) => M(q.u, q.v)));
  const oval = (M, u, v, a, b = a) => poly(circ(1, 36).map((q) => M(u + q.u * a, v + q.v * b)));
  const path = (M, pts) => open(pts.map((q) => M(q[0], q[1])));
  const ring = (x, y, r, z) => circ(r, 40).map((q) => P(x + q.u, y + q.v, z));
  // a solid of revolution, convex: the hull of its rings [r, z]
  const turn = (x, y, prof) => poly(hull(prof.flatMap(([r, z]) => ring(x, y, r, z))));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p), at = (q) => circ(q, 56).map((e) => ({ ...e, u: e.u + x, v: e.v + y }));
    put(s, prism(P, front, at(r), b ? at(r - b) : null, z0, z1));
    return s;
  };
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { C, P, front, g, X, Y, Z, line, rect, oval, path, ring, turn, box, cyl };
}

/** One spring per part; aimAt(p, reach) gives the chosen part and every target, from resting places only. */
function field({ stage, svg, read, value, parts, fav, unit, aimAt }) {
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
    const w = p && aimAt(p, reach), act = w ? w.act : fav;
    parts.forEach((q, i) => {
      q.s.t = w ? w.to[i] : q.rest;
      for (const e of q.hi) e.classList.toggle("hi", i === act);
    });
    read.textContent = w ? Math.round(parts[act].s.t) + unit : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(last); }, destroy: bag.dispose };
}

/** A falloff on screen from the pointer to each part's resting place. */
const nearest = (parts, max, span, far) => (p, reach) => {
  const d = parts.map((q) => Math.hypot(q.at[0] - p[0], q.at[1] - p[1])), near = Math.min(...d);
  return { act: d.indexOf(near), to: d.map((v) => max * reach * clamp(1 - (v - near) / span, far, 1)) };
};

const ball = (r, c, k = 1) => Array.from({ length: 9 }, (_, i) => { const t = (i / 8) * Math.PI; return [Math.max(0.4, r * Math.sin(t)), c + r * k * Math.cos(t)]; });
/** Each shade as convex pieces, painted in order: rings [r, z] down from its cap; then the rings drawn on it. */
const SHADES = {
  dome: [[[[2, 0], [2, -3]], [[2.4, -3], [7, -5], [10.4, -9], [11.6, -14]]], [[10.6, -12.4]]],
  globe: [[[[2.4, 0], [2.4, -3]], ball(8.4, -10.4)], []],
  cone: [[[[1.4, 0], [1.8, -2]], [[1.8, -2], [10.6, -14]]], [[9.6, -12.6]]],
  drum: [[[[10, -1], [10, -11]]], [[10, -3], [10, -9]]],
  bell: [[[[2, 0], [4, -7]], [[4, -6.6], [6.4, -10], [10.4, -13]]], [[4, -7]]],
  saucer: [[ball(3.4, -8.6), [[2, 0], [2.6, -3.4]], [[2.6, -3.4], [13, -7], [13, -8]]], [[7, -4.9]]],
  paper: [[[[2.2, 0], [2.2, -2]], ball(10, -9.6, 0.82)], [[7.4, -4.1], [9.6, -7.2], [9.8, -10.8], [7.8, -14.4]]],
  tube: [[[[3.8, 0], [3.8, -19]]], [[3.8, -15], [3.8, -17]]],
  tiers: [[[[5, -11], [8, -16]], [[4, -6], [10.4, -12]], [[1.8, 0], [7.6, -7]]], []],
};
// x, y, shade, how far it hangs at rest in cm
const PENDANTS = [
  [17, 18, "cone", 4], [52, 18, "globe", 26], [90, 18, "drum", 8],
  [19, 48, "paper", 14], [64, 48, "tiers", 4], [94, 48, "tube", 34],
  [17, 78, "saucer", 6], [61, 78, "dome", 40],
];

function mount({ stage, svg, read }, value) {
  const { P, g, X, line, rect, turn, box, cyl } = kit(svg, 1.86, 106, 98, 80);
  const arc = (x, y, r, z) => open(Array.from({ length: 25 }, (_, i) => { const t = Math.PI * (i / 24 - 0.25); return P(x + r * Math.cos(t), y + r * Math.sin(t), z); }));
  const shade = (p, x, y, name, k = 1) => {
    const [pieces, bands] = SHADES[name], els = pieces.map(() => line(p, "", "sil")), marks = line(p, "");
    return { els, at(z) {
      pieces.forEach((q, i) => els[i].setAttribute("d", turn(x, y, q.map(([r, h]) => [r * k, z + h * k]))));
      marks.setAttribute("d", bands.map(([r, h]) => arc(x, y, r * k, z + h * k)).join(""));
    } };
  };
  // a floor or table lamp: foot, stem, shade
  const lamp = (x, y, z0, foot, z1, name, k) => {
    cyl(g, x, y, foot, z0, z0 + 1.6);
    cyl(g, x, y, 0.8, z0 + 1.6, z1 - 2, 0);
    shade(g, x, y, name, k).at(z1);
  };
  // a pair of wall lights on their back plates
  for (const y of [34, 64]) {
    line(g, rect(X(0), y - 3, 26, y + 3, 34, 1.4), "");
    line(g, turn(4, y, [[2, 24], [4.6, 37]]), "");
    line(g, arc(4, y, 4.4, 36));
  }
  lamp(95, 12, 0, 6, 42, "paper", 0.9);
  // the plinth of table lamps
  cyl(g, 56, 52, 27, 0, 5, 1.2); cyl(g, 56, 52, 17, 5, 10, 1.2);
  lamp(56, 52, 10, 4, 30, "globe", 0.8); lamp(75, 46, 5, 3.4, 21, "cone", 0.72); lamp(50, 72, 5, 3.4, 21, "bell", 0.78);
  lamp(12, 88, 0, 6, 46, "bell");

  const Z = 76.6, parts = PENDANTS.map(([x, y, name, rest], k) => {
    if (k % 3 === 0) box(g, 0, y - 1.5, 102, y + 1.5, Z, 80, 1, 0.6);
    const e = mk("g", {}, g), cord = line(e, "", "nf"), s = shade(e, x, y, name);
    return { at: P(x, y, Z - 14 - rest * 0.33), rest, hi: s.els, draw(cm) {
      const z = Z - 6 - cm * 0.33;
      cord.setAttribute("d", seg(P(x, y, Z), P(x, y, z)));
      s.at(z);
    } };
  });
  box(g, 99, 0, 102, 84, Z, 80, 1, 0.6);
  return field({ stage, svg, read, value, parts, fav: 7, unit: " cm", aimAt: nearest(parts, 100, 150, 0.08) });
}

hairline({
  name: "lightingshop",
  means: "A lighting shop cut open: eight pendants, no two alike, drop on their cords round the pointer, the nearest farthest.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.1],
  tour: [[140, 110], [200, 130], [262, 120], null],
  mount,
});
