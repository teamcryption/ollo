/**
 * Bubble tea shop: a square kiosk with a hatch, a counter of topping tubs
 * under a striped awning, and a giant cup of bubble tea on its roof. The
 * pearls in the cup rise through the tea: the pointer's height in the cup is
 * how far, its side is where they heap. At rest a low heap leans left, its
 * top pearl bright. The slider is the reach of the rise.
 *
 * The pattern: a falloff over a field (terrain), one spring per pearl.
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
  // a striped awning from the line a0-a1 on the wall to b0-b1 out in front, with a scalloped edge
  const awning = (p, a0, a1, b0, b1, n) => {
    const mix = (a, b, t) => P(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)), edge = [];
    for (let i = 0; i <= n * 8; i++) { const c = mix(b1, b0, i / (n * 8)); edge.push([c[0], c[1] + (1.6 + 2.2 * Math.sin(((i % 8) / 8) * Math.PI)) * S]); }
    line(p, poly([mix(a0, a1, 0), mix(a0, a1, 1), ...edge]), "sil");
    line(p, seg(mix(b0, b1, 0), mix(b0, b1, 1)) + Array.from({ length: n - 1 }, (_, i) => { const t = (i + 1) / n, e = mix(b0, b1, t); return seg(mix(a0, a1, t), [e[0], e[1] + 1.6 * S]); }).join(""));
  };
  return { P, up, front, g, X, Y, Z, line, rect, oval, shape, path, ball, box, cyl, turn, awning };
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

const CX = 54, Z0 = 45, ZT = 97, PR = 3.5, FAV = -5;

function mount({ stage, svg, read }, value) {
  const S = 1.84, { P, up, g, X, Y, line, rect, shape, path, box, cyl, ball, turn, awning } = kit(svg, S, [[0, 108, -4], [108, 0, -4], [108, 108, -4], [CX, CX, 125]], 163);
  box(g, 0, 0, 108, 108, -4, 0, 12, 1.6);

  // the kiosk: a door and a poster on one side, the hatch on the other
  box(g, 22, 22, 86, 86, 0, 38, 3, 1);
  line(g, rect(Y(86), 28, 0.6, 45, 31, 1.4) + rect(Y(86), 31, 13, 42, 28, 1) + path(Y(86), [[42, 8], [42, 11]]));
  line(g, rect(Y(86), 52, 6, 80, 33, 1.6), "sil");
  line(g, shape(Y(86), [[60.5, 9], [71.5, 9], [74, 23], [58, 23]], 2) + path(Y(86), [[57, 23], [75, 23]]) + path(Y(86), [[67, 23], [70, 30.5]]));
  for (const [u, v] of [[63, 11.8], [66, 11.8], [69, 11.8], [64.5, 14.8], [67.5, 14.8]]) ball(g, P(u, 86, v), 1.3, "lo");
  line(g, rect(X(86), 27, 15, 81, 34, 1.6), "sil");
  line(g, path(X(86), [[29, 27], [79, 27]]));
  // the counter with its toppings, then the awning and the roof
  box(g, 84, 24, 99, 84, 13, 16, 2, 0.9);
  for (let k = 0; k < 5; k++) {
    const y = 31 + k * 11.5;
    cyl(g, 91.5, y, 4.7, 16, 21, 1);
    for (const [a, b] of [[-1.8, 0], [1.8, 0], [0, 1.8], [0, -1.8]]) ball(g, P(91.5 + a, y + b, 21), 0.9, "lo");
  }
  awning(g, [86, 23, 37], [86, 85, 37], [95, 23, 32.5], [95, 85, 32.5], 7);
  box(g, 18, 18, 90, 90, 38, 43, 5, 1.4);

  // the giant cup: its body, the tea line and the pearls, then the rim, the dome and the straw
  const c = P(CX, CX, 0), M = (u, z) => [c[0] + u * S, c[1] - z * up], rad = (z) => lerp(16, 23, (z - Z0) / (ZT - Z0));
  const level = (r, z) => poly(disc(CX, CX, r, 44).map((q) => P(q.u, q.v, z)));
  cyl(g, CX, CX, 21, 43, Z0, 1);
  turn(g, CX, CX, [[16, Z0], [23, ZT]]);
  line(g, level(rad(88) - 0.8, 88));
  const pearls = [];
  for (let r = 0; r < 4; r++) for (const u of r % 2 ? [-13.6, -6.8, 0, 6.8, 13.6] : [-10.2, -3.4, 3.4, 10.2]) {
    const R = rad(Z0 + 5 + r * 6), z = Z0 + 3 + r * 6.1, v = Math.sqrt(Math.max(0, R * R - u * u)) * 0.3, e = ball(g, M(u * (r % 2 ? 0.96 : 1), z - v), PR);
    pearls.push({ u, r, hi: [e], draw(h) { e.setAttribute("transform", `translate(0 ${(-h * up).toFixed(2)})`); } });
  }
  turn(g, CX, CX, [[24.4, ZT], [24.4, ZT + 3]]);
  turn(g, CX, CX, [[22, ZT + 3], [21, ZT + 7], [17, ZT + 11], [11, ZT + 13.5]]);
  line(g, level(9, ZT + 13.2));
  const q = M(0, ZT + 13.4), t = M(8, ZT + 30), w = 2.5 * S;
  line(g, poly(fillet([[q[0] - w, q[1]], [t[0] - w, t[1]], [t[0] + w, t[1] + 1.5], [q[0] + w, q[1] + 1.5]], [1, 1, 1, 1], 3)), "sil");

  // a standing table with a drink on it, at the near corner
  cyl(g, 97, 97, 4, 0, 1.4, 0.8); cyl(g, 97, 97, 1.1, 1, 14, 0); cyl(g, 97, 97, 7.6, 14, 16, 1);
  turn(g, 97, 97, [[2, 16], [2.9, 23]]);
  line(g, seg(P(97, 97, 23), P(98.4, 96, 28)));

  // the pointer's height in the cup is how far the pearls rise; its side is where they heap
  const rule = (p, reach) => {
    const u = p ? clamp((p[0] - c[0]) / S, -14, 14) : FAV, h = p ? clamp(((c[1] - p[1]) / up - Z0 + 6) / (88 - Z0), 0.35, 1) : 0.42, k = p ? reach : 1;
    const near = pearls.map((b) => Math.exp(-((b.u - u) ** 2) / 130)), top = pearls.map((b, i) => (b.r === 3 ? near[i] : -1));
    return { act: top.indexOf(Math.max(...top)), to: pearls.map((b, i) => [k * h * (b.r + 1) * 4.9 * (0.2 + 0.8 * near[i])]), word: p ? Math.round(h * k * 50) * 10 + " ml" : "rest" };
  };
  return live({ stage, svg, read }, value, pearls, rule);
}

hairline({
  name: "bubbleteashop",
  means: "A bubble tea kiosk with a giant cup on its roof: the pearls rise through the tea towards the pointer, heaping under it.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.05],
  tour: [[182, 95], [218, 85], [200, 112], null],
  mount,
});
