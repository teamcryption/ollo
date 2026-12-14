/**
 * Horse omnibus: a long box coach on four spoked wheels, big at the back and
 * small at the front, a row of windows down its side, a knifeboard bench along
 * the roof, and an open platform at the back with a step hinged to its edge.
 * The pointer's place along the coach folds the step down on a spring, from
 * stowed upright to level and a little below. At rest it stands nearly upright,
 * bright. The slider is how far the step can fold.
 *
 * The pattern: one continuous angle (terrain's spring); the hit is the rest
 * pose's screen box, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, rrect, seg, rad, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const VIEW = [0.61, 0.61, 0.5], HX = 46, HZ = 15, SL = 13, REST = 0.12;

/** A solid along w from w0 to w1, its ring in (u, v), placed by f(u, v, w). */
function oprism(P, f, ring, inner, w0, w1) {
  const a = ring.map((q) => P(...f(q.u, q.v, w0))), b = ring.map((q) => P(...f(q.u, q.v, w1)));
  const n0 = f(0, 0, w0), n1 = f(0, 0, w1);
  const vis = (n1[0] - n0[0]) * VIEW[0] + (n1[1] - n0[1]) * VIEW[1] + (n1[2] - n0[2]) * VIEW[2] > 0 ? w1 : w0;
  return { sil: poly(hull(a.concat(b))), crease: poly(inner.map((q) => P(...f(q.u, q.v, vis)))) };
}
/** A spoked wheel standing in the x–z plane, its outer face toward +y. */
function wheel(g, P, cx, cy, R) {
  const f = (u, v, w) => [cx + u, cy + w, R + v];
  put(solid(g), oprism(P, f, circ(R, 32), circ(R - 1.8, 32), -1.4, 1.4));
  let d = "";
  for (let i = 0; i < 10; i++) { const t = (i / 10) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); d += seg(P(...f(c * 2.6, s * 2.6, 1.4)), P(...f(c * (R - 1.8), s * (R - 1.8), 1.4))); }
  mk("path", { d, class: "nf lo" }, g);
  mk("path", { d: poly(circ(2.6, 16).map((q) => P(...f(q.u, q.v, 1.6)))), class: "nf" }, g);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.5);
  const pts = [[-44, -17, 0], [HX + SL + 2, 12, 0], [-44, 17, 58], [38, -17, 58], [38, 17, 0], [-44, -17, 58], [HX + 2, -12, HZ + SL + 2]];
  fit(C, pts, 200, 168);
  const P = proj(C), front = facing(C);
  const sp = pts.map((q) => P(...q)), xs = sp.map((q) => q[0]), ys = sp.map((q) => q[1]);
  const BX = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const g = mk("g", {}, svg);
  wheel(g, P, -28, -17, 10);
  wheel(g, P, 20, -17, 15);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  box(-40, -14, 36, 14, 3, 1.5, 15, 46);
  box(-43, -16, 39, 16, 3, 1.5, 46, 49);
  box(-30, -3, 26, 3, 1.5, 0.8, 49, 57);
  let wd = "";
  for (let k = 0; k < 6; k++) {
    const x0 = -35 + k * 11.5;
    wd += poly(rrect(x0, 30, x0 + 8, 42, 1.5, 3).map((q) => P(q.u, 14, q.v)));
  }
  wd += poly(rrect(-11, 30, 11, 42, 1.5, 3).map((q) => P(36, q.u, q.v)));
  mk("path", { d: wd, class: "nf lo" }, g);
  wheel(g, P, -28, 17, 10);
  wheel(g, P, 20, 17, 15);
  box(36, -12, HX, 12, 2, 1, HZ - 2, HZ + 1);
  const step = solid(g);
  step.sil.classList.add("hi");

  const ang = spring(max * REST);
  let last = NaN;
  function draw() {
    const a = ang.x;
    if (Math.abs(a - last) < 0.01) return;
    last = a;
    const sa = Math.sin(rad(a)), ca = Math.cos(rad(a));
    const f = (u, v, w) => [HX + u * sa + w * ca, v, HZ + u * ca - w * sa];
    put(step, oprism(P, f, rrect(0, -10, SL, 10, 1.5, 4), rrect(1.2, -8.8, SL - 1.2, 8.8, 0.8, 4), -0.9, 0.9));
  }

  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);
  let over = null;
  function retarget() {
    ang.t = over === null ? max * REST : over * max;
    read.textContent = over === null ? "rest" : `${Math.round(ang.t)}°`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([x, y]) => {
      over = x < BX[0] - 10 || x > BX[1] + 10 || y < BX[2] - 10 || y > BX[3] + 10 ? null : clamp((x - BX[0]) / (BX[1] - BX[0]), 0, 1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { max = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "horseomnibus",
  means: "A horse omnibus: the pointer folds the rear platform's step down, from stowed upright to level and a little below.",
  rules: [1, 3, 5, 6],
  range: [60, 100, 115],
  tour: [[130, 91], [282, 234], [236, 228], null],
  mount,
});
