/**
 * Slipway: a sloping concrete slipway running down into the water, two rails
 * along it, a winch house on the landing at its head, and a cradle trolley on
 * the rails carrying a small boat. The pointer along the ramp is where the
 * winch hauls the trolley to, on a spring; the cable shortens with it. At
 * rest the trolley waits near the water's edge, the boat bright. The slider
 * is how far up the winch can haul.
 *
 * The pattern: one part following a continuous input (spring); the hit is on
 * a fixed plane through the ramp, by world x.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, proj, rings, ringAt, rrect, run, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RL = 112, LAND = 16, H = 30, YW = 12, SREST = 88, SMIN = 36, TL = 15;
const zr = (u) => (u <= LAND ? H : 1 + (H - 1) * (1 - (u - LAND) / (RL - LAND)));
// a solid whose top and foot follow functions of x: the ramp, the trolley
const wedge = (P, front, x0, y0, x1, y1, zb, zt, r, b) => {
  const [o, i] = rings(x0, y0, x1, y1, r, b);
  return {
    sil: poly(hull(o.map((q) => P(q.u, q.v, zb(q.u))).concat(o.map((q) => P(q.u, q.v, zt(q.u)))))),
    crease: open(run(i, front).map((q) => P(q.u, q.v, zt(q.u)))),
  };
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[0, -YW, 0], [140, 30, 0], [140, -30, 0], [0, YW, 0], [SMIN - 22, -11, H + 22], [4, -8, H + 12]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the water at the ramp's foot, with a ripple or two
  mk("path", { class: "lo", d: poly(ringAt(P, rrect(96, -30, 140, 30, 10, 10), 0)) }, g);
  mk("path", { class: "nf dash", d: open([P(124, -20, 0), P(132, -20, 0)]) + open([P(118, 22, 0), P(130, 22, 0)]) }, g);
  // the ramp: flat landing at its head, then the slope down to the water
  put(solid(g), wedge(P, front, 0, -YW, RL, YW, () => 0, zr, 3, 1.4));
  mk("path", { class: "nf lo", d: [-6, 6].map((y) => open([P(LAND, y, H + 0.3), P(RL - 2, y, zr(RL - 2) + 0.3)])).join("") }, g);
  // the winch house on the landing, its drum facing down the ramp
  put(solid(g), wedge(P, front, 3, -8, 12, 8, () => H, () => H + 11, 2, 1));
  const drum = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; drum.push(P(12, 3.5 * Math.cos(a), H + 5 + 3.5 * Math.sin(a))); }
  mk("path", { class: "nf lo", d: poly(drum) }, g);

  const cable = mk("path", { class: "nf" }, g);
  const trol = solid(g), wheels = mk("path", { class: "nf" }, g), boat = solid(g), cab = solid(g);
  boat.sil.classList.add("hi");

  const s = spring(SREST);
  let last = NaN;
  function draw(x) {
    if (Math.abs(x - last) < 1e-3) return;
    last = x;
    const zt = zr(x - TL) + 4;
    cable.setAttribute("d", seg(P(12, 0, H + 5), P(x - TL, 0, zr(x - TL) + 2)));
    put(trol, wedge(P, front, x - TL, -9, x + TL, 9, (u) => zr(u) + 1.5, () => zt, 2, 1));
    let w = "";
    for (const wx of [x - 9, x + 9]) {
      const pts = [];
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; pts.push(P(wx + 3 * Math.cos(a), 9.2, zr(wx) + 3 + 3 * Math.sin(a))); }
      w += poly(pts);
    }
    wheels.setAttribute("d", w);
    const foot = rrect(x - 14, -4, x + 14, 4, 4, 8), top = rrect(x - 24, -11, x + 24, 11, 11, 8), inn = rrect(x - 22.6, -9.6, x + 22.6, 9.6, 9.6, 8);
    put(boat, { sil: poly(hull(ringAt(P, foot, zt).concat(ringAt(P, top, zt + 11)))), crease: open(ringAt(P, run(inn, front), zt + 11)) });
    put(cab, wedge(P, front, x - 2, -6, x + 12, 6, () => zt + 11, () => zt + 18, 2, 1));
  }

  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(s.x); return m; });
  bag.add(B.unregister);

  function aim(x) {
    const lo = SREST - (SREST - SMIN) * reach;
    s.t = x == null ? SREST : clamp(x, lo, SREST);
    read.textContent = x == null ? "rest" : ((zr(s.t - TL) - zr(SREST - TL)) / 5).toFixed(1) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, H / 2);
      return x < -40 || x > RL + 30 || Math.abs(y) > 56 ? aim(null) : aim(x);
    },
    leave: () => aim(null),
  }));
  aim(null);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "slipway",
  means: "A boat slipway: the winch at its head hauls the cradle trolley and its boat up the sloping ramp to the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[214, 230], [165, 149], [112, 92], null],
  mount,
});
