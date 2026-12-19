/**
 * Orchard rows: a walled square of grass planted with fruit trees in a grid,
 * a ladder leaning in one of them, and a handcart of picked fruit and crates
 * standing in the clearing at the front. The trees near the pointer swell and
 * their fruit with them, the farther the less, each on its own spring. At
 * rest the crowns are small and uneven and one is bright. The slider is how
 * wide the pointer reaches.
 *
 * The pattern: a continuous field (terrain), on trees; the hit is on the
 * plane at the crowns' resting height, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, place, poly, prism, proj, rings, ringAt, seg, unproj,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const W = 136, D = 128, G = 6, HZ = 26, MAX = 17;
const SPOTS = [0, 1, 2, 3].flatMap((r) => [0, 1, 2, 3].map((c) => [c, r])).filter(([c, r]) => !(r === 3 && c > 0) && !(r === 2 && c === 3));
const FRUIT = [[-0.5, -0.25], [0.15, -0.5], [0.5, 0.05], [-0.1, 0.2], [-0.55, 0.35], [0.35, 0.5]];
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.66);
  fit(C, [[0, D, 0], [W, 0, 0], [W, D, 0], [18, 18, 58]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.8) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  box(g, 0, 0, W, D, 0, G, 6, 1.6);
  // the mown strips between the rows
  for (const y of [34, 64]) line(g, seg(P(6, y, G), P(W - 8, y, G)));
  line(g, seg(P(34, 94, G), P(W - 8, 94, G)));

  const order = SPOTS.map(([c, r], i) => ({ c, r, i, x: 19 + c * 32, y: 18 + r * 30 })).sort((a, b) => a.x + a.y - b.x - b.y);
  const trees = order.map(({ c, r, x, y }, k) => {
    const grp = mk("g", {}, g), rest = 9.2 + [0, 2, 0.8, 2.8][(c * 3 + r * 2) % 4];
    line(grp, poly(ringAt(P, disc(x, y, 8), G)), "nf lo");
    return {
      c, r, x, y, rest, trunk: line(grp, "", "sil"), crown: line(grp, "", "sil"), leaf: line(grp, ""),
      fruit: FRUIT.map(() => mk("circle", { r: 1.7, class: "dot m" }, grp)), h: spring(rest), last: NaN,
    };
  });
  const fav = trees.findIndex((t) => t.c === 1 && t.r === 2);

  // the ladder, against the front tree of the clearing
  const ladder = mk("g", {}, g), tl = trees.find((t) => t.c === 1 && t.r === 2);
  const rail = (s, t) => P(tl.x + s * (4.6 - 1.6 * t), tl.y + 22 - 15 * t, G + 34 * t);
  for (const s of [-1, 1]) { const a = rail(s, 0), b = rail(s, 1); line(ladder, poly(hull([a, b].flatMap((c) => circ(1.25, 10).map((q) => [c[0] + q.u, c[1] + q.v])))), ""); }
  line(ladder, [0.1, 0.25, 0.4, 0.55, 0.7, 0.85].map((t) => seg(rail(-1, t), rail(1, t))).join(""), "nf");

  // crates of fruit, then the handcart
  const heap = (p, x0, y0, x1, y1, z, nx, ny, r = 2.5) => {
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const c = P(x0 + ((x1 - x0) * (i + 0.5)) / nx, y0 + ((y1 - y0) * (j + 0.5)) / ny, z + ((i + j) % 2) * 1.2); line(p, poly(circ(r * 1.6, 18).map((q) => [c[0] + q.u, c[1] + q.v])), ""); }
  };
  const crate = (x, y, z, full) => {
    box(g, x, y, x + 18, y + 13, z, z + 9);
    line(g, seg(P(x + 1, y + 13, z + 4.5), P(x + 17, y + 13, z + 4.5)) + seg(P(x + 18, y + 1, z + 4.5), P(x + 18, y + 12, z + 4.5)));
    if (full) heap(g, x + 1, y + 1, x + 17, y + 12, z + 10, 4, 3, 2.2);
  };
  crate(42, 107, G, true);
  const wheel = (x, y, z, r) => circ(r, 30).map((q) => P(x + q.u, y, z + q.v));
  const cart = mk("g", {}, g);
  line(cart, poly(wheel(106, 102, G + 9, 9)), "sil");
  for (const y of [104, 120]) line(cart, poly(hull([P(116, y, G + 13), P(116, y + 1.6, G + 13), P(134, y, G + 17), P(134, y + 1.6, G + 17), P(134, y, G + 15.4), P(116, y + 1.6, G + 11)])), "");
  box(cart, 84, 101, 122, 122, G + 10, G + 21, 1.4, 1);
  line(cart, seg(P(85, 122, G + 15.5), P(121, 122, G + 15.5)) + seg(P(122, 102, G + 15.5), P(122, 121, G + 15.5)));
  heap(cart, 86, 103, 120, 120, G + 22, 6, 3, 3);
  box(cart, 87, 119, 89, 121, G, G + 10, 0.5, 0.4);
  line(cart, poly(wheel(106, 124.5, G + 9, 9)), "sil");
  line(cart, poly(wheel(106, 124.5, G + 9, 7)) + [0, 1, 2, 3].map((i) => { const w = wheel(106, 124.5, G + 9, 7); return seg(w[i * 4 - (i > 1 ? 1 : 0)], w[(i * 4 - (i > 1 ? 1 : 0) + 15) % 30]); }).join(""));
  line(cart, poly(wheel(106, 124.5, G + 9, 1.6)), "");

  // a crown is a ball of six soft lobes, resting on its trunk
  const lobes = (c, r) => Array.from({ length: 73 }, (_, i) => { const a = (i / 72) * Math.PI * 2, q = r * (0.93 + 0.085 * Math.abs(Math.sin(a * 3.5 + 0.4))); return [c[0] + q * Math.cos(a), c[1] + q * Math.sin(a)]; });
  function draw(t, r) {
    if (r === t.last) return;
    t.last = r;
    const zc = G + 9 + r * 1.08, c = P(t.x, t.y, zc), R = r * 1.6, w = 1.2 + r * 0.07;
    t.trunk.setAttribute("d", poly(hull([...ringAt(P, disc(t.x, t.y, w * 1.25, 12), G), ...ringAt(P, disc(t.x, t.y, w, 12), zc)])));
    t.crown.setAttribute("d", poly(lobes(c, R)));
    t.leaf.setAttribute("d", open(lobes(c, R * 0.82).slice(4, 30)));
    t.fruit.forEach((el, i) => { place(el, [c[0] + FRUIT[i][0] * R, c[1] + FRUIT[i][1] * R]); el.setAttribute("r", (0.7 + r * 0.12).toFixed(2)); });
  }
  const B = register(stage, (dt) => { let m = false; for (const t of trees) { if (stepS(t.h, dt)) m = true; draw(t, t.h.x); } return m; });
  bag.add(B.unregister);

  function aim(p) {
    const w = p && unproj(C, ...p, HZ - 6), far = (t) => Math.hypot(w[0] - t.x, w[1] - t.y);
    const act = p ? trees.reduce((b, t, i) => (far(t) < far(trees[b]) ? i : b), 0) : fav;
    let n = 0;
    trees.forEach((t, i) => {
      const f = p ? Math.max(0.06, Math.exp(-((far(t) / reach) ** 2))) : 0;
      if (f > 0.4 || (p && i === act)) n++;
      t.h.t = t.rest + (MAX - t.rest) * f;
      t.crown.classList.toggle("hi", i === act);
    });
    read.textContent = p ? n + (n === 1 ? " tree" : " trees") : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "orchardrows",
  means: "An orchard planted in rows: the trees near the pointer swell with leaf and fruit, the farther ones less.",
  rules: [1, 3, 5, 6],
  range: [34, 62, 80],
  tour: [[199, 141], [95, 157], [270, 160], null],
  mount,
});
