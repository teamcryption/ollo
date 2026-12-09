/**
 * Aircraft refueller: a hydrant dispenser truck, a low cab, a pump cabinet
 * on the deck and a railed platform on a scissor lift at the back, a hose
 * running from the cabinet up to it. The pointer's height over the truck
 * raises the platform toward a wing's edge, the higher the further; the
 * read-out is the litres the dispenser has metered. At rest the platform sits
 * a little raised and the cab beacon is bright. The slider is the lift's reach.
 *
 * The pattern: one part answering where the pointer stands (spring).
 */
const {
  Cam, clamp, facing, fit, lerp, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 34, DZ = 14, PX0 = 52, PX1 = 94, REST = 10, TOPH = 58, RAIL = 9;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-2, -2, 0], [98, W + 2, 0], [98, -2, 0], [-2, W + 2, 0], [PX0, 2, DZ + TOPH + 3 + RAIL], [PX1, W - 2, DZ + TOPH + 3 + RAIL], [4, W, 44]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const wheel = (cx, y, r) => {
    const pts = [];
    for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2; pts.push(P(cx + r * Math.cos(t), y, 8 + r * Math.sin(t))); }
    return poly(pts);
  };
  const block = (parent, x0, y0, x1, y1, r, b, z0, z1) => { const s = solid(parent), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // far wheels, cab, deck, cabinet
  for (const cx of [13, 66, 84]) mk("path", { d: wheel(cx, 0, 8), class: "lo" }, g);
  block(g, 0, 1, 24, W - 1, 6, 1.6, 7, 38);
  mk("path", { d: poly([P(3, W - 1, 25), P(17, W - 1, 25), P(17, W - 1, 34), P(6, W - 1, 34)]), class: "nf lo" }, g);
  const beacon = block(g, 8, 13, 15, 21, 2, 0.8, 38, 42);
  block(g, 24, 0, 98, W, 3, 1.4, 8, DZ);
  block(g, 27, 4, 46, W - 4, 3, 1.2, DZ, 36);
  mk("path", { d: seg(P(46, 10, 30), P(46, W - 10, 30)) + seg(P(46, 10, 20), P(46, W - 10, 20)), class: "nf lo" }, g);

  // the lift: hose, scissor arms, platform, rails; redrawn as it rises
  const hose = mk("path", { class: "nf" }, g);
  const arms = mk("path", { class: "nf lo" }, g);
  const plat = solid(g);
  const rail = mk("path", { class: "nf lo" }, g);
  for (const cx of [13, 66, 84]) {
    mk("path", { d: wheel(cx, W, 8), class: "sil" }, g);
    mk("path", { d: wheel(cx, W, 3), class: "nf lo" }, g);
  }

  const h = spring(REST);
  let last = NaN;
  function draw(z) {
    if (z === last) return;
    last = z;
    const zt = DZ + z;
    let d = "";
    for (const y of [3, W - 3]) d += seg(P(58, y, DZ), P(88, y, zt)) + seg(P(88, y, DZ), P(58, y, zt));
    arms.setAttribute("d", d);
    const [o, i] = rings(PX0, 2, PX1, W - 2, 3, 1.4);
    put(plat, prism(P, front, o, i, zt, zt + 3));
    const zr = zt + 3 + RAIL;
    rail.setAttribute("d", open([P(PX0 + 2, 3, zr), P(PX1 - 2, 3, zr), P(PX1 - 2, W - 3, zr)]) +
      [[PX0 + 2, 3], [PX1 - 2, 3], [PX1 - 2, W - 3], [(PX0 + PX1) / 2, 3]].map(([x, y]) => seg(P(x, y, zt + 3), P(x, y, zr))).join(""));
    const hp = [];
    for (let s = 0; s <= 12; s++) { const u = s / 12; hp.push(P(lerp(46, PX0, u), W - 7, lerp(26, zt + 1.5, u) - 6 * Math.sin(Math.PI * u))); }
    hose.setAttribute("d", open(hp));
  }
  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(h.x); return m; });
  bag.add(B.unregister);
  draw(REST);

  // the hit: a fixed box round the truck at its tallest; height from the deck's screen line
  const yLo = P(PX1, W, DZ)[1], yHi = P(PX0, 0, DZ + TOPH + 3 + RAIL)[1];
  const xL = P(-2, W + 2, 0)[0], xR = P(98, -2, 0)[0];
  let on = null;
  function setLift(t) {
    const live = t !== null;
    if (live !== on) { on = live; beacon.sil.classList.toggle("hi", !live); plat.sil.classList.toggle("hi", live); }
    h.t = live ? REST + t * reach * (TOPH - REST) : REST;
    read.textContent = live ? Math.round(t * reach * 240) * 10 + " L" : "rest";
    B.wake();
  }
  function move([sx, sy]) {
    if (sx < xL || sx > xR || sy < yHi - 10 || sy > yLo + 40) return setLift(null);
    setLift(clamp((yLo - sy) / (yLo - yHi), 0, 1));
  }
  setLift(null);
  bag.add(pointer(stage, { move, leave: () => setLift(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; if (on) B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "fueltruck",
  means: "An aircraft refueller whose railed platform rises on its scissor lift toward the wing as the pointer moves up.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[220, 200], [237, 168], [290, 100], null],
  mount,
});
