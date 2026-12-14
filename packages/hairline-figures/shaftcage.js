/**
 * Shaft cage: a pithead, a collar plate round the shaft mouth, a two-legged
 * headframe with its crosshead and sheave wheel, and the cage on its rope:
 * a tall box with a barred gate, a bonnet roof and chains up to the rope. The
 * pointer is the level to wind to: the cage rises or lowers to its height, on
 * a spring. At rest the cage stands part-way up, bright. The slider is the
 * winding's stiffness.
 *
 * The pattern: a continuous value (a spring on one height); the hit is the
 * pointer's screen height against the fixed shaft, never the moving cage.
 */
const {
  Cam, circ, clamp, fit, open, poly, prism, proj, facing, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CH = 32, ZMIN = 5, ZMAX = 58, REST = 22, TOPZ = 116, SC = 128, SR = 10;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-30, -30, 0], [30, 30, 0], [30, -30, 0], [-30, 30, 0], [0, -10, SC + SR + 1], [-26, -28, TOPZ + 6], [26, -20, TOPZ + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the collar round the shaft mouth
  const [cr, ci] = rings(-30, -30, 30, 30, 5, 1.6);
  put(solid(g), prism(P, front, cr, ci, 0, 5));
  mk("path", { class: "nf lo", d: poly(rrect(-16, -14, 16, 14, 2.5, 4).map((q) => P(q.u, q.v, 5))) }, g);
  // the headframe: two legs behind, the crosshead, the sheave on its pedestal
  for (const x of [-21, 21]) { const [r, i] = rings(x - 4, -27, x + 4, -19, 1.6, 0.7); put(solid(g), prism(P, front, r, i, 5, TOPZ)); }
  const [hr, hi] = rings(-27, -28, 27, -18, 2.2, 0.8);
  put(solid(g), prism(P, front, hr, hi, TOPZ, TOPZ + 6));
  const [pr, pi] = rings(-4, -18, 4, -4, 1.6, 0.7);
  put(solid(g), prism(P, front, pr, pi, TOPZ + 6, SC - 4));
  const wheel = [], hub = [];
  for (let k = 0; k < 36; k++) { const a = (k / 36) * Math.PI * 2; wheel.push(P(0, -10 + SR * Math.cos(a), SC + SR * Math.sin(a))); hub.push(P(0, -10 + 7 * Math.cos(a), SC + 7 * Math.sin(a))); }
  mk("path", { d: poly(wheel) }, g);
  mk("path", { class: "nf lo", d: poly(hub) + seg(P(0, -17, SC), P(0, -3, SC)) + seg(P(0, -10, SC - 7), P(0, -10, SC + 7)) }, g);

  // the cage, its gate bars, its bonnet, the chains and the rope
  const rope = mk("path", { class: "nf" }, g), cage = solid(g), bars = mk("path", { class: "nf lo" }, cage.g), bonnet = solid(g), chains = mk("path", { class: "nf" }, g);
  cage.sil.classList.add("hi");
  const [kr, ki] = rings(-13, -11, 13, 11, 2.5, 1), [nr, ni] = rings(-14.5, -12.5, 14.5, 12.5, 3, 1.2);
  const zc = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const z = Math.round(zc.x * 10) / 10;
    if (z === last) return;
    last = z;
    const t = z + CH;
    put(cage, prism(P, front, kr, ki, z, t));
    let b = "";
    for (let u = -8; u <= 8; u += 4) b += seg(P(u, 11, z + 3), P(u, 11, t - 3));
    for (let v = -6; v <= 6; v += 4) b += seg(P(13, v, z + 3), P(13, v, t - 3));
    bars.setAttribute("d", b);
    put(bonnet, prism(P, front, nr, ni, t, t + 3));
    const top = P(0, 0, t + 13);
    chains.setAttribute("d", [[-11, -9], [11, -9], [11, 9], [-11, 9]].map(([x, y]) => seg(P(x, y, t + 3), top)).join(""));
    rope.setAttribute("d", seg(top, P(0, 0, SC)));
  }
  const B = register(stage, (dt) => { const m = stepS(zc, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: the pointer's screen height against the fixed shaft line
  const base = P(0, 0, 0), unit = base[1] - P(0, 0, 1)[1];
  function aim(h) {
    zc.t = h === null ? REST : clamp(h, ZMIN, ZMAX);
    read.textContent = h === null ? "rest" : `${Math.round((zc.t - ZMIN) * 4)} m`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const h = (base[1] - p[1]) / unit;
      aim(Math.abs(p[0] - base[0]) > 80 || h < -10 || h > SC + 20 ? null : h - CH / 2);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { zc.k = 100 * v; zc.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "shaftcage",
  means: "A pithead with a cage on its rope: the cage winds up or down the headframe to the pointer's height.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 132], [200, 250], [200, 70], null],
  mount,
});
