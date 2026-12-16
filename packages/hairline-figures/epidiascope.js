/**
 * Epidiascope: a tall lamp housing on a base plate, a vent stack on top, and a
 * lens barrel out of its front: a fixed sleeve and a tube that racks out of
 * it. The pointer, on the ground in front, is where the image should focus:
 * the tube racks out toward it on a spring. At rest the tube is part way out,
 * bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous slide (a spring on one number); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const YC = 22, ZC = 30, XF = 50, SL = 10, RS = 12, RT = 9.5, EMIN = 4, EMAX = 40, REST = 7;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-4, -4, 0], [XF + SL + EMAX, 48, 0], [XF + SL + EMAX, -4, 0], [-4, 48, 0], [24, 22, 62], [XF + SL + EMAX, YC, ZC + RT]], 200, 166);
  const P = proj(C), front = facing(C);
  const ringX = (x, r, n = 36) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, YC + r * Math.cos(t), ZC + r * Math.sin(t)); });
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-4, -4, 54, 48, 5, 1.5);
  put(solid(g), prism(P, front, br, bi, 0, 5));
  const [hr, hi] = rings(0, 0, XF, 44, 6, 2);
  put(solid(g), prism(P, front, hr, hi, 5, 50));
  put(solid(g), prism(P, front, disc(22, 20, 7), disc(22, 20, 5), 50, 58));
  put(solid(g), prism(P, front, disc(22, 20, 9.5), disc(22, 20, 7.5), 58, 61));
  mk("path", { class: "sil", d: poly(hull(ringX(XF, RS).concat(ringX(XF + SL, RS)))) }, g);
  mk("path", { class: "lo nf", d: poly(ringX(XF + SL, RS - 1.5)) }, g);
  const tube = mk("path", { class: "sil hi" }, g), face = mk("path", { class: "nf" }, g), glass = mk("path", { class: "lo nf" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    if (Math.abs(sp.x - last) < 1e-3) return;
    last = sp.x;
    const x1 = XF + SL + sp.x;
    tube.setAttribute("d", poly(hull(ringX(XF + SL, RT).concat(ringX(x1, RT)))));
    face.setAttribute("d", poly(ringX(x1, RT)));
    glass.setAttribute("d", poly(ringX(x1, RT - 3)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let cur = -1;
  function retarget() {
    sp.t = cur < 0 ? REST : cur;
    read.textContent = cur < 0 ? "rest" : Math.round(cur * 2.5) + " mm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      cur = x < 30 || x > 150 || Math.abs(y - YC) > 50 ? -1 : clamp(x - XF - SL, EMIN, EMAX);
      retarget();
    },
    leave: () => { cur = -1; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "epidiascope",
  means: "An epidiascope: its lens tube racks out of the sleeve toward the pointer to focus.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[228, 222], [273, 245], [290, 253], null],
  mount,
});
