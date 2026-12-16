/**
 * Energy rating: a house cut as a thick plaque, roof, eaves and chimney,
 * standing on a base, with the seven bars of an energy label stepped down
 * its front, shortest at the top. The pointer picks a bar by its height on
 * the plaque and draws it out: the bar runs to the pointer and stands off
 * the wall, and its neighbours follow less with distance. At rest the bars
 * keep their steps, the second one bright. The slider is how far the bars
 * beside it follow.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 7, FAV = 1, WX = 92, WT = 8, FOOT = 5, EAVE = 68, APEX = 108, BX = 8, BH = 6.4, GAP = 8.6, B0 = 9, FAR = 124;
const REST = Array.from({ length: N }, (_, k) => 22 + k * 8.5);
const zOf = (k) => B0 + (N - 1 - k) * GAP;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let soft = value;
  const C = Cam(45, 0.5, 1.98);
  fit(C, [[-12, -14, 0], [128, -14, 0], [-12, 30, 0], [128, 30, 0], [WX / 2, 0, APEX + 2]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);

  { const [r, i] = rings(-12, -14, 128, 30, 7, 1.6); put(solid(g), prism(P, front, r, i, 0, FOOT)); }
  // the plaque: chimney, wall, then the roof with its eaves
  const slab = (pts, rr, y0, y1) => {
    const f = fillet(pts, rr, 4), el = solid(g), at = (y) => f.map(([x, z]) => P(x, y, z));
    put(el, { sil: poly(hull(at(y0).concat(at(y1)))), crease: "" });
    return el;
  };
  slab([[66, 74], [66, 108], [77, 108], [77, 74]], [0, 1, 1, 0], 0, WT);
  mk("path", { class: "nf lo", d: seg(P(66, WT, 103), P(77, WT, 103)) }, g);
  slab([[0, FOOT], [0, EAVE + 2], [WX, EAVE + 2], [WX, FOOT]], [1, 0, 0, 1], 0, WT);
  const roof = slab([[-9, EAVE], [WX / 2, APEX], [WX + 9, EAVE]], [2.5, 3, 2.5], -2, WT + 3);
  mk("path", { class: "nf lo", d: poly(fillet([[-2, EAVE + 2.5], [WX / 2, APEX - 4], [WX + 2, EAVE + 2.5]], [1, 2, 1], 4).map(([x, z]) => P(x, WT + 3, z))) }, roof.g);
  // an attic window in the gable
  const c = [];
  for (let i = 0; i < 28; i++) { const t = (i / 28) * Math.PI * 2; c.push(P(WX / 2 + 6.5 * Math.cos(t), WT + 3, 83 + 6.5 * Math.sin(t))); }
  mk("path", { class: "nf lo", d: poly(c) + seg(c[0], c[14]) + seg(c[7], c[21]) }, roof.g);

  // the bars, from the foot up, each lying on the wall
  const bars = REST.map((len, k) => ({ k, el: null, dots: null, l: spring(len), d: spring(5), last: "" }));
  for (let k = N - 1; k >= 0; k--) { bars[k].el = solid(g); bars[k].dots = mk("path", { class: "nf lo" }, bars[k].el.g); }
  roof.g.parentNode.appendChild(roof.g);
  function draw(b) {
    const l = b.l.x, d = b.d.x, key = l.toFixed(2) + "," + d.toFixed(2);
    if (key === b.last) return;
    b.last = key;
    const z = zOf(b.k), [r, i] = rings(BX, WT, BX + l, WT + d, 1.6, 0.8);
    put(b.el, prism(P, front, r, i, z, z + BH));
    b.dots.setAttribute("d", open([P(BX + 3.5, WT + d, z + 1.8), P(BX + 3.5, WT + d, z + BH - 1.8)]) + open([P(BX + 5.5, WT + d, z + 1.8), P(BX + 5.5, WT + d, z + BH - 1.8)]));
  }

  const B = register(stage, (dt) => {
    let moving = false;
    for (const b of bars) { const m = stepS(b.l, dt), n = stepS(b.d, dt); draw(b); if (m || n) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  /** The pointer on the wall's own plane, which never moves. */
  const O = P(0, WT, 0), ex = P(1, WT, 0), ez = P(0, WT, 1);
  function wall([sx, sy]) {
    const x = (sx - O[0]) / (ex[0] - O[0]);
    return [x, (sy - O[1] - x * (ex[1] - O[1])) / (ez[1] - O[1])];
  }
  function aim(p) {
    let a = -1, x = 0;
    if (p) { const q = wall(p); x = q[0]; if (x > -14 && x < FAR + 14 && q[1] > -12 && q[1] < APEX) a = clamp(N - 1 - Math.round((q[1] - B0 - BH / 2) / GAP), 0, N - 1); }
    for (const b of bars) {
      const n = Math.abs(b.k - a), f = a < 0 ? 0 : Math.exp((-n * n) / (2 * soft * soft));
      const want = clamp(Math.max(x - BX, REST[a] + 26), 0, FAR - BX);
      b.l.t = a < 0 ? REST[b.k] : Math.max(REST[b.k], REST[b.k] + (want - REST[b.k]) * f);
      b.d.t = 5 + 11 * f;
      b.el.sil.classList.toggle("hi", b.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : "grade " + "ABCDEFG"[a];
    B.wake();
  }
  for (const b of bars) draw(b);
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { soft = v; }, destroy: bag.dispose };
}

hairline({
  name: "energyhouse",
  means: "A house-shaped energy label with seven stepped bars: the one at the pointer runs out to it, its neighbours less.",
  rules: [1, 3, 5, 6],
  range: [0.6, 1.3, 2.2],
  tour: [[287, 170], [259, 196], [287, 258], null],
  mount,
});
