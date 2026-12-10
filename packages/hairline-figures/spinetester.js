/**
 * Arrow spine tester: an arrow shaft laid across two posts on a bench, a
 * weight hung from its middle on a hook, and a scale standing behind it. The
 * pointer is how far the weight should sink: the weight lowers toward it on
 * a spring and the shaft (bright) bends with it, most at the middle and
 * lifting a little past the posts. At rest it sags a little. The read-out is
 * the spine number that sag stands for. The slider is how quickly it follows.
 *
 * The pattern: a continuous aim on one depth (terrain's spring); the hit reads
 * the pointer against the straight shaft, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, lerp, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 68, XP = 54, ZS = 62, DMIN = 2, DMAX = 18, DREST = 7, HOOK = 7, WH = 14, WR = 8;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.8);
  fit(C, [[-L, -16, 0], [L, 16, 0], [L, -16, 0], [-L, 16, 0], [-L, 0, ZS + 10], [L, 0, ZS + 10], [0, -12, ZS + 12]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  box(-L + 4, -16, L - 4, 16, 6, 2, 0, 6);
  // the scale behind the middle, its ticks on the face toward the shaft
  box(-9, -14, 9, -10, 1.5, 0.6, 6, ZS + 12);
  let ticks = "";
  for (let z = ZS - DMAX - 4; z <= ZS + 2; z += 4) ticks += seg(P(-7, -10, z), P(z % 8 ? -3 : 1, -10, z));
  mk("path", { d: ticks, class: "nf lo" }, g);
  box(-XP - 4, -4, -XP + 4, 4, 4, 1.2, 6, ZS);
  box(XP - 4, -4, XP + 4, 4, 4, 1.2, 6, ZS);
  const hook = mk("path", { class: "nf" }, g), weight = solid(mk("g", {}, g));
  const shaft = mk("path", { class: "sil hi" }, g);

  const d = spring(DREST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const sag = (x, dd) => -dd * (1 - (x / XP) ** 2);
  let last = NaN;
  function draw() {
    const v = Math.round(d.x * 40) / 40;
    if (v === last) return;
    last = v;
    const top = [], bot = [];
    for (let i = 0; i <= 34; i++) { const x = -L + (i / 34) * 2 * L, s = sag(x, v); top.push(P(x, 0, ZS + 3 + s)); bot.push(P(x, 0, ZS + s)); }
    shaft.setAttribute("d", poly(top.concat(bot.reverse())));
    const zb = ZS - v;
    hook.setAttribute("d", seg(P(0, 0, zb), P(0, 0, zb - HOOK)));
    put(weight, prism(P, front, disc(0, 0, WR), disc(0, 0, WR - 1.6), zb - HOOK - WH, zb - HOOK));
  }
  const B = register(stage, (dt) => { const m = stepS(d, dt); draw(); return m; });
  bag.add(B.unregister);

  const y0 = P(0, 0, ZS)[1], y1 = P(0, 0, ZS - DMAX)[1], xa = P(-L, 0, 0)[0], xb = P(L, 0, 0)[0], yb = P(L, 16, 0)[1];
  function aim(p) {
    let spine = -1;
    if (p && p[0] > xa - 20 && p[0] < xb + 20 && p[1] > y0 - 70 && p[1] < yb + 30) {
      const v = clamp(lerp(0, DMAX, (p[1] - y0) / (y1 - y0)), DMIN, DMAX);
      d.t = v;
      spine = Math.round(lerp(250, 900, (v - DMIN) / (DMAX - DMIN)) / 10) * 10;
    } else d.t = DREST;
    read.textContent = spine < 0 ? "rest" : String(spine);
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { d.k = 100 * v; d.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "spinetester",
  means: "An arrow spine tester: the hung weight lowers toward the pointer and the shaft bends between its two posts.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 100], [200, 155], [200, 132], null],
  mount,
});
