/**
 * Disintegration: a disintegration tester, a base with a column and an arm
 * over a glass beaker of water, and the basket rack hanging from the arm on
 * its rod, six tubes in its top plate. The pointer is how deep the basket
 * goes: it rides up and down on a spring toward the pointer's height, the rod
 * sliding through the arm. At rest the basket is half dipped, bright. The
 * slider is how quickly it follows.
 *
 * The pattern: a continuous aim (terrain's spring, on a height); the hit reads
 * the pointer against the beaker's fixed axis on screen.
 */
const {
  Cam, circ, clamp, facing, fit, open, poly, prism, proj, rings, ringAt, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RB = 21, ZB0 = 6, ZB1 = 56, RK = 13, HK = 22, LO = 10, HI = 46, REST = 28, ARM = 82;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const S = 2.1, C = Cam(45, 0.5, S);
  fit(C, [[-30, -46, 0], [30, 28, 0], [-30, 28, 0], [30, -46, 0], [0, -40, ARM + 8], [0, 0, HI + HK + 14]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // base, column at the back, the glass beaker with its water line
  put(solid(g), prism(P, front, ...rings(-30, -46, 30, 28, 7, 1.8), 0, ZB0));
  put(solid(g), prism(P, front, ...rings(-6, -44, 6, -32, 3, 1), ZB0, ARM + 8));
  put(solid(g), prism(P, front, circ(RB, 64), circ(RB - 1.6, 64), ZB0, ZB1));
  mk("path", { class: "nf lo dash", d: poly(ringAt(P, circ(RB - 1.6, 64), ZB1 - 10)) }, g);
  // the basket rack and its rod, drawn through the glass
  const basket = solid(g);
  basket.sil.classList.add("hi");
  const top = mk("path", { class: "nf lo" }, basket.g);
  const rod = mk("path", { class: "nf sil" }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(circ(RB, 64), front), ZB1)) }, g);
  // the arm over the beaker, nearest and highest
  put(solid(g), prism(P, front, ...rings(-5, -44, 5, 5, 3, 1), ARM, ARM + 8));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = null;
  const tubes = [];
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; tubes.push(circ(2.8, 16).map((q) => ({ ...q, u: q.u + 7.6 * Math.cos(a), v: q.v + 7.6 * Math.sin(a) }))); }

  function draw(z) {
    if (z === last) return;
    last = z;
    put(basket, prism(P, front, circ(RK, 48), circ(RK - 1.4, 48), z, z + HK));
    top.setAttribute("d", tubes.map((t) => poly(ringAt(P, t, z + HK))).join("") + open(ringAt(P, run(circ(RK, 48), front), z + 3)));
    rod.setAttribute("d", seg(P(0, 0, z + HK), P(0, 0, ARM + 14)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  const [ax, ay] = P(0, 0, 0), zs = ay - P(0, 0, 1)[1];

  function retarget() {
    sp.t = over ?? REST;
    read.textContent = over === null ? "rest" : Math.round((HI - over) * 1.6) + " mm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      over = Math.abs(sx - ax) > 46 * S ? null : clamp((ay - sy) / zs - HK / 2, LO, HI);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "disintegration",
  means: "A disintegration tester: the basket rack rides up and down in its beaker of water toward the pointer's height.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[187, 114], [187, 205], [187, 160], null],
  mount,
});
