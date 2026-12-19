/**
 * Langendorff apparatus: a heavy stand on a base, its clamp holding a glass
 * reservoir of perfusate high up, a stem down to the jacketed heart chamber,
 * and a collecting beaker on the base under the drip. The pointer is how
 * high the reservoir is filled: the higher it reaches up the stand, the
 * higher the reservoir rides on its clamp, the fuller it stands, and the more
 * drops hang on the drip.
 * At rest the reservoir sits low and nearly empty, its surface bright. The slider is how
 * quickly the level follows.
 *
 * The pattern: a continuous value from the pointer's height (terrain's
 * spring); the hit is a fixed band of the screen, taken at rest.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, ringAt,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const JX = 8, JR = 25, J0 = 66, J1 = 114, RISE = 20, CH = [40, 58], DROPS = [33, 27, 21], REST = 0.12;
const disc = (x, y, r, n = 44) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-40, -32, 0], [40, 32, 0], [40, -32, 0], [-40, 32, 0], [JX - JR, 0, J1 + RISE + 4], [JX + JR, 0, J1 + RISE + 4], [-35, 0, 140]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const cyl = (s, r, z0, z1, b = 1.2) => put(s, prism(P, front, disc(JX, 0, r), disc(JX, 0, r - b), z0, z1));

  box(-40, -32, 40, 32, 0, 6, 5, 2);
  box(-40, -6, -30, 6, 6, 140, 4, 1.5);
  const clampArm = solid(g);
  cyl(solid(g), 13, 6, 20, 1.5);
  mk("path", { d: poly(ringAt(P, disc(JX, 0, 11.5), 20)), class: "nf lo" }, g);
  const drops = DROPS.map((z) => { const el = mk("ellipse", { rx: 1.6, ry: 1.6, class: "dot off" }, g); const [x, y] = P(JX, 0, z); el.setAttribute("cx", x); el.setAttribute("cy", y); return el; });
  cyl(solid(g), 9, CH[0], CH[1], 1.5);
  const stem = solid(g), foot = solid(g);
  const liquid = solid(g), surf = mk("path", { class: "nf hi" }, g);
  const glass = mk("path", { class: "nf sil" }, g), rim = mk("path", { class: "nf" }, g);
  const lv = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    if (lv.x === last) return;
    last = lv.x;
    const h = lv.x * RISE, a = J0 + h, b = J1 + h, z = a + 5 + lv.x * (b - a - 8);
    const [co, ci] = rings(-31, -3.5, JX - JR + 2, 3.5, 2, 1);
    put(clampArm, prism(P, front, co, ci, b - 14, b - 8));
    cyl(stem, 2.5, CH[1], a, 0.8);
    cyl(foot, JR, a, a + 4, 1.5);
    put(liquid, prism(P, front, disc(JX, 0, JR - 1.5), disc(JX, 0, JR - 1.6), a + 4, z));
    glass.setAttribute("d", poly(hull(ringAt(P, disc(JX, 0, JR), a + 4).concat(ringAt(P, disc(JX, 0, JR), b)))));
    rim.setAttribute("d", poly(ringAt(P, disc(JX, 0, JR), b)));
    surf.setAttribute("d", poly(ringAt(P, disc(JX, 0, JR - 1.5), z)));
    drops.forEach((el, i) => el.setAttribute("class", lv.x > 0.08 + i * 0.3 ? "dot" : "dot off"));
  }

  const B = register(stage, (dt) => { const m = stepS(lv, dt); draw(); return m; });
  bag.add(B.unregister);

  const yb = P(JX, 0, CH[0])[1], yt = P(JX, 0, J1)[1], xm = P(JX, 0, J0)[0];
  function aim(p) {
    const on = p && Math.abs(p[0] - xm) < 80 && p[1] > yt - 30 && p[1] < yb + 50;
    lv.t = on ? clamp((yb - p[1]) / (yb - yt), 0, 1) : REST;
    read.textContent = on ? Math.round(lv.t * 250) + " ml" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { lv.k = 100 * v; lv.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "langendorff",
  means: "A Langendorff apparatus: the reservoir rises and fills toward the pointer and more drops hang on the drip into the beaker.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[210, 79], [210, 140], [210, 190], null],
  mount,
});
