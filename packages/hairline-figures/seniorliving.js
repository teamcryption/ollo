/**
 * Assisted living home: a single-storey house under a hipped roof, wide
 * windows, a porch with a canopy and steps, a long access ramp with handrails,
 * and a garden of a planted bed, two benches and a tree. The pointer, held
 * along the ground beside the ramp, sets how far the ramp runs out: the
 * longer it is, the gentler the slope. At rest the ramp is short and bright.
 * The slider is the longest the ramp may run.
 *
 * The pattern: one continuous value on the ground plane, on a spring.
 */
const {
  Cam, circ, facing, fillet, fit, hull, poly, prism, proj, rings, ringAt, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZB = 2, W = 13, ZP = ZB + 5, RX = 62, LREST = 24, LMIN = 22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lmax = value;
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[-8, -8, 0], [136, -8, 0], [136, 88, 0], [-8, 88, 0], [36, 17, ZB + W + 14]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1, b = 0.9) => { const s = solid(par); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  const flat = (pts, r = 0.6) => poly(fillet(pts.map((p) => P(...p)), pts.map(() => r)));
  const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

  box(g, -8, -8, 136, 88, 0, ZB, 8, 2);
  mk("path", { class: "nf lo", d: seg(P(45, 52, ZB), P(45, 88, ZB)) + seg(P(51, 52, ZB), P(51, 88, ZB)) }, g);
  // the house and its hipped roof
  box(g, 0, 0, 72, 34, ZB, ZB + W, 1, 1);
  let win = "";
  for (const x of [5, 21]) win += flat([[x, 34, ZB + 3], [x + 12, 34, ZB + 3], [x + 12, 34, ZB + 10], [x, 34, ZB + 10]]) + seg(P(x + 6, 34, ZB + 3), P(x + 6, 34, ZB + 10));
  for (const y of [6, 20]) win += flat([[72, y, ZB + 3], [72, y + 9, ZB + 3], [72, y + 9, ZB + 10], [72, y, ZB + 10]]);
  mk("path", { class: "nf lo", d: win }, g);
  const hz = ZB + W, foot = [[-3, -3], [75, -3], [75, 37], [-3, 37]].map(([x, y]) => P(x, y, hz));
  const ridge = [P(18, 17, hz + 13), P(54, 17, hz + 13)], rh = hull(foot.concat(ridge));
  const roof = solid(g);
  roof.sil.setAttribute("d", poly(fillet(rh, rh.map(() => 1))));
  roof.cr.setAttribute("d", seg(P(18, 17, hz + 13), P(54, 17, hz + 13)) + seg(P(-2, 36, hz + 0.4), P(18, 17, hz + 13)) + seg(P(74, 36, hz + 0.4), P(54, 17, hz + 13)) + seg(P(74, -2, hz + 0.4), P(54, 17, hz + 13)));
  // the porch: door, canopy, platform and steps
  mk("path", { class: "nf", d: flat([[46, 34, ZP], [54, 34, ZP], [54, 34, ZB + 11], [46, 34, ZB + 11]]) }, g);
  box(g, 40, 34, 62, 46, ZB, ZP, 1, 0.8);
  box(g, 41, 34, 61, 43, ZB + 11.5, ZB + 12.8, 1, 0.6);
  box(g, 43, 46, 53, 49, ZB, ZB + 3.4, 0.8, 0.5);
  box(g, 43, 49, 53, 52, ZB, ZB + 1.7, 0.8, 0.5);
  // the garden: a planted bed, two benches, a tree
  box(g, 4, 46, 32, 54, ZB, ZB + 2.4, 2, 0.8);
  const shrub = [];
  for (const x of [9, 17, 25]) for (const [r, z] of [[3, 2.4], [2.4, 5], [1, 6.5]]) shrub.push(ringAt(P, disc(x, 50, r, 16), ZB + z));
  let sd = "";
  for (let i = 0; i < 3; i++) sd += poly(hull(shrub.slice(i * 3, i * 3 + 3).flat()));
  mk("path", { class: "nf", d: sd }, g);
  put(solid(g), prism(P, front, disc(26, 74, 1.4), disc(26, 74, 0.7), ZB, ZB + 10));
  const crown = [];
  for (const [r, z] of [[4.5, 8], [7, 12], [7, 16], [4, 20], [1.5, 22]]) crown.push(...ringAt(P, disc(26, 74, r), ZB + z));
  mk("path", { class: "sil", d: poly(hull(crown)) }, g);
  for (const [x, y] of [[6, 62], [6, 76]]) {
    mk("path", { class: "nf lo", d: seg(P(x + 1, y + 1.5, ZB), P(x + 1, y + 1.5, ZB + 4)) + seg(P(x + 11, y + 1.5, ZB), P(x + 11, y + 1.5, ZB + 4)) }, g);
    box(g, x - 1, y - 0.5, x + 1, y + 4, ZB + 4, ZB + 9, 0.6, 0.3);
    box(g, x, y, x + 12, y + 4, ZB + 4, ZB + 5.2, 0.6, 0.4);
  }
  // the ramp: a wedge from the porch down to the ground, with two handrails
  const railB = mk("path", { class: "nf lo" }, g), ramp = solid(g), railF = mk("path", { class: "nf" }, g);
  ramp.sil.classList.add("hi");
  function draw(L) {
    const x1 = RX + L, pts = [[RX, 37, ZB], [x1, 37, ZB], [x1, 47, ZB], [RX, 47, ZB], [RX, 37, ZP], [RX, 47, ZP]].map((p) => P(...p));
    const h = hull(pts);
    ramp.sil.setAttribute("d", poly(fillet(h, h.map(() => 0.8))));
    ramp.cr.setAttribute("d", seg(P(RX + 0.5, 46, ZP - 0.2), P(x1 - 1.5, 46, ZB + 0.2)));
    const rail = (y) => {
      let d = seg(P(RX, y, ZP + 5), P(x1, y, ZB + 5));
      for (let i = 0; i <= 3; i++) { const t = i / 3, x = lerp(RX + 1, x1 - 1, t), z = lerp(ZP, ZB, (x - RX) / L); d += seg(P(x, y, z), P(x, y, z + 5)); }
      return d;
    };
    railB.setAttribute("d", rail(37.6));
    railF.setAttribute("d", rail(46.4));
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  const sp = spring(LREST);
  let last = NaN;
  const B = register(stage, (dt) => {
    const moving = stepS(sp, dt);
    if (sp.x !== last) { draw(sp.x); last = sp.x; }
    return moving;
  });
  bag.add(B.unregister);

  function target([sx, sy]) {
    const [wx, wy] = unproj(C, sx, sy, ZB);
    if (wy < 22 || wy > 70 || wx < RX - 8 || wx > 140) return -1;
    return Math.max(LMIN, Math.min(lmax, wx - RX));
  }
  function setL(L) {
    sp.t = L < 0 ? LREST : L;
    read.textContent = L < 0 ? "rest" : (L / 10).toFixed(1) + " m";
    B.wake();
  }
  setL(-1);
  bag.add(pointer(stage, { move: (p) => setL(target(p)), leave: () => setL(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lmax = v; }, destroy: bag.dispose };
}

hairline({
  name: "seniorliving",
  means: "An assisted living home with a porch, garden and benches: the access ramp runs out as far as the pointer, its slope easing.",
  rules: [1, 3, 5, 8],
  range: [40, 56, 66],
  tour: [[225, 180], [250, 195], [270, 206], null],
  mount,
});
