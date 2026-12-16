/**
 * Hughes telegraph: a printing telegraph on its table, a row of piano keys
 * along the front, an upright type wheel on its pillar and the paper tape
 * running under it. The pointer along the table sets the speed: the wheel
 * turns on a spring, its letter dots going round, and the tape slides out
 * with its printed marks. At rest the wheel stands part-turned, bright.
 * The slider is how far the wheel turns across the table.
 *
 * The pattern: a continuous input (spring on an angle); the hit is on the
 * table's top plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const TZ = 10, R = 24, WX = 0, WY0 = 12, WY1 = 17, WZ = TZ + 1.2 + R, NM = 6, NK = 7;
const REST = 0.7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-62, -24, 0], [62, 34, 0], [62, -24, 0], [-62, 34, 0], [0, 4, WZ + R + 2], [-R, 14, WZ], [R, 14, WZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-62, -24, 62, 34, 7, 2);
  put(solid(g), prism(P, front, br, bi, 0, TZ));
  // the tape along the table, and its printed marks left of the wheel
  const [tr, ti] = rings(-58, 11, 58, 19, 1.2, 0.5);
  put(solid(g), prism(P, front, tr, ti, TZ, TZ + 1));
  const marks = Array.from({ length: NM }, () => flatDot(g, C, 1.6, "dot m"));
  // the pillar behind the wheel, with its axle
  const [pr, pi] = rings(-5, 0, 5, 8, 2, 1);
  put(solid(g), prism(P, front, pr, pi, TZ, WZ + 5));
  mk("path", { d: seg(P(WX, 4, WZ), P(WX, WY1 + 2, WZ)), class: "nf" }, g);
  // the wheel: an upright disc, its near face a crease, letter dots on the rim
  const wr = (y, r, a = 0, n = 48) => Array.from({ length: n }, (_, i) => { const t = a + (i / n) * Math.PI * 2; return P(WX + r * Math.cos(t), y, WZ + r * Math.sin(t)); });
  const wheel = mk("path", { d: poly(hull(wr(WY0, R).concat(wr(WY1, R)))), class: "sil hi" }, g);
  mk("path", { d: poly(wr(WY1, R - 2.2)), class: "nf lo" }, g);
  mk("path", { d: poly(wr(WY1 + 0.6, 4)), class: "nf" }, g);
  const spoke = mk("path", { class: "nf lo" }, g);
  const letters = Array.from({ length: 12 }, (_, i) => flatDot(g, C, 1.3, i === 0 ? "dot" : "dot off"));
  // the keyboard along the front, near the viewer
  for (let k = 0; k < NK; k++) {
    const x0 = -46 + k * 13.4, [kr, ki] = rings(x0, 24, x0 + 11, 32, 1.5, 0.7);
    put(solid(g), prism(P, front, kr, ki, TZ, TZ + 3));
  }

  const ang = spring(REST);
  let last = NaN;
  function draw() {
    if (ang.x === last) return;
    last = ang.x;
    const a = ang.x;
    spoke.setAttribute("d", seg(P(WX + 4 * Math.cos(a), WY1 + 0.6, WZ + 4 * Math.sin(a)), P(WX + (R - 4) * Math.cos(a), WY1 + 0.6, WZ + (R - 4) * Math.sin(a))));
    letters.forEach((d, i) => { const t = a + (i / 12) * Math.PI * 2; place(d, P(WX + (R - 3.4) * Math.cos(t), WY1 + 0.4, WZ + (R - 3.4) * Math.sin(t))); });
    const shift = ((a * R) % 8 + 8) % 8;
    marks.forEach((d, i) => place(d, P(-8 - ((i * 8 + shift) % (NM * 8)), 15, TZ + 1.1)));
  }

  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    ang.t = over == null ? REST : REST + ((over + 60) / 120) * Math.PI * 1.6 * amp;
    read.textContent = over == null ? "rest" : Math.round(lerp(60, 180, (over + 60) / 120)) + " rpm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TZ);
      over = Math.abs(x) > 70 || y < -34 || y > 44 ? null : clamp(x, -60, 60);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  wheel.classList.add("hi");
  return { set: (v) => { amp = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "hughestelegraph",
  means: "A printing telegraph: the pointer along the table sets the speed, the type wheel turns and the tape slides out printed.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.6],
  tour: [[106, 137], [214, 190], [266, 217], null],
  mount,
});
