/**
 * Smart meter home: a gabled house with solar panels on its roof, wired to a
 * big round meter standing beside it, and along the front of the slab eight
 * bars, the day's use. The pointer picks a bar by where it stands: the day
 * fills up to it, that bar tallest, the later ones sink, staggered from it,
 * and the meter's hand turns to the use so far. At rest the bars make an
 * evening peak, its top bar bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the bar whose
 * resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 126, D = 96, T = 4, N = 8, BY = 82, BW = 5, X0 = 13, STEP = 14.3, FAV = 5;
const REST = [5, 9, 6, 4, 10, 22, 15, 7], USE = [2, 3, 2, 2, 4, 7, 5, 3], TOTAL = 28, Q = Math.SQRT1_2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.12);
  fit(C, [[0, 0, 0], [W, 0, 0], [0, D, 0], [W, D, 0], [20, 20, 66]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, p = g) => { const [a, i] = rings(x0, y0, x1, y1, r, b), s = solid(p); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const line = (d, cls = "nf lo") => mk("path", { class: cls, d }, g);
  const soft = (pts, r = 1.6) => poly(fillet(pts, pts.map(() => r), 3));

  box(0, 0, W, D, 5, 1.6, 0, T);
  // the wires on the slab: house to meter, meter to the bars' bus
  line(open([P(64, 38, T), P(78, 38, T), P(78, 33, T), P(86, 33, T)]) + open([P(104, 44, T), P(104, 68, T), P(X0, 68, T)]));
  for (let i = 0; i < N; i++) line(seg(P(X0 + i * STEP, 68, T), P(X0 + i * STEP, BY - BW, T)));

  // the house: a gabled body, its far roof edge, chimney, near roof slope with panels
  const HX = [12, 62], HY = [12, 50], YM = 31, WZ = 30, RZ = 53, pent = (x) => [[x, HY[0], T], [x, HY[1], T], [x, HY[1], WZ], [x, YM, RZ], [x, HY[0], WZ]].map((p) => P(...p));
  line(soft(hull([P(HX[0] - 3, YM, RZ + 2), P(HX[1] + 3, YM, RZ + 2), P(HX[1] + 3, HY[0] - 4, WZ - 2), P(HX[1] + 3, HY[0] - 4, WZ - 4.6), P(HX[1] + 3, YM, RZ - 1), P(HX[0] - 3, HY[0] - 4, WZ - 2)]), 0.8), "sil");
  box(20, 20, 28, 27, 0.8, 0.8, 40, 64);
  line(soft(hull(pent(HX[0]).concat(pent(HX[1]))), 1), "sil");
  const fy = (u, v) => P(u, HY[1], v), fx = (u, v) => P(HX[1], u, v), pane = (f, a, b, c, d) => poly(rrect(a, b, c, d, 0.7, 3).map((q) => f(q.u, q.v)));
  const win = (f, a, b, c, d) => pane(f, a, b, c, d) + seg(f((a + c) / 2, b), f((a + c) / 2, d)) + seg(f(a, (b + d) / 2), f(c, (b + d) / 2));
  line(win(fy, 17, 13, 29, 24) + win(fy, 46, 13, 58, 24) + win(fx, 18, 12, 28, 24) + win(fx, 34, 12, 44, 24) + poly(circ(3.6, 20).map((q) => fx(YM + q.u, 37 + q.v))));
  box(32, HY[1], 43, HY[1] + 5, 0.8, 0.6, T, T + 1.8);
  line(pane(fy, 33, T + 1.8, 42, 23) + seg(fy(40, 13), fy(40, 15)), "nf");
  const slope = (x, t, up) => P(x, YM + (HY[1] + 4 - YM) * t, RZ + 2 - (RZ + 4 - WZ) * t + up);
  const X = [HX[0] - 3, HX[1] + 3];
  line(soft(hull([slope(X[0], 0, 0), slope(X[1], 0, 0), slope(X[0], 1, 0), slope(X[1], 1, 0), slope(X[0], 1, -2.6), slope(X[1], 1, -2.6), slope(X[1], 0, -2.6)]), 0.9), "sil");
  line(open([slope(X[0] + 1, 1, 0), slope(X[1], 1, 0), slope(X[1], 0, 0)]));
  for (let i = 0; i < 3; i++) {
    const a = 14.5 + i * 15.6, b = a + 14, q = [[a, 0.16], [b, 0.16], [b, 0.84], [a, 0.84]];
    line(soft(hull(q.map(([x, t]) => slope(x, t, 1.8)).concat(q.map(([x, t]) => slope(x, t, 0)))), 0.7), "");
    line(seg(slope((a + b) / 2, 0.18, 1.8), slope((a + b) / 2, 0.82, 1.8)) + seg(slope(a + 0.5, 0.5, 1.8), slope(b - 0.5, 0.5, 1.8)));
  }

  // the meter: a round dial on a foot, turned to face the viewer
  const M = [96, 32], MZ = 33, face = (u, v, d = 0) => P(M[0] + (u + d) * Q, M[1] + (-u + d) * Q, MZ + v), disc = (r, d) => circ(r, 64).map((q) => face(q.u, q.v, d));
  const foot = [];
  for (const [u, d] of [[-13, -8], [13, -8], [13, 5], [-13, 5]]) foot.push(face(u, T - MZ, d), face(u * 0.8, 13 - MZ, d * 0.7));
  line(soft(hull(foot), 1.2), "sil");
  line(poly(hull(disc(25, -9).concat(disc(25, 0)))), "sil");
  line(poly(disc(22.6, 0)));
  const at = (f, r) => { const a = ((-130 + 260 * f) * Math.PI) / 180; return face(r * Math.sin(a), r * Math.cos(a)); };
  let tk = "";
  for (let i = 0; i <= 16; i++) tk += seg(at(i / 16, i % 4 ? 17.6 : 15), at(i / 16, 19.6));
  line(tk);
  const arc = line("", "nf"), hand = line("", "nf sil");
  line(poly(disc(2.2, 0)), "sil");
  const turn = tween(0.64);
  let tl = NaN;
  function drawHand(f) {
    const p = [];
    for (let k = 0; k <= 40; k++) p.push(at((f * k) / 40, 12));
    arc.setAttribute("d", open(p));
    hand.setAttribute("d", seg(at(f, 2.4), at(f, 18)));
  }

  const bars = REST.map((h, i) => ({ i, x: X0 + i * STEP, s: solid(g), h: tween(h), last: NaN }));
  for (const b of bars) { b.sx = P(b.x, BY, T)[0]; b.r = rings(b.x - BW, BY - BW, b.x + BW, BY + BW, 2, 1); }
  const B = register(stage, (_dt, now) => {
    let moving = !tdone(turn, now);
    const f = tval(turn, now);
    if (f !== tl) { drawHand(f); tl = f; }
    for (const b of bars) {
      const h = tval(b.h, now);
      if (h !== b.last) { put(b.s, prism(P, front, b.r[0], b.r[1], T, T + h)); b.last = h; }
      if (!tdone(b.h, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act >= 0 ? act : FAV;
    act = a;
    for (const b of bars) {
      const d = a - b.i;
      tset(b.h, a < 0 ? REST[b.i] : d === 0 ? 54 : d > 0 ? Math.max(20, 42 - d * 4) : 2, now, Math.abs(b.i - from) * stag);
      b.s.sil.classList.toggle("hi", b.i === (a < 0 ? FAV : a));
    }
    const used = USE.slice(0, a + 1).reduce((p, q) => p + q, 0);
    tset(turn, a < 0 ? 0.64 : used / TOTAL, now, 0);
    read.textContent = a < 0 ? "rest" : used + " kWh";
    B.wake();
  }
  setActive(-1);
  const pick = ([sx, sy]) => {
    if (sx < 20 || sx > 385 || sy < 24 || sy > 312) return setActive(-1);
    setActive(bars.reduce((p, b) => (Math.abs(b.sx - sx) < Math.abs(p.sx - sx) ? b : p)).i);
  };
  bag.add(pointer(stage, { move: pick, leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "smartgrid",
  means: "A solar house wired to a big meter: the day's bars rise up to the pointer, and the meter's hand turns to the use so far.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[74, 191], [140, 222], [203, 248], null],
  mount,
});
