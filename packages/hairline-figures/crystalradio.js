/**
 * Crystal radio: a coil wound on a tube lying along a board, a slider bar on
 * two posts above it with a slider block whose contact rides the windings,
 * a crystal cup with its whisker and two terminals in front. The pointer
 * tunes: moving it along the board slides the block along the coil on a
 * spring, and the read-out gives the frequency. At rest the slider sits a
 * third of the way along, bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous input on a spring (spotlights); the hit is a
 * fixed screen band across the figure's rest pose.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -24, X1 = 22, CY = -3, RC = 9, CZ = 4 + RC, RZ = CZ + RC + 6, REST = 0.3;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.3);
  fit(C, [[-34, -16, 0], [34, 22, 0], [34, -16, 0], [-34, 22, 0], [-28, CY, RZ + 3], [26, CY, RZ + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const post = (x, y, r, z0, z1) => put(solid(g), prism(P, front, disc(x, y, r), disc(x, y, r - 0.7), z0, z1));

  box(-34, -16, 34, 22, 4, 2, 0, 4);
  post(X0 - 4, CY, 2, 4, RZ);
  // the coil: a tube along x, its near half-turns as dim windings
  const ringX = (x, n = 36) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return P(x, CY + RC * Math.cos(a), CZ + RC * Math.sin(a)); });
  const half = (x) => Array.from({ length: 19 }, (_, i) => { const a = 0.687 - Math.PI / 2 + (i / 18) * Math.PI; return P(x, CY + RC * Math.cos(a), CZ + RC * Math.sin(a)); });
  const coil = solid(g);
  coil.sil.setAttribute("d", poly(hull(ringX(X0).concat(ringX(X1)))));
  let wind = "";
  for (let x = X0 + 3; x < X1 - 1; x += 2.6) wind += open(half(x));
  coil.cr.setAttribute("d", wind + poly(ringX(X1)));
  post(X1 + 4, CY, 2, 4, RZ);
  box(X0 - 7, CY - 1.6, X1 + 7, CY + 1.6, 1.2, 0.5, RZ, RZ + 3);
  // in front: the crystal cup and whisker, two terminals
  post(-14, 14, 3.5, 4, 8);
  post(-4, 14, 1.4, 4, 13);
  mk("path", { class: "nf", d: open([P(-4, 14, 13), P(-9, 14, 13), P(-13, 14, 9)]) }, g);
  post(14, 14, 2.2, 4, 9);
  post(24, 14, 2.2, 4, 9);

  const blk = solid(g), wire = mk("path", { class: "nf lo" }, g);
  blk.sil.classList.add("hi");
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const t = Math.round(sp.x * 2000) / 2000;
    if (t === last) return;
    last = t;
    const x = X0 + 3 + t * (X1 - X0 - 6), [o, i] = rings(x - 3, CY - 3, x + 3, CY + 3, 1.4, 0.6);
    put(blk, prism(P, front, o, i, RZ - 1, RZ + 6));
    wire.setAttribute("d", seg(P(x, CY, RZ - 1), P(x, CY, CZ + RC)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: a fixed screen band over the rest pose, read along x
  const L = P(-34, 22, 0)[0], Rr = P(34, -16, 0)[0], top = P(0, CY, RZ + 6)[1] - 12, bot = P(34, 22, 0)[1] + 8;
  function set(over) {
    sp.t = over ?? REST;
    read.textContent = over == null ? "rest" : `${Math.round(530 + over * 1170)} kHz`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => set(sx < L - 10 || sx > Rr + 10 || sy < top || sy > bot ? null : clamp((sx - L) / (Rr - L), 0, 1)),
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "crystalradio",
  means: "A crystal radio's coil on a board: the slider block rides along the windings with the pointer, and the read-out gives the tuning.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[90, 180], [214, 112], [310, 210], null],
  mount,
});
