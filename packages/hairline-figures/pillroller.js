/**
 * Pill roller: the apothecary's pill machine, a grooved bed between two
 * rails and a cutter board with a handle on each end that rides along them.
 * The pointer is where the hand pushes: the cutter slides along the bed to it
 * on a spring, and each groove it has crossed leaves a pill behind. At rest
 * the cutter stands part way, its near handle bright. The slider is how
 * quickly it follows.
 *
 * The pattern: a continuous slide (terrain's spring, on one position); the hit
 * is on the plane through the rails' tops, which never moves.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const L = 50, W = 24, NG = 12, GX = (i) => -40 + i * 7.3, CW = 18, REST = -6, X0 = -L, X1 = L - CW;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-L, -40, 0], [L, 40, 0], [L, -40, 0], [-L, 40, 0], [0, 0, 19]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-L, -W, L, W, 4, 1.4);
  put(solid(g), prism(P, front, br, bi, 0, 6));
  let gd = "";
  for (let i = 0; i < NG; i++) gd += seg(P(GX(i), -19, 6), P(GX(i), 19, 6));
  mk("path", { class: "nf lo", d: gd }, g);
  const pills = Array.from({ length: NG }, (_, i) => { const d = flatDot(g, C, 1.4, "dot off"); place(d, P(GX(i) + 3.6, 0, 6)); return d; });
  const rail = (y0, y1) => { const [r, ri] = rings(-L, y0, L, y1, 1.5, 0.5); put(solid(g), prism(P, front, r, ri, 6, 9)); };
  rail(-W, -W + 4);
  const farH = solid(g);
  rail(W - 4, W);
  const cutter = solid(g);
  const groovesTop = mk("path", { class: "nf lo" }, cutter.g);
  const nearH = solid(g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const x = sp.x;
    if (Math.abs(x - drawn) < 1e-3) return;
    drawn = x;
    const [cr, ci] = rings(x, -W - 4, x + CW, W + 4, 3, 1.2);
    put(cutter, prism(P, front, cr, ci, 9, 17));
    groovesTop.setAttribute("d", seg(P(x + 6, -W + 2, 17), P(x + 6, W - 2, 17)) + seg(P(x + 12, -W + 2, 17), P(x + 12, W - 2, 17)));
    const [fr, fi] = rings(x + 5, -W - 15, x + 13, -W - 4, 3, 1);
    put(farH, prism(P, front, fr, fi, 11, 15));
    const [nr, ni] = rings(x + 5, W + 4, x + 13, W + 15, 3, 1);
    put(nearH, prism(P, front, nr, ni, 11, 15));
    pills.forEach((d, i) => d.setAttribute("class", GX(i) + 3.6 < x ? "dot m" : "dot off"));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(x) {
    sp.t = x ?? REST;
    cutter.sil.classList.toggle("hi", x != null);
    nearH.sil.classList.toggle("hi", x == null);
    const n = Array.from({ length: NG }, (_, i) => i).filter((i) => GX(i) + 3.6 < sp.t).length;
    read.textContent = x != null ? String(n).padStart(2, "0") : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 9);
      retarget(Math.abs(y) > 55 || x < -L - 20 || x > L + 20 ? null : clamp(x - CW / 2, X0, X1));
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "pillroller",
  means: "A pill machine: the cutter slides along the grooved bed to the pointer, leaving a pill in every groove it crosses.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[236, 166], [92, 94], [308, 202], null],
  mount,
});
