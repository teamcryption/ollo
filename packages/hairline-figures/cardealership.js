/**
 * Used car lot: three cars parked on a lot, a sales cabin with a door and a
 * window behind them, bunting strung between two posts. The pointer picks the
 * car nearest it on screen; that car turns on the spot to show itself off and
 * its neighbours follow a little, later. At rest they stand at uneven angles,
 * the middle car bright.
 *
 * The pattern: one of many in a single row (riffle), turning (tween, stagger).
 */
const {
  Cam, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, run, tween, tset, tval, tdone, clamp,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XS = [-52, 0, 52], REST = [-18, 12, 30], L = 20, W = 11;

function rot(ring, a, cx, cy) {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let turn = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-82, -50, 0], [82, 34, 0], [-82, 34, 0], [82, -50, 0], [-78, -48, 52], [76, -46, 46]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-82, -50, 82, 34, 8, 2);
  put(solid(g), prism(P, front, br, bi, -3, 0));
  // sales cabin with a pitched roof
  const [cr, ci] = rings(-74, -48, -38, -28, 3, 1.2);
  put(solid(g), prism(P, front, cr, ci, 0, 28));
  const foot = rrect(-77, -50, -35, -26, 3, 4), rt = rrect(-77, -39.5, -35, -38.5, 0.5, 2), ri = rrect(-76, -39.4, -36, -38.6, 0.4, 2);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, 28).concat(ringAt(P, rt, 40)))), crease: open(ringAt(P, run(ri, front), 40)) });
  mk("path", { class: "lo nf", d: poly([P(-68, -28, 2), P(-60, -28, 2), P(-60, -28, 20), P(-68, -28, 20)]) }, g);
  mk("path", { class: "lo nf", d: poly([P(-54, -28, 10), P(-42, -28, 10), P(-42, -28, 21), P(-54, -28, 21)]) }, g);
  // bunting posts and string
  const posts = [[-30, -46], [76, -46]];
  for (const [x, y] of posts) { const [pr, pi] = rings(x - 2, y - 2, x + 2, y + 2, 1, 0.5); put(solid(g), prism(P, front, pr, pi, 0, 46)); }
  const flags = [];
  for (let i = 0; i < 10; i++) {
    const t0 = i / 10, t1 = (i + 1) / 10, x0 = -30 + 106 * t0, x1 = -30 + 106 * t1, sag = (t) => 44 - 10 * Math.sin(Math.PI * t);
    flags.push(P(x0, -46, sag(t0)), P((x0 + x1) / 2, -46, sag((t0 + t1) / 2) - 6));
    if (i === 9) flags.push(P(x1, -46, sag(t1)));
  }
  mk("path", { class: "nf", d: open(flags) }, g);

  const cars = XS.map(() => {
    const c = {};
    c.fw = [mk("path", {}, g), mk("path", {}, g)];
    c.body = solid(g); c.cab = solid(g);
    c.nw = [mk("path", {}, g), mk("path", {}, g)];
    return c;
  });
  const B0 = rings(-L, -W, L, W, 6, 2);
  const ft = rrect(-L * 0.55, -W + 1, L * 0.3, W - 1, 5, 4), tp = rrect(-L * 0.42, -W + 3, L * 0.12, W - 3, 4, 4), ti = rrect(-L * 0.42 + 1.2, -W + 4.2, L * 0.12 - 1.2, W - 4.2, 3, 4);
  function drawCar(car, cx, deg) {
    const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    put(car.body, prism(P, front, rot(B0[0], a, cx, 6), rot(B0[1], a, cx, 6), 4, 12));
    put(car.cab, { sil: poly(hull(ringAt(P, rot(ft, a, cx, 6), 12).concat(ringAt(P, rot(tp, a, cx, 6), 20)))), crease: open(ringAt(P, run(rot(ti, a, cx, 6), front), 20)) });
    const nearSide = front({ nu: -s, nv: c }) ? 1 : -1;
    let fi = 0, ni = 0;
    for (const side of [1, -1]) for (const wx of [-L * 0.6, L * 0.6]) {
      const pts = [];
      for (let i = 0; i < 14; i++) { const t = (i / 14) * Math.PI * 2, u = wx + 4.5 * Math.cos(t), v = side * (W + 0.3); pts.push(P(cx + u * c - v * s, 6 + u * s + v * c, 4.5 + 4.5 * Math.sin(t))); }
      (side === nearSide ? car.nw[ni++] : car.fw[fi++]).setAttribute("d", poly(pts));
    }
  }
  const tw = XS.map((_, i) => tween(REST[i]));
  const last = XS.map(() => NaN);
  const T = register(stage, (dt, now) => {
    let moving = false;
    tw.forEach((t, i) => { const v = tval(t, now); if (v !== last[i]) { last[i] = v; drawCar(cars[i], XS[i], v); } if (!tdone(t, now)) moving = true; });
    return moving;
  });
  bag.add(T.unregister);
  const sxs = XS.map((x) => P(x, 6, 10)[0]);
  let pick = -2;
  function choose(a, now) {
    if (a === pick) return;
    pick = a;
    cars.forEach((c, i) => c.body.sil.classList.toggle("hi", a < 0 ? i === 1 : i === a));
    tw.forEach((t, i) => tset(t, a < 0 ? REST[i] : REST[i] + (i === a ? turn : turn * 0.25), now, a < 0 ? 0 : Math.abs(i - a) * 50));
    read.textContent = a < 0 ? "rest" : Math.round(REST[a] + turn) + "°";
    T.wake();
  }
  function move([sx, sy]) {
    if (sx < 30 || sx > 370 || sy < 60 || sy > 290) return leave();
    let a = 0;
    sxs.forEach((x, i) => { if (Math.abs(sx - x) < Math.abs(sx - sxs[a])) a = i; });
    choose(a, performance.now());
  }
  function leave() { choose(-1, performance.now()); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { turn = v; pick = -2; leave(); }, destroy: bag.dispose };
}

hairline({
  name: "cardealership",
  means: "A used car lot with a sales cabin and bunting: the car nearest the pointer turns to show itself off, its neighbours follow.",
  rules: [1, 2, 5, 8],
  range: [30, 60, 90],
  tour: [[120, 150], [183, 181], [246, 213], null],
  mount,
});
