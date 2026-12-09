/**
 * Cold drip tower: a tall frame of two posts and a crossbar, a round water
 * flask hung from it, a tap under the flask, a glass coil and a carafe on the
 * base. The pointer's height over the tower is how far the tap is open: the
 * handle turns on a spring, and the drops between the tap and the coil, and
 * between the coil and the carafe, crowd closer the more it opens. At rest the
 * tap is just open, one drop falling, its handle bright. The slider is how
 * stiffly the tap follows.
 *
 * The pattern: a continuous value (terrain's spring); the hit is the tower's
 * fixed screen box, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, run, seg, spring, stepS, circ,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TOP = 112, REST = 0.25, ND = 5;
const FLASK = [[84, 5], [86, 10], [92, 14], [100, 12], [105, 6], [108, 3]];
const CARAFE = [[4, 10], [13, 12], [21, 7], [27, 4.5], [31, 4.5]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-28, -16, 0], [28, 16, 0], [28, -16, 0], [-28, 16, 0], [-24, 0, TOP + 4], [24, 0, TOP + 4]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const lathe = (prof, zl) => {
    const pts = prof.flatMap(([z, r]) => ringAt(P, circ(r, 32), z));
    const s = solid(g);
    s.sil.setAttribute("d", poly(hull(pts)));
    const r = prof.reduce((a, [z, rr]) => (z <= zl ? rr : a), prof[0][1]);
    s.cr.setAttribute("d", open(ringAt(P, run(circ(r - 0.8, 32), front), zl)));
  };
  box(-28, -16, 28, 16, 5, 1.6, 0, 4);
  box(-22, -2, -18, 2, 1.5, 0.6, 4, TOP);
  // the flask, its hanger, the tap
  mk("path", { class: "nf lo", d: seg(P(0, 0, TOP), P(0, 0, 108)) }, g);
  lathe(FLASK, 95);
  box(-2.5, -2.5, 2.5, 2.5, 2.5, 0.8, 76, 84);
  const handle = mk("path", { class: "nf sil hi" }, g);
  // the drops above the coil, the coil, the drops below it, the carafe
  const mkDots = () => Array.from({ length: ND }, () => mk("circle", { class: "dot", r: 0 }, g));
  const up = mkDots();
  const coil = [];
  for (let i = 0; i <= 160; i++) { const t = (i / 160) * Math.PI * 2 * 4.5; coil.push(P(8 * Math.cos(t), 8 * Math.sin(t), 64 - (i / 160) * 24)); }
  mk("path", { class: "nf sil", d: open(coil) }, g);
  const down = mkDots();
  lathe(CARAFE, 11);
  box(18, -2, 22, 2, 1.5, 0.6, 4, TOP);
  box(-25, -3, 25, 3, 1.5, 0.6, TOP, TOP + 4);

  const o = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;
  function drops(els, z0, z1, n) {
    els.forEach((el, k) => {
      if (k >= n) { el.setAttribute("r", 0); return; }
      const [x, y] = P(0, 0, z0 - ((k + 1) * (z0 - z1)) / (n + 1));
      el.setAttribute("cx", x.toFixed(2)); el.setAttribute("cy", y.toFixed(2)); el.setAttribute("r", 2);
    });
  }
  function draw() {
    const v = Math.round(o.x * 200) / 200;
    if (v === last) return;
    last = v;
    const a = ((-50 + v * 100) * Math.PI) / 180;
    handle.setAttribute("d", seg(P(0, 0, 80), P(11 * Math.cos(a), 11 * Math.sin(a), 80)) + seg(P(0, 0, 79), P(0, 0, 81)));
    drops(up, 76, 64, clamp(Math.round(v * ND), 1, ND));
    drops(down, 36, 31, clamp(Math.round(v * 2), 0, 2));
    read.textContent = over ? Math.round(10 + v * 80) + "/min" : "rest";
  }
  const B = register(stage, (dt) => { const m = stepS(o, dt); draw(); return m; });
  bag.add(B.unregister);

  const xL = P(-28, 16, 0)[0] - 12, xR = P(28, -16, 0)[0] + 12, yT = P(0, 0, TOP + 4)[1], yB = P(0, 0, 0)[1];
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      over = sx > xL && sx < xR && sy > yT - 12 && sy < yB + 30;
      o.t = over ? clamp((yB - sy) / (yB - yT), 0.05, 1) : REST;
      last = NaN; B.wake();
    },
    leave: () => { over = false; o.t = REST; last = NaN; B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  return {
    set: (v) => { o.k = 100 * v; o.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "kyotodrip",
  means: "A cold drip tower: the pointer's height opens the tap, and the drops falling through the coil crowd closer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 95], [200, 175], [200, 240], null],
  mount,
});
