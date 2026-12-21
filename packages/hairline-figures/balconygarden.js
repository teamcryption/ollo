/**
 * Balcony garden: a slice of facade with windows and a balcony door, and one
 * deep balcony slung from it: a railing of balusters, a long trough down the
 * side and another along the front, a chair against the wall, and two string
 * posts with climbing lines to the wall. The pointer over the balcony makes
 * the plants nearest it grow on springs, falling off with distance. At rest
 * the plants stand at uneven heights and the tallest is bright. The slider
 * is how far the growth reaches.
 *
 * The pattern: a continuous field (terrain), one spring per plant; the hit
 * is on the soil's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const SOIL = 45, GROW = 28;
const LEFT = [[15, 17, 9], [15, 23.5, 15], [15, 30, 7], [15, 36, 12]];
const FRONT = [[27, 36, 11], [34, 36, 18], [41, 36, 8], [48, 36, 13], [55, 36, 6], [60, 36, 10]];
const FAV = 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[-4, -4, -3], [84, 48, -3], [84, -4, -3], [-4, 48, -3], [0, 0, 92], [80, 0, 92], [34, 36, SOIL + 18 + GROW + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.5) => { const s = solid(g), [ri, ii] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, ri, ii, z0, z1)); return s; };
  const line = (d, cls = "nf lo") => mk("path", { d, class: cls }, g);
  const onY = (y) => (q) => P(q.u, y, q.v);

  box(-4, -4, 84, 48, -3, 0, 3, 1.4);
  box(0, 0, 80, 10, 0, 92, 2, 1.2);
  for (const [a, b] of [[12, 30], [50, 68]]) line(poly(rrect(a, 10, b, 28, 1, 2).map(onY(10))) + seg(P((a + b) / 2, 10, 10), P((a + b) / 2, 10, 28)), "nf");
  line(poly(rrect(28, 39, 52, 70, 1, 2).map(onY(10))) + seg(P(40, 10, 39), P(40, 10, 70)) + poly(rrect(14, 76, 66, 88, 1, 2).map(onY(10))), "nf");
  box(8, 10, 72, 42, 36, 39, 1.5, 0.8);
  box(8, 10, 9.4, 42, 52, 53.4, 0.6, 0.3);
  line([16, 24, 32].map((y) => seg(P(8.7, y, 39), P(8.7, y, 52))).join(""));

  const plants = [];
  const plant = ([x, y, h]) => {
    const p = { x, y, rest: h, stem: line("", "nf"), ball: solid(g), sp: spring(h), last: NaN };
    plants.push(p); return p;
  };
  box(11, 13, 19, 39, 39, SOIL, 1.2, 0.6);
  LEFT.forEach(plant);
  // the chair against the wall
  line([[58, 16], [64, 16], [58, 22], [64, 22]].map(([x, y]) => seg(P(x, y, 39), P(x, y, 45))).join(""), "nf");
  box(57, 13.6, 65, 15.2, 47, 57); box(57, 15, 65, 23, 45, 47);
  box(22, 33, 63, 39, 39, SOIL, 1.2, 0.6);
  FRONT.forEach(plant);
  for (const x of [10.5, 69.5]) box(x - 0.9, 39.6, x + 0.9, 41.4, 39, 80, 0.8, 0.3);
  box(70.6, 10, 72, 42, 52, 53.4, 0.6, 0.3);
  box(8, 41, 72, 42.4, 52, 53.4, 0.6, 0.3);
  line([14, 20, 26, 32, 38, 44, 50, 56, 62, 68].map((x) => seg(P(x, 41.7, 39), P(x, 41.7, 52))).join("") + [16, 24, 32].map((y) => seg(P(71.3, y, 39), P(71.3, y, 52))).join(""));
  line(seg(P(10.5, 40.5, 80), P(10.5, 10, 86)) + seg(P(69.5, 40.5, 80), P(69.5, 10, 86)) + seg(P(10.5, 40.5, 76), P(69.5, 40.5, 76)));

  const big = circ(4.2, 16), mid = circ(2.9, 12), top = circ(1.4, 10);
  function draw(p, h) {
    const z = SOIL + h, at = (ring, zz) => ring.map((q) => P(p.x + q.u, p.y + q.v, zz));
    p.stem.setAttribute("d", seg(P(p.x, p.y, SOIL), P(p.x, p.y, z - 2)) + seg(P(p.x, p.y, SOIL + h * 0.45), P(p.x + 2.2, p.y + 1, SOIL + h * 0.45 + 2)) + seg(P(p.x, p.y, SOIL + h * 0.65), P(p.x - 2, p.y - 1, SOIL + h * 0.65 + 2)));
    p.ball.sil.setAttribute("d", poly(hull(at(top, z - 3).concat(at(big, z), at(mid, z + 2.8), at(top, z + 4.4)))));
    p.ball.cr.setAttribute("d", poly(at(mid, z + 2.8)).replace(/Z$/, ""));
  }

  const B = register(stage, (dt) => {
    let moving = false;
    for (const p of plants) {
      if (stepS(p.sp, dt)) moving = true;
      const h = clamp(p.sp.x, 3, p.rest + GROW);
      if (h !== p.last) { draw(p, h); p.last = h; }
    }
    return moving;
  });
  bag.add(B.unregister);

  let lit = -2;
  function aim(pt) {
    let near = -1, nd = Infinity;
    const q = pt ? unproj(C, pt[0], pt[1], SOIL) : null;
    const inside = q && q[0] > 2 && q[0] < 78 && q[1] > 8 && q[1] < 50;
    plants.forEach((p, i) => {
      const d = inside ? Math.hypot(q[0] - p.x, q[1] - p.y) : Infinity;
      if (d < nd) { nd = d; near = i; }
      const f = inside ? Math.max(0, Math.exp(-((d / reach) ** 2)) - 0.08) / 0.92 : 0;
      p.sp.t = p.rest + GROW * f;
    });
    const on = inside ? near : FAV;
    if (on !== lit) { lit = on; plants.forEach((p, i) => p.ball.sil.classList.toggle("hi", i === on)); }
    read.textContent = inside ? `${Math.round(plants[near].sp.t * 2.5)} cm` : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "balconygarden",
  means: "A deep balcony full of planters, a chair and string posts on a slice of facade: the plants near the pointer grow.",
  rules: [1, 3, 5, 8],
  range: [8, 16, 28],
  tour: [[183, 172], [174, 139], [216, 194], null],
  mount,
});
