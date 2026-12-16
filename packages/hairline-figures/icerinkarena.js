/**
 * Ice rink: a round-cornered sheet of ice inside its boards, a goal at each
 * end, team benches along the far side, and an ice resurfacer with its driver.
 * The resurfacer drives to the pointer, leaving the swept strip behind it, and
 * the puck slides off to the opposite side of the centre spot. At rest the
 * machine stands off centre, bright. The slider is how far it may drive.
 *
 * The pattern: one part answering where the pointer is, a second one answering
 * it in mirror; the hit is on the ice, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, run, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 180, D = 122, MX = 90, MY = 68, REST = [64, 54], RZ = 7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, over = null, last = "";
  const C = Cam(45, 0.5, 1.45);
  fit(C, [[0, D, -5], [L, 0, -5], [L, D, -5], [0, 0, 16]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.5) => {
    const [a, b] = rings(x0, y0, x1, y1, r, Math.min(1.1, Math.min(x1 - x0, y1 - y0) * 0.3)), s = solid(to);
    put(s, prism(P, front, a, b, z0, z1));
    return s;
  };
  const drum = (to, x, y, R, z0, z1) => {
    const at = (k) => circ(k, 36).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), s = solid(to);
    put(s, prism(P, front, at(R), at(R - 0.9), z0, z1));
    return s;
  };
  const mark = (pts, cls = "nf lo") => mk("path", { class: cls, d: pts }, g);
  const ring = (x, y, R) => poly(circ(R, 48).map((q) => P(x + q.u, y + q.v, 1)));
  box(g, 0, 0, L, D, -5, 0, 6);
  // two benches with backs, along the far side
  for (const x of [22, 100]) {
    box(g, x, 2, x + 58, 5, 0, 17, 0.8);
    box(g, x, 5, x + 58, 12, 0, 8, 1);
    mark([14.5, 29, 43.5].map((u) => seg(P(x + u, 5, 8), P(x + u, 12, 8))).join(""));
  }
  // the boards, and the ice inside them
  put(solid(g), prism(P, front, rrect(5, 17, L - 5, D - 4, 34, 16), null, 0, RZ));
  const lip = rrect(8.5, 20.5, L - 8.5, D - 7.5, 30.5, 16);
  mark(poly(ringAt(P, lip, RZ)), "");
  mark(open(ringAt(P, run(lip, (q) => q.nu + q.nv < -0.45), 1)), "nf");
  mark(seg(P(MX, 22, 1), P(MX, 105, 1)) + [64, 116].map((x) => seg(P(x, 22, 1), P(x, 105, 1)) + seg(P(x + 2, 22, 1), P(x + 2, 105, 1))).join(""));
  mark(ring(MX, MY, 13), "nf");
  mark([[42, 44], [42, 90], [138, 44], [138, 90]].map(([x, y]) => ring(x, y, 9)).join(""));
  const swept = mk("path", { class: "nf" }, g), path = mk("path", { class: "nf dash" }, g);

  // a goal: its net leaning back from the mouth
  const goal = (m, k) => {
    const q = mk("g", {}, g), y0 = MY - 13, y1 = MY + 13, p = (u, y, z) => P(m - k * u, y, z);
    mk("path", { class: "sil", d: poly(hull([y0, y1].flatMap((y) => [p(0, y, 1), p(0, y, 17), p(5, y, 17), p(11, y, 1)]))) }, q);
    const back = (t, y) => p(5 + 6 * t, y, 17 - 16 * t), ys = [0.2, 0.4, 0.6, 0.8].map((t) => y0 + 26 * t);
    mk("path", { class: "nf lo", d: ys.map((y) => seg(back(0, y), back(1, y))).join("") + [0.33, 0.66].map((t) => seg(back(t, y0), back(t, y1))).join("") }, q);
    if (k > 0) mk("path", { class: "nf", d: open([p(0, y0, 1), p(0, y0, 17), p(0, y1, 17), p(0, y1, 1)]) }, q);
    else mk("path", { class: "nf", d: seg(p(5, y0, 17), p(5, y1, 17)) }, q);
  };
  goal(30, 1);
  const live = mk("g", {}, g);
  goal(L - 30, -1);

  // the resurfacer, drawn at the origin facing +x, and the puck
  const O = P(0, 0, 0), car = mk("g", {}, live), puck = mk("g", {}, live);
  box(car, -27, -12, -19, 12, 1, 8, 1);
  const hi = [box(car, -20, -10, 20, 10, 4, 15, 2).sil];
  for (const x of [-11, 11]) for (const r of [4.6, 1.8]) mk("path", { class: r > 2 ? "" : "nf lo", d: poly(circ(r, 24).map((q) => P(x + q.u, 10.4, 5 + q.v))) }, car);
  box(car, -18, -8, -13, 8, 15, 25, 1);
  box(car, -13, -7, -6, 7, 15, 18, 1);
  mk("path", { d: poly(hull(ringAt(P, rrect(-12.5, -4, -7, 4, 2), 18).concat(ringAt(P, rrect(-11.5, -3, -8, 3, 1.5), 27)))) }, car);
  const [hx, hy] = P(-9.8, 0, 30);
  mk("path", { d: poly(circ(5, 24).map((q) => [hx + q.u, hy + q.v])) }, car);
  box(car, -1, -9.5, 19.5, 9.5, 15, 29, 2);
  mk("path", { class: "nf lo", d: seg(P(5.5, 9.5, 18), P(5.5, 9.5, 26)) + seg(P(12.5, 9.5, 18), P(12.5, 9.5, 26)) }, car);
  hi.push(car.lastChild.previousSibling.firstChild);
  hi.forEach((el) => el.classList.add("hi"));
  drum(puck, 0, 0, 5, 1, 4);

  const sx = spring(REST[0]), sy = spring(REST[1]);
  function draw() {
    const x = sx.x, y = sy.x, key = x.toFixed(2) + "," + y.toFixed(2);
    if (key === last) return;
    last = key;
    const px = 2 * MX - x, py = 2 * MY - y;
    const go = (el, u, v) => { const p = P(u, v, 0); el.setAttribute("transform", `translate(${(p[0] - O[0]).toFixed(2)} ${(p[1] - O[1]).toFixed(2)})`); };
    go(car, x, y); go(puck, px, py);
    if (px + py > x + y) live.append(puck); else live.append(car);
    swept.setAttribute("d", [-11, 11].map((v) => seg(P(38, y + v, 1), P(Math.max(38, x - 27), y + v, 1))).join(""));
    const d = Math.hypot(px - MX, py - MY) || 1, k = Math.min(1, 6 / d);
    path.setAttribute("d", seg(P(MX, MY, 1), P(px - (px - MX) * k, py - (py - MY) * k, 1)));
  }
  const B = register(stage, (dt) => { const a = stepS(sx, dt), b = stepS(sy, dt); draw(); return a || b; });
  bag.add(B.unregister);
  function retarget() {
    const [x, y] = over ?? REST;
    sx.t = over ? clamp(x, MX - reach * 0.8, MX + reach) : x;
    sy.t = over ? clamp(y, 46, 88) : y;
    read.textContent = over ? Math.round((sx.t - 8) / 3) + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { over = unproj(C, p[0], p[1], 12); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "icerinkarena",
  means: "An ice rink: the resurfacer drives over the ice to the pointer, and the puck slides away to the opposite side.",
  rules: [1, 3, 5, 8],
  range: [14, 30, 36],
  tour: [[250, 190], [150, 170], [210, 200], null],
  mount,
});
