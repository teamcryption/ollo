/**
 * Mainspring winder: an open barrel on a square plinth, the mainspring coiled
 * inside it, an arbor rising from the middle with a crank arm and a knob. The
 * pointer is where the crank should point: the arm turns toward it on a
 * spring, keeping count of whole turns, and the spring winds into a tighter
 * coil as it turns. At rest the spring is loose and the knob is bright.
 * The slider is how quickly the crank follows.
 *
 * The pattern: a continuous aim on an unwrapped angle, the hit on the ground.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BR = 26, BZ = 8, TZ = 22, AZ = 32, ARM = 24, MAX = Math.PI * 4, REST = 2.5;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.85);
  fit(C, [[-36, -36, 0], [36, 36, 0], [36, -36, 0], [-36, 36, 0], [ARM, 0, AZ + 14], [-ARM, 0, AZ + 14], [0, ARM, AZ + 14], [0, -ARM, AZ + 14]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-36, -36, 36, 36, 10, 2);
  put(solid(g), prism(P, front, pr, pi, 0, BZ));
  put(solid(g), prism(P, front, circ(BR, 64), circ(BR - 2, 64), BZ, TZ));
  mk("path", { d: poly(ringAt(P, circ(BR - 2.5, 64), TZ)), class: "nf lo" }, g);
  const coil = mk("path", { class: "nf" }, g);
  put(solid(g), prism(P, front, circ(3.5, 20), circ(2.5, 20), TZ, AZ));
  const arm = mk("path", { class: "sil" }, g), knob = solid(g);
  knob.sil.classList.add("hi");

  const a = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const th = Math.round(a.x * 500) / 500;
    if (th === last) return;
    last = th;
    // the coil: an Archimedean spiral that tightens toward the arbor as it winds
    const w = clamp(th / MAX, 0, 1), rOut = BR - 4 - w * 15, turns = 4 + w * 3, pts = [];
    for (let i = 0; i <= 160; i++) {
      const f = i / 160, r = 4.5 + (rOut - 4.5) * f, t = th - f * turns * Math.PI * 2;
      pts.push(P(r * Math.cos(t), r * Math.sin(t), TZ - 0.5));
    }
    coil.setAttribute("d", open(pts));
    const ex = ARM * Math.cos(th), ey = ARM * Math.sin(th), ap = [];
    for (const z of [AZ, AZ + 3]) for (const [x, y] of [[0, 0], [ex, ey]]) ap.push(...ringAt(P, disc(x, y, 4, 16), z));
    arm.setAttribute("d", poly(hull(ap)));
    put(knob, prism(P, front, disc(ex, ey, 3.2), disc(ex, ey, 2.2), AZ + 3, AZ + 14));
  }

  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);
  function aim(p) {
    if (!p) { a.t = REST; read.textContent = "rest"; B.wake(); return; }
    const [x, y] = unproj(C, p[0], p[1], AZ), want = Math.atan2(y, x);
    let d = want - a.t;
    d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2;
    a.t = clamp(a.t + d, 0, MAX);
    read.textContent = (a.t / (Math.PI * 2)).toFixed(1) + " t";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return {
    set: (v) => { a.k = 100 * v; a.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "mainspringwinder",
  means: "A mainspring winder: the crank turns toward the pointer, and the spring in the barrel winds into a tighter coil.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[236, 86], [330, 180], [120, 230], null],
  mount,
});
