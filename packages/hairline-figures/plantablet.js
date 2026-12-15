/**
 * Floor plan app: a tablet lying on its back with a flat's plan on the glass.
 * The walls near the pointer stand up out of the screen and the rest sink to
 * a line, so a model of the rooms follows the hand. Furniture stays flat, as
 * drawn. At rest the walls round one corner are already up, one of them
 * bright. The slider is how far the pointer reaches.
 *
 * The pattern: a field, a spring per wall; the hit is the glass plane.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, poly, prism, proj, rad, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 136, D = 98, GZ = 5, T = 2.6, TALL = 25, LOW = 0.5, HOME = [52, 30];
// walls on the glass: [x0, y0, x1, y1] centre lines, split at every door and window
const WALLS = [
  [32, 14, 50, 14], [50, 14, 76, 14], [76, 14, 100, 14], [100, 14, 124, 14],
  [32, 14, 32, 34], [32, 34, 32, 56], [32, 56, 32, 84],
  [124, 14, 124, 32], [124, 42, 124, 62], [124, 62, 124, 84],
  [32, 84, 52, 84], [64, 84, 82, 84], [82, 84, 102, 84], [102, 84, 124, 84],
  [76, 14, 76, 36], [76, 46, 76, 50], [32, 50, 52, 50], [62, 50, 76, 50], [76, 50, 98, 50], [108, 50, 124, 50], [82, 62, 82, 84],
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.78);
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0], [32, 14, GZ + TALL]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const pt = (q) => P(q[0], q[1], q[2]);
  const round = (pts, r) => poly(fillet(pts, pts.map(() => r), 3));
  const face = (par, cls, pts, r = 1.5) => mk("path", { class: cls, d: round(pts.map(pt), r) }, par);
  const lines = (pairs) => pairs.map(([a, b]) => seg(pt(a), pt(b))).join("");
  const marks = (par, pairs) => mk("path", { class: "nf lo", d: lines(pairs) }, par);
  const box = (par, [x0, y0, x1, y1, z0, z1], r = 1.2, b = 0.7) => {
    const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  // the tablet: body, glass, and the app's palette of room shapes down one side
  box(g, [0, 0, W, D, 0, GZ], 9, 1.6);
  const flat = (x0, y0, x1, y1, r = 1.5, cls = "nf lo") => face(g, cls, [[x0, y0, GZ], [x1, y0, GZ], [x1, y1, GZ], [x0, y1, GZ]], r);
  flat(6, 6, W - 6, D - 6, 5, "nf");
  marks(g, [[[23, 6, GZ], [23, D - 6, GZ]]]);
  for (let k = 0; k < 4; k++) flat(10, 14 + k * 19, 19, 14 + k * 19 + (k % 2 ? 9 : 12), 2);
  // furniture, flat on the glass: bed, sofa and table, dining table, bath
  flat(38, 18, 58, 40); flat(38, 18, 44, 28); flat(38, 30, 44, 40);
  flat(37, 60, 46, 80); flat(54, 64, 68, 75);
  flat(86, 22, 112, 36, 4); flat(100, 68, 119, 79, 5);

  // walls, painted far to near: a wall wholly past another on x or y is in front of it
  const t = T / 2;
  let todo = WALLS.map(([a, b, c, d], k) => ({ k, x0: a - t, y0: b - t, x1: c + t, y1: d + t, mx: (a + c) / 2, my: (b + d) / 2 }));
  const walls = [];
  while (todo.length) {
    const next = todo.find((a) => !todo.some((b) => b !== a && (a.x0 >= b.x1 - T - 0.1 || a.y0 >= b.y1 - T - 0.1) && !(b.x0 >= a.x1 - T - 0.1 || b.y0 >= a.y1 - T - 0.1))) || todo[0];
    walls.push(next);
    todo = todo.filter((w) => w !== next);
  }
  const height = (w, [x, y], r) => {
    const dx = Math.max(w.x0 - x, 0, x - w.x1), dy = Math.max(w.y0 - y, 0, y - w.y1), q = clamp(Math.hypot(dx, dy) / r, 0, 1);
    return lerp(TALL, LOW, q * q * (3 - 2 * q));
  };
  for (const w of walls) {
    w.s = solid(g);
    w.rings = rings(w.x0, w.y0, w.x1, w.y1, 0.7, 0.6);
    w.rest = height(w, HOME, 52);
    w.h = spring(w.rest);
    w.last = NaN;
  }
  const best = (key) => walls.reduce((a, b) => (key(b) > key(a) ? b : a));
  const fav = walls.find((w) => w.k === 4);

  const B = register(stage, (dt) => {
    let moving = false;
    for (const w of walls) {
      if (stepS(w.h, dt)) moving = true;
      const h = Math.max(LOW, w.h.x);
      if (h === w.last) continue;
      w.last = h;
      put(w.s, prism(P, front, w.rings[0], w.rings[1], GZ, GZ + h));
    }
    return moving;
  });
  bag.add(B.unregister);

  function aim(p) {
    const q = p && unproj(C, p[0], p[1], GZ), on = q && q[0] > -6 && q[1] > -6 && q[0] < W + 6 && q[1] < D + 6;
    for (const w of walls) w.h.t = on ? height(w, q, reach) : w.rest;
    const lit = on ? best((w) => w.h.t - 0.001 * Math.hypot(w.mx - q[0], w.my - q[1])) : fav;
    for (const w of walls) w.s.sil.classList.toggle("hi", w === lit);
    read.textContent = on ? (lit.h.t / TALL * 2.4).toFixed(1) + " m" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "plantablet",
  means: "A floor plan on a tablet: the walls near the pointer rise out of the glass into a model, the others stay lines.",
  rules: [1, 2, 3, 5],
  range: [34, 56, 80],
  tour: [[211, 186], [280, 180], [160, 200], null],
  mount,
});
