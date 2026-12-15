/**
 * Road junction: two roads crossing on one slab, a zebra crossing and a
 * traffic light on every arm, a pair of cars waiting in each lane, and a
 * house, an office, trees and a fountain on the corners. The pointer picks a lane
 * by the arm it is over: the cars in it drive off across the junction, the
 * leader first and bright, and the lane coming the other way follows on the
 * same light. At rest one car is already half way over. The slider is the
 * stagger between one car and the next.
 *
 * The pattern: one of four, each car on its own tween; the hit is on the
 * road's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rad, ringAt, rings, run, unproj, tween, tset, tval, tdone,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 1.78, W = 124, M = 62, HW = 15, K0 = M - HW, K1 = M + HW, LN = 7.5, START = [29, 10], GO = [98, 78], REST = [66, 10];
// each lane: the axis it runs along, its direction, its offset across the road; 0 and 1 run along x, 2 and 3 along y
const LANES = [[0, 1, -LN], [0, -1, LN], [1, 1, LN], [1, -1, -LN]];
/** The few solids this figure is built from, on one projection. */
function kit(P, front, S) {
  const sh = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const line = (...pts) => open(pts.map((p) => P(...p)));
  const shape = (...pts) => poly(pts.map((p) => P(...p)));
  const path = (par, cls, d = "") => mk("path", { class: cls, d }, par);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => { const s = solid(par); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  /** A round solid from radius a at z0 to radius b at z1. */
  const cone = (x, y, a, b, z0, z1) => ({
    sil: poly(hull(ringAt(P, sh(circ(a, 28), x, y), z0).concat(ringAt(P, sh(circ(b, 28), x, y), z1)))),
    crease: b > 1 ? open(ringAt(P, run(sh(circ(b - 0.6, 28), x, y), front), z1)) : "",
  });
  /** A ball: its outline, and an arc of it (a0 to a1, degrees) drawn at k of its radius. */
  const ball = (x, y, z, r, k = 1, a0 = 0, a1 = 360) => {
    const c = P(x, y, z), pts = [];
    for (let i = 0; i <= 28; i++) { const a = rad(a0 + (a1 - a0) * i / 28); pts.push([c[0] + r * S * k * Math.cos(a), c[1] + r * S * k * Math.sin(a)]); }
    return a1 - a0 === 360 ? poly(pts) : open(pts);
  };
  return { line, shape, path, box, cone, ball };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, 0, -5], [W, W, -5], [W, 0, -5], [0, W, -5], [12, 12, 46]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const { line, shape, path, box, cone, ball } = kit(P, front, S);
  box(g, 0, 0, W, W, -5, 0, 4, 1.2);

  // the markings: lane lines, stop lines and zebra stripes, on each of the four arms
  const marks = [], zebra = [];
  for (const ax of [0, 1]) for (const d of [1, -1]) {
    const q = (a, b) => { const u = d > 0 ? a : W - a, v = M + b; return ax ? [v, u, 0] : [u, v, 0]; };
    for (let a = 4; a < 30; a += 9) marks.push(line(q(a, 0), q(a + 5, 0)));
    const side = (ax ? 1 : -1) * d;
    marks.push(line(q(37.5, side), q(37.5, side * (HW - 1))));
    for (let b = -HW + 2; b < HW - 1; b += 5.2) zebra.push(shape(q(40, b), q(46.5, b), q(46.5, b + 2.7), q(40, b + 2.7)));
  }
  path(g, "nf lo", marks.join("")); path(g, "", zebra.join(""));
  for (const [x0, y0] of [[2, 2], [K1, 2], [2, K1], [K1, K1]]) box(g, x0, y0, x0 + K0 - 2, y0 + K0 - 2, 0, 2, 7, 1.2);

  const items = [];
  const item = (d) => { const el = mk("g", {}, g), i = { d, el }; items.push(i); return i; };
  const tree = (x, y, m) => { const b = item(x + y).el; put(solid(b), cone(x, y, 1.5, 1.3, 2, 2 + 9 * m)); path(b, "sil", ball(x, y, 2 + 16 * m, 8 * m)); path(b, "nf lo", ball(x, y, 2 + 16 * m, 8 * m, 0.68, 190, 275)); };
  // far corner: an office block, its windows in rows
  {
    const b = item(40).el, win = [];
    box(b, 8, 8, 36, 36, 2, 38, 1.5, 1.4); box(b, 14, 14, 24, 24, 38, 42, 1, 0.7);
    for (const z of [15, 26]) for (const u of [12, 24.5]) win.push(shape([u, 36, z], [u + 7.5, 36, z], [u + 7.5, 36, z + 7], [u, 36, z + 7]), shape([36, u, z], [36, u + 7.5, z], [36, u + 7.5, z + 7], [36, u, z + 7]));
    win.push(shape([19, 36, 2], [25, 36, 2], [25, 36, 10], [19, 36, 10]));
    path(b, "nf lo", win.join(""));
  }
  // left corner: a house with a pitched roof, its gable to the road
  {
    const b = item(112).el, x0 = 8, x1 = 32, y0 = 86, y1 = 112, m = (y0 + y1) / 2;
    path(b, "sil", poly(hull([[x0, y0, 2], [x1, y0, 2], [x1, y1, 2], [x0, y1, 2], [x1, y0, 16], [x0, y1, 16], [x1, y1, 16]].map((p) => P(...p)))));
    path(b, "sil", shape([x1, y0, 16], [x1, m, 29], [x1, y1, 16]));
    path(b, "sil", shape([x0 - 1, y1 + 2, 15], [x1 + 1, y1 + 2, 15], [x1 + 1, m, 30], [x0 - 1, m, 30]));
    path(b, "nf lo", shape([x1, 96, 2], [x1, 102, 2], [x1, 102, 12], [x1, 96, 12]) + [12, 23].map((x) => shape([x, y1, 6], [x + 5, y1, 6], [x + 5, y1, 12], [x, y1, 12])).join(""));
  }
  tree(90, 14, 1.15); tree(110, 12, 0.9); tree(108, 34, 1.1); tree(40, 92, 0.75);
  // near corner: a round fountain, kept low so the cars behind it show
  {
    const b = item(202).el, r = (R, z) => shape(...circ(R, 40).map((q) => [101 + q.u, 101 + q.v, z]));
    put(solid(b), cone(101, 101, 14, 14, 2, 6)); path(b, "nf lo", r(11, 6) + r(7, 6));
    put(solid(b), cone(101, 101, 1.6, 1.6, 5, 12)); put(solid(b), cone(101, 101, 2, 6, 10, 13)); path(b, "nf lo", r(3, 13));
  }
  // a light at the head of every lane, on its own kerb
  for (const [x, y] of [[35, K0 - 4], [W - 35, K1 + 4], [K1 + 4, 35], [K0 - 4, W - 35]]) {
    const b = item(x + y).el;
    put(solid(b), cone(x, y, 0.9, 0.9, 2, 14)); box(b, x - 2.2, y - 2.2, x + 2.2, y + 2.2, 13, 24, 1.2, 0.6);
    path(b, "nf lo", [15.3, 18.5, 21.7].map((z) => shape(...circ(1.1, 12).map((q) => [x + q.u, y + 2.2, z + q.v]))).join(""));
  }

  const cars = [];
  LANES.forEach((l, k) => START.forEach((a, i) => {
    const it = item(0);
    cars.push({ k, i, l, it, wheels: path(it.el, "sil"), body: path(it.el, "sil"), cab: path(it.el, "sil"), cr: path(it.el, "nf lo"), a: tween(k === 0 ? REST[i] : a), last: NaN });
  }));
  function draw(c, a) {
    if (a === c.last) return false;
    c.last = a;
    const [ax, d, off] = c.l, q = (t, u, z) => { const s = (d > 0 ? a : W - a) + d * t, v = M + off + u; return ax ? P(v, s, z) : P(s, v, z); };
    const slab = (t0, t1, w, z) => [[t0, -w], [t1, -w], [t1, w], [t0, w]].map(([t, u]) => q(t, u, z));
    const low = slab(-8.6, 8.6, 5, 1.4), mid = slab(-9, 9, 5.3, 4.4), top = slab(-8.2, 8, 4.9, 7.2), r = slab(-4.8, 2, 4, 12.4), w = slab(-7, 4.6, 4.7, 7.2);
    const near = 5.2;
    c.wheels.setAttribute("d", [-5.2, 5.2].map((t) => poly(circ(2.2, 14).map((o) => q(t + o.u, near, 2.2 + o.v)))).join(""));
    c.body.setAttribute("d", poly(hull([...low, ...mid, ...top])));
    c.cab.setAttribute("d", poly(hull([...w, ...r])));
    // the roof's edge and the line of the bonnet, on the two sides that face us
    c.cr.setAttribute("d", poly(r) + [-5.2, 5.2].map((t) => open(circ(2.6, 16).filter((o) => o.v > -0.6).sort((m, n) => m.u - n.u).map((o) => q(t + o.u, near, 2.2 + o.v)))).join(""));
    c.it.d = (d > 0 ? a : W - a) + M + off;
    return true;
  }
  let painted = "";
  const B = register(stage, (_dt, now) => {
    let m = false, dirty = !painted;
    for (const c of cars) { if (draw(c, tval(c.a, now))) dirty = true; if (!tdone(c.a, now)) m = true; }
    if (dirty) {
      const order = items.map((it, n) => [it, n]).sort((a, b) => a[0].d - b[0].d), key = order.map((o) => o[1]).join();
      if (key !== painted) { painted = key; for (const [it] of order) g.appendChild(it.el); }
    }
    return m;
  });
  bag.add(B.unregister);

  /** The lane waiting on the arm the pointer is over; -1 off the slab. */
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 3), u = x - M, v = y - M;
    if (Math.max(Math.abs(u), Math.abs(v)) > M + 14) return -1;
    return Math.abs(u) > Math.abs(v) ? (u < 0 ? 0 : 1) : (v < 0 ? 2 : 3);
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    act = a;
    const now = performance.now(), lead = a < 0 ? 0 : a;
    for (const c of cars) {
      const go = a >= 0 && c.k >> 1 === a >> 1;
      tset(c.a, a < 0 ? (c.k === 0 ? REST[c.i] : START[c.i]) : go ? GO[c.i] : START[c.i], now, go ? (c.i + (c.k === a ? 0 : 2)) * stag : 0);
      for (const e of [c.body, c.cab]) e.classList.toggle("hi", c.k === lead && c.i === 0);
    }
    read.textContent = a < 0 ? "rest" : `lane ${a + 1} · 4 cars`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "roadjunction",
  means: "A crossroads with lights, zebra crossings and waiting cars: the lane under the pointer gets the green and its cars drive across.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 130],
  tour: [[130, 130], [270, 130], [270, 220], null],
  mount,
});
