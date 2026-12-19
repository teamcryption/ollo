/**
 * Polarimeter: a lamp housing and a sample tube on two posts over a long base,
 * ending in the analyser: a round graduated dial with an eyepiece at its
 * centre. The pointer, anywhere near the dial, is where the index should point:
 * the analyser turns on a spring until its index faces the pointer, and the
 * read-out gives the angle. At rest the index is bright, a little past twelve.
 * The slider is how quickly the dial follows.
 *
 * The pattern: a continuous aim (spring on an angle) around a fixed centre.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZC = 40, DX = 26, DR = 22, REST = 1.2;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-62, -14, 0], [40, 14, 0], [40, -14, 0], [-62, 14, 0], [DX, 0, ZC + DR], [-54, 0, 58], [DX, -DR, ZC], [DX, DR, ZC]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // a ring in the y-z plane at x, radius r
  const yz = (x, r, n = 40) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return P(x, r * Math.cos(t), ZC + r * Math.sin(t));
  });
  const tube = (x0, x1, r) => {
    mk("path", { d: poly(hull(yz(x0, r).concat(yz(x1, r)))), class: "sil" }, g);
    mk("path", { d: poly(yz(x1, r - 1.2)), class: "nf lo" }, g);
  };
  const [br, bi] = rings(-62, -14, 40, 14, 5, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 5));
  // the lamp housing, with its cap
  put(solid(g), prism(P, front, disc(-54, 0, 8), disc(-54, 0, 6.5), 5, 52));
  put(solid(g), prism(P, front, disc(-54, 0, 9.5), disc(-54, 0, 8), 52, 58));
  for (const x of [-30, 12]) put(solid(g), prism(P, front, disc(x, 0, 3, 16), disc(x, 0, 2, 16), 5, ZC - 4));
  tube(-46, 20, 6);
  tube(20, 24, 9);
  // the analyser dial: a thick disc, its graduations, and the index
  mk("path", { d: poly(hull(yz(DX, DR, 64).concat(yz(DX + 3, DR, 64)))), class: "sil" }, g);
  mk("path", { d: poly(yz(DX + 3, DR - 2, 64)), class: "nf lo" }, g);
  let ticks = "";
  for (let k = 0; k < 36; k++) {
    const t = (k / 36) * Math.PI * 2, r0 = k % 9 === 0 ? DR - 7 : DR - 4.5;
    ticks += seg(P(DX + 3, r0 * Math.cos(t), ZC + r0 * Math.sin(t)), P(DX + 3, (DR - 2.5) * Math.cos(t), ZC + (DR - 2.5) * Math.sin(t)));
  }
  mk("path", { d: ticks, class: "nf lo" }, g);
  const index = mk("path", { class: "nf hi" }, g);
  mk("path", { d: poly(hull(yz(DX + 3, 4.5).concat(yz(DX + 12, 4.5)))), class: "sil" }, g);
  mk("path", { d: poly(yz(DX + 12, 3)), class: "nf lo" }, g);

  const O = P(DX + 3, 0, ZC), Ey = P(DX + 3, 1, ZC), Ez = P(DX + 3, 0, ZC + 1);
  const ey = [Ey[0] - O[0], Ey[1] - O[1]], ez = [Ez[0] - O[0], Ez[1] - O[1]];
  const det = ey[0] * ez[1] - ey[1] * ez[0];
  const ph = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    if (ph.x === last) return;
    last = ph.x;
    const c = Math.cos(ph.x), s = Math.sin(ph.x);
    index.setAttribute("d", seg(P(DX + 3.2, 6 * c, ZC + 6 * s), P(DX + 3.2, (DR + 3) * c, ZC + (DR + 3) * s)));
  }
  const B = register(stage, (dt) => { const m = stepS(ph, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(target) {
    const cur = ph.t;
    let d = target - cur;
    d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2;
    ph.t = cur + d;
    if (target === REST) ph.t = REST + Math.round((cur - REST) / (Math.PI * 2)) * Math.PI * 2;
    const deg = (((ph.t * 180) / Math.PI) % 360 + 360) % 360;
    read.textContent = target === REST ? "rest" : (Math.round(deg) % 360) + "°";
    B.wake();
  }
  aim(REST);
  bag.add(pointer(stage, {
    move: ([x, y]) => {
      const w = [x - O[0], y - O[1]];
      if (Math.hypot(w[0], w[1]) > 120) return aim(REST);
      const a = (w[0] * ez[1] - w[1] * ez[0]) / det, b = (ey[0] * w[1] - ey[1] * w[0]) / det;
      aim(Math.atan2(b, a));
    },
    leave: () => aim(REST),
  }));
  bag.add(() => svg.replaceChildren());
  return {
    set: (v) => { ph.k = 100 * v; ph.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "polarimeter",
  means: "A polarimeter: its analyser dial turns until the index points at the pointer, and the read-out gives the angle.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[293, 150], [223, 185], [300, 250], null],
  mount,
});
