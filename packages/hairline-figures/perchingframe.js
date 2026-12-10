/**
 * Perching frame: two posts on feet carry a lit perch bar, a light box stands
 * behind, and a length of cloth hangs from the perch in front of it, folded.
 * The pointer draws the cloth up: its hem rises to the pointer's height on a
 * spring and the light box shows below it. At rest the cloth hangs low, the
 * perch bright. The slider is how quickly the cloth follows.
 *
 * The pattern: a continuous lift (terrain's spring); the hit is the fixed
 * plane of the cloth, never the cloth on screen.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 120, YC = 24, TOP = 86, LOW = 16, REST = 30;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.65);
  fit(C, [[0, 0, 0], [X, 40, 0], [X, 0, 0], [0, 40, 0], [0, 0, 92], [X, 40, 92]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [ri, ii] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, ri, ii, z0, z1)); return el; };
  box(16, 2, X - 16, 10, 2, 1, 4, 66);
  box(0, 8, 10, 34, 3, 1.2, 0, 4);
  box(2, 18, 8, 24, 2, 0.8, 4, TOP);
  box(X - 10, 8, X, 34, 3, 1.2, 0, 4);
  box(X - 8, 18, X - 2, 24, 2, 0.8, 4, TOP);
  const perch = box(0, 17, X, 25, 3, 1, TOP, TOP + 6);
  perch.sil.classList.add("hi");
  const cloth = solid(g), folds = mk("path", { class: "nf lo" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const h = sp.x;
    if (Math.abs(h - drawn) < 1e-3) return;
    drawn = h;
    const [r] = rings(10, YC + 1, X - 10, YC + 2.6, 0.7, 0.3);
    put(cloth, prism(P, front, r, null, h, TOP));
    folds.setAttribute("d", [34, 60, 86].map((x) => seg(P(x, YC + 2.6, h + 3), P(x, YC + 2.6, TOP - 3))).join(""));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  // the pointer on the cloth's own plane, at rest: screen x gives x, screen y gives the height
  const o = P(0, YC, 0), ux = P(1, YC, 0)[0] - o[0];
  function hit([sx, sy]) {
    const x = (sx - o[0]) / ux;
    if (x < -14 || x > X + 14) return null;
    const b = P(x, YC, 0), z = (b[1] - sy) / (b[1] - P(x, YC, 1)[1]);
    return z < -10 || z > TOP + 24 ? null : z;
  }
  function aim(z) {
    sp.t = z == null ? REST : clamp(z, LOW, TOP - 14);
    read.textContent = z == null ? "rest" : ((sp.t - LOW) / 10).toFixed(1) + " m";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => aim(hit(p)), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "perchingframe",
  means: "A perching frame: the cloth hanging from the lit perch draws up to the pointer's height, showing the light box.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[193, 164], [230, 130], [160, 190], null],
  mount,
});
