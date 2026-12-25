/**
 * Office terrace: the top of an office tower, two bands of windows under a
 * boarded deck. A pergola of slats stands over a long table and its stools,
 * and planters with a bench built in run along the edge. The pointer moves
 * along the pergola and the slats tilt, from lying shut to standing open, the
 * ones near it the farthest. At rest they lean in a slow wave, one bright.
 * The slider is how quickly they follow.
 *
 * The pattern: a continuous aim on a spring per slat (terrain), read on the
 * plane of the beams.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, mk, poly, prism, proj, rad, rings, seg, spring, stepS, unproj,
  disposer, pointer, put, register, solid,
} = HL;

const W = 122, D = 104, N = 9, ZB = 46, X0 = 12, STEP = 9.5, YA = 8, YB = 66, SW = 8.6, FAV = 5;
const REST = Array.from({ length: N }, (_, i) => 26 + 20 * Math.sin(i * 0.75));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[0, 0, ZB + 10], [W, 0, 0], [0, D, 0], [W, D, -40], [W, 0, -40], [0, D, -40], [X0, YA, ZB + 10]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const can = (p, x, y, r, z0, z1, b = 0.9) => { const s = solid(p), q = (k) => circ(k, 28).map((c) => ({ ...c, u: c.u + x, v: c.v + y })); put(s, prism(P, front, q(r), q(r - b), z0, z1)); return s; };

  // the tower's top storeys, then the roof's lip and the deck
  box(g, 2, 2, W - 2, D - 2, -40, -4, 2, 1);
  let d = "";
  const pane = (f, a, b, z0, z1) => poly(fillet([f(a, z0), f(b, z0), f(b, z1), f(a, z1)], [0.8, 0.8, 0.8, 0.8]));
  for (const z of [-38, -21]) {
    for (let i = 0; i < 7; i++) d += pane((x, h) => P(x, D - 2, h), 7 + i * 15.8, 20 + i * 15.8, z, z + 13);
    for (let i = 0; i < 6; i++) d += pane((y, h) => P(W - 2, y, h), 7 + i * 15.6, 19.6 + i * 15.6, z, z + 13);
  }
  line(g, d);
  box(g, 0, 0, W, D, -4, 2, 2.4, 2);
  d = "";
  for (let y = 12; y < D - 4; y += 8) d += seg(P(3, y, 2), P(W - 3, y, 2));
  line(g, d);

  const Z = 2, post = (x, y) => box(g, x - 1.8, y - 1.8, x + 1.8, y + 1.8, Z, ZB, 1, 0.6);
  post(X0 - 4, YA); post(X0 + N * STEP + 1, YA); post(X0 - 4, YB);
  // the table with stools down both sides, under the slats
  const stool = (x, y) => { can(g, x, y, 1.1, Z, Z + 10, 0.4); can(g, x, y, 5, Z + 10, Z + 12.6, 0.9); };
  for (const x of [26, 45, 64, 83]) stool(x, 20);
  for (const x of [24, 86]) box(g, x - 2, 30, x + 2, 46, Z, Z + 14, 1, 0.6);
  box(g, 16, 27, 94, 49, Z + 14, Z + 17, 2.4, 1.1);
  for (const x of [34, 74]) { can(g, x, 38, 3, Z + 17, Z + 22, 0.8); const c = P(x, 38, Z + 27); line(g, poly(circ(7.5, 28).map((q) => [c[0] + q.u, c[1] + q.v])), ""); }
  for (const x of [26, 45, 64, 83]) stool(x, 56);

  const roof = mk("g", {}, g);
  box(roof, X0 - 7, YA - 2, X0 + N * STEP + 4, YA + 1.4, ZB, ZB + 4, 0.8, 0.6);
  const slats = REST.map((a, i) => ({ i, x: X0 + i * STEP + 2, el: line(roof, "", "sil"), edge: line(roof, ""), sp: spring(a, { k: 100 * value, c: 18 * Math.sqrt(value) }), last: NaN }));
  post(X0 + N * STEP + 1, YB);
  box(g, X0 - 7, YB - 1.4, X0 + N * STEP + 4, YB + 2, ZB, ZB + 4, 0.8, 0.6);

  // planters along the two near edges, a bench let into each
  const shrub = (x, y, z, r) => { const c = P(x, y, z); line(g, poly(circ(r, 36).map((q) => [c[0] + q.u, c[1] + q.v])), "sil"); };
  box(g, 106, 8, 118, 32, Z, Z + 11, 2, 1.2); shrub(112, 14, Z + 17, 10); shrub(112, 25, Z + 18, 11);
  box(g, 107, 32, 117, 66, Z + 5, Z + 8, 1.2, 0.8);
  box(g, 106, 66, 118, 100, Z, Z + 11, 2, 1.2); shrub(112, 73, Z + 17, 10); shrub(112, 84, Z + 20, 12);
  box(g, 8, 88, 34, 100, Z, Z + 11, 2, 1.2); shrub(15, 94, Z + 17, 10); shrub(27, 94, Z + 19, 11);
  box(g, 34, 89, 80, 99, Z + 5, Z + 8, 1.2, 0.8);
  box(g, 80, 88, 118, 100, Z, Z + 11, 2, 1.2); shrub(88, 94, Z + 18, 11); shrub(100, 94, Z + 16, 9); shrub(111, 94, Z + 19, 12);

  function draw(s) {
    const a = s.sp.x;
    if (Math.abs(a - s.last) < 0.05) return;
    s.last = a;
    const c = Math.cos(rad(a)), n = Math.sin(rad(a)), at = (u, w, y) => P(s.x + u * c + w * n, y, ZB + 4.5 + u * n - w * c);
    const h = SW / 2, y0 = YA - 4, y1 = YB + 5;
    s.el.setAttribute("d", poly(fillet(hull([y0, y1].flatMap((y) => [at(-h, 0, y), at(h, 0, y), at(h, 1.1, y), at(-h, 1.1, y)])), [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8])));
    s.edge.setAttribute("d", seg(at(-h, 0, y1), at(h, 0, y1)));
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const s of slats) { if (stepS(s.sp, dt)) m = true; draw(s); }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let near = FAV, open = 0;
    if (p) {
      const x = unproj(C, p[0], p[1], ZB)[0], t = clamp((x - X0) / (N * STEP), 0, 1);
      near = clamp(Math.round((x - X0 - 2) / STEP), 0, N - 1);
      open = 4 + 100 * t;
    }
    for (const s of slats) {
      s.sp.t = p ? open * (1 - 0.35 * clamp(Math.abs(s.i - near) / (N - 1), 0, 1)) : REST[s.i];
      s.el.classList.toggle("hi", s.i === near);
    }
    read.textContent = p ? Math.round(open) + "°" : "rest";
    B.wake();
  }
  for (const s of slats) draw(s);
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { for (const s of slats) { s.sp.k = 100 * v; s.sp.c = 18 * Math.sqrt(v); } }, destroy: bag.dispose };
}

hairline({
  name: "officeterrace",
  means: "A terrace on top of an office tower: the pergola's slats tilt from shut to open as the pointer moves along them.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[170, 80], [251, 117], [205, 98], null],
  mount,
});
