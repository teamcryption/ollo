/**
 * Student room cutaway: a loft bed on four posts with a study desk beneath it,
 * a small fridge and bookshelves on the other wall, a beanbag on the floor.
 * The pointer draws the desk out from under the bed: the desk, its stool and
 * its laptop slide after it, and the lamp on it swings round as they go. At
 * rest the desk stands a little way out. The slider is how quickly it follows.
 *
 * The pattern: a continuous slide (one spring), read along the floor, which
 * never moves.
 */
const {
  Cam, clamp, circ, facing, fillet, fit, hull, open, poly, prism, proj, rad, ringAt, rings, rrect, run, seg,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const N = 94, H = 76, T = 4, MAX = 36, REST = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-T, N, -4], [N, -T, -4], [N, N, -4], [-T, -T, H], [-T, N, H], [N, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const boxD = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => { const [a, i] = rings(x0, y0, x1, y1, r, b); return prism(P, front, a, i, z0, z1); };
  const box = (p, ...a) => { const s = solid(p); put(s, boxD(...a)); return s; };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));

  box(g, -T, -T, N, N, -4, 0, 3, 1.4);
  const wp = [P(-T, -T, H), P(N, -T, H), P(N, -T, 0), P(N, 0, 0), P(0, 0, 0), P(0, N, 0), P(-T, N, 0), P(-T, N, H)];
  put(solid(g), { sil: poly(fillet(wp, wp.map(() => 2), 3)), crease: open([P(N - 1, -1, H), P(-1, -1, H), P(-1, N - 1, H)]) + seg(P(0, 0, H), P(0, 0, 0)) });

  // a high strip window over the bed, and a poster at its foot
  line(g, fy(0, 26, 57, 78, 71), "");
  line(g, open([P(28.6, 0, 71), P(28.6, 0, 59.2), P(78, 0, 59.2)]) + seg(P(52, 0, 59.2), P(52, 0, 71)));
  line(g, fx(0, 9, 55, 27, 71), ""); line(g, poly(circ(4.4, 28).map((q) => P(0, 18 + q.u, 63 + q.v))));

  // the bookshelves over the fridge
  const book = (y, w, z, h) => box(g, 1, y, 8, y + w, z, z + h, 0.6, 0.5);
  for (const [z, books] of [[38, [[50, 3, 11], [53.4, 4, 9], [57.8, 3, 12], [72, 8, 5]]], [56, [[48, 4, 10], [66, 3, 11], [69.4, 4, 9], [73.8, 3, 12]]]]) {
    box(g, 0, 44, 10, 86, z - 2, z, 0.8, 0.6);
    for (const [y, w, h] of books) book(y, w, z, h);
  }
  box(g, 1, 54, 22, 78, 0, 29, 2, 1.2);
  line(g, seg(P(22, 55, 21), P(22, 77, 21)) + seg(P(22, 57.5, 18.5), P(22, 57.5, 10)) + seg(P(22, 57.5, 26), P(22, 57.5, 23)));

  // the loft bed, with the desk between its far and near posts
  const post = (x, y, z = 42) => box(g, x, y, x + 3.4, y + 3.4, 0, z, 0.8, 0.5);
  post(6, 2); post(80, 2); post(6, 33);
  const desk = mk("g", {}, g), parts = [];
  const add = (f) => { const s = solid(desk); parts.push((o) => put(s, f(o))); return s; };
  const mark = (f, cls) => { const s = line(desk, "", cls); parts.push((o) => s.setAttribute("d", f(o))); };
  add((o) => boxD(14, o + 4, 17, o + 24, 0, 21));
  add((o) => boxD(50, o + 4, 64, o + 24, 0, 21));
  mark((o) => [7, 14].map((z) => seg(P(50.8, o + 24, z), P(63.2, o + 24, z))).join("") + [3.5, 10.5, 17.5].map((z) => seg(P(55, o + 24, z), P(59, o + 24, z))).join(""));
  add((o) => boxD(12, o + 2, 66, o + 26, 21, 24, 1.6, 1.2)).sil.classList.add("hi");
  add((o) => boxD(30, o + 8, 46, o + 18, 24, 25, 1.2, 0.7));
  mark((o) => fy(o + 8, 30, 25, 46, 35, 1), "");
  // the lamp: a foot, a bent arm and a shade, all turning on the foot
  add((o) => prism(P, front, disc(57, o + 14, 3.2), disc(57, o + 14, 2.4), 24, 25.4));
  const tip = (o) => { const a = rad(185 + (o / MAX) * 150); return [57 + 10 * Math.cos(a), o + 14 + 10 * Math.sin(a)]; };
  mark((o) => { const [x, y] = tip(o); return open([P(57, o + 14, 25.4), P(57, o + 14, 35), P(x, y, 37)]); }, "nf sil");
  add((o) => {
    const [x, y] = tip(o), t = ringAt(P, disc(x, y, 1.6), 37.5), b = ringAt(P, disc(x, y, 4), 32.5);
    return { sil: poly(hull(t.concat(b))), crease: open(ringAt(P, run(disc(x, y, 1.6), front), 37)) };
  });
  // the stool drawn out with it
  add((o) => prism(P, front, disc(34, o + 34, 5), null, 0, 1.4));
  add((o) => prism(P, front, disc(34, o + 34, 1.3), null, 1.4, 14));
  add((o) => prism(P, front, disc(34, o + 34, 7, 44), disc(34, o + 34, 5.8, 44), 13, 16));

  post(80, 33);
  box(g, 4, 0, 86, 38, 42, 46.5, 1.6, 1);
  box(g, 6, 2, 84, 35.6, 46.5, 51, 3, 1.6);
  box(g, 8.5, 7, 19, 30, 51, 54.5, 3, 1.4);
  line(g, open([P(36, 2.5, 51), P(36, 35.6, 51), P(36, 35.6, 47)]) + open([P(40, 2.5, 51), P(40, 35.6, 51), P(40, 35.6, 47)]));
  // the ladder, leaning on the near rail
  const r0 = (z) => P(70, 44 - z * 0.12, z), r1 = (z) => P(80, 44 - z * 0.12, z);
  line(g, [8, 17, 26, 35, 44].map((z) => seg(r0(z), r1(z))).join("") + seg(r0(0), r0(56)) + seg(r1(0), r1(56)), "nf sil");
  // the beanbag
  const bag0 = disc(80, 78, 12, 44);
  put(solid(g), { sil: poly(hull(ringAt(P, disc(80, 78, 11, 44), 0).concat(ringAt(P, bag0, 4), ringAt(P, disc(79, 77, 9, 44), 10), ringAt(P, disc(77, 75, 4), 15)))), crease: open(ringAt(P, run(disc(79, 77, 7.6, 44), front), 10)) });

  const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
  const A = spring(REST, opt(value));
  let last = NaN;
  const B = register(stage, (dt) => {
    const m = stepS(A, dt);
    if (A.x !== last) { last = A.x; for (const f of parts) f(clamp(last, 0, MAX)); }
    return m;
  });
  bag.add(B.unregister);
  function aim(p) {
    A.t = p ? clamp((unproj(C, p[0], p[1], 0)[1] - 16) * 0.9, 0, MAX) : REST;
    read.textContent = p ? Math.round(A.t * 2) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { Object.assign(A, opt(v)); }, destroy: bag.dispose };
}

hairline({
  name: "dormroom",
  means: "A student room with a loft bed: the pointer draws the desk out from under it, and the desk lamp swings round as it comes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[172, 235], [230, 206], [196, 222], null],
  mount,
});
