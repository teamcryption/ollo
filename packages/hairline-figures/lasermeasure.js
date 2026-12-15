/**
 * Laser measure: a handheld unit on a cradle at one end of a measured
 * floor strip, with its screen and keys on top, and an upright target plate
 * on a foot facing it. The pointer says where along the strip the plate
 * stands: it slides there, and the beam stretches or shortens to its
 * middle; the bar on the unit's screen follows. At rest the plate stands
 * part way, the beam bright. The slider is how far the plate travels for a
 * move of the pointer.
 *
 * The pattern: one part following on a track, a spring; the hit is on the
 * upright plane the beam lies in, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, open, poly, prism, proj, rings, ringAt, rrect, seg, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const L = 152, W = 50, F = 4, YC = W / 2, BZ = 24, T0 = 7, T1 = 76, REST = 52, TH = 4.5;
const UX0 = 96, UX1 = 148, UY0 = 11, UY1 = 39, UZ0 = 18, UZ1 = 30;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gain = value;
  const C = Cam(45, 0.5, 2.06);
  fit(C, [[0, 0, 0], [L, W, 0], [L, 0, 0], [0, W, 0], [T0, 5, 50], [UX0, UY0, UZ1]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the floor strip, its centre track and the marks along its near edge
  const [fr, fi] = rings(0, 0, L, W, 4, 1.6);
  put(solid(g), prism(P, front, fr, fi, 0, F));
  let marks = "";
  for (let x = 8, i = 0; x <= 92; x += 6, i++) marks += seg(P(x, W - 3.5, F), P(x, W - (i % 5 ? 6.5 : 10), F));
  mk("path", { class: "nf lo", d: marks }, g);

  // the target: foot, plate, and the rings on the face that looks at the unit
  const foot = solid(g), plate = solid(g);
  const aim = mk("path", { class: "nf" }, plate.g);
  const beam = mk("path", { class: "nf hi" }, g), spot = mk("circle", { r: 3, class: "dot" }, g);

  // the cradle and the unit, nearer than the beam's start
  const [cr, ci] = rings(UX0 + 8, YC - 9, UX1 - 8, YC + 9, 3, 1.4);
  put(solid(g), prism(P, front, cr, ci, F, UZ0));
  const unit = solid(g), [ur, ui] = rings(UX0, UY0, UX1, UY1, 6, 2);
  put(unit, prism(P, front, ur, ui, UZ0, UZ1));
  const flat = (ring) => poly(ringAt(P, ring, UZ1));
  const SX0 = UX0 + 6, SX1 = UX0 + 25, SY0 = UY0 + 5, SY1 = UY1 - 5;
  mk("path", { class: "nf", d: flat(rrect(SX0, SY0, SX1, SY1, 2, 4)) }, unit.g);
  const key = (x, y, r) => flat(circ(r, 20).map((q) => ({ ...q, u: q.u + x, v: q.v + y })));
  mk("path", { class: "nf lo", d: key(UX0 + 33, YC, 4) + key(UX0 + 43, YC - 7, 2.2) + key(UX0 + 43, YC, 2.2) + key(UX0 + 43, YC + 7, 2.2) +
    open([P(UX0 + 8, UY1, UZ0 + 4), P(UX1 - 8, UY1, UZ0 + 4)]) + open([P(UX0 + 8, UY1, UZ0 + 7.5), P(UX1 - 8, UY1, UZ0 + 7.5)]) }, unit.g);
  const bars = mk("path", { class: "nf" }, unit.g);

  const x = spring(REST);
  let last = NaN;
  function draw(t) {
    const [a, b] = rings(t - 7, YC - 14, t + TH + 9, YC + 14, 3, 1.2);
    put(foot, prism(P, front, a, b, F, F + 3));
    const [c, d] = rings(t, 5, t + TH, W - 5, 1.6, 1);
    put(plate, prism(P, front, c, d, F + 3, 46));
    const f = t + TH, ring = (r) => poly(circ(r, 36).map((q) => P(f, YC + q.u, BZ + q.v)));
    aim.setAttribute("d", ring(14) + ring(8));
    beam.setAttribute("d", seg(P(f, YC, BZ), P(UX0 + 1, YC, BZ)));
    place(spot, P(f, YC, BZ));
    // the screen: a long bar for the distance, two short lines under it
    const k = clamp((UX0 - f) / (UX0 - T0 - TH), 0.1, 1), y0 = SY1 - 3, y1 = SY0 + 3;
    bars.setAttribute("d", [0, 1, 2].map((i) => seg(P(SX0 + 5 + i * 4.5, y0, UZ1), P(SX0 + 5 + i * 4.5, y0 + (y1 - y0) * (i === 0 ? k : i === 1 ? 0.5 : 0.28), UZ1))).join(""));
  }

  const B = register(stage, (dt) => {
    const moving = stepS(x, dt);
    if (x.x !== last) { draw(x.x); last = x.x; }
    return moving;
  });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const c = Math.cos(C.az), s = Math.sin(C.az), wx = ((sx - C.ox) / C.S + YC * s) / c;
    if (wx < -20 || wx > L + 14 || sy < 20 || sy > 305) return leave();
    x.t = clamp(REST + (wx - TH / 2 - REST) * gain, T0, T1);
    read.textContent = ((UX0 - x.t - TH) * 0.08).toFixed(2) + " m";
    B.wake();
  }
  function leave() { x.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { gain = v; }, destroy: bag.dispose };
}

hairline({
  name: "lasermeasure",
  means: "A laser measure on a floor strip: the target plate slides to the pointer and the beam stretches to its middle.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.5],
  tour: [[110, 118], [191, 159], [150, 139], null],
  mount,
});
