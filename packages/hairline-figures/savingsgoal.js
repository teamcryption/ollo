/**
 * Savings goal: a tall thermometer gauge on a plinth, a coin bulb at its
 * foot, a tube of two rails and a cap with a scale on its back plate, and a
 * column of coins stacked inside it; beside it, the goal, a gift box tied
 * with ribbon and a bow. The pointer's height along the tube sets the level:
 * coins stack up or come off to meet it. At rest the tube is a little under
 * half full, its top coin bright. The slider is the resting level.
 *
 * The pattern: one continuous value on a spring; the hit is a fixed band
 * along the tube, read by height.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 28, CH = 3.2, CX = 20, CY = 17, Z0 = 16, ZT = Z0 + N * CH;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let restLv = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-10, -2, 0], [88, 42, 0], [88, -2, 0], [-10, 42, 0], [CX, 6, ZT + 10]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };

  box(-10, -2, 88, 42, 0, 4, 6, 2);
  // the back plate with its scale, then the coin bulb and the far rail
  const plate = box(6, 3, 34, 8, 4, ZT + 6, 2.4, 1);
  let ticks = "";
  for (let i = 0; i <= 10; i++) { const z = Z0 + (i / 10) * N * CH, w = i % 5 === 0 ? 6 : 3; ticks += seg(P(7, 8, z), P(7 + w, 8, z)) + seg(P(33 - w, 8, z), P(33, 8, z)); }
  mk("path", { class: "nf lo", d: ticks }, plate.g);
  put(solid(g), prism(P, front, disc(CX, CY, 14, 40), disc(CX, CY, 12.5, 40), 4, Z0));
  put(solid(g), prism(P, front, disc(8, CY, 1.7, 12), disc(8, CY, 1, 12), Z0, ZT + 2));

  // the coins: one solid each, shown up to the level
  const coins = [];
  for (let i = 0; i < N; i++) {
    const s = solid(g), dx = [0.5, -0.4, 0.2, -0.6, 0.3][i % 5], z = Z0 + i * CH;
    coins.push({ s, paths: prism(P, front, disc(CX + dx, CY, 9), disc(CX + dx, CY, 7.6), z + 0.2, z + CH) });
  }
  put(solid(g), prism(P, front, disc(32, CY, 1.7, 12), disc(32, CY, 1, 12), Z0, ZT + 2));
  box(5, 3, 35, 21, ZT + 2, ZT + 6, 3, 1.2);

  // the goal: a gift box, ribbon round it and a bow on the lid
  const gift = box(52, 8, 80, 36, 4, 28, 1.6, 1);
  const lid = box(50, 6, 82, 38, 28, 34, 1.6, 1);
  mk("path", { class: "nf lo", d: seg(P(66, 36, 4), P(66, 36, 28)) + seg(P(80, 22, 4), P(80, 22, 28)) }, gift.g);
  mk("path", { class: "nf lo", d: seg(P(66, 38, 28), P(66, 38, 34)) + seg(P(82, 22, 28), P(82, 22, 34)) + seg(P(50, 22, 34), P(82, 22, 34)) + seg(P(66, 6, 34), P(66, 38, 34)) }, lid.g);
  for (const s of [-1, 1]) {
    const loop = [];
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; loop.push(P(66 + s * (5 + 4.5 * Math.cos(a)), 22 - s * (5 + 4.5 * Math.cos(a)) * 0.3, 38 + 3.5 * Math.sin(a))); }
    mk("path", { d: poly(hull(loop)) }, g);
  }
  put(solid(g), prism(P, front, disc(66, 22, 2.2, 12), disc(66, 22, 1.4, 12), 34, 37));

  const sp = spring(restLv * N);
  let shown = -1;
  function draw(lv) {
    const n = clamp(Math.round(lv), 1, N);
    if (n === shown) return;
    shown = n;
    coins.forEach((c, i) => {
      c.s.sil.setAttribute("d", i < n ? c.paths.sil : "");
      c.s.cr.setAttribute("d", i < n ? c.paths.crease : "");
      c.s.sil.classList.toggle("hi", i === n - 1);
    });
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const y0 = P(CX, CY, Z0)[1], y1 = P(CX, CY, ZT)[1], xs = P(CX, CY, Z0)[0];
  function aim(p) {
    let lv = -1;
    if (p && Math.abs(p[0] - xs) < 34 && p[1] < y0 + 16 && p[1] > y1 - 16) lv = clamp((y0 - p[1]) / (y0 - y1), 0.04, 1);
    sp.t = (lv < 0 ? restLv : lv) * N;
    read.textContent = lv < 0 ? "rest" : Math.round(lv * 100) + "%";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { restLv = v; aim(null); }, destroy: bag.dispose };
}

hairline({
  name: "savingsgoal",
  means: "A savings thermometer of stacked coins beside a gift: the pointer's height along the tube sets how full of coins it is.",
  rules: [1, 3, 5, 6],
  range: [0.08, 0.16, 0.6],
  tour: [[178, 180], [178, 120], [178, 66], null],
  mount,
});
