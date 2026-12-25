/**
 * Staircase section: a slice cut through two storeys, its back wall, upper
 * floor and ground floor left with cut edges. A straight flight climbs to the
 * landing. The step under the pointer slides out of the wall string like a
 * drawer, and the steps above and below slide out less and less, staggered
 * from it. At rest one step stands a little proud, bright. The slider is how
 * far the steps slide.
 *
 * The pattern: one of many in a single row (riffle), a tween per step; the
 * hit is the nearest step by its resting tread, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, ringAt, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 10, RUN = 8.6, RISE = 6.2, X0 = 46, D = 40, ZF = N * RISE, ZT = ZF + 46, L = 142, T = 4, Y0 = 2, YW = 26;
const FAV = 4, RESTOUT = 9, STAG = 45;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value, act = -2;
  const C = Cam(45, 0.5, 1.68);
  fit(C, [[-T, -T, ZT], [L, -T, -6], [-T, D + 8, -6], [L, D + 8, -6], [60, -T, ZT]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.9, p = g) => { const s = solid(p); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  const lo = (d) => mk("path", { class: "nf lo", d }, g), mid = (d) => mk("path", { class: "nf", d }, g);
  const onY = (pts, y = 0) => pts.map(([x, z]) => P(x, y, z)), onX = (pts, x = 0) => pts.map(([y, z]) => P(x, y, z));

  // ground floor, then the two walls, the long one cut on a slope down the flight
  box(-T, -T, L, D + 8, -6, 0, 1.5, 1.4);
  const cut = [[0, 0], [0, ZT], [66, ZT], [74, ZT - 9], [84, ZT - 6], [98, 62], [108, 64], [L - 6, 34], [L - 6, 0]];
  const back = onY(cut, -T);
  mk("path", { class: "sil", d: poly([P(0, -T, ZT), ...back.slice(1), P(L - 6, 0, 0), ...onY(cut).reverse().slice(1, -1), P(0, 0, ZT)]) }, g);
  mk("path", { class: "sil", d: poly(onY(cut)) }, g);
  mk("path", { class: "sil", d: poly([P(-T, -T, ZT), P(0, -T, ZT), P(0, D, ZT), P(0, D, 0), P(-T, D, 0), P(-T, D, ZT)]) }, g);
  mk("path", { class: "nf lo", d: open([P(-T, D, ZT), P(0, D, ZT)]) + seg(P(0, 0, ZT), P(0, 0, 0)) }, g);
  // upstairs: a window on the long wall, a door at the landing's end; downstairs: a door under the landing
  const win = (x0, z0, x1, z1) => { mid(poly(onY([[x0, z0], [x0, z1], [x1, z1], [x1, z0]]))); lo(poly(onY([[x0 + 1.6, z0 + 1.6], [x0 + 1.6, z1 - 1.6], [x1 - 1.6, z1 - 1.6], [x1 - 1.6, z0 + 1.6]])) + seg(P((x0 + x1) / 2, 0, z0 + 1.6), P((x0 + x1) / 2, 0, z1 - 1.6))); };
  win(30, ZF + 16, 54, ZF + 38);
  const door = (z) => { mid(open(onX([[10, z], [10, z + 36], [29, z + 36], [29, z]]))); lo(open(onX([[12, z], [12, z + 34], [27, z + 34], [27, z]])) + seg(P(0, 24.5, z + 16), P(0, 24.5, z + 19))); };
  door(ZF);
  door(0);
  // below the landing: a cupboard and a lamp on its flex
  box(6, 1, 30, 10, 0, 18, 1);
  lo(seg(P(18, 10, 1.5), P(18, 10, 16.5)));
  // the wall string: a sloping board behind the steps, with its rail above
  const zAt = (x) => ZF - (x - X0) / RUN * RISE, xe = X0 + N * RUN;
  const str = [[X0, ZF + 2], [xe, 3.5], [xe, 0], [xe - 9, 0], [X0, ZF - 13]];
  mk("path", { class: "sil", d: poly(hull(onY(str, 0).concat(onY(str, Y0)))) }, g);
  lo(open(onY(str.slice(0, 3), Y0)));
  const rail = [[X0 + 3, zAt(X0 + 3) + 22], [xe - 4, zAt(xe - 4) + 22]];
  mk("path", { class: "sil", d: poly(hull([...onY(rail, 2), ...onY(rail.map(([x, z]) => [x, z + 2.4]), 2), ...onY(rail.map(([x, z]) => [x, z + 2.4]), 0)])) }, g);

  // the upper floor, its cut edge hatched, with a balustrade along the open side
  box(0, 0, X0, D, ZF - 5, ZF, 1, 1.2);
  let hatch = "";
  for (let x = 4; x < X0 - 2; x += 5) hatch += seg(P(x, D, ZF - 4.4), P(x + 2.6, D, ZF - 1.2));
  lo(hatch);
  box(8, 4, 28, 12, ZF, ZF + 9, 1);

  // the steps, top one first: the lower ones stand nearer
  const steps = [];
  for (let k = N - 1; k >= 0; k--) steps[k] = { x: X0 + (N - 1 - k) * RUN, z: (k + 1) * RISE, s: solid(g), y: tween(0), last: NaN };
  // the balustrade on the landing stands in front of everything up there
  const posts = [2, 13, 24, 35, 44].map((x) => seg(P(x, D - 2, ZF), P(x, D - 2, ZF + 18)));
  const bal = mk("g", {}, g);
  mk("path", { class: "nf", d: posts.join("") }, bal);
  put(solid(bal), prism(P, front, ...rings(0, D - 3.2, X0, D - 0.8, 1, 0.6), ZF + 18, ZF + 20));
  const newel = (x, y, z, h) => { put(solid(bal), prism(P, front, ...rings(x - 1.8, y - 1.8, x + 1.8, y + 1.8, 0.8, 0.5), z, z + h)); };
  newel(X0 - 1.8, D - 2, ZF, 23);

  function draw(it, y) {
    if (y === it.last) return;
    it.last = y;
    put(it.s, prism(P, front, ...rings(it.x - 1, Y0 + y, it.x + RUN, Y0 + YW + y, 0.8, 1), Math.max(0, it.z - RISE - 1.5), it.z));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of steps) { draw(it, tval(it.y, now)); if (!tdone(it.y, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = steps.map((it) => P(it.x + RUN / 2, Y0 + YW / 2, it.z));
  function hit([sx, sy]) {
    let best = -1, bd = 999;
    mids.forEach((m, k) => { const d = Math.hypot(m[0] - sx, (m[1] - sy) * 0.7); if (d < bd) { bd = d; best = k; } });
    return bd < 62 ? best : -1;
  }
  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    steps.forEach((it, k) => {
      const d = Math.abs(k - a);
      tset(it.y, a < 0 ? (k === FAV ? RESTOUT : 0) : max * [1, 0.78, 0.52, 0.3][Math.min(d, 3)], now, from < 0 ? 0 : Math.abs(k - from) * STAG);
      it.s.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "step " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; setActive(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "stairsection",
  means: "A two-storey slice with a straight flight: the step under the pointer slides out of its string, its neighbours follow less.",
  rules: [1, 2, 3, 5],
  range: [20, 34, 40],
  tour: [[186, 133], [233, 201], [281, 262], null],
  mount,
});
