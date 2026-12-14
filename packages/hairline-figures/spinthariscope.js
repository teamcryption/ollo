/**
 * Spinthariscope: a brass viewing tube lying in two cradles on a small
 * base, a screen cap at its far end, a knurled focus collar, and an eyepiece
 * with a cup at the near end. The pointer is where the eye is: the eyepiece
 * slides out of the tube toward it on a spring. At rest it stands out a
 * little, bright. The slider is the longest travel.
 *
 * The pattern: a continuous reach (spotlights' spring, on one axis); the hit
 * is on the plane of the tube's axis, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -34, X1 = 22, R = 12, CZ = 25, RE = 8.5, RC = 10.5, REST = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let MAX = value;
  const C = Cam(45, 0.5, 2.65);
  fit(C, [[-42, -20, 0], [36, 20, 0], [36, -20, 0], [-42, 20, 0], [X0 - 5, 0, CZ + R + 2], [X1 + 50, 0, CZ + RC], [X1 + 50, 0, CZ - RC]], 200, 168);
  const P = proj(C), front = facing(C);
  const ringX = (x, r, n = 32) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return P(x, r * Math.cos(t), CZ + r * Math.sin(t));
  });
  const cyl = (a, b, r) => poly(hull(ringX(a, r).concat(ringX(b, r))));
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-42, -20, 36, 20, 8, 2);
  put(solid(g), prism(P, front, br, bi, 0, 4));
  for (const x of [-20, 10]) {
    const [fr, fi] = rings(x - 5, -10, x + 5, 10, 3, 1);
    put(solid(g), prism(P, front, fr, fi, 4, CZ - R + 4));
  }
  // the screen cap, the tube, the collar, the open end
  mk("path", { d: cyl(X0 - 5, X0, R + 2), class: "sil" }, g);
  mk("path", { d: poly(ringX(X0, R + 2)), class: "nf lo" }, g);
  mk("path", { d: cyl(X0, X1, R), class: "sil" }, g);
  mk("path", { d: cyl(2, 12, R + 1.6), class: "sil" }, g);
  const half = (x, r) => open(ringX(x, r, 48).filter((_, i) => { const t = (i / 48) * Math.PI * 2; return 0.61 * Math.cos(t) + 0.5 * Math.sin(t) > 0.05; }));
  for (const x of [5, 7.5, 10]) mk("path", { d: half(x, R + 1.6), class: "nf lo" }, g);
  mk("path", { d: poly(ringX(12, R + 1.6)), class: "nf lo" }, g);
  mk("path", { d: poly(ringX(X1, R)), class: "nf lo" }, g);
  const tube = mk("path", { class: "sil" }, g), cup = mk("path", { class: "sil hi" }, g);
  const face = mk("path", { class: "nf lo" }, g), lens = mk("path", { class: "nf lo" }, g);

  const sp = spring(REST);
  let last = NaN, over = null;
  function draw() {
    const e = Math.round(sp.x * 100) / 100;
    if (e === last) return;
    last = e;
    const end = X1 + 4 + e;
    tube.setAttribute("d", cyl(X1 - 1, end - 3, RE));
    cup.setAttribute("d", cyl(end - 4, end, RC));
    face.setAttribute("d", poly(ringX(end, RC)));
    lens.setAttribute("d", poly(ringX(end, 5)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over === null ? REST : clamp(over, 0, MAX);
    read.textContent = over === null ? "rest" : Math.round(sp.t) + " mm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], CZ);
      over = Math.abs(y) > 50 || x < -80 || x > 120 ? null : x - X1 - 4;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { MAX = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "spinthariscope",
  means: "A viewing tube on its cradles: the eyepiece slides out toward the pointer, focusing in as the eye comes closer.",
  rules: [1, 3, 5, 8],
  range: [16, 40, 46],
  tour: [[240, 170], [318, 211], [276, 192], null],
  mount,
});
