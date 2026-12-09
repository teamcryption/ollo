/**
 * Floating dry dock: a U-shaped pontoon dock, a deck with two long side
 * walls, standing in the water with a small ship between its walls. The
 * pointer's height over the dock sets how far the dock deballasts: it rises
 * under the hull and lifts the ship clear of the waterline, on a spring. At
 * rest the dock lies low, its deck under water, the ship afloat, its hull
 * bright. The slider is how high the dock can rise.
 *
 * The pattern: one part following a continuous input (spring); anything
 * under the waterline is cut off at the water plane.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const REST = 4, MAX = 24, DRAFT = -4, WALL = 11, HH = 12;
const DX0 = 6, DX1 = 70, DW = 22, WT = 6;

// a solid from z0 to z1, cut at the water plane: foot and top rings may differ (a taper)
function cut(P, front, foot, top, inner, z0, z1) {
  if (z1 <= 0.2) return { sil: "", crease: "" };
  const t = z0 < 0 ? -z0 / (z1 - z0) : 0;
  const f = foot.map((q, i) => ({ ...q, u: lerp(q.u, top[i].u, t), v: lerp(q.v, top[i].v, t) }));
  return { sil: poly(hull(ringAt(P, f, Math.max(z0, 0)).concat(ringAt(P, top, z1)))), crease: open(ringAt(P, run(inner, front), z1)) };
}
const slab = (x0, y0, x1, y1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return [o, o, i]; };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = MAX * value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-14, -34, 0], [92, 34, 0], [92, -34, 0], [-14, 34, 0], [40, 0, DRAFT + MAX + HH + 16], [DX0, -DW, MAX - 9 + WALL]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the water: one flat plate, with a few ripples on it
  mk("path", { class: "lo", d: poly(ringAt(P, rrect(-14, -34, 92, 34, 14, 12), 0)) }, g);
  mk("path", { class: "nf dash", d: open([P(-6, 26, 0), P(10, 26, 0)]) + open([P(80, -26, 0), P(88, -26, 0)]) }, g);

  const pont = solid(g), farW = solid(g), shipG = mk("g", {}, g), nearW = solid(g);
  const hullS = solid(shipG), house = solid(shipG), funnel = solid(shipG);
  hullS.sil.classList.add("hi");
  const [pr, , pi] = slab(DX0, -DW, DX1, DW, 4, 1.4);
  const fw = slab(DX0, -DW, DX1, -DW + WT, 2, 1), nw = slab(DX0, DW - WT, DX1, DW, 2, 1);
  const hFoot = rrect(10, -5, 66, 5, 5, 8), hTop = rrect(-4, -13, 80, 13, 13, 8), hIn = rrect(-2.6, -11.6, 78.6, 11.6, 11.6, 8);
  const ho = slab(46, -7, 62, 7, 2, 1), fu = slab(36, -3, 41, 3, 2, 0.8);

  const lift = spring(REST);
  let last = NaN;
  function draw(l) {
    if (Math.abs(l - last) < 1e-3) return;
    last = l;
    const d = DRAFT - 4 + l, zb = Math.max(DRAFT, d), top = zb + HH;
    put(pont, cut(P, front, pr, pr, pi, d - 7, d));
    put(farW, cut(P, front, ...fw, d - 7, d + WALL));
    put(nearW, cut(P, front, ...nw, d - 7, d + WALL));
    put(hullS, cut(P, front, hFoot, hTop, hIn, zb, top));
    put(house, prism(P, front, ho[0], ho[2], top, top + 7));
    put(funnel, prism(P, front, fu[0], fu[2], top, top + 10));
  }

  const B = register(stage, (dt) => { const m = stepS(lift, dt); draw(lift.x); return m; });
  bag.add(B.unregister);

  // a fixed screen band over the dock at rest: the higher the pointer, the higher the dock
  const yLo = P(38, 0, 0)[1] + 20, yHi = P(38, 0, 48)[1];
  function aim(t) {
    lift.t = t == null ? REST : REST + (max - REST) * t;
    const up = Math.max(0, DRAFT - 4 + lift.t - DRAFT);
    read.textContent = t == null ? "rest" : (up / 4).toFixed(1) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => (Math.abs(sx - 200) > 140 || sy > yLo + 30 || sy < yHi - 30 ? aim(null) : aim(clamp((yLo - sy) / (yLo - yHi), 0, 1))),
    leave: () => aim(null),
  }));
  aim(null);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = MAX * v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "floatingdock",
  means: "A floating dry dock: as the pointer rises the dock rises under the ship, lifting its hull clear of the waterline.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[190, 195], [183, 127], [202, 75], null],
  mount,
});
