/**
 * Cone crusher: a round crusher housing on a steel frame, a flared feed
 * hopper on top and the mantle's cone rising out of it, with crushed rock
 * spilled beside the frame. The mantle swings toward the pointer, so the gap
 * between mantle and bowl closes on that side; the farther out the pointer,
 * the tighter the gap and the smaller the rocks. At rest the mantle sits a
 * little off centre, bright. The slider is the mantle's throw.
 *
 * The pattern: a continuous aim (spotlights' spring, on an offset); the hit
 * is on the hopper rim's plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, fillet, hull, open, poly, prism, proj, rings, ringAt, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Z0 = 12, Z1 = 36, Z2 = 56, ZA = 80, RH = 19, RF = 17, RT = 30, RI = 28.6, RM = 19, REST = [-2, 1.5];
const ROCKS = [[34, -18, 1.1], [47, -12, 0.8], [36, -4, 1.3], [49, 2, 0.9], [35, 10, 1], [47, 16, 0.7], [33, 24, 1.2]]
  .sort((a, b) => a[0] + a[1] - b[0] - b[1]);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let throwMax = value;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-30, -30, Z2], [30, 30, Z2], [-24, 24, 0], [24, -24, 0], [55, 30, 0], [40, -30, 0], [0, 0, ZA + 2]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the frame: a low steel box with a window cut in each face we see
  const [fr, fi] = rings(-24, -24, 24, 24, 4, 1.4);
  const frame = solid(g);
  put(frame, prism(P, front, fr, fi, 0, Z0));
  const win = (pts) => poly(fillet(pts.map((p) => P(...p)), [1.5, 1.5, 1.5, 1.5], 3));
  mk("path", { class: "nf lo", d: win([[24, -15, 3], [24, 15, 3], [24, 15, 9], [24, -15, 9]]) + win([[-15, 24, 3], [15, 24, 3], [15, 24, 9], [-15, 24, 9]]) }, frame.g);

  // the housing, then the hopper flaring out above it, its open rim seen whole
  put(solid(g), prism(P, front, circ(RH, 48), circ(RH - 1.2, 48), Z0, Z1));
  const hop = solid(g);
  hop.sil.setAttribute("d", poly(hull(ringAt(P, circ(RF, 48), Z1).concat(ringAt(P, circ(RT, 48), Z2)))));
  hop.cr.setAttribute("d", poly(ringAt(P, circ(RI, 64), Z2)));
  hop.cr.classList.add("lo", "nf");

  // the mantle: a cone standing in the rim, its foot offset toward the closed side
  const mantle = solid(g);
  mantle.sil.classList.add("hi");
  mantle.cr.classList.add("lo", "nf");
  const rocks = ROCKS.map(() => solid(g));
  const ex = spring(REST[0]), ey = spring(REST[1]);
  let lastKey = "", over = false;

  const gapOf = (x, y) => RI - RM - Math.hypot(x, y);
  function draw() {
    const key = ex.x.toFixed(2) + "," + ey.x.toFixed(2);
    if (key === lastKey) return;
    lastKey = key;
    const foot = circ(RM, 48).map((q) => P(ex.x + q.u, ey.x + q.v, Z2));
    const apex = [P(ex.x * 0.5 - 1.5, ey.x * 0.5 - 1.5, ZA), P(ex.x * 0.5 + 1.5, ey.x * 0.5 + 1.5, ZA)];
    mantle.sil.setAttribute("d", poly(hull(foot.concat(apex))));
    const band = run(circ(RM * 0.7, 48), front).map((q) => P(ex.x * 0.85 + q.u, ey.x * 0.85 + q.v, Z2 + 4.5));
    mantle.cr.setAttribute("d", open(band));
    const size = 1 + gapOf(ex.x, ey.x) * 0.4;
    ROCKS.forEach(([x, y, f], i) => {
      const s = size * f;
      const [r, ri] = rings(x - s, y - s * 0.85, x + s, y + s * 0.85, s * 0.6, Math.min(0.6, s * 0.3));
      put(rocks[i], prism(P, front, r, ri, 0, s * 1.1));
    });
  }

  const B = register(stage, (dt) => { const a = stepS(ex, dt), b = stepS(ey, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function aim(e) {
    ex.t = e[0]; ey.t = e[1];
    read.textContent = over ? Math.round(gapOf(e[0], e[1]) * 6) + " mm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, Z2), r = Math.hypot(x, y);
      over = r < 70;
      if (!over) return aim(REST);
      const m = throwMax * clamp(r / 26, 0.3, 1) / (r || 1);
      aim([x * m, y * m]);
    },
    leave: () => { over = false; aim(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  aim(REST);
  return { set: (v) => { throwMax = clamp(v, 3, 7.5); }, destroy: bag.dispose };
}

hairline({
  name: "conecrusher",
  means: "A cone crusher: the mantle swings toward the pointer, closing the gap on that side, and the rocks below come out smaller.",
  rules: [1, 3, 5, 8],
  range: [4, 6, 7.5],
  tour: [[182, 131], [150, 100], [236, 104], null],
  mount,
});
