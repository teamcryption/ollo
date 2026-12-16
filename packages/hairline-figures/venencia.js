/**
 * Venencia: a sherry cask lying on a plank, hooped, with its bung hole on
 * top, and a venencia standing in the hole: a long rod with a small cup at
 * its foot and a hook at its head. The pointer's height sets the dip: the
 * rod lowers the cup through the bung into the cask and lifts it back out,
 * on a spring. At rest the cup hangs just above the hole, bright. The slider
 * is how deep it may dip.
 *
 * The pattern: one part on a continuous input (spring), hit on fixed bands.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 30, RB = 21, ZC = 2 + RB, BUNG = ZC + RB, CUP = 10, ROD = 50, REST = 0.05;
const TH = Math.atan2(0.5, 0.612);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value / 100;
  const C = Cam(45, 0.5, 2.35);
  const TOPZ = BUNG + 4 + CUP + ROD + 4;
  fit(C, [[-L - 4, -14, 0], [L + 4, 14, 0], [L + 4, -14, 0], [-L - 4, 14, 0], [L, RB, ZC], [-L, -RB, ZC], [0, 0, TOPZ], [7, 0, TOPZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const rOf = (x) => RB - 3 * (x / L) ** 2;
  const circle = (x, r, a0 = 0, a1 = 2 * Math.PI, n = 32) => {
    const p = [];
    for (let i = 0; i <= n; i++) { const t = a0 + (i / n) * (a1 - a0); p.push(P(x, r * Math.cos(t), ZC + r * Math.sin(t))); }
    return p;
  };

  // the plank, then the cask: its hull, the near head's chime, the hoops' visible halves
  const [pr, pi] = rings(-L - 4, -14, L + 4, 14, 3, 1.2);
  put(solid(g), prism(P, front, pr, pi, 0, 2));
  const cask = solid(g), hull3 = [];
  for (const x of [-L, -L / 2, 0, L / 2, L]) hull3.push(...circle(x, rOf(x)));
  cask.sil.setAttribute("d", poly(hull(hull3)));
  const half = (x) => open(circle(x, rOf(x), TH - Math.PI / 2, TH + Math.PI / 2, 24));
  cask.cr.setAttribute("d", poly(circle(L, rOf(L) - 1.6)) + half(-L + 6) + half(-9) + half(9) + half(L - 6));
  mk("path", { class: "nf", d: poly(ringAt(P, circ(3.2, 24), BUNG)) }, g);

  const cup = solid(g), rod = mk("path", { class: "nf sil hi" }, g);
  cup.sil.classList.add("hi");
  let last = NaN;
  function draw(d) {
    if (d === last) return;
    last = d;
    const zc = lerp(BUNG + 4, BUNG - 30, d), z1 = zc + CUP, top = z1 + ROD;
    if (z1 > BUNG + 0.3) put(cup, prism(P, front, circ(2.6, 24), circ(1.7, 24), Math.max(zc, BUNG), z1));
    else put(cup, { sil: "", crease: "" });
    rod.setAttribute("d", open([P(0, 0, Math.max(z1, BUNG)), P(0, 0, top), P(1.5, 0, top + 3), P(4.5, 0, top + 3.6), P(6.5, 0, top + 1)]));
  }

  const sp = spring(REST);
  const loop = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(loop.unregister);
  draw(REST);

  // the hit: fixed screen bands, the pointer's height sets the dip
  const yT = P(0, 0, BUNG + 34)[1], yB = P(0, 0, ZC)[1], yMin = P(0, 0, TOPZ)[1] - 16, yMax = P(L + 4, 14, 0)[1] + 12;
  const xL = P(-L - 4, 14, 0)[0] - 10, xR = P(L + 4, -14, 0)[0] + 10;
  function want([sx, sy]) {
    if (sx < xL || sx > xR || sy < yMin || sy > yMax) return null;
    return clamp((sy - yT) / (yB - yT), 0, 1);
  }
  function aim(t) {
    if (t === null) { sp.t = REST; read.textContent = "rest"; }
    else { const d = t * reach; sp.t = d; read.textContent = Math.max(0, Math.round(30 * d - 4)) + " cm"; }
    loop.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(want(p)), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v / 100; }, destroy: bag.dispose };
}

hairline({
  name: "venencia",
  means: "A venencia over a sherry cask: the long rod dips its cup through the bung into the cask and lifts it out with the pointer.",
  rules: [1, 3, 5, 6, 8],
  range: [30, 80, 100],
  tour: [[200, 60], [200, 142], [215, 250], null],
  mount,
});
