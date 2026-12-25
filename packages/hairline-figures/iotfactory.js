/**
 * Smart factory: a belt with sensor posts along it, two jointed robot arms
 * behind it and a wall of dashboards behind them. The pointer carries the
 * part along the line: the first arm lifts it, hands it to the second over
 * the middle, and the second sets it down; the bars on the wall rise with it.
 * At rest the first arm holds the part, bright, over the belt. The slider is
 * how high the part is carried.
 *
 * The pattern: one continuous value along x (terrain's spring); the hit is on
 * the belt's fixed top plane.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, rrect, seg, unproj,
  spring, stepS, tween, tset, tval, tdone, disposer, mk, pointer, put, register, solid,
} = HL;

/** The scene's slab, camera and few builders: boxes, rounds, tubes, marks on a face; walls on request. */
function kit(svg, S, W, D, H, walls, top = H) {
  const T = 4, C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, top], ...(walls ? [[-T, D, H], [W, -T, H]] : [])], 200, 162);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const path = (p, pts, cls) => line(p, open(pts.map((q) => P(...q))), cls);
  const boxIn = (s, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const box = (p, ...a) => boxIn(solid(p), ...a);
  const disc = (x, y, r) => circ(r, 36).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cylIn = (s, x, y, r, z0, z1, b = 0.8) => { put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1)); return s; };
  const cyl = (p, ...a) => cylIn(solid(p), ...a);
  const ring = (x, y, r, z) => poly(disc(x, y, r).map((q) => P(q.u, q.v, z)));
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 16).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const tubeD = (pts, r) => poly(hull(pts.flatMap((a, k) => ball(a, r[k] ?? r))));
  const tube = (p, pts, r, cls = "sil") => line(p, tubeD(pts, r), cls);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const loop = (ax, x, y, z, r) => circ(r, 40).map((q) => (ax === "x" ? P(x, y + q.u, z + q.v) : P(x + q.u, y, z + q.v)));
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  if (walls) {
    const b = 0.9, i = T - b;
    put(solid(g), {
      sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
      crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
    });
  }
  return { C, P, front, g, line, path, box, boxIn, cyl, cylIn, disc, ring, tube, tubeD, fy, fx, loop };
}

const ZB = 15, BY = 64, U = 27, L = 27, SH = 22, REST = 34;
const ARMS = [{ x: 36, y: 34, home: [16, 46, 58], side: -5 }, { x: 88, y: 34, home: [112, 40, 62], side: 5 }];
const BARS = [0.35, 0.6, 0.45, 0.8, 0.55, 0.95];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, g, line, path, box, boxIn, cyl, cylIn, ring, tube, tubeD, fy, loop } = kit(svg, 1.9, 124, 84, 72, false, 72);
  let high = value;
  // the dashboard wall: a bar screen, a dial and a trend line
  box(g, 0, 0, 120, 5, 0, 70, 1.6, 1);
  line(g, fy(5, 6, 34, 50, 64, 2), ""); line(g, fy(5, 56, 34, 82, 64, 2), ""); line(g, fy(5, 88, 34, 114, 64, 2), "");
  const bars = BARS.map((_, k) => line(g, "", "nf"));
  line(g, poly(loop("y", 69, 5, 49, 9.5)));
  const hand = line(g, "", "nf"), trend = line(g, "", "nf");
  // the arms' feet, then the belt on its frame, its sensor posts and the parts waiting at each end
  for (const a of ARMS) { cyl(g, a.x, a.y, 11, 0, 4, 1); cyl(g, a.x, a.y, 7, 4, SH - 4, 1); }
  for (const x of [8, 60, 112]) { box(g, x - 1.5, 48, x + 1.5, 51, 0, 33, 1, 0.5); tube(g, [[x, 49.5, 34], [x, 53, 33]], 2.6); }
  box(g, 0, 53, 120, 75, 0, ZB, 4, 1.6);
  path(g, [[3, 75, 5], [117, 75, 5]]);
  for (let x = 12; x < 118; x += 16) line(g, poly(loop("y", x, 75, 10, 2.6)));
  const part = (x, z, s) => { cylIn(s[0], x, BY, 7.5, z, z + 6, 1.2); cylIn(s[1], x, BY, 3.4, z + 6, z + 10, 0.8); };
  const queue = [solid(g), solid(g)]; part(111, ZB, [solid(g), solid(g)]);
  const job = [solid(g), solid(g)];
  for (const s of job) s.sil.classList.add("hi");
  // an arm: a turret, two tapering links, a wrist with its gripper
  const limbs = ARMS.map(() => ["sil", "nf lo", "sil", "nf lo", "sil"].map((c) => line(g, "", c)));
  const pads = ARMS.map(() => solid(g));

  function pose(a, el, pad, tip) {
    const s = [a.x, a.y, SH], w = [tip[0], tip[1], tip[2] + 9];
    const dx = w[0] - s[0], dy = w[1] - s[1], h = Math.hypot(dx, dy), d = Math.min(Math.hypot(h, w[2] - s[2]), U + L - 0.5);
    const up = Math.atan2(w[2] - s[2], h) + Math.acos(clamp((d * d + U * U - L * L) / (2 * d * U), -1, 1));
    const r = U * Math.cos(up), e = [s[0] + dx / h * r, s[1] + dy / h * r, s[2] + U * Math.sin(up)];
    const dot = (q, k) => { const c = P(...q); return poly(loop("y", 0, 0, 0, k).map((v) => [v[0] - P(0, 0, 0)[0] + c[0], v[1] - P(0, 0, 0)[1] + c[1]])); };
    el[0].setAttribute("d", tubeD([s, e], [6, 4.4]));
    el[1].setAttribute("d", dot(s, 2.8));
    el[2].setAttribute("d", tubeD([e, w], [4.4, 3]));
    el[3].setAttribute("d", dot(e, 2));
    el[4].setAttribute("d", tubeD([w, [w[0], w[1], tip[2] + 3]], [2.4, 1.8]));
    boxIn(pad, tip[0] - 4.5, tip[1] - 3.5, tip[0] + 4.5, tip[1] + 3.5, tip[2], tip[2] + 3, 1, 0.6);
  }
  const px = spring(REST), lift = spring(1);
  let last = "";
  function draw() {
    const x = px.x, key = x.toFixed(2) + lift.x.toFixed(3);
    if (key === last) return;
    last = key;
    const t = clamp((x - 27) / 67, 0, 1), z = ZB + (4 + 20 * Math.sin(Math.PI * t)) * lift.x;
    part(9 + 26 * t, ZB, queue); part(x, z, job);
    ARMS.forEach((a, k) => {
      const q = clamp((k ? x - 46 : 72 - x) / 12, 0, 1), h = q * q * (3 - 2 * q);
      pose(a, limbs[k], pads[k], [x + a.side, BY, z + 10.5].map((v, i) => lerp(a.home[i], v, h)));
    });
    bars.forEach((b, k) => {
      const f = 1 - Math.min(1, Math.abs(k / 5 - t) * 1.5), top = 37 + 24 * clamp(BARS[k] * 0.35 + f * 0.7, 0.12, 1);
      b.setAttribute("d", fy(5, 9 + k * 6.6, 37, 13 + k * 6.6, top, 0.6));
    });
    const an = Math.PI * (1.15 - 1.3 * t);
    hand.setAttribute("d", seg(P(69, 5, 49), P(69 + 8 * Math.cos(an), 5, 49 + 8 * Math.sin(an))));
    trend.setAttribute("d", open([0, 1, 2, 3, 4, 5, 6].map((i) => P(91 + i * 3.4, 5, 40 + 18 * clamp(0.5 + 0.5 * Math.sin(i * 1.1 + t * 6), 0, 1)))));
  }
  const B = register(stage, (dt) => { const m = [stepS(px, dt), stepS(lift, dt)].some(Boolean); draw(); return m; });
  bag.add(B.unregister);
  function aim(p) {
    const x = p ? clamp(unproj(C, p[0], p[1] + 14, ZB)[0] * 0.5 + (p[0] - P(0, BY, ZB)[0]) / (P(1, BY, ZB)[0] - P(0, BY, ZB)[0]) * 0.5, 27, 94) : REST;
    px.t = x; lift.t = p ? high : 0.9;
    read.textContent = p ? Math.round(x * 2 - 50) + " units" : "rest";
    B.wake();
  }
  draw(); aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { high = v; }, destroy: bag.dispose };
}

hairline({
  name: "iotfactory",
  means: "A smart factory line: two robot arms pass the part along the belt after the pointer, and the dashboards follow.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.25],
  tour: [[100, 175], [160, 205], [211, 231], null],
  mount,
});
