/**
 * Pedestrian crossing: a street between two pavements, a striped crossing
 * over it with a signal at each kerb, and two cars coming up on either side.
 * The pointer picks a car by its place along the street: the cars roll up to
 * the stop lines, staggered from it, and the people waiting at the kerbs walk
 * over the stripes. At rest the cars hang back, one bright. The slider is the
 * stagger.
 *
 * The pattern: one of many in a row (riffle), on tweens.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 196, D = 92, K = 18, X0 = 82, X1 = 114, CL = 29, CW = 15;
// the nose's distance from its stop line: at rest, and stopped; dir is the way it drives
const CARS = [{ x: X0 - 8, y: 60, dir: 1, far: 18, near: 0 }, { x: X0 - 41, y: 60, dir: 1, far: 11, near: 0 }, { x: X1 + 8, y: 32, dir: -1, far: 18, near: 0 }, { x: X1 + 41, y: 32, dir: -1, far: 11, near: 0 }];
const FOLK = [{ x: 90, a: 8, b: 40 }, { x: 106, a: 10, b: 27 }, { x: 101, a: 83, b: 58 }];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.6);
  fit(C, [[0, 0, 10], [0, D, -5], [L, 0, -5], [L, D, -5], [119, 7, 46]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8, p = g) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const line = (d, cls = "nf lo", p = g) => mk("path", { d, class: cls }, p);
  const quad = (x0, y0, x1, y1, z = 0) => poly([P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)]);
  const O = P(0, 0, 0), shift = (el, x, y) => { const q = P(x, y, 0); el.setAttribute("transform", `translate(${(q[0] - O[0]).toFixed(2)} ${(q[1] - O[1]).toFixed(2)})`); };

  // the street: road, far pavement, stripes, stop lines, lane dashes
  box(0, 0, L, D, -5, 0, 4, 1.6);
  box(0, 0, L, K, 0, 3, 3, 1.4);
  let st = "", fill = "";
  for (let y = K + 4; y < D - K - 4; y += 9) { st += quad(X0, y, X1, y + 5); for (let i = 1; i < 4; i++) fill += seg(P(X0 + 0.6, y + i * 1.25, 0), P(X1 - 0.6, y + i * 1.25, 0)); }
  line(fill, "nf"); line(st, "nf sil");
  line(seg(P(X0 - 6, 47, 0), P(X0 - 6, D - K - 2, 0)) + seg(P(X1 + 6, K + 2, 0), P(X1 + 6, 45, 0)), "nf sil");
  let ds = ""; for (const [a, b] of [[5, 17], [25, 37], [45, 57], [139, 151], [159, 171], [179, 191]]) ds += seg(P(a, 46, 0), P(b, 46, 0));
  line(ds, "nf");
  let flags = ""; for (let x = 14; x < L; x += 14) flags += seg(P(x, 1.6, 3), P(x, K - 1.6, 3));
  line(flags);

  // a signal: pole, head with its three lamps
  const signal = (x, y) => {
    const s = mk("g", {}, g);
    box(x - 1, y - 1, x + 1, y + 1, 3, 30, 1, 0.5, s);
    box(x - 3.6, y - 3.6, x + 3.6, y + 3.6, 26, 45, 1.4, 0.9, s);
    let lamps = "";
    for (const z of [41.5, 35.5, 29.5]) {
      const o = [], q = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; o.push(P(x + 2.1 * Math.cos(a), y + 3.6, z + 2.1 * Math.sin(a))); q.push(P(x + 3.6, y + 2.1 * Math.cos(a), z + 2.1 * Math.sin(a))); }
      lamps += poly(o) + poly(q);
    }
    line(lamps, "nf", s);
  };
  // a person: a tapered coat on two legs, a round head
  const person = () => {
    const s = mk("g", {}, g), r = (q, z) => circ(q, 16).map((c) => P(c.u, c.v, z));
    line(seg(P(-1, 1, 0), P(-1, 1, 7)) + seg(P(1.4, -0.6, 0), P(1.4, -0.6, 7)), "nf sil", s);
    line(poly(hull(r(3.4, 6).concat(r(2.8, 15), r(1.2, 17)))), "sil", s);
    const h = P(0, 0, 20.5); line(poly(circ(4.4, 24).map((c) => [h[0] + c.u, h[1] + c.v])), "sil", s);
    return s;
  };
  // a car along x, its nose at the origin: wheels, body, tapering cabin
  const car = (dir) => {
    const s = mk("g", {}, g), a = dir > 0 ? -CL : 0, w = CW / 2, at = (u) => (dir > 0 ? u - CL : CL - u);
    const span = (u0, u1) => [Math.min(at(u0), at(u1)), Math.max(at(u0), at(u1))];
    const wheel = (u, y, r) => { const o = []; for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2; o.push(P(at(u) + r * Math.cos(t), y, 3.2 + r * Math.sin(t))); } return poly(o); };
    const body = box(a, -w, a + CL, w, 2, 8.4, 3, 1, s);
    const [f0, f1] = span(4, 21), [t0, t1] = span(7, 17);
    const ft = rrect(f0, -w + 1, f1, w - 1, 2, 3), tp = rrect(t0, -w + 2, t1, w - 2, 2, 3), cab = solid(s);
    put(cab, { sil: poly(hull(ringAt(P, ft, 8.4).concat(ringAt(P, tp, 14.5)))), crease: open(ringAt(P, run(rrect(t0 + 0.8, -w + 2.8, t1 - 0.8, w - 2.8, 1.4, 3), front), 14.5)) });
    const m = (t0 + t1) / 2, y0 = w - 1.2, y1 = w - 2;
    line(poly([P(f0 + 2.4, y0, 9.2), P(m - 0.6, y0, 9.2), P(m - 0.6, y1, 13.6), P(t0 + 1, y1, 13.6)]) + poly([P(m + 0.6, y0, 9.2), P(f1 - 2.4, y0, 9.2), P(t1 - 1, y1, 13.6), P(m + 0.6, y1, 13.6)]) + poly([P(f1 - 0.6, -w + 2.6, 9.2), P(f1 - 0.6, w - 2.6, 9.2), P(t1, w - 3.4, 13.6), P(t1, -w + 3.4, 13.6)]), "nf lo", s);
    line(wheel(6, w, 3.2) + wheel(23, w, 3.2), "sil", s); line(wheel(6, w, 1.3) + wheel(23, w, 1.3), "nf lo", s);
    line(seg(P(a + CL, -w + 1.6, 6), P(a + CL, -w + 4.4, 6)) + seg(P(a + CL, w - 4.4, 6), P(a + CL, w - 1.6, 6)), "nf", s);
    return { g: s, body, cab };
  };

  signal(119, 7);
  const folk = FOLK.map((f) => ({ ...f, t: tween(0) })), cars = [];
  for (const k of [2, 3]) cars[k] = { ...CARS[k], ...car(CARS[k].dir), t: tween(0) };
  folk[1].g = person(); folk[0].g = person();
  for (const k of [1, 0]) cars[k] = { ...CARS[k], ...car(CARS[k].dir), t: tween(0) };
  box(0, D - K, L, D, 0, 3, 3, 1.4);
  let fl2 = ""; for (let x = 14; x < L; x += 14) fl2 += seg(P(x, D - K + 1.6, 3), P(x, D - 1.6, 3));
  line(fl2);
  folk[2].g = person();
  signal(77, D - 6);

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const c of cars) { const v = tval(c.t, now); if (v !== c.last) { c.last = v; shift(c.g, c.x - c.dir * (c.far + (c.near - c.far) * v), c.y); } if (!tdone(c.t, now)) m = true; }
    for (const f of folk) { const v = tval(f.t, now); if (v !== f.last) { f.last = v; const y = f.a + (f.b - f.a) * v; shift(f.g, f.x, y); if (y < K || y > D - K) { const q = P(f.x, y, 3); f.g.setAttribute("transform", `translate(${(q[0] - O[0]).toFixed(2)} ${(q[1] - O[1]).toFixed(2)})`); } } if (!tdone(f.t, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);
  // each car's middle on screen, half way between its two places
  const mids = cars.map((c) => P(c.x - c.dir * (c.far / 2 + CL / 2), c.y, 5));
  const hit = ([sx, sy]) => { let b = 0, bd = Infinity; mids.forEach((m, k) => { const d = Math.hypot(m[0] - sx, (m[1] - sy) * 1.4); if (d < bd) { bd = d; b = k; } }); return b; };
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : Math.max(act, 0);
    act = a;
    cars.forEach((c, k) => {
      tset(c.t, a < 0 ? 0 : 1, now, (Math.abs(mids[k][0] - mids[from][0]) / 60) * stag);
      for (const s of [c.body, c.cab]) s.sil.classList.toggle("hi", k === (a < 0 ? 2 : a));
    });
    folk.forEach((f, k) => tset(f.t, a < 0 ? 0 : 1, now, a < 0 ? 0 : (2 + k) * stag));
    read.textContent = a < 0 ? "rest" : (a % 2 ? "8" : "1") + " m";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "zebracrossing",
  means: "A striped crossing with a signal at each kerb: the cars roll up to the lines, the nearest first, and the people walk over.",
  rules: [2, 1, 8, 4],
  range: [0, 50, 100],
  tour: [[250, 180], [130, 138], [290, 208], null],
  mount,
});
