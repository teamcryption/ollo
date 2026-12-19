/**
 * Seam welder: two overlapped sheets on a bed, and a wheel electrode on a
 * fork that hangs from a carriage on a rail. The pointer is how far the weld
 * should reach: the wheel rolls along the seam to it on a spring, turning as
 * it goes, and leaves a row of weld nuggets behind it. At rest the wheel
 * waits a third of the way along, bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous position (terrain's spring, on one axis); the hit
 * is on the sheets' top plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -60, X1 = 60, R = 16, TH = 6, ZT = 6, RAIL = 54, REST = -22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[X0, -18, -6], [X1, 18, -6], [X0, 18, -6], [X1, -18, -6], [X0, 0, RAIL + 5], [X1, 0, RAIL + 5]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the bed, then the lower sheet, then the upper sheet lapped over it along the seam
  const [b0, b1] = rings(X0, -18, X1, 18, 4, 1.4);
  put(solid(g), prism(P, front, b0, b1, -6, 0));
  const [s0, s1] = rings(X0 + 4, -14, X1 - 4, 3, 2, 0.8);
  put(solid(g), prism(P, front, s0, s1, 0, 3));
  const [u0, u1] = rings(X0 + 4, -3, X1 - 4, 14, 2, 0.8);
  put(solid(g), prism(P, front, u0, u1, 3, ZT));
  const bead = mk("path", { class: "nf lo" }, g);
  const forkB = mk("path", { class: "nf sil" }, g);
  const wheel = mk("path", { class: "sil hi" }, g), face = mk("path", { class: "nf lo" }, g);
  const forkF = mk("path", { class: "nf sil" }, g);
  const [r0, r1] = rings(X0, -3, X1, 3, 1.5, 0.6);
  put(solid(g), prism(P, front, r0, r1, RAIL, RAIL + 5));
  const cart = solid(g);
  const wx = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function disc(x, y, r) {
    return Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2; return P(x + r * Math.cos(a), y, ZT + R + r * Math.sin(a)); });
  }
  function draw() {
    const x = Math.round(wx.x * 100) / 100;
    if (x === last) return;
    last = x;
    let d = "";
    for (let q = X0 + 8; q < x - 2; q += 4) d += seg(P(q, -1.6, ZT), P(q, 1.6, ZT));
    bead.setAttribute("d", d);
    const hz = ZT + R, yb = -TH / 2 - 1.5, yf = TH / 2 + 1.5;
    forkB.setAttribute("d", seg(P(x, yb, hz), P(x, yb, RAIL - 8)));
    wheel.setAttribute("d", poly(hull(disc(x, -TH / 2, R).concat(disc(x, TH / 2, R)))));
    const phi = -(x - REST) / R;
    let f = poly(disc(x, TH / 2, R - 1.4)) + poly(disc(x, TH / 2, 3.5));
    for (let k = 0; k < 3; k++) {
      const a = phi + (k * Math.PI * 2) / 3, c = Math.cos(a), s = Math.sin(a);
      f += seg(P(x + (R - 5) * c, TH / 2, hz + (R - 5) * s), P(x + (R - 2.5) * c, TH / 2, hz + (R - 2.5) * s));
    }
    face.setAttribute("d", f);
    forkF.setAttribute("d", seg(P(x, yf, hz), P(x, yf, RAIL - 8)) + seg(P(x, yb, RAIL - 8), P(x, yf, RAIL - 8)));
    const [c0, c1] = rings(x - 7, -6, x + 7, 6, 2, 0.8);
    put(cart, prism(P, front, c0, c1, RAIL - 8, RAIL + 2));
  }

  const B = register(stage, (dt) => { const m = stepS(wx, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(over) {
    wx.t = over == null ? REST : over;
    read.textContent = over == null ? "rest" : `${Math.round(over - X0 - 8)} cm`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZT);
      aim(Math.abs(y) > 34 || x < X0 - 12 || x > X1 + 12 ? null : clamp(x, X0 + 12, X1 - 12));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return {
    set: (v) => { wx.k = 100 * v; wx.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "seamwelder",
  means: "A seam welder: the wheel electrode rolls along the lapped seam to the pointer, leaving weld nuggets behind it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 170], [220, 205], [260, 225], null],
  mount,
});
