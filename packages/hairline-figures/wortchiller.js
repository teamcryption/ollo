/**
 * Wort chiller: a brew kettle, open at the top, and a copper immersion coil
 * hanging in it on its two hoses, which run out over the rim and down to the
 * floor. The pointer's height over the figure sets the depth: the coil
 * lowers into the kettle toward the pointer, on a spring. At rest it hangs
 * half in, bright. The slider is how deep it may go.
 *
 * The pattern: one part on a continuous input (spring), hit on fixed bands.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, proj, ringAt, run, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const R = 20, KH = 34, B = 2, CR = 12, CH = 16, TURNS = 5.5, REST = 0.3, HX = R + 8;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value / 100;
  const C = Cam(45, 0.5, 3.5);
  const TOPZ = KH + 4 + CH + 12;
  fit(C, [[-R, -R, 0], [R, R, 0], [HX + 6, -R, 0], [-R, R, 0], [0, 0, TOPZ], [HX, 3, TOPZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const ring = circ(R, 48), inner = circ(R - B, 48);
  const fr = run(ring, front), fi = run(inner, front);
  const top = ringAt(P, fr, KH), base = ringAt(P, fr, 0);
  // the kettle's back and far rim, then what hangs inside, then the near wall over it
  mk("path", { class: "sil", d: poly(hull(ringAt(P, ring, 0).concat(ringAt(P, ring, KH)))) }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(inner, (s) => !front(s)), KH)) }, g);
  const coil = mk("path", { class: "nf sil hi" }, g), rise = mk("path", { class: "nf" }, g);
  mk("path", { class: "fo", d: poly(ringAt(P, fi, KH).concat([top[top.length - 1]], base.slice().reverse(), [top[0]])) }, g);
  mk("path", { class: "nf sil", d: open([top[0]].concat(base, [top[top.length - 1]])) }, g);
  mk("path", { class: "nf", d: open(top) }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, fi, KH)) }, g);
  const hose = mk("path", { class: "nf" }, g);

  const L = (a) => open(a.map((p) => P(...p)));
  let last = NaN;
  function draw(d) {
    if (d === last) return;
    last = d;
    const zb = lerp(KH + 4, 14, d), H = Math.max(zb + CH + 12, KH + 8), pts = [];
    for (let i = 0; i <= 132; i++) {
      const t = i / 132, a = t * TURNS * 2 * Math.PI;
      pts.push(P(CR * Math.cos(a), CR * Math.sin(a), zb + t * CH));
    }
    coil.setAttribute("d", open(pts));
    rise.setAttribute("d", L([[CR, 0, zb], [3, -3, zb + 3], [3, -3, H]]) + L([[-CR, 0, zb + CH], [-CR, 0, H - 4], [-CR + 4, 3, H]]));
    hose.setAttribute("d",
      L([[3, -3, H], [HX - 4, -3, H], [HX, -3, H - 4], [HX, -3, 4], [HX + 6, -3, 0.5]]) +
      L([[-CR + 4, 3, H], [HX - 4, 3, H], [HX, 3, H - 4], [HX, 3, 4], [HX + 6, 3, 0.5]]));
  }

  const sp = spring(REST);
  const loop = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(loop.unregister);
  draw(REST);

  // the hit: fixed screen bands, the pointer's height sets the depth
  const yT = P(0, 0, TOPZ)[1], yB = P(0, 0, 8)[1], yMax = P(R, R, 0)[1] + 12;
  const xL = P(-R, R, 0)[0] - 12, xR = P(HX + 6, -R, 0)[0] + 12;
  function want([sx, sy]) {
    if (sx < xL || sx > xR || sy < yT - 24 || sy > yMax) return null;
    return clamp((sy - yT) / (yB - yT), 0, 1);
  }
  function aim(t) {
    if (t === null) { sp.t = REST; read.textContent = "rest"; }
    else { const d = t * reach; sp.t = d; read.textContent = Math.round(lerp(96, 18, d)) + "°C"; }
    loop.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(want(p)), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v / 100; }, destroy: bag.dispose };
}

hairline({
  name: "wortchiller",
  means: "A copper wort chiller over a brew kettle: the coil lowers on its hoses into the kettle toward the pointer.",
  rules: [1, 3, 5, 6, 8],
  range: [30, 80, 100],
  tour: [[183, 60], [212, 153], [200, 250], null],
  mount,
});
