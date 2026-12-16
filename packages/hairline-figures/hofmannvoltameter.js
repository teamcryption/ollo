/**
 * Hofmann voltameter: three upright glass tubes joined at the foot, the
 * middle one crowned by a round reservoir, the two outer ones closed by
 * stopcocks and standing on their electrodes, all clamped to a rod on a base.
 * The pointer's height over the figure is how far the gas has pushed down:
 * the hydrogen column in the left tube grows down to it, the oxygen column on
 * the right grows half as far, and the reservoir's level rises. At rest a
 * little gas sits in both, the reservoir bright. The slider is how fast the levels follow.
 *
 * The pattern: one continuous value (a spring) read from the pointer's
 * height on screen, which never moves with the figure.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XT = 16, RT = 6, RC = 4, Z0 = 12, ZT = 98, ZC = 84, BZ = 101, BR = 10, GMAX = 66, REST = 16;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-30, -30, 0], [30, 30, 0], [30, -30, 0], [-30, 30, 0], [0, 0, BZ + BR + 2], [-XT, XT, ZT + 5], [XT, -XT, ZT + 5]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // a cylinder lying along the board's diagonal, as one hull
  const lying = (a, b, z, r) => {
    const pts = [];
    for (const [x, y] of [a, b]) for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2; pts.push(P(x + r * Math.cos(t) * 0.707, y + r * Math.cos(t) * 0.707, z + r * Math.sin(t))); }
    return poly(hull(pts));
  };

  // the rod and its clamp arm, behind the glass; the base
  put(solid(g), prism(P, front, disc(-14, -14, 2.2, 16), disc(-14, -14, 1.4, 16), 4, 92));
  mk("path", { class: "sil", d: lying([-14, -14], [-6, -6], 72, 1.6) }, g);
  mk("path", { class: "sil", d: lying([-6 - XT, -6 + XT], [-6 + XT, -6 - XT], 72, 1.6) }, g);
  put(solid(g), prism(P, front, circ(30, 48), circ(28, 48), 0, 4));
  for (const s of [-1, 1]) put(solid(g), prism(P, front, disc(s * XT, -s * XT, 2.2), disc(s * XT, -s * XT, 1.4), 4, Z0));
  mk("path", { class: "sil", d: lying([-XT, XT], [XT, -XT], Z0 + 4, 3.2) }, g);

  // the tubes, left to right: hydrogen, the reservoir, oxygen
  const side = (x, y) => {
    const s = solid(g);
    put(s, prism(P, front, disc(x, y, RT), disc(x, y, RT - 1), Z0, ZT));
    let ticks = "";
    for (let z = 24; z < ZT - 4; z += 8) ticks += seg(P(x + RT * 0.98, y + RT * 0.2, z), P(x + RT * 0.2, y + RT * 0.98, z));
    mk("path", { class: "nf lo", d: ticks }, s.g);
    put(solid(g), prism(P, front, disc(x, y, 2.4), disc(x, y, 1.5), ZT, ZT + 4));
    mk("path", { class: "nf sil", d: seg(P(x - 4, y - 4, ZT + 2), P(x + 4, y + 4, ZT + 2)) }, g);
    return { x, y, gas: mk("path", { class: "nf" }, s.g), lvl: mk("path", { class: "nf" }, s.g) };
  };
  const H = side(-XT, XT);
  put(solid(g), prism(P, front, disc(0, 0, RC), disc(0, 0, RC - 1), Z0, ZC + 8));
  const bulbPts = [];
  for (let i = -4; i <= 4; i++) { const t = (i / 4) * (Math.PI / 2); bulbPts.push(...ringAt(P, disc(0, 0, BR * Math.cos(t), 28), BZ + BR * Math.sin(t))); }
  const bulb = mk("path", { class: "sil", d: poly(hull(bulbPts.concat(ringAt(P, disc(0, 0, RC), ZC)))) }, g);
  const bulbLvl = mk("path", { class: "nf lo" }, g);
  const O = side(XT, -XT);

  const v = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function column(t, gas) {
    const lv = ZT - gas, pts = ringAt(P, disc(t.x, t.y, RT - 1.6), lv).concat(ringAt(P, disc(t.x, t.y, RT - 1.6), ZT - 1));
    t.gas.setAttribute("d", poly(hull(pts)));
    t.lvl.setAttribute("d", poly(ringAt(P, disc(t.x, t.y, RT - 0.6), lv)));
  }
  function draw(x) {
    if (x === last) return;
    last = x;
    column(H, x);
    column(O, x / 2);
    const lz = BZ - 6 + (x / GMAX) * 10, rr = Math.sqrt(Math.max(0, BR * BR - (lz - BZ) ** 2)) - 0.8;
    bulbLvl.setAttribute("d", poly(ringAt(P, disc(0, 0, rr, 28), lz)));
  }

  const B = register(stage, (dt) => { const m = stepS(v, dt); draw(v.x); return m; });
  bag.add(B.unregister);

  // the pointer's height over the figure, as the hydrogen level
  const yTop = P(-XT, XT, ZT)[1], yBot = P(-XT, XT, ZT - GMAX)[1], xm = P(0, 0, 0)[0];
  function setOver(p) {
    const on = p && Math.abs(p[0] - xm) < 110 && p[1] > yTop - 50 && p[1] < yBot + 60;
    v.t = on ? clamp((GMAX * (p[1] - yTop)) / (yBot - yTop), 4, GMAX) : REST;
    bulb.classList.toggle("hi", !on);
    H.lvl.classList.toggle("hi", !!on);
    read.textContent = on ? `${Math.round(v.t * 0.75)} ml` : "rest";
    B.wake();
  }
  setOver(null);
  bag.add(pointer(stage, { move: (p) => setOver(p), leave: () => setOver(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (x) => { v.k = 100 * x; v.c = 18 * Math.sqrt(x); }, destroy: bag.dispose };
}

hairline({
  name: "hofmannvoltameter",
  means: "A Hofmann voltameter: gas fills both side tubes down to the pointer's height, hydrogen twice as far as oxygen.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 110], [150, 200], [250, 150], null],
  mount,
});
