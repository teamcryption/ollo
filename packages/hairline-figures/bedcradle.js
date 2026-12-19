/**
 * Bed cradle: a hospital bed, mattress and pillow on its frame, and over the
 * lower half a cradle of four hoops joined by rails, to keep the covers off
 * the legs. The pointer along the bed is where the cradle should open: it
 * tilts up on its hinge, higher the further toward the foot the pointer
 * goes. At rest it stands tipped up a little, its hoops bright.
 * The slider is how far it can tilt.
 *
 * The pattern: a continuous input (spring on an angle); the hit is on the
 * mattress's top plane, which never moves.
 */
const {
  Cam, clamp, fillet, fit, facing, lerp, open, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const MZ = 18, H0 = -12, HOOPS = [4, 22, 40, 58], RO = 26, RI = 23.4, REST = 7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 1.8);
  fit(C, [[-72, -32, 0], [72, 32, 0], [72, -32, 0], [-72, 32, 0], [H0 - 10, 0, MZ + 74], [H0 + 66, 0, MZ + 30]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [fr, fi] = rings(-72, -32, 72, 32, 6, 2);
  put(solid(g), prism(P, front, fr, fi, 0, 9));
  const [mr, mi] = rings(-69, -29, 69, 29, 9, 2.5);
  put(solid(g), prism(P, front, mr, mi, 9, MZ));
  const [pr, pi] = rings(-65, -20, -42, 20, 8, 2);
  put(solid(g), prism(P, front, pr, pi, MZ, MZ + 6));
  const far = mk("path", { class: "nf" }, g);
  const hoops = HOOPS.map(() => mk("path", { class: "sil hi" }, g));
  const near = mk("path", { class: "nf" }, g), top = mk("path", { class: "nf" }, g);

  const th = spring(REST);
  let last = NaN;
  function draw() {
    if (th.x === last) return;
    last = th.x;
    const t = (th.x * Math.PI) / 180, cs = Math.cos(t), sn = Math.sin(t);
    const W = (a, b, c) => P(H0 + a * cs - c * sn, b, MZ + a * sn + c * cs);
    HOOPS.forEach((a, k) => {
      const pts = [];
      for (let i = 0; i <= 16; i++) { const u = (i / 16) * Math.PI; pts.push(W(a, RO * Math.cos(u), RO * Math.sin(u))); }
      for (let i = 16; i >= 0; i--) { const u = (i / 16) * Math.PI; pts.push(W(a + 1, RI * Math.cos(u), RI * Math.sin(u))); }
      hoops[k].setAttribute("d", poly(fillet(pts, pts.map(() => 0.7), 2)));
    });
    far.setAttribute("d", open([W(HOOPS[0], -24.7, 1), W(HOOPS[3], -24.7, 1)]));
    near.setAttribute("d", open([W(HOOPS[0], 24.7, 1), W(HOOPS[3], 24.7, 1)]));
    top.setAttribute("d", open([W(HOOPS[0], 0, RO - 1), W(HOOPS[3], 0, RO - 1)]));
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    th.t = over == null ? REST : lerp(REST, Math.min(62, 50 * amp), clamp((over - H0) / 74, 0, 1));
    read.textContent = over == null ? "rest" : Math.round(th.t) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], MZ);
      over = Math.abs(x) > 80 || Math.abs(y) > 40 ? null : x;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { amp = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "bedcradle",
  means: "A bed cradle over a mattress: the hoop frame tilts up off the bed on its hinge, higher the further toward the foot the pointer goes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.24],
  tour: [[124, 145], [251, 209], [284, 226], null],
  mount,
});
