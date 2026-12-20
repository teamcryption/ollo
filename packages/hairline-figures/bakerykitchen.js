/**
 * Bakery kitchen: two walls on a slab, a three-deck oven against the left one,
 * a big planetary mixer and a wheeled rack of loaves along the right one, and
 * a floured bench in front. The deck at the pointer's height slides its peel
 * out with three loaves on it, and the other decks follow less, staggered from
 * it. At rest the decks stand a little uneven, the middle one out and bright.
 * The slider is the stagger.
 *
 * The pattern: one of many in a stack; the hit is on the oven's front, which
 * never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 124, WALL = 74, FX = 34, Y0 = 34, Y1 = 106, DZ = [12, 28, 44], N = 3, REST = [2, 14, 5], FAV = 1, OUT = 40;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.7);
  fit(C, [[-4, -4, WALL], [W, -4, 0], [-4, W, 0], [W, W, -3], [W, -4, WALL], [-4, W, WALL]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const can = (p, x, y, r, z0, z1, b = 0.8) => put(solid(p), prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1));
  const turn = (p, x, y, prof, cls = "sil") => line(p, poly(hull(prof.flatMap(([r, z]) => ringAt(P, disc(x, y, r), z)))), cls);
  const faceX = (x, y0, y1, z0, z1, r = 1.5) => poly(fillet([P(x, y0, z0), P(x, y1, z0), P(x, y1, z1), P(x, y0, z1)], [r, r, r, r]));
  // a loaf lying along x or y: a low domed hull, with two slashes across it
  function loaf(x, y, z, a, b, h) {
    const pts = [], R = (k, zz) => ringAt(P, circ(1, 20).map((q) => ({ ...q, u: x + q.u * a * k, v: y + q.v * b * k })), zz);
    for (const [k, t] of [[0.94, 0], [1, 0.35], [0.8, 0.8], [0.45, 1]]) pts.push(...R(k, z + h * t));
    const s = (d) => (a > b ? seg(P(x + d - 1, y - b * 0.45, z + h), P(x + d + 1, y + b * 0.45, z + h)) : seg(P(x - a * 0.45, y + d + 1, z + h), P(x + a * 0.45, y + d - 1, z + h)));
    const l = Math.max(a, b) * 0.36;
    return [poly(hull(pts)), s(-l) + s(0) + s(l)];
  }
  const put2 = (p, l) => { line(p, l[0], ""); line(p, l[1]); };

  box(g, -4, -4, W, W, -3, 0, 2, 1);
  box(g, -4, -4, 0, W, 0, WALL);
  box(g, 0, -4, W, 0, 0, WALL);

  // the mixer: a foot, a column at the back, the bowl under its overhanging head
  box(g, 40, 4, 64, 34, 0, 4, 3, 1.2);
  box(g, 44, 4, 60, 13, 4, 44, 3, 1.2);
  turn(g, 52, 23, [[6, 5], [10, 9], [11.5, 24]]);
  line(g, poly(ringAt(P, disc(52, 23, 10.4), 24)));
  can(g, 52, 23, 1.6, 20, 38, 0.5);
  box(g, 42, 3, 62, 34, 37, 52, 7, 1.6);
  mk("circle", { class: "dot m", r: 1.7, cx: P(62, 16, 44)[0], cy: P(62, 16, 44)[1] }, g);

  // the rack: four posts, shelves of loaves
  for (const [x, y] of [[78, 5], [112, 5], [78, 27]]) box(g, x, y, x + 2, y + 2, 2, 62, 0.6, 0.4);
  for (const z of [8, 25, 42]) {
    box(g, 78, 5, 114, 29, z, z + 1.8, 1, 0.8);
    for (const x of [84, 96, 108]) put2(g, loaf(x, 17, z + 1.8, 4.6, 9, 6));
  }
  box(g, 112, 27, 114, 29, 2, 62, 0.6, 0.4);
  box(g, 78, 5, 114, 29, 60, 62, 1, 0.8);

  // the oven: a body, a hood over it, three mouths with their door handles
  box(g, 2, Y0 + 14, 24, Y1 - 14, 60, WALL - 4, 3, 1.4);
  box(g, 2, Y0, FX, Y1, 0, 61, 2.4, 1.3);
  const decks = DZ.map((z, k) => {
    line(g, faceX(FX, Y0 + 5, Y1 - 10, z, z + 11), "");
    line(g, seg(P(FX, Y1 - 6, z + 3), P(FX, Y1 - 6, z + 8)));
    return { k, z, p: null, x: tween(REST[k]), last: NaN };
  });
  for (const d of decks) {
    d.p = mk("g", {}, g);
    d.board = solid(d.p);
    d.loaves = [0, 1, 2].map(() => [line(d.p, "", ""), line(d.p, "")]);
  }
  // the floured bench, with round boules and a scraper's line of flour
  for (const y of [62, 104]) box(g, 106, y, 110, y + 4, 0, 17, 0.8, 0.5);
  box(g, 88, 58, 116, 112, 17, 20.5, 2, 1.1);
  for (const [x, y] of [[96, 67], [108, 67], [96, 81], [108, 81]]) { turn(g, x, y, [[4.6, 20.5], [5, 22.5], [3.4, 25.4], [1, 26.4]], ""); line(g, seg(P(x - 2, y, 26), P(x + 2, y, 26))); }
  turn(g, 102, 100, [[5, 20.5], [8, 24], [8.6, 27]], "");
  line(g, poly(ringAt(P, disc(102, 100, 7.4), 27)));

  function draw(d, o) {
    if (o === d.last) return;
    d.last = o;
    const [a, i] = rings(FX, Y0 + 7, FX + Math.max(o, 1.4), Y1 - 12, 0.7, 0.5);
    put(d.board, prism(P, front, a, i, d.z + 0.6, d.z + 2.4));
    // the loaves ride the board: each is shown for as much as has left the mouth
    d.loaves.forEach(([s, c], k) => {
      const len = Math.min(o - 2, 32) / 2, y = Y0 + 16 + k * 18.5;
      if (len < 2) { s.setAttribute("d", ""); c.setAttribute("d", ""); return; }
      const l = loaf(FX + o - 1 - len, y, d.z + 2.4, len, 7, 7 * clamp(len / 6, 0.4, 1));
      s.setAttribute("d", l[0]); c.setAttribute("d", l[1]);
    });
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const d of decks) { draw(d, tval(d.x, now)); if (!tdone(d.x, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the pointer on the plane of the oven's front: y from the screen's x, then z
  const o = P(FX, 0, 0), ey = P(FX, 1, 0), ez = P(FX, 0, 1);
  const hit = ([sx, sy]) => {
    const y = (sx - o[0]) / (ey[0] - o[0]), z = (sy - o[1] - y * (ey[1] - o[1])) / (ez[1] - o[1]);
    return y < Y0 - 50 || y > Y1 + 8 || z < -40 || z > 84 ? -1 : clamp(Math.round((z - DZ[0] - 5) / 16), 0, N - 1);
  };
  let act = -2;
  function choose(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    decks.forEach((d, k) => {
      tset(d.x, a < 0 ? REST[k] : [OUT, 26, 18][Math.abs(k - a)], now, from < 0 ? 0 : Math.abs(k - from) * stag);
      d.board.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "3 loaves";
    B.wake();
  }
  choose(-1);
  bag.add(pointer(stage, { move: (p) => choose(hit(p)), leave: () => choose(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "bakerykitchen",
  means: "A bakery kitchen: the oven deck at the pointer's height slides its loaves out on a peel, and the other decks follow less.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 120],
  tour: [[121, 153], [157, 159], [169, 182], null],
  mount,
});
