/**
 * Burger restaurant: a two-wall restaurant with menu screens, a burger in
 * relief on the wall, a pickup counter and two booths. The tray at the
 * pointer slides along the counter's rail with it and comes forward; the
 * others make room for it. At rest one tray stands forward, bright. The
 * slider is how far it comes.
 *
 * The pattern: one of many in a single row, picked by the resting places.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, rrect,
  seg, spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The camera and a few builders. X(x), Y(y), Z(z) are the three flat planes. */
function kit(svg, S, pts, cy = 164) {
  const C = Cam(45, 0.5, S);
  fit(C, pts, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), up = P(0, 0, 0)[1] - P(0, 0, 1)[1];
  const X = (x) => (u, v) => P(x, u, v), Y = (y) => (u, v) => P(u, y, v), Z = (z) => (u, v) => P(u, v, z);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const rect = (M, a, b, c, d, r = 0.8) => poly(rrect(a, b, c, d, r, 4).map((q) => M(q.u, q.v)));
  const oval = (M, u, v, a, b = a) => poly(circ(1, 36).map((q) => M(u + q.u * a, v + q.v * b)));
  const shape = (M, q, r = 2) => poly(fillet(q.map((c) => M(c[0], c[1])), q.map(() => r), 5));
  const path = (M, q) => open(q.map((c) => M(c[0], c[1])));
  const ball = (p, c, r, cls = "sil") => line(p, poly(circ(r * S, 24).map((q) => [c[0] + q.u, c[1] + q.v])), cls);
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
  // a turned solid: the hull of its rings, [radius, height] from the foot up
  const turn = (p, x, y, prof, cls = "sil") => line(p, poly(hull(prof.flatMap(([r, z]) => disc(x, y, r, 32).map((q) => P(q.u, q.v, z))))), cls);
  // the slab, then the two back walls as one L
  const room = (W, D, H, T = 4) => {
    box(g, -T, -T, W, D, -4, 0, 3, 1.4);
    const b = 0.9, i = T - b;
    put(solid(g), {
      sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
      crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
    });
  };
  return { P, up, front, g, X, Y, Z, line, rect, oval, shape, path, ball, box, cyl, turn, room };
}

/** Springs per part; rule(point or null, reach) says which part is chosen, every target, and the read-out. */
function live({ stage, svg, read }, value, parts, rule) {
  const bag = disposer();
  let reach = value, last = null;
  const rest = rule(null, value).to;
  parts.forEach((q, i) => { q.s = rest[i].map((v) => spring(v)); });
  const B = register(stage, (dt) => {
    let m = false;
    for (const q of parts) {
      for (const s of q.s) if (stepS(s, dt)) m = true;
      const at = q.s.map((s) => s.x), key = at.join();
      if (key !== q.was) { q.was = key; q.draw(...at); }
    }
    return m;
  });
  bag.add(B.unregister);
  function aim(p) {
    last = p;
    const { act, to, word } = rule(p, reach);
    parts.forEach((q, i) => {
      q.s.forEach((s, j) => { s.t = to[i][j]; });
      for (const e of q.hi) e.classList.toggle("hi", i === act);
    });
    read.textContent = word;
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(last); }, destroy: bag.dispose };
}

const W = 124, D = 110, H = 90, AT = [25, 49, 78, 105], CY = 29, CZ = 32, FAV = 2;

function mount({ stage, svg, read }, value) {
  const S = 1.62, { P, g, X, Y, line, rect, oval, shape, path, box, cyl, turn, room } = kit(svg, S, [[-4, D, -4], [W, -4, -4], [W, D, -4], [-4, -4, H]], 164);
  room(W, D, H);
  const wavy = (M, a, b, v, h, n) => Array.from({ length: n * 6 + 1 }, (_, i) => M(lerp(a, b, i / (n * 6)), v + h * Math.sin((i / 6) * Math.PI)));

  // three menu screens over the pass: a burger, fries and a drink
  line(g, rect(Y(0), 14, 24, 118, 40, 1.6));
  for (let k = 0; k < 3; k++) {
    const x = 13 + k * 36, M = Y(3), m = x + 16.5;
    line(g, poly(hull(rrect(x, 48, x + 33, 78, 2, 4).flatMap((q) => [Y(0)(q.u, q.v), M(q.u, q.v)]))), "sil");
    line(g, rect(M, x + 1.6, 49.6, x + 31.4, 76.4, 1.4));
    if (k === 0) line(g, shape(M, [[m - 9, 65], [m + 9, 65], [m + 7, 72], [m - 7, 72]], 5) + path(M, [[m - 10, 62.6], [m + 10, 62.6]]) + path(M, [[m - 10, 60.6], [m + 10, 60.6]]) + shape(M, [[m - 9, 54.5], [m + 9, 54.5], [m + 9, 58.4], [m - 9, 58.4]], 2));
    if (k === 1) line(g, shape(M, [[m - 6, 53], [m + 6, 53], [m + 8, 64], [m - 8, 64]], 1.4) + [-6, -3, 0, 3, 6].map((u, i) => rect(M, m + u - 1.2, 64.4, m + u + 1.2, 69 + (i % 2) * 3.4, 0.3)).join(""));
    if (k === 2) line(g, shape(M, [[m - 5, 53], [m + 5, 53], [m + 7, 67], [m - 7, 67]], 1.4) + path(M, [[m - 8, 67], [m + 8, 67]]) + path(M, [[m + 1, 67], [m + 4, 74]]));
  }

  // the left wall: a burger in relief over the booths
  const L = X(4), slab = (u0, u1, v0, v1, r) => line(g, poly(hull(rrect(u0, v0, u1, v1, r, 8).flatMap((q) => [X(0)(q.u, q.v), L(q.u, q.v)]))), "sil");
  slab(48, 96, 40, 48, 4);
  slab(45, 99, 48, 55, 3);
  line(g, poly([...wavy(L, 44, 100, 56.5, 1.8, 8), L(100, 60), L(44, 60)]), "sil");
  const dome = Array.from({ length: 21 }, (_, i) => { const a = (i / 20) * Math.PI; return [72 + 27 * Math.cos(a), 60 + 19 * Math.sin(a) ** 0.8]; });
  line(g, poly(hull(dome.flatMap(([u, v]) => [X(0)(u, v), L(u, v)]))), "sil");
  line(g, [[60, 67], [68, 72], [77, 70], [85, 66], [72, 65]].map(([u, v]) => oval(L, u, v, 1.7, 0.9)).join(""));

  // the counter with its pickup rail, and the trays on it
  box(g, 10, 17, 121, 43, 0, CZ, 2.4, 1);
  line(g, [0, 1, 2, 3].map((k) => rect(Y(43), 14 + k * 26.3, 3, 37.5 + k * 26.3, 24, 1.4)).join(""));
  line(g, [24, 34].map((y) => seg(P(13, y, CZ), P(118, y, CZ))).join(""));
  const o = P(0, 0, 0);
  const burger = (p, x, y, z, r) => {
    turn(p, x, y, [[r * 0.86, z], [r * 0.94, z + r * 0.24]]);
    turn(p, x, y, [[r * 1.04, z + r * 0.24], [r * 1.04, z + r * 0.5]]);
    line(p, poly(Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2, q = r * (1.1 + 0.07 * Math.sin(a * 9)); return P(x + q * Math.cos(a), y + q * Math.sin(a), z + r * 0.54); })), "sil");
    turn(p, x, y, [[r * 0.98, z + r * 0.6], [r * 0.96, z + r * 0.8], [r * 0.74, z + r * 1.12], [r * 0.36, z + r * 1.28]]);
    line(p, [[-0.4, 0.2], [0.1, 0.5], [0.4, -0.1], [-0.05, -0.1]].map(([a, b]) => seg(P(x + a * r - 0.5, y + b * r, z + r * 1.2), P(x + a * r + 0.5, y + b * r, z + r * 1.2))).join(""));
  };
  const parts = AT.map(() => {
    const a = mk("g", {}, g), t = box(a, -10, CY - 8.5, 10, CY + 8.5, CZ + 0.4, CZ + 2.2, 2.4, 1);
    turn(a, 5.8, CY - 4, [[2.5, CZ + 2.2], [3.2, CZ + 12]]);
    line(a, poly(disc(5.8, CY - 4, 2.5, 20).map((q) => P(q.u, q.v, CZ + 12))) + seg(P(5.8, CY - 4, CZ + 12), P(7.2, CY - 5, CZ + 17)));
    burger(a, -2.6, CY + 1, CZ + 2.2, 6.2);
    return { hi: [t.sil], draw(x, y, z) { const v = P(x, y, z); a.setAttribute("transform", `translate(${(v[0] - o[0]).toFixed(2)} ${(v[1] - o[1]).toFixed(2)})`); } };
  });

  // two booths: facing benches with a table between, the near backs kept low
  for (const x of [2, 56]) {
    box(g, x, 56, x + 36, 60, 0, 25, 1.8, 0.9);
    box(g, x, 60, x + 36, 69, 0, 11, 1.8, 0.9);
    box(g, x + 14, 77, x + 22, 81, 0, 15, 1, 0.5);
    box(g, x + 1, 72, x + 35, 86, 15, 17.4, 2.4, 1);
    cyl(g, x + 10, 78, 2.2, 17.4, 23, 0.7);
    cyl(g, x + 25, 79, 4.4, 17.4, 18.6, 1.4);
    box(g, x, 89, x + 36, 98, 0, 11, 1.8, 0.9);
    box(g, x, 98, x + 36, 102, 0, 18, 1.8, 0.9);
  }

  // the tray at the pointer follows it along the rail and comes forward; the others make room for it
  const a0 = P(AT[0], CY, CZ), a1 = P(AT[3], CY, CZ);
  const rule = (p, reach) => {
    if (!p) return { act: FAV, to: AT.map((x, k) => [x, k === FAV ? 4 : 0, k === FAV ? 3 : 0]), word: "rest" };
    const w = lerp(AT[0], AT[3], clamp((p[0] - a0[0]) / (a1[0] - a0[0]), 0, 1)), d = AT.map((x) => Math.abs(x - w)), act = d.indexOf(Math.min(...d));
    return { act, to: AT.map((x, k) => [clamp(lerp(x, w + (k - act) * 26, 0.9), 21 + k * 21, 110 - (3 - k) * 21), (k === act ? 4 : 0) * reach, (k === act ? 14 : 0) * reach]), word: "order " + (act + 1) };
  };
  return live({ stage, svg, read }, value, parts, rule);
}

hairline({
  name: "burgerrestaurant",
  means: "A burger restaurant cut open: the tray at the pointer slides along the pickup rail and lifts forward, the others make room.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1.2],
  tour: [[187, 140], [215, 154], [279, 186], null],
  mount,
});
