/**
 * Grocery haul: a kitchen counter with two paper bags full of shopping, cans,
 * cartons and bottles standing out of them, and an open cupboard with a shelf
 * at the far end. The pointer's place along the counter is how many items are
 * put away: they lift out of the bags and land on the cupboard's shelves,
 * spreading from the pointer. At rest two are put away and the next carton
 * waits in its bag, bright. The slider is the stagger.
 *
 * The pattern: a count by position, each item on its own tween.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, poly, prism, proj, rings, ringAt, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CX0 = 88, CX1 = 148, CY = 20, CZ = 70, SH = 35, BH = 20, FAV = 2, N = 6;
const BAGS = [[6, 8, 34, 32], [40, 10, 68, 34]];
const FROM = [[14, 15], [26, 16], [20, 25], [48, 17], [60, 18], [54, 27]];
const TO = [[98, 10, 2], [114, 10, 2], [131, 10, 2], [98, 10, SH + 2], [114, 10, SH + 2], [131, 10, SH + 2]];
const KIND = [[0, 4.5, 26], [1, 5.5, 30], [2, 3.5, 31], [1, 5, 28], [0, 4.5, 25], [2, 3.5, 30]];
const disc = (x, y, r, n = 18) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[0, -4, -4], [152, 40, -4], [152, -4, -4], [0, 40, -4], [CX0, 0, CZ], [CX1, 0, CZ], [20, 20, 64]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  { const [r, i] = rings(0, -4, 152, 40, 5, 2); put(solid(g), prism(P, front, r, i, -4, 0)); }
  const plate = (parent, x0, y0, x1, y1, z0, z1) => { const [r, i] = rings(x0, y0, x1, y1, 1, 0.5); put(solid(parent), prism(P, front, r, i, z0, z1)); };
  const quad = (pts) => poly(fillet(pts.map((p) => P(...p)), pts.map(() => 1.2), 3));

  // the bags: their whole outline behind, then what stands in them, then their near walls over it
  const layers = [];
  for (const [x0, y0, x1, y1] of BAGS) {
    const [r, i] = rings(x0, y0, x1, y1, 1.5, 0.8);
    put(solid(g), prism(P, front, r, i, 0, BH));
    mk("path", { class: "nf lo", d: poly(ringAt(P, rings(x0 + 1.4, y0 + 1.4, x1 - 1.4, y1 - 1.4, 1, 0.5)[0], BH)) }, g);
    layers.push(mk("g", {}, g));
    mk("path", { class: "sil", d: quad([[x0, y1, BH], [x0, y1, 0], [x1, y1, 0], [x1, y0, 0], [x1, y0, BH], [x1, y1, BH]]) }, g);
  }
  // the cupboard: back, far side, floor, lower items, shelf, upper items, top, near side
  plate(g, CX0, 0, CX1, 2, 0, CZ);
  plate(g, CX0, 0, CX0 + 2, CY, 0, CZ);
  plate(g, CX0, 0, CX1, CY, 0, 2);
  layers.push(mk("g", {}, g));
  plate(g, CX0 + 2, 0, CX1 - 2, CY, SH, SH + 2);
  layers.push(mk("g", {}, g));
  plate(g, CX0, 0, CX1, CY, CZ - 2, CZ);
  plate(g, CX1 - 2, 0, CX1, CY, 0, CZ);

  const items = KIND.map(([kind, r, h], k) => ({ k, kind, r, h, el: solid(layers[k < 3 ? 0 : 1]), p: tween(k < FAV ? 1 : 0), home: k < 3 ? 0 : 1, last: NaN }));
  function draw(it, p) {
    if (p === it.last) return;
    it.last = p;
    const [fx, fy] = FROM[it.k], [tx, ty, tz] = TO[it.k];
    const x = fx + (tx - fx) * p, y = fy + (ty - fy) * p, z = tz * p + Math.sin(Math.PI * p) * 24;
    const want = p < 0.5 ? layers[it.home] : layers[it.k < 3 ? 2 : 3];
    if (it.el.g.parentNode !== want) want.appendChild(it.el.g);
    const { r, h } = it;
    if (it.kind === 1) { const [a, b] = rings(x - r, y - r * 0.7, x + r, y + r * 0.7, 1, 0.6); put(it.el, prism(P, front, a, b, z, z + h)); }
    else put(it.el, prism(P, front, disc(x, y, r), disc(x, y, r - 0.8), z, z + h));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) { draw(it, tval(it.p, now)); if (!tdone(it.p, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  let cnt = -2;
  function setCount(n) {
    if (n === cnt) return;
    const now = performance.now(), first = cnt === -2;
    cnt = n;
    const at = n < 0 ? FAV : Math.max(0, n - 1), lit = n < 0 ? FAV : n === 0 ? 0 : n - 1;
    items.forEach((it, k) => {
      tset(it.p, (n < 0 ? k < FAV : k < n) ? 1 : 0, now, first ? 0 : Math.abs(k - at) * stag);
      it.el.sil.classList.toggle("hi", k === lit);
    });
    read.textContent = n < 0 ? "rest" : n + " items";
    B.wake();
  }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < 0 || x > 152 || y < -6 || y > 42) return setCount(-1);
    setCount(Math.round(clamp((x - 4) / 140, 0, 1) * N));
  }
  setCount(-1);
  bag.add(pointer(stage, { move, leave: () => setCount(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "groceryhaul",
  means: "Two shopping bags on a counter by an open cupboard: along the counter the pointer lifts items out and onto the shelves.",
  rules: [1, 2, 5, 8],
  range: [0, 50, 90],
  tour: [[140, 150], [200, 195], [255, 243], null],
  mount,
});
