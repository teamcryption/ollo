/**
 * Rainwater harvesting: a gabled house with a gutter along its eave and a
 * downpipe running into a tank buried beside it, the ground cut away to show
 * the tank in section. The tank fills to the height of the pointer, and
 * brims when the pointer is up at the roof, rain falling the harder the fuller it asks. At rest it is nearly empty, the
 * water line bright. The slider is how full it may get.
 *
 * The pattern: a level following the pointer (spring).
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XE = 112, YE = 58, G = 54, HX0 = 8, HX1 = 70, HY0 = 6, HY1 = 50, EZ = G + 25, RZ = G + 46, OV = 4;
const TX0 = 22, TX1 = 102, TZ0 = 7, TZ1 = 42, DEEP = 15, REST = 0.14;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const S = 1.95, C = Cam(45, 0.5, S);
  fit(C, [[0, 0, 0], [XE, 0, 0], [0, YE, 0], [XE, YE, 0], [HX0, 28, RZ], [HX0, 28, RZ + 6]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, par = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const F = (x, z) => P(x, YE, z);
  box(0, 0, XE, YE, 1.5, 1, 0, G);
  // strata on the cut end
  let d = "";
  for (const [a, b, z] of [[4, 20, 40], [30, 52, 38], [8, 30, 24], [38, 54, 20], [14, 40, 9]]) d += seg(P(XE, a, z), P(XE, b, z - 1));
  for (const [a, b, z] of [[3, 14, 34], [5, 15, 17]]) d += seg(F(a, z), F(b, z));
  mk("path", { d, class: "nf lo" }, g);

  // the tank in section: wall, hollow, then the water inside it
  const rr = (e, r) => fillet([[TX0 + e, TZ0 + e], [TX1 - e, TZ0 + e], [TX1 - e, TZ1 - e], [TX0 + e, TZ1 - e]], [r, r, r, r], 6).map(([x, z]) => F(x, z));
  mk("path", { d: poly(rr(0, 9)), class: "sil" }, g);
  mk("path", { d: poly(rr(3, 6.5)), class: "nf" }, g);
  const back = mk("path", { class: "nf lo" }, g), body = mk("path", { class: "nf" }, g), top = mk("path", { class: "sil" }, g), waves = mk("path", { class: "nf" }, g);
  const ix0 = TX0 + 3, ix1 = TX1 - 3, iz0 = TZ0 + 3, iz1 = TZ1 - 3;

  // the manhole over the tank, then the house
  const tree = (x, y, h, r) => {
    const [cx, cy] = P(x, y, G + h + r * 0.5), q = [];
    mk("path", { d: seg(P(x, y, G), [cx, cy]), class: "nf" }, g);
    for (let i = 0; i < 60; i++) { const t = (i / 60) * Math.PI * 2, k = r * S * (1 + 0.06 * Math.sin(5 * t + 1)); q.push([cx + k * Math.cos(t), cy + k * 1.08 * Math.sin(t)]); }
    mk("path", { d: poly(q), class: "sil" }, g);
    mk("path", { d: seg([cx, cy + r * S], [cx, cy]) + seg([cx, cy + r * S * 0.5], [cx + r * S * 0.4, cy + r * S * 0.1]), class: "nf lo" }, g);
  };
  const wall = fillet([[HY0, G], [HY1, G], [HY1, EZ], [(HY0 + HY1) / 2, RZ - 2], [HY0, EZ]], [0.8, 0.8, 0.8, 1, 0.8]);
  mk("path", { d: poly(hull(wall.map(([y, z]) => P(HX0, y, z)).concat(wall.map(([y, z]) => P(HX1, y, z))))), class: "sil" }, g);
  mk("path", { d: seg(P(HX1 - 0.8, HY1 - 0.8, G + 1), P(HX1 - 0.8, HY1 - 0.8, EZ)), class: "nf lo" }, g);
  const fy = (x0, x1, z0, z1) => poly([P(x0, HY1, z0), P(x1, HY1, z0), P(x1, HY1, z1), P(x0, HY1, z1)]);
  const fx = (y0, y1, z0, z1) => poly([P(HX1, y0, z0), P(HX1, y1, z0), P(HX1, y1, z1), P(HX1, y0, z1)]);
  mk("path", { d: fy(30, 41, G + 0.6, G + 17) + fy(13, 24, G + 7, G + 17) + fy(47, 58, G + 7, G + 17) + fx(13, 24, G + 7, G + 17) + fx(32, 43, G + 7, G + 17) + fx(23, 33, G + 25, G + 34), class: "nf" }, g);
  mk("path", { d: seg(P(18.5, HY1, G + 7), P(18.5, HY1, G + 17)) + seg(P(52.5, HY1, G + 7), P(52.5, HY1, G + 17)) + seg(P(HX1, 18.5, G + 7), P(HX1, 18.5, G + 17)) + seg(P(HX1, 37.5, G + 7), P(HX1, 37.5, G + 17)), class: "nf lo" }, g);
  // the roof: two slopes with thickness; only the near slope and the gable edge show
  const ym = (HY0 + HY1) / 2, dz = (OV * (RZ - EZ)) / (HY1 - ym), x0 = HX0 - OV, x1 = HX1 + OV, yf = HY1 + OV, zf = EZ - dz, Tk = 3;
  const gable = [[HY0 - OV, zf], [ym, RZ], [yf, zf], [yf, zf + Tk], [ym, RZ + Tk], [HY0 - OV, zf + Tk]];
  mk("path", { d: poly(fillet(gable.map(([y, z]) => P(x1, y, z)), [1, 1, 1, 1, 1, 1])), class: "sil" }, g);
  mk("path", { d: poly(fillet([P(x0, ym, RZ + Tk), P(x1, ym, RZ + Tk), P(x1, yf, zf + Tk), P(x0, yf, zf + Tk)], [2, 2, 2, 2])), class: "sil" }, g);
  const sl = (x, t) => P(x, lerp(ym, yf, t), lerp(RZ, zf, t) + Tk);
  mk("path", { d: [0.25, 0.5, 0.75].map((t) => seg(sl(x0 + 2, t), sl(x1 - 2, t))).join(""), class: "nf lo" }, g);
  box(18, ym - 4, 27, ym + 5, 1, 0.8, RZ - 3, RZ + 12);
  // gutter along the eave; downpipe from its end, down the wall and on into the tank
  box(x0, yf - 1, x1, yf + 3.4, 1.6, 0.8, zf - 2, zf + 2);
  const pipe = (x, z0, z1) => mk("path", { d: poly(fillet([P(x - 1.7, YE, z0), P(x + 1.7, YE, z0), P(x + 1.7, YE, z1), P(x - 1.7, YE, z1)], [1, 1, 1, 1])), class: "sil" }, g);
  pipe(66, TZ1 - 7, zf - 2);
  for (const z of [G - 1, G + 13]) mk("path", { d: poly(fillet([F(63.2, z), F(68.8, z), F(68.8, z + 2.4), F(63.2, z + 2.4)], [0.8, 0.8, 0.8, 0.8])), class: "sil" }, g);
  box(84, 36, 97, 49, 6.5, 1.6, G, G + 3);
  tree(96, 14, 13, 10);

  // rain, in front of the eave and over the yard: more of it the fuller the pointer asks
  const rain = mk("path", { class: "nf" }, g), drops = [];
  for (let i = 0; i < 26; i++) { const r1 = (i * 0.618034) % 1, r2 = (i * 0.414214 + 0.3) % 1, r3 = (i * 0.732051 + 0.1) % 1; drops.push(i % 3 ? [lerp(-2, 70, r1), lerp(HY1 + OV + 3, YE + 6, r2), lerp(G + 8, RZ + 4, r3)] : [lerp(76, 112, r1), lerp(0, YE, r2), lerp(G + 6, G + 40, r3)]); }
  let last = NaN;
  function draw(v) {
    v = Math.round(v * 500) / 500;
    if (v === last) return;
    last = v;
    const z = lerp(iz0, iz1, v), dd = Math.min(DEEP, (iz1 - z) / 0.816), e = 3.2, zb = z + dd * 0.816;
    // how far the rounded corners pull the water's edge in at this height
    const inset = (h) => { const q = Math.max(0, 6.5 - Math.min(h - iz0, iz1 - h)); return 6.5 - Math.sqrt(Math.max(0, 42.25 - q * q)); };
    const a = inset(z), b = inset(zb), side = [];
    for (let i = 0; i <= 6; i++) { const h = lerp(z, zb, i / 6); side.push(F(ix1 - inset(h), h)); }
    top.setAttribute("d", poly([F(ix0 + a, z), ...side, F(Math.max(ix0 + a + dd, ix0 + b), zb)]));
    back.setAttribute("d", dd > DEEP - 0.01 ? seg(F(ix0 + DEEP, zb), F(ix0 + DEEP, iz1)) : "");
    let w = "";
    for (let k = 1; k < 12; k++) { const h = z - k * e; if (h > iz0 + 1.5) { const o = k % 2 ? 5 : 11; for (let x = ix0 + o; x < ix1 - 10; x += 12) w += seg(F(x, h), F(x + 7, h)); } }
    waves.setAttribute("d", w);
    body.setAttribute("d", seg(F(ix0 + a, z), F(ix1 - a, z)));
    const n = Math.round(clamp((v - REST) / (0.92 - REST), 0, 1) * drops.length);
    rain.setAttribute("d", drops.slice(0, n).map(([x, y, h]) => seg(P(x, y, h), P(x - 0.8, y + 0.8, h - 7))).join(""));
  }
  top.classList.add("hi");

  const lvl = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(lvl, dt); draw(lvl.x); return m; });
  bag.add(B.unregister);
  function move([sx, sy]) {
    if (sx < 40 || sx > 360 || sy < 14 || sy > 308) return leave();
    // the height under the pointer on the cut face, whose place never moves
    const o = F(0, 0), u = F(1, 0), w = F(0, 1), x = (sx - o[0]) / (u[0] - o[0]), z = (sy - o[1] - x * (u[1] - o[1])) / (w[1] - o[1]);
    lvl.t = clamp((z - iz0) / (iz1 - iz0), 0.05, 0.55 + 0.37 * reach);
    read.textContent = Math.round(lvl.t * 50) * 100 + " l";
    B.wake();
  }
  function leave() { lvl.t = REST; read.textContent = "rest"; B.wake(); }
  draw(REST); leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "rainwaterhouse",
  means: "A house whose gutter and downpipe feed a buried tank, cut open: the water rises to the height of the pointer.",
  rules: [1, 3, 5, 8],
  range: [0, 1, 1],
  tour: [[221, 285], [180, 220], [149, 111], null],
  mount,
});
