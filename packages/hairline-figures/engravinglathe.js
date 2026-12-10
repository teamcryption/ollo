/**
 * Engraving lathe: a bench with a headstock, a long spindle and a small copper
 * wheel at its end, the kind used to cut glass. The pointer's place along the
 * bench is the speed: the wheel turns on a spring, its rim notch swinging round.
 * At rest the wheel idles with its notch up and to the side, bright.
 *
 * The pattern: a continuous aim (a spring on an angle), hit on the ground plane.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const WX = 26, WZ = 40, WR = 17, REST = 0.7, TAU = Math.PI * 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-62, -26, 0], [62, 26, 0], [62, -26, 0], [-62, 26, 0], [-50, 0, 50], [WX, 0, WZ + WR + 2]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  /** A cylinder lying along x, from x0 to x1, centred on (y, z), as a hull and its near face ring. */
  const ringX = (x, y, z, r, a = 0, n = 32) => Array.from({ length: n }, (_, i) => { const t = a + (i / n) * TAU; return P(x, y + r * Math.cos(t), z + r * Math.sin(t)); });
  const cylX = (x0, x1, y, z, r) => ({ sil: poly(hull(ringX(x0, y, z, r).concat(ringX(x1, y, z, r)))), face: poly(ringX(x1, y, z, r - 1)) });
  const [br, bi] = rings(-62, -26, 62, 26, 5, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 8));
  const [hr, hi] = rings(-54, -14, -22, 14, 4, 1.2);
  put(solid(g), prism(P, front, hr, hi, 8, 50));
  const sp = cylX(-22, WX - 2, 0, WZ, 2.6);
  mk("path", { class: "sil", d: sp.sil }, g);
  const w = cylX(WX - 2, WX + 2, 0, WZ, WR);
  const wheel = mk("path", { class: "sil hi", d: w.sil }, g);
  mk("path", { class: "nf lo", d: w.face }, g);
  mk("path", { class: "nf lo", d: poly(ringX(WX + 2, 0, WZ, 3.4)) }, g);
  const spoke = mk("path", { class: "nf lo" }, g);
  const notch = mk("circle", { class: "dot", r: 2.4 }, g);
  const a = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = -1;

  function draw() {
    if (Math.abs(a.x - last) < 1e-4) return;
    last = a.x;
    const q = (r) => P(WX + 2, r * Math.cos(a.x), WZ + r * Math.sin(a.x));
    spoke.setAttribute("d", seg(q(3.4), q(WR - 2)));
    const [x, y] = q(WR - 2);
    notch.setAttribute("cx", x.toFixed(2)); notch.setAttribute("cy", y.toFixed(2));
  }

  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    a.t = over < 0 ? REST : REST + over * 3 * TAU;
    wheel.classList.toggle("hi", over < 0);
    notch.setAttribute("class", over < 0 ? "dot m" : "dot");
    read.textContent = over < 0 ? "rest" : Math.round(300 + over * 2700) + " rpm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(y) < 44 && x > -76 && x < 76 ? clamp((x + 62) / 124, 0, 1) : -1;
      retarget();
    },
    leave: () => { over = -1; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { a.k = 100 * v; a.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "engravinglathe",
  means: "A glass engraving lathe: where the pointer stands along the bench sets the speed, and the copper wheel turns.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[130, 165], [200, 200], [257, 228], null],
  mount,
});
