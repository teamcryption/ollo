/**
 * Luggage shop: a two-wall shop with a stepped plinth of wheeled cases, small
 * ones at the top and trunks on the floor, and a wall of rucksacks and a
 * holdall. Round the pointer the cases roll out from their step and their
 * handles rise. At rest they stand uneven, one handle up, bright. The slider
 * is how far they come.
 *
 * The pattern: a falloff over the cases, one spring each; the hit is the
 * nearest resting case on screen.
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

// x, y, floor, width, depth, height, what its shell is like, its rest
const CASES = [
  [36, 4, 30, 17, 9, 22, "ribs", 8], [59, 4, 30, 15, 9, 19, "dots", 2], [80, 4, 30, 18, 9, 24, "band", 12],
  [33, 34, 15, 20, 10, 26, "band", 2], [58, 34, 15, 19, 10, 24, "ribs", 22], [81, 34, 15, 20, 10, 27, "cross", 4],
  [30, 64, 0, 23, 12, 31, "cross", 5], [57, 64, 0, 21, 12, 28, "dots", 12], [81, 64, 0, 22, 12, 31, "ribs", 2],
];

function mount({ stage, svg, read }, value) {
  const { P, front, g, X, Y, line, rect, oval, path, box } = kit(svg, 1.86, 106, 98, 80);
  // the left wall: a shelf with a holdall over two rucksacks on their pegs
  box(g, 0, 18, 13, 88, 50, 52.6, 1);
  const bag = solid(g);
  line(bag.g, path(X(12), [[33, 62], [34, 70], [44, 70], [45, 62]]), "nf");
  put(bag, { sil: poly(hull([2, 12].flatMap((x) => rrect(26, 52.6, 52, 64, 5, 6).map((q) => P(x, q.u, q.v))))), crease: rect(X(12), 27, 53.6, 51, 63, 4.4) });
  line(g, path(X(12), [[33, 53.4], [33, 63]]) + path(X(12), [[45, 53.4], [45, 63]]) + path(X(12), [[33, 60], [45, 60]]));
  for (const [y, z] of [[62, 52.6], [62, 59.6]]) box(g, 2, y, 12, y + 20 - (z > 55 ? 5 : 0), z, z + 7, 1.6);
  for (const y of [42, 68]) {
    line(g, path(X(2), [[y + 5, 38], [y + 5.6, 44], [y + 10.4, 44], [y + 11, 38]]), "nf");
    const s = solid(g), out = (x, i) => [...rrect(y + i, 14 + i, y + 16 - i, 40 - i, 5.6 - i, 6)].map((q) => P(x, q.u, q.v));
    put(s, { sil: poly(hull([...out(0, 0), ...out(8, 0.6)])), crease: poly(out(8, 1.4)) });
    put(solid(g), { sil: poly(hull([8, 11].flatMap((x) => rrect(y + 2.6, 16, y + 13.4, 27, 2.6, 5).map((q) => P(x, q.u, q.v))))), crease: path(X(11), [[y + 3.6, 24], [y + 12.4, 24]]) });
    line(g, path(X(8.6), [[y + 2.4, 33.6], [y + 5, 36.6], [y + 11, 36.6], [y + 13.6, 33.6]]));
  }
  const parts = CASES.map(([x, y, z, w, d, h, shell, rest], k) => {
    // each step is painted before the row that stands on it
    if (k === 0) box(g, 28, 0, 106, 30, 0, 30, 2, 1.2);
    if (k === 3) box(g, 28, 30, 106, 60, 0, 15, 2, 1.2);
    const e = mk("g", {}, g), wheels = line(e, "", ""), far = line(e, "", "nf"), body = solid(e), marks = line(e, ""), grip = solid(e);
    return {
      at: P(x + w / 2, y + d, z + h / 2 + 2), rest, hi: [body.sil, grip.sil, far],
      draw(cm) {
        const yy = y + cm * 0.2, zh = z + h + 3 + cm * 0.23, z0 = z + 2.6, z1 = z + h, f = yy + d, a = x + w * 0.27, b = x + w * 0.73;
        wheels.setAttribute("d", [x + 2.6, x + w - 2.6].map((u) => oval(Y(f - 1), u, z + 1.5, 1.6) + oval(X(x + w - 2), yy + 2.4, z + 1.5, 1.6)).join(""));
        const at = (v, i) => rrect(x + i, z0 + i, x + w - i, z1 - i, 3.4 - i, 6).map((q) => P(q.u, v, q.v));
        put(body, { sil: poly(hull([...at(yy, 0), ...at(f, 0)])), crease: poly(at(f, 0.9)) });
        const M = Y(f), N = X(x + w), lo = z0 + 4, hi = z1 - 4;
        let m = path(N, [[yy + d / 2, z0 + 1], [yy + d / 2, z1 - 1.5]]);
        if (shell === "ribs") for (let i = 1; i < 5; i++) m += path(M, [[x + (w * i) / 5, lo - 1], [x + (w * i) / 5, hi + 1]]);
        if (shell === "band") m += [0.28, 0.72].map((t) => path(M, [[x + w * t - 1.2, z0 + 1], [x + w * t - 1.2, z1 - 1]]) + path(M, [[x + w * t + 1.2, z0 + 1], [x + w * t + 1.2, z1 - 1]])).join("");
        if (shell === "cross") m += rect(M, x + 4, lo, x + w - 4, (lo + hi) / 2 - 1, 1.6) + rect(M, x + 4, (lo + hi) / 2 + 1.4, x + w - 4, hi, 1.6);
        if (shell === "dots") for (let i = 1; i < 4; i++) m += path(M, [[x + 3, z0 + (h * i) / 4.4], [x + w - 3, z0 + (h * i) / 4.4]]);
        marks.setAttribute("d", m);
        const c = yy + d * 0.35;
        far.setAttribute("d", [a, a + 1.6, b - 1.6, b].map((u) => seg(P(u, c, z1), P(u, c, zh))).join(""));
        const [r, i] = rings(a - 1, c - 1.3, b + 1, c + 1.3, 1.2, 0.6);
        put(grip, prism(P, front, r, i, zh, zh + 2.4));
      },
    };
  });
  return field({ stage, svg, read, value, parts, fav: 4, unit: " cm", aimAt: nearest(parts, 62, 120, 0.1) });
}

hairline({
  name: "luggageshop",
  means: "A luggage shop cut open: round the pointer the cases roll out from their steps and their handles rise.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.15],
  tour: [[220, 120], [170, 200], [270, 190], null],
  mount,
});
