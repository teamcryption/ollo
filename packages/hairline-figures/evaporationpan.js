/**
 * Evaporation pan: a round open pan of water standing on a slatted wooden
 * stand, with a stilling well inside where the level is read. The pointer is
 * the day's sun: the further right along the pan, the more water has gone and
 * the lower the surface sits, the stilling well rising out of it. At rest the
 * pan is a little down, its water line bright. The slider is the pan's
 * response (a stiffer or softer spring).
 *
 * The pattern: a continuous level (terrain's spring); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, prism, proj, rings, ringAt, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 46, Z0 = 10, Z1 = 30, FULL = 27, LOW = 14, REST = 23, WX = -22, WY = -18, WR = 5.5;
const disc = (x, y, r, n = 56) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-R - 6, -R - 6, 0], [R + 6, R + 6, 0], [R + 6, -R - 6, 0], [-R - 6, R + 6, 0], [0, 0, Z1]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the stand: a low slatted platform, slats running along y
  for (let k = 0; k < 5; k++) {
    const x = -R - 4 + k * ((2 * R + 8) / 5);
    const [sr, si] = rings(x + 1, -R - 6, x + (2 * R + 8) / 5 - 1, R + 6, 2, 1);
    put(solid(g), prism(P, front, sr, si, 0, Z0));
  }
  // the pan: filled body, water line, then the front wall over the water
  const outer = disc(0, 0, R), lip = disc(0, 0, R - 1.6);
  const top = ringAt(P, outer, Z1), bot = ringAt(P, outer, Z0);
  mk("path", { class: "fo", d: poly(hull(top.concat(bot))) }, g);
  const water = mk("path", { class: "nf hi" }, g);
  const well = solid(g);
  const nearTop = ringAt(P, run(outer, front), Z1), nearBot = ringAt(P, run(outer, front), Z0);
  mk("path", { class: "fo", d: poly(nearTop.concat(nearBot.reverse())) }, g);
  mk("path", { class: "nf sil", d: poly(hull(top.concat(bot))) }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, lip, Z1)) }, g);

  const lv = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const h = Math.round(lv.x * 50) / 50;
    if (h === last) return;
    last = h;
    water.setAttribute("d", poly(ringAt(P, lip, h)));
    put(well, prism(P, front, disc(WX, WY, WR, 24), disc(WX, WY, WR - 1.2, 24), h, Z1 - 2));
  }
  const B = register(stage, (dt) => { const m = stepS(lv, dt); draw(); return m; });
  bag.add(B.unregister);

  const sx0 = P(-R, R, Z0)[0], sx1 = P(R, -R, Z0)[0];
  function set(t) {
    lv.t = t === null ? REST : lerp(FULL, LOW, t);
    read.textContent = t === null ? "rest" : `${Math.round(t * 12)} mm`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], Z0);
      set(Math.hypot(x, y) > R + 24 ? null : clamp((p[0] - sx0) / (sx1 - sx0), 0, 1));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { lv.k = 100 * v; lv.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "evaporationpan",
  means: "An open evaporation pan on its stand: the further right the pointer, the lower the water sits in the pan.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[130, 160], [258, 127], [320, 150], null],
  mount,
});
