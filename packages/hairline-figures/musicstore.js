/**
 * Instrument shop: five guitars on hooks along one wall, amplifiers and a
 * crowd of cymbals on stands by the other, and a stage keyboard on its
 * crossed stand. The pointer brushes the guitars: the one it comes to swings
 * out on its hook, the rest after it, less with distance, and the cymbals
 * tip. At rest the middle guitar hangs a little off plumb, bright. The slider
 * is how far they swing.
 *
 * The pattern: a falloff along a row (terrain), one spring per guitar; the
 * guitars are picked by their hooks' screen x, which never moves.
 */
const {
  Cam, circ, disposer, facing, fillet, fit, hull, lerp, mk, open, pointer,
  poly, prism, proj, put, rad, register, ringAt, rings, rrect, seg, solid,
  spring, stepS,
} = HL;

const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The room: a slab and two back walls, and its few builders, all rounded and all opaque. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, (x1 - x0) * 0.3, (y1 - y0) * 0.3));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  // a soft solid: the hull of balls [x, y, z, r]
  const loaf = (p, balls, cls = "sil") => line(p, poly(hull(balls.flatMap(([x, y, z, r]) => { const c = P(x, y, z); return circ(r * S, 28).map((q) => [c[0] + q.u, c[1] + q.v]); }))), cls);
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  // circles on the planes y = y and x = x
  const oy = (y, x, z, r, n = 28) => poly(circ(r, n).map((q) => P(x + q.u, y, z + q.v)));
  const ox = (x, y, z, r, n = 28) => poly(circ(r, n).map((q) => P(x, y + q.u, z + q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 5).map((q) => P(q.u, q.v, z)));
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { P, g, line, box, loaf, fx, oy, ox, top };
}

const XS = [16, 37, 58, 79, 99], HOOK = 80, FAV = 2, REST = [-3, 4, -9, 3, -4], SHARE = [1, 0.74, 0.5, 0.32, 0.2];
// each guitar: its body, seen from the hook down, and how long its neck is
const wavy = (k, n) => [[0, 2], [6, 2], [7, -3], [4.8, -9], [8.8, -15], [8, -23], [0, -25], [-8, -23], [-8.8, -15], [-4.8, -9], [-7, -3], [-6, 2]].map(([x, z]) => [x * k, z * k - n]);
const BODIES = [
  { body: wavy(1, 23), n: 23, hole: 1 },
  { body: [[-2.4, -24], [-8.4, -20], [-6, -30], [-8.6, -42], [0, -45], [8.6, -42], [6, -32], [7, -23], [2.4, -27]], n: 26 },
  { body: wavy(1.06, 22), n: 22, hole: 1 },
  { body: [[-2, -20], [2, -20], [9.4, -44], [5, -46], [0, -33], [-5, -46], [-9.4, -44]], n: 21, r: 1.6 },
  { body: wavy(0.72, 18), n: 18, hole: 1 },
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, line, box, loaf, fx, oy, ox, top } = kit(svg, 1.7, 120, 100, 88);
  let reach = value;

  // the slatted wall and the hook rail
  for (let z = 14; z < 74; z += 10) line(g, seg(P(4, 0, z), P(117, 0, z)));
  box(g, 6, 0, 110, 2.4, HOOK - 1.6, HOOK + 2.4, 0.8, 0.5);
  const O = P(0, 0, 0), E1 = P(1, 0, 0).map((v, i) => v - O[i]), EZ = P(0, 0, 1)[1] - O[1];
  const guitars = BODIES.map(({ body, n, hole, r = 6 }, k) => {
    const p = mk("g", {}, g), X = XS[k], at = ([x, z]) => P(X + x, 3, HOOK + z), sh = (pts, f, cls = "") => line(p, poly(fillet(pts.map(at), Array(pts.length).fill(f), 5)), cls);
    const sil = sh(body, r, "sil"), mid = -n - (hole ? 9 : 10);
    if (hole) line(p, oy(3, X, HOOK + mid, n < 20 ? 2 : 2.8), "nf");
    else line(p, [0, 5].map((d) => seg(at([-2.6, mid - d + 2]), at([2.6, mid - d + 2]))).join(""), "nf");
    line(p, seg(at([-3, mid - (n < 20 ? 5 : 9)]), at([3, mid - (n < 20 ? 5 : 9)])), "nf sil");
    sh([[-1.5, mid + 4], [1.5, mid + 4], [1.2, -3], [-1.2, -3]], 0.5, "sil");
    sh([[-2, -4], [2, -4], [3, 5], [0, 6.4], [-3, 5]], 1.4, "sil");
    line(p, [-1, 2].map((z) => seg(at([-4.4, z]), at([-2.6, z])) + seg(at([2.6, z]), at([4.4, z]))).join(""), "nf sil");
    return { p, sil, X, sx: P(X, 3, HOOK - 25)[0], a: spring(REST[k]), last: NaN };
  });
  // turns a guitar about its hook, flat against the wall
  function swing(o, deg) {
    const c = Math.cos(rad(deg)), s = Math.sin(rad(deg)), [a, b] = E1, h = P(o.X, 3, HOOK);
    const m2 = (-s * a) / EZ, m3 = c - (s * b) / EZ, m0 = (c * a - b * m2) / a, m1 = (c * b + s * EZ - b * m3) / a;
    o.p.setAttribute("transform", `matrix(${[m0, m1, m2, m3, h[0] - m0 * h[0] - m2 * h[1], h[1] - m1 * h[0] - m3 * h[1]].map((v) => v.toFixed(4)).join(" ")})`);
  }

  // the amplifiers: a tall cabinet with two speakers and its head
  const amp = (y0, y1, z0, z1, n) => {
    box(g, 0, y0, 17, y1, z0, z1, 1.6);
    line(g, fx(17, y0 + 2, z0 + 2, y1 - 2, z1 - 2, 1.4));
    const r = Math.min((y1 - y0) / 2, (z1 - z0) / 2 / n) - 3.4;
    for (let i = 0; i < n; i++) { const z = lerp(z0, z1, (i + 0.5) / n); line(g, ox(17, (y0 + y1) / 2, z, r), "nf"); line(g, ox(17, (y0 + y1) / 2, z, r * 0.4)); }
  };
  amp(16, 44, 0, 48, 2); box(g, 2, 17, 15, 43, 48, 57, 1.6);
  for (let i = 0; i < 5; i++) line(g, ox(15, 21.6 + i * 4, 52.6, 1.2, 12), "nf");
  amp(50, 74, 0, 26, 1);

  // the cymbals, each a thin round that tips on its stand
  const cymbals = [[14, 64, 60, 12], [30, 82, 46, 13], [12, 93, 40, 9.6]].map(([x, y, z, r], k) => {
    for (const a of [0.8, 2.9, 5]) line(g, seg(P(x, y, 9), P(x + 8 * Math.cos(a), y + 8 * Math.sin(a), 0)), "nf sil");
    line(g, seg(P(x, y, 0), P(x, y, z + 3)), "nf sil");
    const p = mk("g", {}, g);
    return { x, y, z, r, k, plate: line(p, "", "sil"), rings: line(p, ""), bell: line(p, "", "") };
  });
  function tip({ x, y, z, r, k, plate, rings, bell }, t) {
    const at = (q, n, up = 0) => poly(disc(x, y, q, n).map((o) => P(o.u, o.v, z + up + (o.u - x) * t * (k % 2 ? -1 : 1) + (o.v - y) * t * 0.4)));
    plate.setAttribute("d", at(r, 40)); rings.setAttribute("d", at(r * 0.78, 36) + at(r * 0.56, 30)); bell.setAttribute("d", at(r * 0.24, 18, 1));
  }

  // the keyboard on its crossed stand
  const kx0 = 46, kx1 = 110, ky0 = 60, ky1 = 80, kz = 34;
  for (const x of [56, 100]) { loaf(g, [[x, ky0 + 1, 1, 1], [x, ky1 - 1, kz - 1, 1]]); loaf(g, [[x, ky1 - 1, 1, 1], [x, ky0 + 1, kz - 1, 1]]); }
  for (const y of [ky0 + 1, ky1 - 1]) loaf(g, [[50, y, 1, 1], [106, y, 1, 1]]);
  box(g, kx0, ky0, kx1, ky1, kz, kz + 6, 2, 1);
  const kt = kz + 6, kw = (kx1 - kx0 - 6) / 21, kx = (i) => kx0 + 3 + i * kw;
  line(g, top(kt, kx0 + 3, ky0 + 8, kx1 - 3, ky1 - 1.4, 0.6), "");
  line(g, Array.from({ length: 20 }, (_, i) => seg(P(kx(i + 1), ky0 + 8, kt), P(kx(i + 1), ky1 - 1.4, kt))).join(""));
  line(g, Array.from({ length: 20 }, (_, i) => [2, 6].includes(i % 7) ? "" : seg(P(kx(i + 1), ky0 + 8.6, kt), P(kx(i + 1), ky0 + 13.4, kt))).join(""), "nf sil");
  line(g, top(kt, 70, ky0 + 2, 86, ky0 + 6, 0.6)); for (let i = 0; i < 4; i++) { line(g, poly(ringAt(P, disc(52 + i * 4.6, ky0 + 4, 1.4, 14), kt)), "nf"); line(g, poly(ringAt(P, disc(91 + i * 4.6, ky0 + 4, 1.4, 14), kt)), "nf"); }

  const shake = spring(0.14);
  let tipped = NaN;
  const B = register(stage, (dt) => {
    let m = stepS(shake, dt);
    for (const o of guitars) { if (stepS(o.a, dt)) m = true; if (o.a.x !== o.last) swing(o, o.last = o.a.x); }
    if (shake.x !== tipped) { tipped = shake.x; for (const c of cymbals) tip(c, tipped); }
    return m;
  });
  bag.add(B.unregister);

  function brush(p) {
    const act = p ? guitars.reduce((a, o, i) => (Math.abs(p[0] - o.sx) < Math.abs(p[0] - guitars[a].sx) ? i : a), 0) : FAV;
    guitars.forEach((o, i) => {
      o.a.t = p ? 33 * reach * SHARE[Math.abs(i - act)] : REST[i];
      o.sil.classList.toggle("hi", i === act);
    });
    shake.t = p ? 0.14 - 0.62 * reach * SHARE[act] ** 0.5 : 0.14;
    read.textContent = p ? Math.round(guitars[act].a.t) + "°" : "rest";
    B.wake();
  }
  brush(null);
  bag.add(pointer(stage, { move: brush, leave: () => brush(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "musicstore",
  means: "An instrument shop cut open: the guitar nearest the pointer swings on its hook, and the others follow less with distance.",
  rules: [1, 3, 5, 8],
  range: [0.35, 0.85, 1],
  tour: [[210, 130], [265, 150], [320, 180], null],
  mount,
});
