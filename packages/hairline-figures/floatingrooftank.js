/**
 * Floating roof tank: a wide open-topped storage tank on its ring
 * foundation, a wind girder round its shell and, inside, the roof deck
 * floating on the product with its pontoon rim and a rolling ladder down
 * from the gauger's platform. The pointer's height over the tank sets the
 * fill level and the deck floats up and down with it. At rest the tank is
 * half full and the deck is bright. The slider is the highest fill allowed.
 *
 * The pattern: one object following where the pointer is (spring).
 */
const {
  Cam, circ, clamp, fit, facing, lerp, open, poly, prism, proj, ringAt, run, seg,
  disposer, mk, pointer, register, spring, stepS,
} = HL;

const R = 54, Z0 = 3, H = 40, LO = 6, REST = 0.52;
const disc = (r, n = 64) => circ(r, n);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let MAX = value / 100;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-R - 6, -R - 6, 0], [R + 6, R + 6, 0], [R + 6, -R - 6, 0], [-R - 6, R + 6, 0], [-R, -R, Z0 + H + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const half = (r, z, upper) => {
    const c = P(0, 0, z), pts = ringAt(P, disc(r, 96), z).filter((q) => (upper ? q[1] <= c[1] : q[1] >= c[1]));
    return pts.sort((a, b) => (upper ? a[0] - b[0] : b[0] - a[0]));
  };
  // the ring foundation, the shell's back as a filled plate, the roof, then the shell's front
  const fd = prism(P, front, disc(R + 6), disc(R + 4), 0, Z0);
  mk("path", { d: fd.sil, class: "sil" }, g);
  mk("path", { d: fd.crease, class: "nf lo" }, g);
  const shell = prism(P, front, disc(R), disc(R - 1.4), Z0, Z0 + H);
  mk("path", { d: shell.sil, class: "fo" }, g);
  mk("path", { d: open(half(R - 1.2, Z0 + H, true)), class: "nf lo" }, g);

  const rg = mk("g", {}, g);
  const deck = mk("path", { class: "sil" }, rg), pontoon = mk("path", { class: "nf lo" }, rg), ladder = mk("path", { class: "nf lo" }, rg);
  // the gauger's platform on the rim, where the ladder hangs from
  const PA = -0.35 * Math.PI, px = R * Math.cos(PA), py = R * Math.sin(PA);

  const frontFace = half(R, Z0 + H, false).reverse().concat(half(R, Z0, false));
  mk("path", { d: poly(frontFace), class: "fo" }, g);
  mk("path", { d: open(half(R, Z0 + H, false)) + open(half(R, Z0 + H - 6, false)), class: "nf lo" }, g);
  mk("path", { d: shell.sil, class: "nf sil" }, g);
  const [pl, pr] = [PA - 0.08, PA + 0.08].map((a) => P(R * Math.cos(a), R * Math.sin(a), Z0 + H + 3));
  mk("path", { d: seg(pl, pr) + seg(pl, P(R * Math.cos(PA - 0.08), R * Math.sin(PA - 0.08), Z0 + H)) + seg(pr, P(R * Math.cos(PA + 0.08), R * Math.sin(PA + 0.08), Z0 + H)), class: "nf" }, g);

  const lv = spring(REST);
  let last = NaN;
  function draw() {
    const f = clamp(lv.x, 0, 1);
    if (Math.abs(f - last) < 0.0005) return;
    last = f;
    const z = Z0 + lerp(LO, H - 3, f);
    deck.setAttribute("d", poly(ringAt(P, disc(R - 2), z)));
    pontoon.setAttribute("d", poly(ringAt(P, disc(R - 9), z + 1.5)));
    const a = P(px * 0.98, py * 0.98, Z0 + H), b = P(px * 0.35, py * 0.35, z + 1.5);
    const o = [0, 3 * C.S];
    ladder.setAttribute("d", seg(a, b) + seg([a[0] + o[1], a[1]], [b[0] + o[1], b[1]]));
  }
  draw();
  deck.classList.add("hi");

  const B = register(stage, (dt) => { const m = stepS(lv, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: fixed screen bands of the tank at rest; height on screen sets the level
  const yb = P(R * 0.707, R * 0.707, Z0)[1], yt = P(-R * 0.707, -R * 0.707, Z0 + H)[1], xc = P(0, 0, 0)[0], hw = R * C.S;
  function aim(pt) {
    let f = -1;
    if (pt && Math.abs(pt[0] - xc) < hw + 10 && pt[1] > yt - 20 && pt[1] < yb + 10) f = clamp((yb - pt[1]) / (yb - yt), 0, 1);
    lv.t = f < 0 ? REST : Math.min(f, MAX);
    read.textContent = f < 0 ? "rest" : Math.round(lv.t * 100) + "%";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { MAX = v / 100; }, destroy: bag.dispose };
}

hairline({
  name: "floatingrooftank",
  means: "A floating roof storage tank: the pointer's height over it sets the fill, and the roof deck floats up and down with it.",
  rules: [1, 3, 6, 8],
  range: [60, 90, 100],
  tour: [[170, 236], [236, 160], [200, 87], null],
  mount,
});
