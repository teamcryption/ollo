/**
 * Tanning bed: a clamshell sunbed, a long base with lamp tubes under its
 * acrylic top, and an arched canopy hinged along the back edge with its own
 * row of lamps on the underside. The pointer's height over the bed sets how
 * far the canopy hinges open, on a spring. At rest it stands ajar, bright.
 * The slider is how quickly it follows.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rad, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 124, D = 50, BH = 24, T = 6, ARCH = 7, MAX = 78, MIN = 6, REST = 30;
const LAMPS = [9, 17, 25, 33, 41];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.72);
  const top = BH + 2, s = Math.sin(rad(MAX)), c = Math.cos(rad(MAX));
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0], [0, D * c - T * s, top + D * s + T * c + ARCH], [W, -T - ARCH, top + D * s + T * c]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(4, 4, W - 4, D - 4, 5, 1.4);
  put(solid(g), prism(P, front, pr, pi, 0, 5));
  const [br, bi] = rings(0, 0, W, D, 7, 1.8);
  put(solid(g), prism(P, front, br, bi, 5, BH));
  const [tr, ti] = rings(3, 3, W - 3, D - 3, 5, 1.2);
  put(solid(g), prism(P, front, tr, ti, BH, top));
  mk("path", { class: "nf lo", d: LAMPS.map((v) => seg(P(10, v + 1, top), P(W - 10, v + 1, top))).join("") }, g);
  const lid = solid(g), lamps = mk("path", { class: "nf lo" }, lid.g);
  lid.sil.classList.add("hi");

  /** The canopy's cross-section in (v, w): flat underside, arched back. */
  const sec = [];
  for (let i = 0; i <= 12; i++) sec.push([D * (i / 12), T + ARCH * Math.sin(Math.PI * (i / 12))]);
  sec.push([D, 0.6], [D - 0.6, 0], [0.6, 0], [0, 0.6]);
  const at = (x, v, w, th) => P(x, v * Math.cos(th) - w * Math.sin(th), top + 0.4 + v * Math.sin(th) + w * Math.cos(th));

  const ang = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const a = Math.round(ang.x * 100) / 100;
    if (a === last) return;
    last = a;
    const th = rad(a), pts = [];
    for (const x of [1, W - 1]) for (const [v, w] of sec) pts.push(at(x, v, w, th));
    lid.sil.setAttribute("d", poly(hull(pts)));
    lid.cr.setAttribute("d", poly(sec.map(([v, w]) => at(W - 1, v + (v < D / 2 ? 1.4 : -1.4), clamp(w * 0.8 + 0.6, 0.8, 99), th))));
    lamps.setAttribute("d", a > 42 ? LAMPS.map((v) => seg(at(10, v, 0, th), at(W - 10, v, 0, th))).join("") : "");
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  const yTop = P(W / 2, D / 2, top + 70)[1], yLow = P(W / 2, D / 2, top)[1], xs = [P(0, D, 0)[0] - 20, P(W, 0, 0)[0] + 20];
  function aim(p) {
    if (!p || p[0] < xs[0] || p[0] > xs[1] || p[1] > yLow + 60 || p[1] < yTop - 40) { ang.t = REST; read.textContent = "rest"; }
    else { ang.t = Math.round(clamp(MIN + ((yLow + 40 - p[1]) / (yLow + 40 - yTop)) * (MAX - MIN), MIN, MAX)); read.textContent = ang.t + "°"; }
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { ang.k = 100 * v; ang.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "tanningbed",
  means: "A clamshell sunbed: the lamp-lined canopy hinges open as far as the pointer is high over the bed.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[192, 186], [192, 126], [192, 95], null],
  mount,
});
