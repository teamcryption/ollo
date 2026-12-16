/**
 * Travel lift: a boat travel lift, a four-legged straddle gantry on tyred
 * feet with a beam along each side and a cross beam at its rear, two lifting
 * slings hanging between the side beams, and a hull cradled in them over its
 * keel blocks. The pointer's height over the gantry sets how far the slings
 * draw up, lifting the hull on a spring. At rest the hull just clears its
 * blocks, bright. The slider is how high the slings can lift.
 *
 * The pattern: one part following a continuous input (spring); paint order
 * runs far legs and beams, far sling halves, hull, near sling halves, near
 * beam and leg.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const LX = 80, LY = 25, HG = 70, REST = 4.5, MAX = 26, HH = 14, SL = [24, 56];
const box = (P, front, x0, y0, x1, y1, z0, z1, r = 2, b = 0.9) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return prism(P, front, o, i, z0, z1); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = MAX * value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-12, -36, 0], [LX + 12, 36, 0], [LX + 12, -36, 0], [-12, 36, 0], [-3, -LY - 3, HG], [LX + 3, LY + 3, HG]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  mk("path", { class: "lo", d: poly(ringAt(P, rrect(-12, -36, LX + 12, 36, 10, 10), 0)) }, g);
  const leg = (x, y) => {
    put(solid(g), box(P, front, x - 6, y - 4, x + 6, y + 4, 0, 7, 3.5, 1.2));
    put(solid(g), box(P, front, x - 3, y - 3, x + 3, y + 3, 7, HG - 6, 1.5, 0.8));
  };
  const beam = (y) => put(solid(g), box(P, front, -3, y - 3, LX + 3, y + 3, HG - 6, HG, 2, 1));
  leg(0, -LY);
  put(solid(g), box(P, front, -3, -LY - 3, 3, LY + 3, HG - 6, HG, 2, 1));
  beam(-LY);
  leg(LX, -LY);
  leg(0, LY);
  const farS = mk("path", { class: "nf" }, g);
  for (const x of [30, 50]) put(solid(g), box(P, front, x - 3, -4, x + 3, 4, 0, 3, 1, 0.5));
  const hullS = solid(g), cab = solid(g), nearS = mk("path", { class: "nf" }, g);
  hullS.sil.classList.add("hi");
  beam(LY);
  leg(LX, LY);

  const foot = rrect(20, -4, 62, 4, 4, 8), top = rrect(6, -13, 74, 13, 13, 8), inn = rrect(7.4, -11.6, 72.6, 11.6, 11.6, 8);
  const [cr, ci] = rings(16, -7, 30, 7, 2, 1);
  const sling = (a, s, z) => open([P(a, s * (LY - 3), HG - 6), P(a, s * 13.4, z + HH), P(a, s * 4.4, z), P(a, 0, z - 0.4)]);
  const h = spring(REST);
  let last = NaN;
  function draw(z) {
    if (Math.abs(z - last) < 1e-3) return;
    last = z;
    farS.setAttribute("d", SL.map((a) => sling(a, -1, z)).join(""));
    nearS.setAttribute("d", SL.map((a) => sling(a, 1, z)).join(""));
    put(hullS, { sil: poly(hull(ringAt(P, foot, z).concat(ringAt(P, top, z + HH)))), crease: open(ringAt(P, run(inn, front), z + HH)) });
    put(cab, prism(P, front, cr, ci, z + HH, z + HH + 7));
  }

  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(h.x); return m; });
  bag.add(B.unregister);

  // a fixed screen band over the gantry at rest: the higher the pointer, the higher the hull
  const yLo = P(LX / 2, 0, 0)[1] + 10, yHi = P(LX / 2, 0, HG)[1];
  function aim(t) {
    h.t = t == null ? REST : REST + (max - REST) * t;
    read.textContent = t == null ? "rest" : ((h.t - 3) / 4).toFixed(1) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => (Math.abs(sx - 200) > 140 || sy > yLo + 40 || sy < yHi - 30 ? aim(null) : aim(clamp((yLo - sy) / (yLo - yHi), 0, 1))),
    leave: () => aim(null),
  }));
  aim(null);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = MAX * v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "travelift",
  means: "A boat travel lift: a four-legged gantry on tyres whose two slings lift the hull off its blocks as the pointer rises.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[160, 232], [200, 169], [200, 106], null],
  mount,
});
