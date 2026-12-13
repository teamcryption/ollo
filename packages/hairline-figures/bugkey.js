/**
 * Bug key: a semi-automatic telegraph key, a long lever pivoting on a post
 * over a heavy base, an upright paddle at its near end, a weight on its far
 * end and a contact post either side. The pointer's side swings the paddle;
 * the lever turns on a lightly damped spring, so the weighted end rings like
 * a pendulum before it settles. At rest the lever sits a little askew and
 * the paddle is bright. The slider is how many dots a full swing sends.
 *
 * The pattern: a continuous swing (terrain's spring, on an angle, damped low
 * because the pendulum is the subject); the hit is the ground plane.
 */
const {
  Cam, circ, clamp, fit, facing, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 100, Wd = 36, PX = 62, PY = 18, MAXA = rad(12), REST = rad(3);
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => { const du = q.u - PX, dv = q.v - PY; return { u: PX + c * du - s * dv, v: PY + s * du + c * dv, nu: c * q.nu - s * q.nv, nv: s * q.nu + c * q.nv }; });
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let dots = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[0, 0, 0], [L, Wd, 0], [L, 0, 0], [0, Wd, 0], [6, 10, 27], [96, 26, 21]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, L, Wd, 7, 1.8);
  put(solid(g), prism(P, front, br, bi, 0, 5));
  put(solid(g), prism(P, front, disc(30, 6, 2.6), disc(30, 6, 1.6), 5, 16));
  put(solid(g), prism(P, front, disc(PX, PY, 4.5), disc(PX, PY, 3.3), 5, 9));
  const lever = solid(g), paddle = solid(g);
  put(solid(g), prism(P, front, disc(30, 30, 2.6), disc(30, 30, 1.6), 5, 16));
  const weight = solid(g);
  const LR = rings(6, 16, 96, 20, 2, 0.7), PR = rings(6, 17.2, 20, 18.8, 0.8, 0.3), WR = [disc(88, PY, 6), disc(88, PY, 4.8)];

  const ang = spring(REST, { k: 100, c: 4 });
  let last = NaN;
  function draw() {
    if (Math.abs(ang.x - last) < 1e-5) return;
    last = ang.x;
    const a = ang.x;
    put(lever, prism(P, front, turn(LR[0], a), turn(LR[1], a), 9, 12.5));
    put(paddle, prism(P, front, turn(PR[0], a), turn(PR[1], a), 12.5, 26));
    put(weight, prism(P, front, turn(WR[0], a), turn(WR[1], a), 12.5, 20));
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  let on = null;
  function setTarget(p) {
    let t = null;
    if (p) { const [x, y] = unproj(C, p[0], p[1], 0); if (x > -15 && x < L + 15 && y > -25 && y < Wd + 25) t = clamp((y - PY) / 18, -1, 1); }
    ang.t = t === null ? REST : -t * MAXA;
    const act = t !== null;
    if (act !== on) { on = act; paddle.sil.classList.toggle("hi", !act); weight.sil.classList.toggle("hi", act); }
    read.textContent = !act ? "rest" : t < -0.15 ? "dash" : Math.round(Math.max(0, t) * dots) + " dots";
    B.wake();
  }
  setTarget(null);
  bag.add(pointer(stage, { move: (p) => setTarget(p), leave: () => setTarget(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { dots = v; }, destroy: bag.dispose };
}

hairline({
  name: "bugkey",
  means: "A telegraph bug key: the pointer's side swings the paddle, and the weighted lever rings like a pendulum before it settles.",
  rules: [1, 3, 5, 8],
  range: [4, 8, 12],
  tour: [[229, 178], [200, 192], [174, 206], null],
  mount,
});
