/**
 * Meal prep: five lunch boxes in a row on a board, each with two
 * compartments of food and a lid hinged along its back edge. The pointer's
 * place along the row is how many meals are packed: lids close one after
 * another up to it, spreading from the pointer. At rest two are shut and the
 * third lid is half down, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), a count by position.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, poly, prism, proj, rings, ringAt, circ, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, STEP = 34, W = 28, D = 24, ZB = 3, H = 10, OPEN = 105, FAV = 2;
const X1 = (N - 1) * STEP + W;
const REST = [0, 0, 50, OPEN, OPEN];
const disc = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-6, -12, 0], [X1 + 6, D + 6, 0], [X1 + 6, -12, 0], [-6, D + 6, 0], [0, 0, ZB + H + D], [X1, 0, ZB + H + D]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  { const [r, i] = rings(-6, -6, X1 + 6, D + 6, 5, 2); put(solid(g), prism(P, front, r, i, 0, ZB)); }

  const boxes = [];
  for (let k = 0; k < N; k++) {
    const x = k * STEP, grp = mk("g", {}, g), lidBack = mk("path", { class: "sil" }, grp);
    const body = solid(grp);
    { const [r, i] = rings(x, 0, x + W, D, 3, 1.4); put(body, prism(P, front, r, i, ZB, ZB + H)); }
    mk("path", { class: "nf lo", d: poly(ringAt(P, rings(x + 1.6, 1.6, x + W - 1.6, D - 1.6, 2, 1)[0], ZB + H)) + seg(P(x + W * 0.55, 1.6, ZB + H), P(x + W * 0.55, D - 1.6, ZB + H)) }, grp);
    const food = [];
    for (const [cx, cy, r] of [[x + 8, D / 2, 5], [x + 20, D / 2 - 4, 3.5], [x + 21, D / 2 + 4, 3.5]]) food.push(poly(hull(ringAt(P, disc(cx, cy, r), ZB + H - 2).concat(ringAt(P, disc(cx, cy, r * 0.5), ZB + H + 2)))));
    mk("path", { class: "nf", d: food.join("") }, grp);
    const lidFront = mk("path", { class: "sil" }, grp);
    boxes.push({ k, x, lidBack, lidFront, a: tween(REST[k]), last: NaN });
  }

  function draw(b, a) {
    if (a === b.last) return;
    b.last = a;
    const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), z0 = ZB + H;
    const pts = [[b.x, 0, z0], [b.x + W, 0, z0], [b.x + W, D * c, z0 + D * s], [b.x, D * c, z0 + D * s]];
    const ring = [];
    for (const [x, y, z] of pts) for (const dz of [0, 1.6]) ring.push(P(x, y, z + dz));
    const d = poly(fillet(hull(ring), hull(ring).map(() => 1.5), 3));
    const behind = a > 80;
    b.lidBack.setAttribute("d", behind ? d : "");
    b.lidFront.setAttribute("d", behind ? "" : d);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of boxes) { draw(b, tval(b.a, now)); if (!tdone(b.a, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  let cnt = -2;
  function setCount(n) {
    if (n === cnt) return;
    const now = performance.now(), prev = cnt;
    cnt = n;
    const at = n < 0 ? FAV : Math.max(0, n - 1);
    boxes.forEach((b, k) => {
      tset(b.a, n < 0 ? REST[k] : k < n ? 0 : OPEN, now, prev === -2 ? 0 : Math.abs(k - at) * stag);
      const lit = k === (n < 0 ? FAV : at);
      b.lidBack.classList.toggle("hi", lit); b.lidFront.classList.toggle("hi", lit);
    });
    read.textContent = n < 0 ? "rest" : n + (n === 1 ? " meal" : " meals");
    B.wake();
  }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, ZB + H);
    if (x < -6 || x > X1 + 6 || y < -14 || y > D + 8) return setCount(-1);
    setCount(clamp(Math.floor(x / STEP) + 1, 1, N));
  }
  setCount(-1);
  bag.add(pointer(stage, { move, leave: () => setCount(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "mealprep",
  means: "Five lunch boxes of food in a row: along the row the pointer closes lids one after another, counting the meals packed.",
  rules: [1, 2, 5, 8],
  range: [0, 50, 90],
  tour: [[110, 140], [200, 180], [292, 223], null],
  mount,
});
