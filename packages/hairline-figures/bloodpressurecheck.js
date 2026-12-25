/**
 * Blood pressure check: a clinic chair on a round floor mat, a cuff wrapped
 * on its near arm rest, a tube running from the cuff to a round gauge that
 * stands on a pole beside the chair. The pointer's place across the figure
 * is the pressure: the cuff swells and the needle sweeps round the dial,
 * both on a spring. At rest the cuff is slack and the needle low, bright.
 * The slider is how hard the cuff can pump.
 *
 * The pattern: one continuous value from the pointer's screen x (spring).
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const GC = [52, 4, 47], GR = 12, REST = 0.18;
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const GA = [0.7071, -0.7071, 0], GB = [0, 0, 1], GN = [0.7071, 0.7071, 0];
const onDial = (r, a, d = 0) => add(add(add(GC, GA, r * Math.cos(a)), GB, r * Math.sin(a)), GN, d);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let pump = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-6, -6, 0], [64, -6, 0], [-6, 54, 0], [64, 54, 0], [0, 0, 50], [GC[0], GC[1], GC[2] + GR + 1]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // the mat, the chair: pedestal, seat, back, the near arm rest on its post
  box(-6, -6, 64, 54, 0, 2, 8, 2);
  put(solid(g), prism(P, front, disc(15, 15, 9), disc(15, 15, 7.5), 2, 3.5));
  box(13, 13, 17, 17, 3.5, 14, 1.5, 0.6);
  box(0, 0, 30, 30, 14, 19, 5, 1.6);
  box(0, 0, 6, 30, 19, 50, 3, 1.2);
  box(20, 30.5, 24, 34.5, 19, 25, 1.5, 0.6);
  box(4, 29, 31, 36, 25, 28, 3, 1);
  const cuff = solid(g);

  // the tube from the cuff, down and across to the foot of the gauge
  const tube = [];
  for (let i = 0; i <= 16; i++) { const t = i / 16; tube.push(P(lerp(27, GC[0] - 2, t), lerp(36, GC[1] + 2, t), lerp(29, 20, t) - 15 * Math.sin(Math.PI * t))); }
  mk("path", { class: "nf lo", d: open(tube) }, g);

  // the gauge on its pole: a round foot, the pole, the dial with its ticks
  put(solid(g), prism(P, front, disc(GC[0], GC[1], 6), disc(GC[0], GC[1], 4.8), 2, 3.6));
  box(GC[0] - 1, GC[1] - 1, GC[0] + 1, GC[1] + 1, 3.6, GC[2] - GR + 1, 0.8, 0.3);
  const ring = (r, d) => { const p = []; for (let i = 0; i < 40; i++) p.push(P(...onDial(r, (i / 40) * Math.PI * 2, d))); return p; };
  const gauge = solid(g);
  gauge.sil.setAttribute("d", poly(hull(ring(GR, 1.4).concat(ring(GR, -1.4)))));
  gauge.cr.setAttribute("d", poly(ring(GR - 1.3, 1.4)));
  let ticks = "";
  for (let i = 0; i <= 8; i++) { const a = rad(225 - i * 33.75); ticks += seg(P(...onDial(GR - 2.4, a, 1.4)), P(...onDial(GR - 3.8, a, 1.4))); }
  mk("path", { class: "nf lo", d: ticks }, g);
  const needle = mk("path", { class: "nf hi" }, g);
  const hub = mk("path", { class: "hi" }, g);

  const lv = spring(REST);
  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    const w = 1.6 * v * pump, h = 2.4 + 9 * v * pump, [o, i] = rings(12 - w, 28.2 - w, 25 + w, 36.8 + w, 3.6 + w, 1.2);
    put(cuff, prism(P, front, o, i, 28, 28 + h));
    const a = rad(225 - v * 270);
    needle.setAttribute("d", seg(P(...onDial(0, 0, 1.5)), P(...onDial(GR - 2.6, a, 1.5))));
    hub.setAttribute("d", poly(ring(1, 1.5)));
  }
  function rad(d) { return (d * Math.PI) / 180; }

  const B = register(stage, (dt) => { const m = stepS(lv, dt); draw(lv.x); return m; });
  bag.add(B.unregister);

  // the hit: a fixed screen box round the figure; the pressure is the pointer's place across it
  const xs = [P(-6, 54, 0)[0], P(64, -6, 0)[0]], top = P(0, 0, 52)[1], bot = P(64, 54, 0)[1];
  let on = false;
  function move([sx, sy]) {
    on = sx > xs[0] && sx < xs[1] && sy > top && sy < bot;
    lv.t = on ? clamp((sx - xs[0]) / (xs[1] - xs[0]) * 1.15 - 0.05, 0, 1) : REST;
    read.textContent = on ? Math.round(lerp(60, 200, lv.t * pump)) + " mmHg" : "rest";
    B.wake();
  }
  function leave() { on = false; lv.t = REST; read.textContent = "rest"; B.wake(); }
  draw(REST);
  read.textContent = "rest";
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { pump = v; last = NaN; draw(lv.x); }, destroy: bag.dispose };
}

hairline({
  name: "bloodpressurecheck",
  means: "A chair with a cuff on its arm rest and a dial gauge: the pointer's place pumps the cuff up and sweeps the needle round.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.8, 1],
  tour: [[120, 175], [205, 165], [290, 175], null],
  mount,
});
