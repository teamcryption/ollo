/**
 * Fire pump: a portable fire pump in its tubular carry frame, the engine
 * block on two skids, a fuel tank and cap on top, an outlet coupling on the
 * end, a pressure gauge on the front and a throttle lever beside the tank.
 * The pointer's place along the pump opens the throttle: the lever swings
 * and the gauge needle climbs, on a spring. At rest the engine idles, the
 * needle a little off its stop, bright. The slider is the top pressure.
 *
 * The pattern: a continuous read (spring on a level); the hit is the
 * pointer's screen x against the pump's rest box, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rad, rings, seg,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const X0 = -30, X1 = 30, Y1 = 18, ZT = 40, FZ = 60, FX = 35, REST = 0.16;
const GX = 8, GZ = 22, GR = 9, OZ = 22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value / 100, f = null;
  const C = Cam(45, 0.5, 2.25);
  const box = [[-38, -20, 0], [38, 20, 0], [38, -20, 0], [-38, 20, 0], [-FX, -16, FZ], [FX, 16, FZ]];
  fit(C, box, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the carry frame: a tube loop standing in y–z at each end
  const tube = (x) => {
    const pts = [[-16, 3]];
    for (let i = 0; i <= 6; i++) { const a = Math.PI - (i / 6) * Math.PI / 2; pts.push([-10 + 6 * Math.cos(a), FZ - 6 + 6 * Math.sin(a)]); }
    for (let i = 0; i <= 6; i++) { const a = Math.PI / 2 - (i / 6) * Math.PI / 2; pts.push([10 + 6 * Math.cos(a), FZ - 6 + 6 * Math.sin(a)]); }
    pts.push([16, 3]);
    return open(pts.map(([y, z]) => P(x, y, z)));
  };
  for (const y of [-14, 14]) { const [r, i] = rings(-38, y - 3, 38, y + 3, 3, 1); put(solid(g), prism(P, front, r, i, 0, 4)); }
  mk("path", { class: "nf sil", d: tube(-FX) }, g);
  // the engine block, the tank and its cap
  { const [r, i] = rings(X0, -18, X1, Y1, 8, 2); put(solid(g), prism(P, front, r, i, 4, ZT)); }
  { const [r, i] = rings(-24, -14, 4, 14, 7, 1.5); put(solid(g), prism(P, front, r, i, ZT, ZT + 10)); }
  { const [r, i] = rings(-14, -4, -6, 4, 4, 1); put(solid(g), prism(P, front, r, i, ZT + 10, ZT + 13)); }
  // the gauge on the front face: rim, scale ticks
  const gp = (a, r) => P(GX + r * Math.cos(a), Y1 + 0.1, GZ + r * Math.sin(a));
  const rim = [];
  for (let i = 0; i < 28; i++) rim.push(gp((i / 28) * Math.PI * 2, GR));
  let ticks = "";
  for (let i = 0; i <= 6; i++) { const a = rad(220 - (260 * i) / 6); ticks += seg(gp(a, GR - 2.6), gp(a, GR - 1)); }
  mk("path", { class: "nf", d: poly(rim) }, g);
  mk("path", { class: "nf lo", d: ticks }, g);
  const needle = mk("path", { class: "nf hi" }, g);
  // the outlet coupling on the near end, a short barrel along x
  const ring = (x, r) => { const o = []; for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; o.push(P(x, r * Math.cos(a), OZ + r * Math.sin(a))); } return o; };
  put(solid(g), { sil: poly(hull(ring(X1, 6.5).concat(ring(FX - 1, 6.5)))), crease: poly(ring(FX - 1, 4.5)) });
  mk("path", { class: "nf sil", d: tube(FX) }, g);
  mk("path", { class: "nf sil", d: seg(P(-FX, 0, FZ), P(FX, 0, FZ)) }, g);
  // the throttle: a boss on the block's top and a lever swinging in x–y
  { const [r, i] = rings(15, 1, 21, 7, 3, 1); put(solid(g), prism(P, front, r, i, ZT, ZT + 2)); }
  const lever = mk("path", { class: "nf" }, g);

  const sp = spring(REST);
  let last = NaN;
  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    const v = clamp(sp.x, 0, 1), a = rad(220 - 260 * v);
    needle.setAttribute("d", seg(gp(a + Math.PI, 2), gp(a, GR - 1.8)));
    const phi = rad(160 - 130 * v), ex = 18 + 12 * Math.cos(phi), ey = 4 + 12 * Math.sin(phi);
    const knob = [];
    for (let i = 0; i < 12; i++) { const b = (i / 12) * Math.PI * 2; knob.push(P(ex + 1.8 * Math.cos(b), ey + 1.8 * Math.sin(b), ZT + 3)); }
    lever.setAttribute("d", seg(P(18, 4, ZT + 2.5), P(ex, ey, ZT + 3)) + poly(knob));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const sc = box.map((q) => P(...q));
  const x0 = Math.min(...sc.map((q) => q[0])) - 20, x1 = Math.max(...sc.map((q) => q[0])) + 20;
  const y0 = Math.min(...sc.map((q) => q[1])) - 20, y1 = Math.max(...sc.map((q) => q[1])) + 20;
  function retarget() {
    const v = f === null ? REST : 0.06 + f * (top - 0.06);
    sp.t = v;
    read.textContent = f === null ? "rest" : `${(v * 10).toFixed(1)} bar`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      f = sx < x0 || sx > x1 || sy < y0 || sy > y1 ? null : clamp((sx - x0 - 20) / (x1 - x0 - 40), 0, 1);
      retarget();
    },
    leave: () => { f = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { top = v / 100; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "firepump",
  means: "A portable fire pump in its carry frame: the throttle opens toward the pointer's side and the gauge needle climbs.",
  rules: [1, 3, 5, 8],
  range: [40, 70, 100],
  tour: [[171, 160], [210, 190], [248, 203], null],
  mount,
});
