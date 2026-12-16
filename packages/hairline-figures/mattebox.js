/**
 * Matte box: the hood on the front of a film camera, a flared rounded frame
 * on two support rods, with side wings and a top flag hinged on its front
 * edge. The pointer lifts the flag: the higher it is over the box, the
 * further the flag swings up, on a spring. At rest the flag stands slightly
 * raised and bright, the wings open at uneven angles. The slider is the
 * stiffness.
 *
 * The pattern: a continuous angle (spotlights), read from the pointer's
 * height against a fixed screen point.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, prism, put, rings, solid, lerp, poly, proj, rad, rrect, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const ZC = 44, XF = 26, HW = 26, HH = 20, LF = 28, LW = 18, REST = 22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-50, -8, ZC - 24], [-50, 8, ZC - 24], [XF + 20, -HW - 12, ZC], [XF + 20, HW + 12, ZC], [XF + 2, 0, ZC + HH + LF], [XF + LF, 0, ZC + HH]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const frame = (x, hy, hz, r) => rrect(-hy, ZC - hz, hy, ZC + hz, r, 4).map((q) => P(x, q.u, q.v));
  const rod = (y) => { const c = (x) => circ(2, 12).map((q) => P(x, y + q.u, ZC - 24 + q.v)); return poly(hull(c(-50).concat(c(4)))); };
  const plate = (a, b, v, L, cls) => { const f = (p) => P(p[0] + L * v[0], p[1] + L * v[1], p[2] + L * v[2]); return mk("path", { class: cls, d: poly(fillet([P(...a), P(...b), f(b), f(a)], [0.5, 0.5, 2.5, 2.5])) }, g); };
  for (const y of [-8, 8]) mk("path", { class: "sil", d: rod(y) }, g);
  const [br, bi] = rings(-4, -12, 6, 12, 2, 1);
  put(solid(g), prism(P, facing(C), br, bi, ZC - 25, ZC - 11));
  const wa = rad(36), wb = rad(64);
  plate([XF, -HW, ZC - HH], [XF, -HW, ZC + HH], [Math.cos(wa), -Math.sin(wa), 0], LW, "");
  mk("path", { class: "sil", d: poly(hull(frame(0, 15, 12, 3).concat(frame(XF, HW, HH, 4)))) }, g);
  mk("path", { class: "nf", d: poly(frame(XF + 0.2, HW - 1.5, HH - 1.5, 3)) }, g);
  mk("path", { class: "nf lo", d: poly(frame(XF - 3, HW - 5, HH - 5, 2.5)) }, g);
  const flag = mk("path", { class: "hi" }, g);
  plate([XF, HW, ZC - HH], [XF, HW, ZC + HH], [Math.cos(wb), Math.sin(wb), 0], LW, "");
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const hinge = P(XF, 0, ZC + HH), mid = P(XF / 2, 0, ZC);
  let last = NaN, over = false;

  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    const f = rad(sp.x), v = [Math.cos(f), 0, Math.sin(f)], a = [XF, -HW - 1, ZC + HH], b = [XF, HW + 1, ZC + HH];
    const e = (p) => P(p[0] + LF * v[0], p[1], p[2] + LF * v[2]);
    flag.setAttribute("d", poly(fillet([P(...a), P(...b), e(b), e(a)], [0.5, 0.5, 2.5, 2.5])));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    const deg = Math.round(lerp(0, 85, t));
    sp.t = over ? deg : REST;
    read.textContent = over ? deg + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      over = Math.hypot(p[0] - mid[0], p[1] - mid[1]) < 190;
      aim(clamp((hinge[1] + 50 - p[1]) / 150, 0, 1));
    },
    leave: () => { over = false; aim(0); },
  }));
  bag.add(() => svg.replaceChildren());
  aim(0);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "mattebox",
  means: "A camera matte box on its rods: the top flag swings up as the pointer rises over the box, on a spring.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[229, 97], [177, 28], [195, 259], null],
  mount,
});
